/* ==========================================================================
   admin.js — khusus halaman Dashboard Admin
   Membutuhkan main.js (getBookings, saveBookings, getUsers, getCurrentUser,
   ALL_STATUSES, loadServices, saveServices, dll.) dan Bootstrap JS (tab + modal).

   Isi file ini:
   1. Pemeriksaan akses (hanya admin)
   2. Ringkasan booking
   3. Daftar booking + ubah status
   4. Kelola layanan & harga
   5. Inisialisasi

   PENTING: pemeriksaan akses di sisi browser hanyalah simulasi. Tanpa server,
   halaman ini tidak bisa benar-benar dilindungi.
   ========================================================================== */

const adminContent = document.getElementById("admin-content");
const bookingBody = document.getElementById("admin-booking-body");
const searchField = document.getElementById("admin-search");
const statusFilter = document.getElementById("admin-status-filter");


/* ==========================================================================
   1. PEMERIKSAAN AKSES
   ========================================================================== */

// Mengembalikan true hanya jika yang login adalah admin.
// Selain itu, pengguna dialihkan dan halaman ini tidak pernah ditampilkan.
function checkAdminAccess() {
  const user = getCurrentUser();

  if (user === null) {
    setFlash("Silakan login terlebih dahulu.", "error");
    window.location.replace("login.html");
    return false;
  }
  if (user.role !== "admin") {
    setFlash("Akses ditolak. Dashboard hanya untuk admin.", "error");
    window.location.replace("index.html");
    return false;
  }
  return true;
}


/* ==========================================================================
   2. RINGKASAN BOOKING
   ========================================================================== */

function countByStatus(bookings, statusList) {
  let total = 0;
  for (let i = 0; i < bookings.length; i++) {
    // Status tidak dikenal dianggap tahap pertama (sama seperti halaman Garage)
    const status = ALL_STATUSES.indexOf(bookings[i].status) === -1 ? STATUS_FLOW[0] : bookings[i].status;
    if (statusList.indexOf(status) !== -1) {
      total++;
    }
  }
  return total;
}

function renderStats(bookings) {
  document.getElementById("stat-total").textContent = bookings.length;
  document.getElementById("stat-waiting").textContent = countByStatus(bookings, [STATUS_FLOW[0]]);
  document.getElementById("stat-active").textContent = countByStatus(bookings, [STATUS_FLOW[1], STATUS_FLOW[2], STATUS_FLOW[3]]);
  document.getElementById("stat-completed").textContent = countByStatus(bookings, [STATUS_FLOW[4]]);
  document.getElementById("stat-cancelled").textContent = countByStatus(bookings, [STATUS_CANCELLED]);
}


/* ==========================================================================
   3. DAFTAR BOOKING + UBAH STATUS
   ========================================================================== */

// Teks aman untuk innerHTML ("-" jika kosong)
function cellText(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return "-";
  }
  return escapeHtml(value);
}

// Email akun pemilik booking, atau "Tamu" jika booking dibuat tanpa login
function getOwnerLabel(booking, users) {
  if (!booking.userId) {
    return "Tamu (tanpa akun)";
  }
  for (let i = 0; i < users.length; i++) {
    if (users[i].id === booking.userId) {
      return users[i].email;
    }
  }
  return "Akun tidak ditemukan";
}

// <select> status untuk satu booking
function buildStatusSelect(booking) {
  const current = ALL_STATUSES.indexOf(booking.status) === -1 ? STATUS_FLOW[0] : booking.status;
  let options = "";
  for (let i = 0; i < ALL_STATUSES.length; i++) {
    const selected = ALL_STATUSES[i] === current ? " selected" : "";
    options += '<option value="' + escapeHtml(ALL_STATUSES[i]) + '"' + selected + ">" +
               escapeHtml(ALL_STATUSES[i]) + "</option>";
  }
  return '<select class="form-select form-select-sm status-select" data-id="' + escapeHtml(booking.id) + '" ' +
         'aria-label="Ubah status ' + escapeHtml(booking.id) + '">' + options + "</select>";
}

// Satu baris tabel. data-label dipakai CSS untuk tampilan kartu di HP.
function buildBookingRow(booking, users) {
  return '<tr data-id="' + escapeHtml(booking.id) + '">' +
    '<td data-label="ID"><div class="cell"><span class="cell-main booking-id">' + cellText(booking.id) + "</span></div></td>" +
    '<td data-label="Pelanggan"><div class="cell">' +
      '<span class="cell-main">' + cellText(booking.customerName) + "</span>" +
      '<span class="cell-sub">' + cellText(booking.phone) + "</span>" +
      '<span class="cell-sub">' + escapeHtml(getOwnerLabel(booking, users)) + "</span>" +
    "</div></td>" +
    '<td data-label="Kendaraan"><div class="cell">' +
      '<span class="cell-main">' + cellText(booking.motorBrand + " " + booking.motorModel) + "</span>" +
      '<span class="cell-sub">' + cellText(booking.motorYear) + " &middot; " + cellText(booking.plateNumber) + "</span>" +
    "</div></td>" +
    '<td data-label="Layanan"><div class="cell">' +
      '<span class="cell-main">' + cellText(booking.serviceName) + "</span>" +
      '<span class="cell-sub">' + formatRupiah(Number(booking.servicePrice) || 0) + "</span>" +
    "</div></td>" +
    '<td data-label="Jadwal"><div class="cell">' +
      '<span class="cell-main">' + cellText(formatDateID(booking.bookingDate)) + "</span>" +
      '<span class="cell-sub">' + cellText(booking.bookingTime) + "</span>" +
    "</div></td>" +
    '<td data-label="Status"><div class="cell">' + buildStatusSelect(booking) + "</div></td>" +
  "</tr>";
}

function normalizeText(text) {
  return String(text).toLowerCase().replace(/\s+/g, "");
}

// Menyaring booking berdasarkan kata kunci dan status
function filterAdminBookings(bookings, users, keyword, status) {
  const search = normalizeText(keyword);
  const results = [];

  for (let i = 0; i < bookings.length; i++) {
    const b = bookings[i];
    const currentStatus = ALL_STATUSES.indexOf(b.status) === -1 ? STATUS_FLOW[0] : b.status;

    if (status !== "" && currentStatus !== status) {
      continue;
    }
    if (search !== "") {
      const searchable = normalizeText(
        [b.id, b.customerName, b.plateNumber, b.motorBrand, b.motorModel, getOwnerLabel(b, users)].join("|")
      );
      if (searchable.indexOf(search) === -1) {
        continue;
      }
    }
    results.push(b);
  }
  return results;
}

// Menggambar ulang ringkasan + tabel (terbaru di atas)
function renderAdminBookings() {
  const bookings = getBookings();
  const users = getUsers();
  const results = filterAdminBookings(bookings, users, searchField.value, statusFilter.value);

  renderStats(bookings);

  let html = "";
  for (let i = results.length - 1; i >= 0; i--) {
    html += buildBookingRow(results[i], users);
  }
  bookingBody.innerHTML = html;

  const table = document.getElementById("admin-booking-table");
  const empty = document.getElementById("admin-empty");
  const count = document.getElementById("admin-count");
  const emptyTitle = empty.querySelector("h3");
  const emptyText = empty.querySelector("p");

  table.hidden = results.length === 0;
  empty.hidden = results.length !== 0;

  if (bookings.length === 0) {
    emptyTitle.textContent = "Belum ada booking";
    emptyText.textContent = "Booking pelanggan akan muncul di sini.";
    count.textContent = "";
  } else if (results.length === 0) {
    emptyTitle.textContent = "Tidak ada hasil";
    emptyText.textContent = "Tidak ada booking yang cocok dengan pencarian atau filter.";
    count.textContent = "0 dari " + bookings.length + " booking ditemukan";
  } else {
    count.textContent = results.length === bookings.length
      ? bookings.length + " booking"
      : results.length + " dari " + bookings.length + " booking ditemukan";
  }
}

// Admin memilih status baru -> simpan ke LocalStorage
function changeBookingStatus(bookingId, newStatus) {
  if (ALL_STATUSES.indexOf(newStatus) === -1) {
    return;
  }

  const bookings = getBookings();
  for (let i = 0; i < bookings.length; i++) {
    if (bookings[i].id === bookingId) {
      bookings[i].status = newStatus;

      if (!saveBookings(bookings)) {
        showNotification("Status gagal disimpan. Penyimpanan browser tidak tersedia.", "error");
      } else {
        showNotification("Status " + bookingId + " diubah menjadi " + newStatus + ".", "success");
      }
      renderAdminBookings();
      renderAdminInvoices();   // status Cancelled mengubah pembayaran menjadi Dibatalkan
      return;
    }
  }
}


/* ==========================================================================
   3b. INVOICE (dibuat dari booking) & ULASAN
   ========================================================================== */
const invoiceBody = document.getElementById("admin-invoice-body");
const invoiceSearch = document.getElementById("invoice-search");
const invoicePaymentFilter = document.getElementById("invoice-payment-filter");

function buildInvoiceRow(booking) {
  const payment = getPaymentStatus(booking);
  let paymentCell = "";

  if (payment === PAYMENT_CANCELLED) {
    paymentCell = '<span class="payment-badge" data-payment="' + PAYMENT_CANCELLED + '">' + PAYMENT_CANCELLED + "</span>";
  } else {
    const options = [PAYMENT_UNPAID, PAYMENT_PAID];
    let optionsHtml = "";
    for (let i = 0; i < options.length; i++) {
      optionsHtml += '<option value="' + options[i] + '"' + (options[i] === payment ? " selected" : "") + ">" +
                     options[i] + "</option>";
    }
    paymentCell = '<select class="form-select form-select-sm payment-select" data-id="' + escapeHtml(booking.id) + '" ' +
                  'aria-label="Status pembayaran ' + escapeHtml(getInvoiceNumber(booking)) + '">' + optionsHtml + "</select>";
  }

  return '<tr data-id="' + escapeHtml(booking.id) + '">' +
    '<td data-label="Invoice"><div class="cell">' +
      '<span class="cell-main booking-id">' + escapeHtml(getInvoiceNumber(booking)) + "</span>" +
      '<span class="cell-sub">Booking ' + escapeHtml(booking.id) + "</span></div></td>" +
    '<td data-label="Pelanggan"><div class="cell"><span class="cell-main">' + cellText(booking.customerName) + "</span>" +
      '<span class="cell-sub">' + cellText(booking.motorBrand + " " + booking.motorModel) + "</span></div></td>" +
    '<td data-label="Layanan"><div class="cell"><span class="cell-main">' + cellText(booking.serviceName) + "</span></div></td>" +
    '<td data-label="Total"><div class="cell"><span class="cell-main">' + formatRupiah(Number(booking.servicePrice) || 0) + "</span></div></td>" +
    '<td data-label="Pembayaran"><div class="cell">' + paymentCell + "</div></td>" +
    '<td data-label="Aksi"><div class="cell"><a class="btn btn-outline btn-compact" href="invoice.html?id=' +
      encodeURIComponent(booking.id) + '">Lihat / Cetak</a></div></td>' +
  "</tr>";
}

function renderAdminInvoices() {
  const bookings = getBookings();
  const search = normalizeText(invoiceSearch.value);
  const paymentFilter = invoicePaymentFilter.value;
  const results = [];

  for (let i = 0; i < bookings.length; i++) {
    const b = bookings[i];
    if (paymentFilter !== "" && getPaymentStatus(b) !== paymentFilter) {
      continue;
    }
    if (search !== "" &&
        normalizeText([getInvoiceNumber(b), b.id, b.customerName].join("|")).indexOf(search) === -1) {
      continue;
    }
    results.push(b);
  }

  let html = "";
  for (let i = results.length - 1; i >= 0; i--) {
    html += buildInvoiceRow(results[i]);
  }
  invoiceBody.innerHTML = html;

  document.getElementById("admin-invoice-table").hidden = results.length === 0;
  const empty = document.getElementById("invoice-empty");
  empty.hidden = results.length !== 0;
  empty.querySelector("h3").textContent = bookings.length === 0 ? "Belum ada invoice" : "Tidak ada hasil";
  empty.querySelector("p").textContent = bookings.length === 0
    ? "Invoice muncul otomatis setiap ada booking."
    : "Tidak ada invoice yang cocok dengan pencarian atau filter.";

  document.getElementById("invoice-count").textContent = bookings.length === 0 ? "" :
    (results.length === bookings.length ? bookings.length + " invoice"
                                        : results.length + " dari " + bookings.length + " invoice ditemukan");
}

// Admin mengubah status pembayaran (catatan manual). Dicek ulang: hanya admin.
function changePaymentStatus(bookingId, newStatus) {
  const user = getCurrentUser();
  if (user === null || user.role !== "admin" || (newStatus !== PAYMENT_UNPAID && newStatus !== PAYMENT_PAID)) {
    return;
  }

  const bookings = getBookings();
  for (let i = 0; i < bookings.length; i++) {
    if (bookings[i].id === bookingId) {
      bookings[i].paymentStatus = newStatus;
      if (newStatus === PAYMENT_PAID) {
        bookings[i].paidAt = new Date().toISOString();
      } else {
        delete bookings[i].paidAt;
      }

      if (saveBookings(bookings)) {
        showNotification("Pembayaran " + getInvoiceNumber(bookings[i]) + " diubah menjadi " + newStatus + ".", "success");
      } else {
        showNotification("Status pembayaran gagal disimpan. Penyimpanan browser tidak tersedia.", "error");
      }
      renderAdminInvoices();
      return;
    }
  }
}

// Daftar ulasan = booking yang punya review (terbaru di atas) + ringkasan rata-rata
function renderAdminReviews() {
  const bookings = getBookings();
  const reviewed = [];
  for (let i = 0; i < bookings.length; i++) {
    if (bookings[i].review) {
      reviewed.push(bookings[i]);
    }
  }
  reviewed.sort(function (a, b) {
    return String(b.review.createdAt).localeCompare(String(a.review.createdAt));
  });

  let total = 0;
  let html = "";
  for (let i = 0; i < reviewed.length; i++) {
    const b = reviewed[i];
    total += Number(b.review.rating) || 0;
    html += '<tr data-id="' + escapeHtml(b.id) + '">' +
      '<td data-label="Booking"><div class="cell"><span class="cell-main booking-id">' + cellText(b.id) + "</span></div></td>" +
      '<td data-label="Pelanggan"><div class="cell"><span class="cell-main">' + cellText(b.customerName) + "</span></div></td>" +
      '<td data-label="Layanan"><div class="cell"><span class="cell-main">' + cellText(b.serviceName) + "</span></div></td>" +
      '<td data-label="Rating"><div class="cell"><span class="review-stars" aria-label="Rating ' + escapeHtml(b.review.rating) + ' dari 5">' +
        starsText(b.review.rating) + "</span></div></td>" +
      '<td data-label="Komentar"><div class="cell"><span class="cell-wrap">' + cellText(b.review.comment) + "</span></div></td>" +
      '<td data-label="Tanggal"><div class="cell"><span class="cell-main">' +
        cellText(formatDateID(toLocalDateString(b.review.createdAt))) + "</span></div></td>" +
    "</tr>";
  }
  document.getElementById("admin-review-body").innerHTML = html;

  document.getElementById("admin-review-table").hidden = reviewed.length === 0;
  document.getElementById("review-empty").hidden = reviewed.length !== 0;
  document.getElementById("review-summary").textContent = reviewed.length === 0
    ? "Belum ada ulasan."
    : reviewed.length + " ulasan · rata-rata " + (total / reviewed.length).toFixed(1) + " dari 5";
}


/* ==========================================================================
   4. KELOLA LAYANAN & HARGA
   ========================================================================== */
const SERVICE_FIELDS = ["serviceEditName", "serviceEditDescription", "serviceEditPrice"];

function renderAdminServices() {
  const services = loadServices();
  let html = "";

  for (let i = 0; i < services.length; i++) {
    const s = services[i];
    html += '<tr data-id="' + escapeHtml(s.id) + '">' +
      '<td data-label="Layanan"><div class="cell"><span class="cell-main">' + escapeHtml(s.name) + "</span></div></td>" +
      '<td data-label="Deskripsi"><div class="cell"><span class="cell-sub cell-wrap">' + escapeHtml(s.description) + "</span></div></td>" +
      '<td data-label="Harga"><div class="cell"><span class="cell-main">' + formatRupiah(s.price) + "</span></div></td>" +
      '<td data-label="Aksi"><div class="cell"><button type="button" class="btn btn-outline btn-compact btn-edit-service" ' +
        'data-id="' + escapeHtml(s.id) + '">Edit</button></div></td>' +
    "</tr>";
  }
  document.getElementById("admin-service-body").innerHTML = html;
}

function showServiceError(fieldId, message) {
  const field = document.getElementById(fieldId);
  document.getElementById(fieldId + "-error").textContent = message;
  field.classList.toggle("is-invalid", message !== "");
  field.setAttribute("aria-invalid", message !== "" ? "true" : "false");
}

// Memeriksa form edit layanan. Mengembalikan true jika semua valid.
function validateServiceForm() {
  const name = document.getElementById("serviceEditName").value.trim();
  const description = document.getElementById("serviceEditDescription").value.trim();
  const priceText = document.getElementById("serviceEditPrice").value.trim();
  const price = Number(priceText);

  const errors = {
    serviceEditName: name.length < 3 || name.length > 40 ? "Nama layanan 3–40 karakter." : "",
    serviceEditDescription: description.length < 10 || description.length > 150 ? "Deskripsi 10–150 karakter." : "",
    serviceEditPrice: priceText === "" || !Number.isInteger(price) || price < 10000 || price > 100000000
      ? "Harga berupa angka bulat antara Rp 10.000 dan Rp 100.000.000." : ""
  };

  let valid = true;
  let firstInvalid = null;
  for (let i = 0; i < SERVICE_FIELDS.length; i++) {
    const id = SERVICE_FIELDS[i];
    showServiceError(id, errors[id]);
    if (errors[id] !== "") {
      valid = false;
      if (firstInvalid === null) {
        firstInvalid = id;
      }
    }
  }
  if (firstInvalid !== null) {
    document.getElementById(firstInvalid).focus();
  }
  return valid;
}

// Membuka modal berisi data layanan yang dipilih
function openServiceModal(serviceId) {
  const services = loadServices();
  for (let i = 0; i < services.length; i++) {
    if (services[i].id === serviceId) {
      document.getElementById("serviceEditId").value = services[i].id;
      document.getElementById("serviceEditName").value = services[i].name;
      document.getElementById("serviceEditDescription").value = services[i].description;
      document.getElementById("serviceEditPrice").value = services[i].price;
      for (let j = 0; j < SERVICE_FIELDS.length; j++) {
        showServiceError(SERVICE_FIELDS[j], "");
      }
      bootstrap.Modal.getOrCreateInstance(document.getElementById("service-modal")).show();
      return;
    }
  }
}

function handleServiceSubmit(event) {
  event.preventDefault();
  if (!validateServiceForm()) {
    return;
  }

  const serviceId = document.getElementById("serviceEditId").value;
  const services = loadServices();
  for (let i = 0; i < services.length; i++) {
    if (services[i].id === serviceId) {
      services[i].name = document.getElementById("serviceEditName").value.trim();
      services[i].description = document.getElementById("serviceEditDescription").value.trim();
      services[i].price = Number(document.getElementById("serviceEditPrice").value);
    }
  }

  const saved = saveServices(services);
  bootstrap.Modal.getOrCreateInstance(document.getElementById("service-modal")).hide();
  renderAdminServices();
  showNotification(saved ? "Layanan berhasil diperbarui." : "Layanan gagal disimpan. Penyimpanan browser tidak tersedia.",
                   saved ? "success" : "error");
}

function handleResetServices() {
  if (!window.confirm("Kembalikan semua nama, deskripsi, dan harga layanan ke data bawaan?")) {
    return;
  }
  resetServices();
  renderAdminServices();
  showNotification("Layanan dikembalikan ke data bawaan.", "success");
}


/* ==========================================================================
   5. INISIALISASI
   ========================================================================== */
function initAdminPage() {
  if (!adminContent) {
    return;   // bukan halaman Admin
  }
  if (!checkAdminAccess()) {
    return;   // dialihkan; konten tetap tersembunyi
  }

  adminContent.hidden = false;
  document.getElementById("admin-checking").hidden = true;

  if (typeof bootstrap === "undefined") {
    showNotification("Bootstrap gagal dimuat (periksa koneksi internet). Tab dan form edit layanan tidak akan berfungsi.", "error");
  }

  // Pilihan filter status diisi dari array (looping)
  for (let i = 0; i < ALL_STATUSES.length; i++) {
    const option = document.createElement("option");
    option.value = ALL_STATUSES[i];
    option.textContent = ALL_STATUSES[i];
    statusFilter.appendChild(option);
  }

  renderAdminBookings();
  renderAdminInvoices();
  renderAdminReviews();
  renderAdminServices();

  searchField.addEventListener("input", renderAdminBookings);
  statusFilter.addEventListener("change", renderAdminBookings);
  invoiceSearch.addEventListener("input", renderAdminInvoices);
  invoicePaymentFilter.addEventListener("change", renderAdminInvoices);
  invoiceBody.addEventListener("change", function (event) {
    const select = event.target.closest(".payment-select");
    if (select) {
      changePaymentStatus(select.getAttribute("data-id"), select.value);
    }
  });

  // Event delegation: baris dibuat ulang oleh JS, jadi listener dipasang pada <tbody>
  bookingBody.addEventListener("change", function (event) {
    const select = event.target.closest(".status-select");
    if (select) {
      changeBookingStatus(select.getAttribute("data-id"), select.value);
    }
  });

  document.getElementById("admin-service-body").addEventListener("click", function (event) {
    const button = event.target.closest(".btn-edit-service");
    if (button && typeof bootstrap !== "undefined") {
      openServiceModal(button.getAttribute("data-id"));
    }
  });

  document.getElementById("service-form").addEventListener("submit", handleServiceSubmit);
  document.getElementById("reset-services").addEventListener("click", handleResetServices);
}

document.addEventListener("DOMContentLoaded", initAdminPage);
