import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDr8dyuhDGYg52eW1eIz9tPZYQcmxPDSUY",
  authDomain: "abozaid-spendsmart.firebaseapp.com",
  projectId: "abozaid-spendsmart",
  storageBucket: "abozaid-spendsmart.firebasestorage.app",
  messagingSenderId: "623761669752",
  appId: "1:623761669752:web:4d11bef06e8339bb84b78d"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);