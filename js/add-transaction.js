import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  collection, addDoc, doc, getDoc, Timestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const CATEGORIES = {
  food:          { label: "🍔 أكل" },
  transport:     { label: "🚗 مواصلات" },
  shopping:      { label: "🛍 تسوق" },
  housing:       { label: "🏠 سكن" },
  health:        { label: "💊 صحة" },
  entertainment: { label: "🎮 ترفيه" },
  other:         { label: "📦 تاني" }
};

let currentUserId = null;

// ضع تاريخ النهارده كـ default
document.getElementById("date").valueAsDate = new Date();

onAuthStateChanged(auth, (user) => {
  if (!user) { window.location.href = "index.html"; return; }
  currentUserId = user.uid;
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "index.html";
});

document.getElementById("saveBtn").addEventListener("click", async () => {
  const amount   = parseFloat(document.getElementById("amount").value);
  const category = document.getElementById("category").value;
  const note     = document.getElementById("note").value.trim();
  const dateVal  = document.getElementById("date").value;
  const errorEl  = document.getElementById("errorMsg");
  const successEl = document.getElementById("successMsg");

  errorEl.textContent = "";
  successEl.style.display = "none";

  // Validation
  if (!amount || amount <= 0) {
    errorEl.textContent = "من فضلك ادخل مبلغ صحيح";
    return;
  }
  if (!dateVal) {
    errorEl.textContent = "من فضلك اختار التاريخ";
    return;
  }

  // تحقق من الميزانية
  const settings = await getSettings(currentUserId);
  const budget = settings[category] || 0;

  if (budget > 0) {
    const spent = await getMonthSpent(currentUserId, category);
    const newTotal = spent + amount;
    const percent = (newTotal / budget) * 100;

    if (percent >= 80 && percent < 100) {
      const confirm80 = window.confirm(
        `⚠️ تحذير: هتوصل لـ ${Math.round(percent)}% من ميزانية ${CATEGORIES[category].label}\nتكمل؟`
      );
      if (!confirm80) return;
    } else if (percent >= 100) {
      const confirmOver = window.confirm(
        `🔴 تحذير: هتعدي ميزانية ${CATEGORIES[category].label}!\nتكمل على أي حال؟`
      );
      if (!confirmOver) return;
    }
  }

  try {
    document.getElementById("saveBtn").textContent = "جاري الحفظ...";
    document.getElementById("saveBtn").disabled = true;

    const dateObj = new Date(dateVal);
    await addDoc(collection(db, "users", currentUserId, "transactions"), {
      amount,
      category,
      note,
      date: Timestamp.fromDate(dateObj),
      createdAt: Timestamp.now()
    });

    successEl.style.display = "block";
    document.getElementById("amount").value = "";
    document.getElementById("note").value = "";
    document.getElementById("date").valueAsDate = new Date();

  } catch (error) {
    errorEl.textContent = "حصل خطأ، حاول تاني";
  } finally {
    document.getElementById("saveBtn").textContent = "💾 حفظ المصروف";
    document.getElementById("saveBtn").disabled = false;
  }
});

async function getSettings(userId) {
  const snap = await getDoc(doc(db, "users", userId, "settings", "budgets"));
  return snap.exists() ? snap.data() : {};
}

async function getMonthSpent(userId, category) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

  const { query, where, getDocs, collection, Timestamp } = await import(
    "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js"
  );

  const q = query(
    collection(db, "users", userId, "transactions"),
    where("category", "==", category),
    where("date", ">=", Timestamp.fromDate(start)),
    where("date", "<=", Timestamp.fromDate(end))
  );

  const snap = await getDocs(q);
  return snap.docs.reduce((sum, d) => sum + d.data().amount, 0);
}