import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  getFirestore, collection, addDoc, onSnapshot, deleteDoc, doc, updateDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAoWnceszoi08okhYfnyK5XlBjGiya0LgE",
  authDomain: "ganeshexpenses-ef0b1.firebaseapp.com",
  projectId: "ganeshexpenses-ef0b1",
  storageBucket: "ganeshexpenses-ef0b1.appspot.com",
  messagingSenderId: "219446037833",
  appId: "1:219446037833:web:e68cd1ed42a28c49df9e98"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const expenseRef = collection(db, "expenses");

const form = document.getElementById("expense-form");
const tableBody = document.querySelector("#expense-table tbody");
const totalDisplay = document.getElementById("total");
const dailyTotalDisplay = document.getElementById("daily-total");
const tableHeaderRow = document.querySelector("#expense-table thead tr");

let isAdmin = false;
let editId = null;

function selectRole(role) {
  document.getElementById("role-selection").classList.add("hidden");
  if (role === "admin") {
    document.getElementById("admin-login").classList.remove("hidden");
  } else {
    document.getElementById("app").classList.remove("hidden");
    form.classList.add("hidden");
    // Remove Action column for team member view
    const actionTh = tableHeaderRow.querySelector(".admin-only");
    if (actionTh) actionTh.remove();
    loadExpenses();
  }
}

function verifyAdmin() {
  const pass = document.getElementById("admin-password").value;
  if (pass === "1234") {
    isAdmin = true;
    document.getElementById("admin-login").classList.add("hidden");
    document.getElementById("app").classList.remove("hidden");
    document.querySelectorAll(".admin-only").forEach(e => e.style.display = "table-cell");
    form.classList.remove("hidden");
    loadExpenses();
  } else {
    alert("Wrong password!");
  }
}

async function loadExpenses() {
  onSnapshot(expenseRef, (snapshot) => {
    let expenses = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      expenses.push({ ...data, id: doc.id });
    });
    renderExpenses(expenses);
  });
}

function renderExpenses(expenses) {
  tableBody.innerHTML = "";
  let total = 0;
  let today = new Date().toISOString().split("T")[0];
  let dailyTotal = 0;

  expenses.forEach(exp => {
    const row = document.createElement("tr");
    total += Number(exp.amount);
    if (exp.date === today) dailyTotal += Number(exp.amount);

    const deleteBtn = `<button onclick="deleteExpense('${exp.id}')">🗑️</button>`;
    const editBtn = `<button onclick="editExpense('${exp.id}', '${exp.date}', '${exp.purpose}', '${exp.amount}', '${exp.paidBy}', '${exp.remarks}')">✏️</button>`;

    row.innerHTML = `
      <td>${exp.date}</td>
      <td>${exp.purpose}</td>
      <td>₹${exp.amount}</td>
      <td>${exp.paidBy}</td>
      <td>${exp.remarks}</td>
      ${isAdmin ? `<td>${editBtn} ${deleteBtn}</td>` : ""}
    `;
    tableBody.appendChild(row);
  });

  totalDisplay.textContent = total;
  dailyTotalDisplay.textContent = dailyTotal;
}

window.deleteExpense = async function (id) {
  if (confirm("Are you sure you want to delete this?")) {
    await deleteDoc(doc(db, "expenses", id));
  }
};

window.editExpense = function(id, date, purpose, amount, paidBy, remarks) {
  document.getElementById("date").value = date;
  document.getElementById("purpose").value = purpose;
  document.getElementById("amount").value = amount;
  document.getElementById("paidBy").value = paidBy;
  document.getElementById("remarks").value = remarks;
  editId = id;
};

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!isAdmin) return;

  const newExp = {
    date: document.getElementById("date").value,
    purpose: document.getElementById("purpose").value,
    amount: document.getElementById("amount").value,
    paidBy: document.getElementById("paidBy").value,
    remarks: document.getElementById("remarks").value,
    created_at: serverTimestamp()
  };

  if (editId) {
    await updateDoc(doc(db, "expenses", editId), newExp);
    editId = null;
  } else {
    await addDoc(expenseRef, newExp);
  }
  form.reset();
});

function exportCSV() {
  let rows = [["Date", "Purpose", "Amount", "Paid By", "Remarks"]];
  document.querySelectorAll("#expense-table tbody tr").forEach(row => {
    const cols = Array.from(row.children).slice(0, 5).map(td => td.textContent);
    rows.push(cols);
  });

  const csv = rows.map(e => e.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "expenses.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

window.addEventListener("DOMContentLoaded", () => {
  document.getElementById("admin-btn").addEventListener("click", () => selectRole("admin"));
  document.getElementById("member-btn").addEventListener("click", () => selectRole("member"));
  document.getElementById("verify-admin-btn").addEventListener("click", verifyAdmin);
  document.getElementById("export-csv-btn").addEventListener("click", exportCSV);
});