import { db, auth } from "./firebase.js";

import {
  doc,
  setDoc,
  deleteDoc,
  getDocs,
  collection,
  updateDoc
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";

async function logout() {

  await signOut(auth);

  window.location.href = "index.html";

}

window.logout = logout;

onAuthStateChanged(auth, (user) => {

  if (!user) {

    window.location.href = "index.html";

  }

});

async function saveBillToFirestore(bill) {
  try {
    await setDoc(doc(db, "bills", bill.invoiceNum), bill);
    console.log("Bill saved to Firestore");
  } catch (error) {
    console.error("Firestore Error:", error);
  }
}
async function loadBillsFromFirestore() {
  try {
    const querySnapshot = await getDocs(
      collection(db, "bills")
    );

    const paidBills = [];
    const pendingBills = [];

    querySnapshot.forEach((doc) => {
      const bill = doc.data();

      if (bill.status === "paid") {
        paidBills.push(bill);
      } else {
        pendingBills.push(bill);
      }
    });

    savePaidBills(paidBills);
    savePendingBills(pendingBills);

    renderPaidBills();
    renderPendingBills();
    updateDashboard();
    updateBadges();

    console.log("Bills loaded from Firestore");
  } catch (error) {
    console.error(error);
  }
}

async function markBillPaidInFirestore(invoiceNum) {
  try {
    await updateDoc(
      doc(db, "bills", invoiceNum),
      {
        status: "paid"
      }
    );

    console.log("Bill marked paid");
  } catch (error) {
    console.error(error);
  }
}

async function deleteBillFromFirestore(invoiceNum) {
  alert("Trying to delete: " + invoiceNum);

  try {
    await deleteDoc(doc(db, "bills", invoiceNum));

    alert("Firestore delete success");
    console.log("Bill deleted from Firestore");
  } catch (error) {
    alert("ERROR: " + error.message);
    console.error(error);
  }
}

/* ═══════════════════════════════════════════════════════════════════
   BillMaster Pro — script.js
   Retail Shop Billing & Customer Ledger System
   Complete business logic, localStorage, invoicing, UI management
═══════════════════════════════════════════════════════════════════ */




/* ══════════════════════════════════════════
   SHOP CONFIGURATION
   Edit these to customise your shop details
══════════════════════════════════════════ */
const SHOP_CONFIG = {
  name: "Sri Laxmi Kiranam",
  address: "3-136, Main Road Thogarrai Street, Kodad, Telangana - 508238",
  phone: "+91 8309811004",
  email: "srilaxmikiranam93@gmail.com",
  gstin: "36ABCDE1234F1Z5",
  tagline: "Quality Products, Trusted Service",
  thankYouMsg: "Thank you for shopping with us! Visit again soon 🙏"
};

/* ══════════════════════════════════════════
   STATE
══════════════════════════════════════════ */
let items = [];           // Current billing session items
let nextInvoiceNum = 1;   // Rolling invoice counter

/* ══════════════════════════════════════════
   INITIALISE
══════════════════════════════════════════ */
document.addEventListener("DOMContentLoaded", () => {
  loadInvoiceCounter();
  initBillingForm();
  loadBillsFromFirestore();
  updateDashboard();
  renderPaidBills();
  renderPendingBills();
  updateBadges();
  startClock();
});

/* ══════════════════════════════════════════
   CLOCK — live date/time in billing form
══════════════════════════════════════════ */
function startClock() {
  function tick() {
    const el = document.getElementById("billDate");
    if (el) el.value = formatDateTime(new Date());
  }
  tick();
  setInterval(tick, 1000);
}

/* ══════════════════════════════════════════
   SECTION NAVIGATION
══════════════════════════════════════════ */
function showSection(name) {
  // Hide all sections
  document.querySelectorAll(".section").forEach(s => s.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));

  // Show target section
  const section = document.getElementById(`section-${name}`);
  if (section) section.classList.add("active");

  // Mark nav item active
  const navItem = document.querySelector(`[data-section="${name}"]`);
  if (navItem) navItem.classList.add("active");

  // Refresh data for the section
  if (name === "dashboard") updateDashboard();
  if (name === "paid") renderPaidBills();
  if (name === "pending") renderPendingBills();

  // Close mobile sidebar if open
  closeSidebarMobile();
}

/* ══════════════════════════════════════════
   SIDEBAR MOBILE
══════════════════════════════════════════ */
function toggleSidebar() {
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");
  sidebar.classList.toggle("open");
  overlay.classList.toggle("open");
}

function closeSidebarMobile() {
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebarOverlay").classList.remove("open");
}

/* ══════════════════════════════════════════
   DARK MODE
══════════════════════════════════════════ */
function toggleDarkMode() {
  const html = document.documentElement;
  const isDark = html.getAttribute("data-theme") === "dark";
  html.setAttribute("data-theme", isDark ? "light" : "dark");
  localStorage.setItem("billmaster_theme", isDark ? "light" : "dark");
}

// Restore saved theme
(function initTheme() {
  const saved = localStorage.getItem("billmaster_theme");
  if (saved) document.documentElement.setAttribute("data-theme", saved);
})();

/* ══════════════════════════════════════════
   INVOICE NUMBER MANAGEMENT
══════════════════════════════════════════ */
function loadInvoiceCounter() {
  const stored = localStorage.getItem("billmaster_invoiceCounter");
  nextInvoiceNum = stored ? parseInt(stored) : 1001;
  updatePreviewInvoiceNum();
}

function getNextInvoiceNumber() {
  const num = nextInvoiceNum;
  nextInvoiceNum++;
  localStorage.setItem("billmaster_invoiceCounter", nextInvoiceNum);
  updatePreviewInvoiceNum();
  return `INV-${String(num).padStart(5, "0")}`;
}

function updatePreviewInvoiceNum() {
  const el = document.getElementById("previewInvoiceNum");
  if (el) el.textContent = String(nextInvoiceNum).padStart(5, "0");
}

/* ══════════════════════════════════════════
   BILLING FORM — ITEMS
══════════════════════════════════════════ */
function initBillingForm() {
  items = [];
  addItem(); // Start with one empty item
}

function addItem() {
  const id = Date.now(); // Unique ID per item row
  items.push({ id, name: "", qty: 1, price: 0 });
  renderItems();
}

function removeItem(id) {
  if (items.length === 1) {
    showToast("At least one item is required.", "error");
    return;
  }
  items = items.filter(i => i.id !== id);
  renderItems();
  recalcTotals();
}

function updateItem(id, field, value) {
  const item = items.find(i => i.id === id);
  if (!item) return;
  if (field === "qty" || field === "price") {
    item[field] = parseFloat(value) || 0;
  } else {
    item[field] = value;
  }
  recalcTotals();

  // Update individual row total display without full re-render
  const totalEl = document.getElementById(`total-${id}`);
  if (totalEl) {
    const total = (item.qty || 0) * (item.price || 0);
    totalEl.textContent = `₹${total.toFixed(2)}`;
  }
}

function renderItems() {
  const container = document.getElementById("itemsContainer");
  if (!container) return;

  container.innerHTML = items.map(item => `
    <div class="item-row" id="row-${item.id}">
      <input
        type="text"
        class="form-input"
        placeholder="Item name"
        value="${escapeHtml(item.name)}"
        oninput="updateItem(${item.id}, 'name', this.value)"
      />
      <input
        type="number"
        class="form-input"
        placeholder="1"
        min="0.01"
        step="0.01"
        value="${item.qty > 0 ? item.qty : ''}"
        oninput="updateItem(${item.id}, 'qty', this.value)"
      />
      <input
        type="number"
        class="form-input"
        placeholder="0.00"
        min="0"
        step="0.01"
        value="${item.price > 0 ? item.price : ''}"
        oninput="updateItem(${item.id}, 'price', this.value)"
      />
      <div class="item-total-display" id="total-${item.id}">
        ₹${((item.qty || 0) * (item.price || 0)).toFixed(2)}
      </div>
      <button class="item-remove" onclick="removeItem(${item.id})" title="Remove item">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </div>
  `).join("");

  recalcTotals();
}

function recalcTotals() {
  const subtotal = items.reduce((sum, item) => sum + (item.qty * item.price), 0);
  const grand = subtotal; // No tax in base version; extend here if needed

  const subEl = document.getElementById("subtotalDisplay");
  const grandEl = document.getElementById("grandTotalDisplay");
  if (subEl) subEl.textContent = `₹${subtotal.toFixed(2)}`;
  if (grandEl) grandEl.textContent = `₹${grand.toFixed(2)}`;
}

/* ══════════════════════════════════════════
   SAVE BILL (PAID / PENDING)
══════════════════════════════════════════ */
async function saveBill(status) {
  const custName = document.getElementById("custName").value.trim();
  const custMobile = document.getElementById("custMobile").value.trim();
  const billDate = document.getElementById("billDate").value;

  // Validation
  if (!custName) {
    showToast("Please enter the customer name.", "error");
    document.getElementById("custName").focus();
    return;
  }

  const validItems = items.filter(i => i.name.trim() && i.qty > 0 && i.price > 0);
  if (validItems.length === 0) {
    showToast("Please add at least one valid item.", "error");
    return;
  }

  const grandTotal = validItems.reduce((s, i) => s + i.qty * i.price, 0);
  const invoiceNum = getNextInvoiceNumber();

  const bill = {
    id: invoiceNum,
    invoiceNum,
    customerName: custName,
    mobile: custMobile,
    date: billDate,
    timestamp: Date.now(),
    items: validItems.map(i => ({
      name: i.name.trim(),
      qty: i.qty,
      price: i.price,
      total: +(i.qty * i.price).toFixed(2)
    })),
    subtotal: +grandTotal.toFixed(2),
    grandTotal: +grandTotal.toFixed(2),
    status
  };
  await saveBillToFirestore(bill);


  if (status === "paid") {
    const paidBills = getPaidBills();
    paidBills.push(bill);
    savePaidBills(paidBills);
    showToast(`Bill saved! Invoice ${invoiceNum}`, "success");
    openInvoiceModal(bill);
  } else {
    const pendingBills = getPendingBills();
    pendingBills.push(bill);
    savePendingBills(pendingBills);
    showToast(`Pending bill saved. Invoice ${invoiceNum}`, "info");
  }

  clearBillingForm();
  updateDashboard();
  updateBadges();
}

/* ══════════════════════════════════════════
   CLEAR BILLING FORM
══════════════════════════════════════════ */
function clearBillingForm() {
  document.getElementById("custName").value = "";
  document.getElementById("custMobile").value = "";
  items = [];
  addItem();
  updatePreviewInvoiceNum();
}

/* ══════════════════════════════════════════
   LOCAL STORAGE HELPERS
══════════════════════════════════════════ */
function getPaidBills() {
  try { return JSON.parse(localStorage.getItem("billmaster_paidBills") || "[]"); }
  catch { return []; }
}

function savePaidBills(arr) {
  localStorage.setItem("billmaster_paidBills", JSON.stringify(arr));
}

function getPendingBills() {
  try { return JSON.parse(localStorage.getItem("billmaster_pendingBills") || "[]"); }
  catch { return []; }
}

function savePendingBills(arr) {
  localStorage.setItem("billmaster_pendingBills", JSON.stringify(arr));
}

/* Sort descending by timestamp (newest first) */
function sortByNewest(arr) {
  return [...arr].sort((a, b) => b.timestamp - a.timestamp);
}

/* ══════════════════════════════════════════
   DASHBOARD
══════════════════════════════════════════ */
function updateDashboard() {
  const paid = getPaidBills();
  const pending = getPendingBills();

  const totalRevenue = paid.reduce((s, b) => s + b.grandTotal, 0);
  const todayStr = new Date().toLocaleDateString("en-IN");
  const todaySales = paid
    .filter(b => new Date(b.timestamp).toLocaleDateString("en-IN") === todayStr)
    .reduce((s, b) => s + b.grandTotal, 0);

  setEl("statRevenue", `₹${totalRevenue.toFixed(2)}`);
  setEl("statPaid", paid.length);
  setEl("statPending", pending.length);
  setEl("statToday", `₹${todaySales.toFixed(2)}`);

  // Recent transactions (latest 6 across both)
  const all = [
    ...paid.map(b => ({ ...b, status: "paid" })),
    ...pending.map(b => ({ ...b, status: "pending" }))
  ];
  all.sort((a, b) => b.timestamp - a.timestamp);
  const recent = all.slice(0, 6);

  const container = document.getElementById("recentTransactions");
  if (!container) return;

  if (recent.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
          <polyline points="14,2 14,8 20,8"/>
        </svg>
        <p>No transactions yet. Create your first bill!</p>
      </div>`;
    return;
  }

  container.innerHTML = recent.map(b => `
    <div class="recent-item">
      <div>
        <div class="recent-name">${escapeHtml(b.customerName)}</div>
        <div class="recent-sub">${b.invoiceNum} · ${formatDateShort(b.timestamp)}</div>
      </div>
      <span class="status-chip ${b.status === 'paid' ? 'chip-paid' : 'chip-pending'}">
        ${b.status}
      </span>
      <div class="recent-amt">₹${b.grandTotal.toFixed(2)}</div>
    </div>
  `).join("");
}

/* ══════════════════════════════════════════
   PAID BILLS
══════════════════════════════════════════ */
function renderPaidBills(bills = getPaidBills()) {

  const query = (document.getElementById("paidSearch")?.value || "").toLowerCase();
  bills = sortByNewest(bills);

  if (query) {
    bills = bills.filter(b =>
      (b.customerName || "").toLowerCase().includes(query) ||
      (b.invoiceNum || "").toLowerCase().includes(query) ||
      (b.mobile || "").toLowerCase().includes(query) ||
      (b.date || "").toLowerCase().includes(query)
    );
  }

  const revenue = bills.reduce((s, b) => s + b.grandTotal, 0);
  setEl("paidRevenue", `₹${revenue.toFixed(2)}`);

  const container = document.getElementById("paidBillsList");
  if (!container) return;

  if (bills.length === 0) {
    container.innerHTML = emptyState("No paid bills found.");
    return;
  }

  container.innerHTML = bills.map(b => `
    <div class="bill-card">
      <div class="bill-status-dot status-paid"></div>
      <div class="bill-main">
        <div class="bill-customer">${escapeHtml(b.customerName)}</div>
        <div class="bill-meta">
          <span class="bill-inv">${b.invoiceNum}</span>
          <span class="bill-date">${b.date}</span>
          ${b.mobile ? `<span class="bill-date">📞 ${b.mobile}</span>` : ""}
        </div>
      </div>
      <div class="bill-amount">₹${b.grandTotal.toFixed(2)}</div>
      <div class="bill-actions">
        <button class="btn btn-ghost btn-xs" onclick="viewBillDetail('${b.invoiceNum}', 'paid')">View</button>
        <button class="btn btn-outline btn-xs" onclick="openInvoiceFromRecord('${b.invoiceNum}', 'paid')">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="6,9 6,2 18,2 18,9"/>
            <path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/>
            <rect x="6" y="14" width="12" height="8"/>
          </svg>
          Print
        </button>
        <button class="btn btn-xs" style="background:var(--danger-light);color:var(--danger);border-color:var(--danger-light)" onclick="confirmDeleteBill('${b.invoiceNum}', 'paid')">Delete</button>
      </div>
    </div>
  `).join("");
}

/* ══════════════════════════════════════════
   PENDING BILLS
══════════════════════════════════════════ */
function renderPendingBills() {
  const query = (document.getElementById("pendingSearch")?.value || "").toLowerCase();
  let bills = sortByNewest(getPendingBills());

  if (query) {
    bills = bills.filter(b => b.customerName.toLowerCase().includes(query));
  }

  const totalPending = bills.reduce((s, b) => s + b.grandTotal, 0);
  setEl("pendingAmount", `₹${totalPending.toFixed(2)}`);

  const container = document.getElementById("pendingBillsList");
  if (!container) return;

  if (bills.length === 0) {
    container.innerHTML = emptyState("No pending bills. You're all caught up! 🎉");
    return;
  }

  container.innerHTML = bills.map(b => `
    <div class="bill-card">
      <div class="bill-status-dot status-pending"></div>
      <div class="bill-main">
        <div class="bill-customer">${escapeHtml(b.customerName)}</div>
        <div class="bill-meta">
          <span class="bill-inv">${b.invoiceNum}</span>
          <span class="bill-date">${b.date}</span>
          ${b.mobile ? `<span class="bill-date">📞 ${b.mobile}</span>` : ""}
        </div>
      </div>
      <div class="bill-amount" style="color:var(--warning)">₹${b.grandTotal.toFixed(2)}</div>
      <div class="bill-actions">
        <button class="btn btn-ghost btn-xs" onclick="viewBillDetail('${b.invoiceNum}', 'pending')">View</button>
        <button class="btn btn-success btn-xs" onclick="markAsPaid('${b.invoiceNum}')">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20,6 9,17 4,12"/></svg>
          Mark Paid
        </button>
        <button class="btn btn-xs" style="background:var(--danger-light);color:var(--danger);border-color:var(--danger-light)" onclick="confirmDeleteBill('${b.invoiceNum}', 'pending')">Delete</button>
      </div>
    </div>
  `).join("");
}

/* ══════════════════════════════════════════
   MARK AS PAID
══════════════════════════════════════════ */
async function markAsPaid(invoiceNum) {
  const pendingBills = getPendingBills();
  const index = pendingBills.findIndex(b => b.invoiceNum === invoiceNum);

  if (index === -1) { showToast("Bill not found.", "error"); return; }

  const bill = { ...pendingBills[index], status: "paid", paidAt: Date.now() };
  await markBillPaidInFirestore(invoiceNum);

  // Move to paid
  const paidBills = getPaidBills();
  paidBills.push(bill);
  savePaidBills(paidBills);

  // Remove from pending
  pendingBills.splice(index, 1);
  savePendingBills(pendingBills);

  showToast(`${invoiceNum} marked as Paid ✓`, "success");

  renderPendingBills();
  updateDashboard();
  updateBadges();

  // Show invoice
  openInvoiceModal(bill);
}

/* ══════════════════════════════════════════
   DELETE BILL
══════════════════════════════════════════ */
function confirmDeleteBill(invoiceNum, source) {
  showConfirm(
    `Delete bill ${invoiceNum}?`,
    async () => {

      await deleteBillFromFirestore(invoiceNum);

      if (source === "paid") {
        const bills = getPaidBills().filter(
          b => b.invoiceNum !== invoiceNum
        );
        savePaidBills(bills);
        renderPaidBills();   // ADD THIS
      } else {
        const bills = getPendingBills().filter(
          b => b.invoiceNum !== invoiceNum
        );
        savePendingBills(bills);
        renderPendingBills(); // ADD THIS
      }

      updateDashboard();
      updateBadges();

      showToast("Bill deleted successfully", "success");
    }
  );
}

/* ══════════════════════════════════════════
   INVOICE MODAL
══════════════════════════════════════════ */
function openInvoiceModal(bill) {
  const content = document.getElementById("invoiceContent");
  if (!content) return;
  content.innerHTML = buildInvoiceHTML(bill);
  document.getElementById("invoiceModal").classList.add("open");
  document.body.style.overflow = "hidden";
}

function openInvoiceFromRecord(invoiceNum, source) {
  const bills = source === "paid" ? getPaidBills() : getPendingBills();
  const bill = bills.find(b => b.invoiceNum === invoiceNum);
  if (!bill) { showToast("Bill not found.", "error"); return; }
  openInvoiceModal(bill);
}

function closeModal() {
  document.getElementById("invoiceModal").classList.remove("open");
  document.body.style.overflow = "";
}

function printInvoice() {
  window.print();
}

/* ══════════════════════════════════════════
   INVOICE HTML BUILDER
══════════════════════════════════════════ */
function buildInvoiceHTML(bill) {
  const statusColor = bill.status === "paid" ? "#22a065" : "#d97706";
  const statusBg = bill.status === "paid" ? "#d4f0e4" : "#fef3c7";
  const statusLabel = bill.status === "paid" ? "✓ PAID" : "⏳ PENDING";

  const itemsRows = bill.items.map((item, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${escapeHtml(item.name)}</td>
      <td style="text-align:center">${item.qty}</td>
      <td style="text-align:right">₹${item.price.toFixed(2)}</td>
      <td>₹${item.total.toFixed(2)}</td>
    </tr>
  `).join("");

  return `
    <div class="invoice-header">
      <div class="invoice-shop">
        <h2>${escapeHtml(SHOP_CONFIG.name)}</h2>
        <p>${escapeHtml(SHOP_CONFIG.address)}</p>
        <p>📞 ${SHOP_CONFIG.phone}${SHOP_CONFIG.email ? `  ·  ✉ ${SHOP_CONFIG.email}` : ""}</p>
        ${SHOP_CONFIG.gstin ? `<p style="margin-top:6px;font-size:12px;color:#9c9690">GSTIN: ${SHOP_CONFIG.gstin}</p>` : ""}
      </div>
      <div class="invoice-meta">
        <div class="inv-number">${bill.invoiceNum}</div>
        <p style="margin-top:6px">${bill.date}</p>
        <div style="margin-top:10px">
          <span class="invoice-status-chip" style="background:${statusBg};color:${statusColor};border:1.5px solid ${statusColor}">${statusLabel}</span>
        </div>
      </div>
    </div>

    <div class="invoice-customer-block">
      <div>
        <div class="block-label">Bill To</div>
        <div class="block-val">${escapeHtml(bill.customerName)}</div>
        ${bill.mobile ? `<div class="block-sub">📞 ${bill.mobile}</div>` : ""}
      </div>
      <div style="text-align:right">
        <div class="block-label">Invoice</div>
        <div class="block-val" style="font-size:14px;font-family:'DM Mono',monospace">${bill.invoiceNum}</div>
        <div class="block-sub">${bill.items.length} item${bill.items.length !== 1 ? "s" : ""}</div>
      </div>
    </div>

    <table class="invoice-items-table">
      <thead>
        <tr>
          <th style="width:36px">#</th>
          <th>Description</th>
          <th style="text-align:center;width:60px">Qty</th>
          <th style="text-align:right;width:100px">Rate</th>
          <th style="text-align:right;width:110px">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${itemsRows}
      </tbody>
    </table>

    <div class="invoice-totals">
      <div class="tot-row">
        <span>Subtotal</span>
        <span>₹${bill.subtotal.toFixed(2)}</span>
      </div>
      <div class="tot-row tot-grand">
        <span>Grand Total</span>
        <span>₹${bill.grandTotal.toFixed(2)}</span>
      </div>
    </div>

    <div class="invoice-footer">
      <div class="thank-you">${SHOP_CONFIG.thankYouMsg}</div>
      <p>${SHOP_CONFIG.tagline}</p>
      <p style="margin-top:12px;font-size:11px;color:#ccc7be">Generated by BillMaster Pro · ${new Date().toLocaleString("en-IN")}</p>
    </div>
  `;
}

/* ══════════════════════════════════════════
   BILL DETAIL MODAL
══════════════════════════════════════════ */
function viewBillDetail(invoiceNum, source) {
  const bills = source === "paid" ? getPaidBills() : getPendingBills();
  const bill = bills.find(b => b.invoiceNum === invoiceNum);
  if (!bill) { showToast("Bill not found.", "error"); return; }

  const statusLabel = bill.status === "paid" ? "Paid" : "Pending";
  const statusCls = bill.status === "paid" ? "chip-paid" : "chip-pending";

  const itemsRows = bill.items.map(item => `
    <tr>
      <td>${escapeHtml(item.name)}</td>
      <td style="text-align:center">${item.qty}</td>
      <td style="text-align:right">₹${item.price.toFixed(2)}</td>
      <td style="text-align:right">₹${item.total.toFixed(2)}</td>
    </tr>
  `).join("");

  const content = document.getElementById("detailContent");
  const title = document.getElementById("detailModalTitle");
  if (!content || !title) return;

  title.textContent = `Bill — ${bill.invoiceNum}`;

  content.innerHTML = `
    <div class="detail-row">
      <span class="detail-label">Invoice No.</span>
      <span class="detail-val" style="font-family:var(--font-mono)">${bill.invoiceNum}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Customer</span>
      <span class="detail-val">${escapeHtml(bill.customerName)}</span>
    </div>
    ${bill.mobile ? `
    <div class="detail-row">
      <span class="detail-label">Mobile</span>
      <span class="detail-val">${bill.mobile}</span>
    </div>` : ""}
    <div class="detail-row">
      <span class="detail-label">Date & Time</span>
      <span class="detail-val">${bill.date}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Status</span>
      <span class="status-chip ${statusCls}">${statusLabel}</span>
    </div>
    <div style="border-top:1px solid var(--border);padding-top:16px;margin-top:4px">
      <div class="detail-label" style="margin-bottom:10px">Items</div>
      <table class="detail-items-table">
        <thead>
          <tr>
            <th>Item</th>
            <th style="text-align:center">Qty</th>
            <th style="text-align:right">Price</th>
            <th style="text-align:right">Total</th>
          </tr>
        </thead>
        <tbody>${itemsRows}</tbody>
      </table>
    </div>
    <div class="detail-total-row">
      <span>Grand Total</span>
      <span>₹${bill.grandTotal.toFixed(2)}</span>
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;padding-top:4px">
      <button class="btn btn-outline" onclick="openInvoiceFromRecord('${bill.invoiceNum}','${source}'); closeDetailModal()">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="6,9 6,2 18,2 18,9"/>
          <path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/>
          <rect x="6" y="14" width="12" height="8"/>
        </svg>
        Print Invoice
      </button>
      ${source === "pending" ? `
      <button class="btn btn-success" onclick="markAsPaid('${bill.invoiceNum}'); closeDetailModal()">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20,6 9,17 4,12"/></svg>
        Mark as Paid
      </button>` : ""}
    </div>
  `;

  document.getElementById("detailModal").classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeDetailModal() {
  document.getElementById("detailModal").classList.remove("open");
  document.body.style.overflow = "";
}

/* ══════════════════════════════════════════
   CONFIRM DIALOG
══════════════════════════════════════════ */
let _confirmCallback = null;

function showConfirm(message, onYes) {
  _confirmCallback = onYes;
  setEl("confirmMsg", message);
  document.getElementById("confirmYesBtn").onclick = async () => {
    const callback = _confirmCallback;

    closeConfirm();

    if (callback) {
      await callback();
    }
  };
  document.getElementById("confirmModal").classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeConfirm() {
  document.getElementById("confirmModal").classList.remove("open");
  document.body.style.overflow = "";
  _confirmCallback = null;
}

/* ══════════════════════════════════════════
   TOAST NOTIFICATIONS
══════════════════════════════════════════ */
let _toastTimer = null;

function showToast(message, type = "info") {
  const toast = document.getElementById("toast");
  if (!toast) return;

  if (_toastTimer) clearTimeout(_toastTimer);

  toast.textContent = message;
  toast.className = `toast ${type} show`;

  _toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 3200);
}

/* ══════════════════════════════════════════
   NAV BADGES
══════════════════════════════════════════ */
function updateBadges() {
  const paidCount = getPaidBills().length;
  const pendingCount = getPendingBills().length;

  document.querySelectorAll(".paid-count").forEach(el => {
    el.textContent = paidCount;
    el.style.display = paidCount > 0 ? "flex" : "none";
  });

  document.querySelectorAll(".pending-count").forEach(el => {
    el.textContent = pendingCount;
    el.style.display = pendingCount > 0 ? "flex" : "none";
  });
}

/* ══════════════════════════════════════════
   UTILITY HELPERS
══════════════════════════════════════════ */

/** Set inner text of an element by ID */
function setEl(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

/** Escape HTML to prevent XSS */
function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Format a Date object to "DD/MM/YYYY, HH:MM:SS" */
function formatDateTime(date) {
  const pad = n => String(n).padStart(2, "0");
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}, ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/** Short date from timestamp */
function formatDateShort(ts) {
  const d = new Date(ts);
  const pad = n => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** Generic empty state HTML */
function emptyState(msg) {
  return `
    <div class="empty-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
        <polyline points="14,2 14,8 20,8"/>
      </svg>
      <p>${msg}</p>
    </div>`;
}

/* ══════════════════════════════════════════
   CLOSE MODALS ON OVERLAY CLICK
══════════════════════════════════════════ */
document.getElementById("invoiceModal").addEventListener("click", function (e) {
  if (e.target === this) closeModal();
});

document.getElementById("detailModal").addEventListener("click", function (e) {
  if (e.target === this) closeDetailModal();
});

document.getElementById("confirmModal").addEventListener("click", function (e) {
  if (e.target === this) closeConfirm();
});

/* ══════════════════════════════════════════
   KEYBOARD SHORTCUTS
══════════════════════════════════════════ */
document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    closeModal();
    closeDetailModal();
    closeConfirm();
  }
  // Ctrl/Cmd + N = New Bill
  if ((e.ctrlKey || e.metaKey) && e.key === "n") {
    e.preventDefault();
    showSection("billing");
  }
});

window.showSection = showSection;
window.saveBill = saveBill;
window.addItem = addItem;
window.removeItem = removeItem;
window.updateItem = updateItem;
window.clearBillingForm = clearBillingForm;
window.toggleDarkMode = toggleDarkMode;
window.toggleSidebar = toggleSidebar;
window.markAsPaid = markAsPaid;
window.viewBillDetail = viewBillDetail;
window.openInvoiceFromRecord = openInvoiceFromRecord;
window.confirmDeleteBill = confirmDeleteBill;
window.closeModal = closeModal;
window.closeDetailModal = closeDetailModal;
window.closeConfirm = closeConfirm;
window.printInvoice = printInvoice;
window.confirmDeleteBill = confirmDeleteBill;
window.showConfirm = showConfirm;
window.closeConfirm = closeConfirm;
window.renderPaidBills = renderPaidBills;
window.renderPendingBills = renderPendingBills;
window.logout = logout;
