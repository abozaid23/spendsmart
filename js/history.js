import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  collection, query, where, orderBy, getDocs,
  doc, updateDoc, deleteDoc, Timestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const CATEGORIES = {
  food:          "🍔 أكل",
  transport:     "🚗 مواصلات",
  shopping:      "🛍 تسوق",
  housing:       "🏠 سكن",
  health:        "💊 صحة",
  entertainment: "🎮 ترفيه",
  other:         "📦 تاني"
};

let currentUserId = null;
let allTransactions = [];
let editingId = null;

onAuthStateChanged(auth, async (user) => {
  if (!user) { window.location.href = "index.html"; return; }
  currentUserId = user.uid;
  await loadTransactions();
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "index.html";
});

// تحميل كل التراكنشنز
async function loadTransactions(fromDate = null, toDate = null, category = "all") {
  const body = document.getElementById("transactionsBody");
  body.innerHTML = `<tr><td colspan="5" class="loading"><div class="spinner"></div></td></tr>`;

  let q;
  const constraints = [orderBy("date", "desc")];

  if (fromDate) constraints.push(where("date", ">=", Timestamp.fromDate(fromDate)));
  if (toDate)   constraints.push(where("date", "<=", Timestamp.fromDate(toDate)));
  if (category !== "all") constraints.push(where("category", "==", category));

  q = query(collection(db, "users", currentUserId, "transactions"), ...constraints);

  const snap = await getDocs(q);
  allTransactions = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  renderTable(allTransactions);
}

function renderTable(transactions) {
  const body = document.getElementById("transactionsBody");
  const rangeTotal = document.getElementById("rangeTotal");

  if (transactions.length === 0) {
    body.innerHTML = `
      <tr><td colspan="5">
        <div class="empty-state">
          <div class="empty-icon">📭</div>
          <p>مفيش مصاريف في الفترة دي</p>
        </div>
      </td></tr>`;
    rangeTotal.textContent = "";
    return;
  }

  const total = transactions.reduce((s, t) => s + t.amount, 0);
  rangeTotal.textContent = `الإجمالي: ${formatMoney(total)}`;

  body.innerHTML = transactions.map(tx => `
    <tr>
      <td>${formatDate(tx.date.toDate())}</td>
      <td>${CATEGORIES[tx.category] || tx.category}</td>
      <td>${tx.note || "—"}</td>
      <td>${formatMoney(tx.amount)}</td>
      <td>
        <button class="action-btn edit-btn" onclick="openEdit('${tx.id}')">✏️ تعديل</button>
        <button class="action-btn delete-btn" onclick="deleteTx('${tx.id}')">🗑️ حذف</button>
      </td>
    </tr>
  `).join("");
}

// Filter
document.getElementById("filterBtn").addEventListener("click", async () => {
  const category = document.getElementById("filterCategory").value;
  const fromVal  = document.getElementById("filterFrom").value;
  const toVal    = document.getElementById("filterTo").value;

  const fromDate = fromVal ? new Date(fromVal) : null;
  const toDate   = toVal   ? new Date(toVal + "T23:59:59") : null;

  await loadTransactions(fromDate, toDate, category);
});

document.getElementById("resetBtn").addEventListener("click", async () => {
  document.getElementById("filterCategory").value = "all";
  document.getElementById("filterFrom").value = "";
  document.getElementById("filterTo").value = "";
  document.getElementById("rangeTotal").textContent = "";
  await loadTransactions();
});

// Edit
window.openEdit = (id) => {
  const tx = allTransactions.find(t => t.id === id);
  if (!tx) return;
  editingId = id;

  document.getElementById("editAmount").value   = tx.amount;
  document.getElementById("editCategory").value = tx.category;
  document.getElementById("editNote").value     = tx.note || "";
  document.getElementById("editDate").value     = tx.date.toDate().toISOString().split("T")[0];
  document.getElementById("editModal").classList.remove("hidden");
};

document.getElementById("cancelEditBtn").addEventListener("click", () => {
  document.getElementById("editModal").classList.add("hidden");
  editingId = null;
});

document.getElementById("saveEditBtn").addEventListener("click", async () => {
  if (!editingId) return;

  const amount   = parseFloat(document.getElementById("editAmount").value);
  const category = document.getElementById("editCategory").value;
  const note     = document.getElementById("editNote").value.trim();
  const dateVal  = document.getElementById("editDate").value;

  if (!amount || amount <= 0) { alert("المبلغ لازم يكون أكبر من صفر"); return; }

  await updateDoc(doc(db, "users", currentUserId, "transactions", editingId), {
    amount,
    category,
    note,
    date: Timestamp.fromDate(new Date(dateVal))
  });

  document.getElementById("editModal").classList.add("hidden");
  editingId = null;
  await loadTransactions();
});

// Delete
window.deleteTx = async (id) => {
  if (!confirm("متأكد إنك عايز تحذف المصروف ده؟")) return;
  await deleteDoc(doc(db, "users", currentUserId, "transactions", id));
  await loadTransactions();
};

// Helpers
function formatMoney(amount) {
  return "EGP " + (amount || 0).toLocaleString("ar-EG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function formatDate(date) {
  return date.toLocaleDateString("ar-EG", {
    year: "numeric", month: "long", day: "numeric"
  });
}