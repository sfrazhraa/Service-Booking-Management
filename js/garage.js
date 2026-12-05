/* ==========================================================================
   garage.js — khusus halaman Garage
   Membutuhkan main.js (STATUS_FLOW, getBookings, saveBookings, dll.)
   dan jQuery (dimuat di garage.html sebelum file ini).

   Pembagian peran:
   - JavaScript biasa : membuat daftar, pencarian, tombol simulasi status
   - jQuery           : buka/tutup detail booking dengan slideToggle()

   Isi file ini:
   1. Elemen & pembuat tampilan (HTML satu booking)
   2. Menampilkan daftar, pencarian, empty state
   3. Simulasi status servis
   4. Buka/tutup detail dengan jQuery
   5. Inisialisasi
   ========================================================================== */


/* ==========================================================================
   1. ELEMEN & PEMBUAT TAMPILAN
   ========================================================================== */
const bookingListElement = document.getElementById("booking-list");
const emptyStateElement = document.getElementById("empty-state");
const searchInputElement = document.getElementById("search-input");
const bookingCountElement = document.getElementById("booking-count");

// Teks bawaan empty state (sama dengan yang ada di garage.html)
const EMPTY_TITLE_DEFAULT = "Belum ada booking";
const EMPTY_TEXT_DEFAULT = "Booking yang Anda buat akan muncul di sini.";

// Cadangan: jika jQuery gagal dimuat (misalnya tanpa internet), detail dibuat terbuka semua
const jqueryAvailable = typeof window.jQuery !== "undefined";

// Mengubah nilai apa pun menjadi teks aman untuk innerHTML ("-" jika kosong)
function safeText(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return "-";
  }
  return escapeHtml(value);
}

// Membuat <li> timeline: tahap sebelum dan sampai status sekarang = "done",
// tahap status sekarang juga diberi "current"
function buildTimeline(status) {
  let currentIndex = STATUS_FLOW.indexOf(status);
  if (currentIndex === -1) {
    currentIndex = 0;   // status tidak dikenal -> anggap tahap pertama
  }

  let html = "";
  for (let i = 0; i < STATUS_FLOW.length; i++) {
    let className = "";
    if (i < currentIndex) {
      className = "done";
    } else if (i === currentIndex) {
      className = "done current";
    }
    html += '<li class="' + className + '">' + STATUS_FLOW[i] + "</li>";
  }
  return html;
}

// Membuat HTML satu booking (strukturnya sama dengan komentar di garage.html)
function buildBookingItem(booking) {
  const currentIndex = STATUS_FLOW.indexOf(booking.status);
  const isCompleted = currentIndex === STATUS_FLOW.length - 1;
  const statusLabel = currentIndex === -1 ? STATUS_FLOW[0] : booking.status;

  const motorText = safeText(booking.motorBrand + " " + booking.motorModel) +
                    " · " + safeText(booking.plateNumber);
  const detailStyle = jqueryAvailable ? "" : ' style="display:block"';
  const buttonText = isCompleted ? "Servis Selesai" : "Simulasi: Lanjut Status";
  const buttonDisabled = isCompleted ? " disabled" : "";

  return '<article class="booking-item" data-id="' + escapeHtml(booking.id) + '">' +
    '<button type="button" class="booking-summary" aria-expanded="false">' +
      '<span class="booking-id">' + safeText(booking.id) + "</span>" +
      '<span class="booking-motor">' + motorText + "</span>" +
      '<span class="booking-service">' + safeText(booking.serviceName) + "</span>" +
      '<span class="status-badge">' + escapeHtml(statusLabel) + "</span>" +
    "</button>" +
    '<div class="booking-detail"' + detailStyle + ">" +
      "<dl>" +
        "<dt>Pelanggan</dt><dd>" + safeText(booking.customerName) + "</dd>" +
        "<dt>Telepon</dt><dd>" + safeText(booking.phone) + "</dd>" +
        "<dt>Tahun motor</dt><dd>" + safeText(booking.motorYear) + "</dd>" +
        "<dt>Jadwal</dt><dd>" + safeText(formatDateID(booking.bookingDate) + ", " + booking.bookingTime) + "</dd>" +
        "<dt>Estimasi biaya</dt><dd>" + formatRupiah(Number(booking.servicePrice) || 0) + "</dd>" +
        "<dt>Catatan</dt><dd>" + safeText(booking.notes) + "</dd>" +
      "</dl>" +
      '<ol class="status-timeline">' + buildTimeline(booking.status) + "</ol>" +
      '<button type="button" class="btn btn-outline btn-advance"' + buttonDisabled + ">" + buttonText + "</button>" +
    "</div>" +
  "</article>";
}


/* ==========================================================================
   2. DAFTAR, PENCARIAN, EMPTY STATE
   ========================================================================== */

// Menghapus spasi dan huruf besar agar "a 1234 xx" cocok dengan "A1234XX"
function normalizeText(text) {
  return String(text).toLowerCase().replace(/\s+/g, "");
}

// Menyaring booking berdasarkan kata kunci (ID, nama pelanggan, nomor polisi, atau motor)
function filterBookings(bookings, keyword) {
  const search = normalizeText(keyword);
  if (search === "") {
    return bookings;
  }

  const results = [];
  for (let i = 0; i < bookings.length; i++) {
    const b = bookings[i];
    const searchableText = normalizeText(
      [b.id, b.customerName, b.plateNumber, b.motorBrand, b.motorModel].join("|")
    );
    if (searchableText.indexOf(search) !== -1) {
      results.push(b);
    }
  }
  return results;
}

// Mencatat ID booking yang sedang terbuka, agar tetap terbuka setelah daftar digambar ulang
function getOpenBookingIds() {
  const ids = [];
  const openItems = bookingListElement.querySelectorAll(".booking-item.is-open");
  for (let i = 0; i < openItems.length; i++) {
    ids.push(openItems[i].getAttribute("data-id"));
  }
  return ids;
}

// Membuka kembali booking yang tadi terbuka
function restoreOpenBookings(ids) {
  if (!jqueryAvailable) {
    return;
  }
  const items = bookingListElement.querySelectorAll(".booking-item");
  for (let i = 0; i < items.length; i++) {
    if (ids.indexOf(items[i].getAttribute("data-id")) !== -1) {
      items[i].classList.add("is-open");
      items[i].querySelector(".booking-summary").setAttribute("aria-expanded", "true");
      window.jQuery(items[i]).find(".booking-detail").show();
    }
  }
}

// Menggambar daftar booking (terbaru di atas)
function renderBookings(keyword) {
  const openIds = getOpenBookingIds();
  const allBookings = getBookings();
  const results = filterBookings(allBookings, keyword);

  let html = "";
  for (let i = results.length - 1; i >= 0; i--) {
    html += buildBookingItem(results[i]);
  }
  bookingListElement.innerHTML = html;

  restoreOpenBookings(openIds);
  updateCountAndEmptyState(allBookings.length, results.length, keyword);
}

// Mengatur teks jumlah booking dan tampilan kosong
function updateCountAndEmptyState(totalCount, foundCount, keyword) {
  const emptyTitle = emptyStateElement.querySelector("h3");
  const emptyText = emptyStateElement.querySelector("p");

  if (totalCount === 0) {
    // Belum pernah ada booking
    emptyTitle.textContent = EMPTY_TITLE_DEFAULT;
    emptyText.textContent = EMPTY_TEXT_DEFAULT;
    emptyStateElement.hidden = false;
    bookingCountElement.textContent = "";
  } else if (foundCount === 0) {
    // Ada booking, tetapi tidak ada yang cocok dengan pencarian
    emptyTitle.textContent = "Tidak ada hasil";
    emptyText.textContent = 'Tidak ada booking yang cocok dengan "' + keyword.trim() + '".';
    emptyStateElement.hidden = false;
    bookingCountElement.textContent = "0 dari " + totalCount + " booking ditemukan";
  } else {
    emptyStateElement.hidden = true;
    bookingCountElement.textContent = keyword.trim() === ""
      ? totalCount + " booking"
      : foundCount + " dari " + totalCount + " booking ditemukan";
  }
}


/* ==========================================================================
   3. SIMULASI STATUS SERVIS
   ========================================================================== */

// Memajukan status satu tahap, menyimpan ke LocalStorage, lalu menggambar ulang daftar
function advanceStatus(bookingId) {
  const bookings = getBookings();

  for (let i = 0; i < bookings.length; i++) {
    if (bookings[i].id === bookingId) {
      let index = STATUS_FLOW.indexOf(bookings[i].status);
      if (index === -1) {
        index = 0;
      }
      if (index >= STATUS_FLOW.length - 1) {
        return;   // sudah Completed
      }

      bookings[i].status = STATUS_FLOW[index + 1];

      if (!saveBookings(bookings)) {
        showNotification("Status gagal disimpan. Penyimpanan browser tidak tersedia.", "error");
        return;
      }

      renderBookings(searchInputElement.value);
      showNotification("Status " + bookingId + " diperbarui: " + bookings[i].status + ".", "success");
      return;
    }
  }
}


/* ==========================================================================
   4. BUKA/TUTUP DETAIL (jQuery)
   ========================================================================== */
function setupDetailToggle() {
  if (!jqueryAvailable) {
    return;
  }

  // Event delegation: daftar dibuat ulang oleh JS, jadi klik dipasang pada
  // #booking-list yang tetap ada, lalu disaring ke .booking-summary
  $("#booking-list").on("click", ".booking-summary", function () {
    const $item = $(this).closest(".booking-item");

    $item.find(".booking-detail").slideToggle(250);   // efek geser buka/tutup
    $item.toggleClass("is-open");                     // memutar panah (CSS)
    $(this).attr("aria-expanded", $item.hasClass("is-open"));
  });
}


/* ==========================================================================
   5. INISIALISASI
   ========================================================================== */
function initGaragePage() {
  if (!bookingListElement || !emptyStateElement || !searchInputElement) {
    return;   // bukan halaman Garage
  }

  renderBookings("");
  setupDetailToggle();

  // Pencarian: daftar disaring setiap kali pengguna mengetik
  searchInputElement.addEventListener("input", function () {
    renderBookings(searchInputElement.value);
  });

  // Tombol "Simulasi: Lanjut Status" (event delegation pada daftar)
  bookingListElement.addEventListener("click", function (event) {
    const button = event.target.closest(".btn-advance");
    if (!button) {
      return;
    }
    const item = button.closest(".booking-item");
    advanceStatus(item.getAttribute("data-id"));
  });
}

document.addEventListener("DOMContentLoaded", initGaragePage);
