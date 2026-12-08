/* ==========================================================================
   invoice.js — khusus halaman Invoice (invoice.html?id=VM-2026-0001)
   Membutuhkan main.js (findBookingById, canViewBooking, getInvoiceNumber,
   getPaymentStatus, getCurrentUser, formatRupiah, dll.)

   Invoice TIDAK punya data sendiri: semuanya dibaca dari booking dengan ID yang
   sama, jadi isi invoice selalu cocok dengan bookingnya. Akses diperiksa dengan
   aturan yang sama seperti Garage (admin: semua, pelanggan: miliknya, tamu: booking tamu).
   ========================================================================== */

// Mengisi teks satu elemen (textContent otomatis aman dari HTML)
function setInvoiceText(elementId, text) {
  document.getElementById(elementId).textContent = text;
}

function fillInvoice(booking) {
  const payment = getPaymentStatus(booking);
  const price = formatRupiah(Number(booking.servicePrice) || 0);

  setInvoiceText("inv-number", getInvoiceNumber(booking));
  setInvoiceText("inv-booking-id", booking.id);
  setInvoiceText("inv-date", formatDateID(toLocalDateString(booking.createdAt)) || "-");
  setInvoiceText("inv-service-status", booking.status);

  const paymentBadge = document.getElementById("inv-payment");
  paymentBadge.textContent = payment;
  paymentBadge.setAttribute("data-payment", payment);

  // Tanggal pembayaran hanya tampil jika sudah Lunas
  const paidRow = document.getElementById("inv-paid-row");
  paidRow.hidden = !(payment === PAYMENT_PAID && booking.paidAt);
  if (!paidRow.hidden) {
    setInvoiceText("inv-paid-date", formatDateID(toLocalDateString(booking.paidAt)));
  }

  setInvoiceText("inv-customer", booking.customerName);
  setInvoiceText("inv-phone", booking.phone);
  setInvoiceText("inv-vehicle", booking.motorBrand + " " + booking.motorModel + " (" + booking.motorYear + ")");
  setInvoiceText("inv-plate", "Nomor polisi: " + booking.plateNumber);
  setInvoiceText("inv-schedule-date", formatDateID(booking.bookingDate));
  setInvoiceText("inv-schedule-time", "Pukul " + booking.bookingTime);

  setInvoiceText("inv-item-name", booking.serviceName);
  setInvoiceText("inv-item-price", price);
  setInvoiceText("inv-total", price);

  const notesBox = document.getElementById("inv-notes-box");
  notesBox.hidden = String(booking.notes || "").trim() === "";
  setInvoiceText("inv-notes", booking.notes || "");

  // Judul tab = nomor invoice (juga dipakai sebagai nama file saat "Simpan sebagai PDF")
  document.title = getInvoiceNumber(booking) + " | VELTRON MOTORS";
}

function initInvoicePage() {
  const invoiceElement = document.getElementById("invoice");
  if (!invoiceElement) {
    return;   // bukan halaman Invoice
  }

  const user = getCurrentUser();
  const bookingId = new URLSearchParams(window.location.search).get("id") || "";
  const booking = findBookingById(bookingId);

  // Admin kembali ke Dashboard, yang lain ke Garage
  document.getElementById("invoice-back").href = user !== null && user.role === "admin" ? "admin.html" : "garage.html";

  // Tidak ada / bukan milik akun ini -> pesan yang sama (tidak membocorkan apakah ID itu ada)
  if (booking === null || !canViewBooking(booking, user)) {
    document.getElementById("invoice-error").hidden = false;
    return;
  }

  fillInvoice(booking);
  invoiceElement.hidden = false;

  const printButton = document.getElementById("print-invoice");
  printButton.hidden = false;
  printButton.addEventListener("click", function () {
    window.print();   // dialog cetak browser (bisa juga "Simpan sebagai PDF")
  });
}

document.addEventListener("DOMContentLoaded", initInvoicePage);
