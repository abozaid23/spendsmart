import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  collection, query, where, orderBy, getDocs, doc, getDoc, Timestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const CATEGORIES = {
  food:          { label: "🍔 أكل",        color: "#FF6384" },
  transport:     { label: "🚗 مواصلات",    color: "#36A2EB" },
  shopping:      { label: "🛍 تسوق",       color: "#FFCE56" },
  housing:       { label: "🏠 سكن",        color: "#4BC0C0" },
  health:        { label: "💊 صحة",        color: "#9966FF" },
  entertainment: { label: "🎮 ترفيه",      color: "#FF9F40" },
  other:         { label: "📦 تاني",       color: "#C9CBCF" }
};

let donutChartInstance = null;
let barChartInstance = null;

onAuthStateChanged(auth, async (user) => {
  if (!user) { window.location.href = "index.html"; return; }
  await loadDashboard(user.uid);
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "index.html";
});

async function loadDashboard(userId) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  // جيب بيانات الشهر ده
  const thisMonthTx = await getMonthTransactions(userId, year, month);

  // جيب بيانات الشهر اللي فات
  const lastMonth = month === 0 ? 11 : month - 1;
  const lastMonthYear = month === 0 ? year - 1 : year;
  const lastMonthTx = await getMonthTransactions(userId, lastMonthYear, lastMonth);

  // جيب الإعدادات
  const settings = await getSettings(userId);

  // احسب التوتالات
  const thisTotal = thisMonthTx.reduce((s, t) => s + t.amount, 0);
  const lastTotal = lastMonthTx.reduce((s, t) => s + t.amount, 0);
  const income = settings.income || 0;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysPassed = now.getDate();

  // Summary Bar
  document.getElementById("totalIncome").textContent = formatMoney(income);
  document.getElementById("totalSpent").textContent = formatMoney(thisTotal);
  const remaining = income - thisTotal;
  const remainingEl = document.getElementById("totalRemaining");
  remainingEl.textContent = formatMoney(remaining);
  remainingEl.className = "value " + (remaining < 0 ? "danger" : "");
  document.getElementById("dailyAvg").textContent = formatMoney(thisTotal / daysPassed);

  // مقارنة الشهور
  const monthNames = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  document.getElementById("thisMonthName").textContent = monthNames[month];
  document.getElementById("lastMonthName").textContent = monthNames[lastMonth];
  document.getElementById("thisMonthTotal").textContent = formatMoney(thisTotal);
  document.getElementById("lastMonthTotal").textContent = formatMoney(lastTotal);

  const diffEl = document.getElementById("comparisonDiff");
  const diff = thisTotal - lastTotal;
  if (lastTotal === 0) {
    diffEl.textContent = "مفيش بيانات للمقارنة";
    diffEl.className = "diff";
  } else if (diff < 0) {
    diffEl.textContent = `📉 أقل بـ ${formatMoney(Math.abs(diff))}`;
    diffEl.className = "diff better";
  } else {
    diffEl.textContent = `📈 أكتر بـ ${formatMoney(diff)}`;
    diffEl.className = "diff worse";
  }

  // Charts
  const categoryTotals = groupByCategory(thisMonthTx);
  drawDonutChart(categoryTotals);
  drawBarChart(thisMonthTx);

  // Budget Cards
  drawBudgetCards(categoryTotals, settings);
}

async function getMonthTransactions(userId, year, month) {
  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 0, 23, 59, 59);
  const q = query(
    collection(db, "users", userId, "transactions"),
    where("date", ">=", Timestamp.fromDate(start)),
    where("date", "<=", Timestamp.fromDate(end)),
    orderBy("date", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

async function getSettings(userId) {
  const snap = await getDoc(doc(db, "users", userId, "settings", "budgets"));
  return snap.exists() ? snap.data() : {};
}

function groupByCategory(transactions) {
  const totals = {};
  transactions.forEach(tx => {
    totals[tx.category] = (totals[tx.category] || 0) + tx.amount;
  });
  return totals;
}

function drawDonutChart(categoryTotals) {
  const labels = [];
  const data = [];
  const colors = [];

  Object.keys(CATEGORIES).forEach(key => {
    if (categoryTotals[key]) {
      labels.push(CATEGORIES[key].label);
      data.push(categoryTotals[key]);
      colors.push(CATEGORIES[key].color);
    }
  });

  if (donutChartInstance) donutChartInstance.destroy();

  donutChartInstance = new Chart(document.getElementById("donutChart"), {
    type: "doughnut",
    data: { labels, datasets: [{ data, backgroundColor: colors }] },
    options: {
      plugins: { legend: { position: "bottom", labels: { color: "#eaeaea" } } }
    }
  });
}

function drawBarChart(transactions) {
  const dailyTotals = {};
  transactions.forEach(tx => {
    const day = tx.date.toDate().toISOString().split("T")[0];
    dailyTotals[day] = (dailyTotals[day] || 0) + tx.amount;
  });

  const labels = Object.keys(dailyTotals).sort();
  const data = labels.map(d => dailyTotals[d]);

  if (barChartInstance) barChartInstance.destroy();

  barChartInstance = new Chart(document.getElementById("barChart"), {
    type: "bar",
    data: {
      labels,
      datasets: [{
        label: "المصاريف",
        data,
        backgroundColor: "#2ecc71"
      }]
    },
    options: {
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: "#a0a0b0" }, grid: { color: "#2a2a4a" } },
        y: { ticks: { color: "#a0a0b0" }, grid: { color: "#2a2a4a" } }
      }
    }
  });
}

function drawBudgetCards(categoryTotals, settings) {
  const grid = document.getElementById("budgetGrid");
  grid.innerHTML = "";

  Object.keys(CATEGORIES).forEach(key => {
    const spent = categoryTotals[key] || 0;
    const budget = settings[key] || 0;
    const percent = budget > 0 ? Math.min((spent / budget) * 100, 100) : 0;

    let fillClass = "";
    let warning = "";
    if (percent >= 100) { fillClass = "danger"; warning = "🔴"; }
    else if (percent >= 80) { fillClass = "warning"; warning = "⚠️"; }

    grid.innerHTML += `
      <div class="budget-card">
        <div class="cat-header">
          <span class="cat-name">${CATEGORIES[key].label} ${warning}</span>
          <span class="cat-amount">${formatMoney(spent)} / ${formatMoney(budget)}</span>
        </div>
        <div class="progress-bar-bg">
          <div class="progress-bar-fill ${fillClass}" style="width: ${percent}%"></div>
        </div>
        <div class="percent-text">${Math.round(percent)}%</div>
      </div>
    `;
  });
}

function formatMoney(amount) {
  return "EGP " + (amount || 0).toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}