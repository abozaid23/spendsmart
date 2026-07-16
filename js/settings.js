import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  doc, getDoc, setDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

let currentUserId = null;

onAuthStateChanged(auth, async (user) => {
  if (!user) { window.location.href = "index.html"; return; }
  currentUserId = user.uid;
  await loadSettings();
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "index.html";
});

async function loadSettings() {
  const snap = await getDoc(doc(db, "users", currentUserId, "settings", "budgets"));
  if (!snap.exists()) return;

  const data = snap.data();

  // الدخل
  if (data.income) document.getElementById("income").value = data.income;

  // الميزانيات
  const categories = ["food", "transport", "shopping", "housing", "health", "entertainment", "other"];
  categories.forEach(cat => {
    const el = document.getElementById("budget-" + cat);
    if (el && data[cat]) el.value = data[cat];
  });
}

document.getElementById("saveBtn").addEventListener("click", async () => {
  const successEl = document.getElementById("successMsg");
  successEl.style.display = "none";

  const categories = ["food", "transport", "shopping", "housing", "health", "entertainment", "other"];

  const data = {
    income: parseFloat(document.getElementById("income").value) || 0,
  };

  categories.forEach(cat => {
    const val = parseFloat(document.getElementById("budget-" + cat).value) || 0;
    data[cat] = val;
  });

  try {
    document.getElementById("saveBtn").textContent = "جاري الحفظ...";
    document.getElementById("saveBtn").disabled = true;

    await setDoc(doc(db, "users", currentUserId, "settings", "budgets"), data);

    successEl.style.display = "block";
    setTimeout(() => { successEl.style.display = "none"; }, 3000);

  } catch (error) {
    alert("حصل خطأ، حاول تاني");
  } finally {
    document.getElementById("saveBtn").textContent = "💾 حفظ الإعدادات";
    document.getElementById("saveBtn").disabled = false;
  }
});