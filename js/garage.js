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

// Tombol simulasi status hanya untuk tamu (belum login), seperti versi awal.
// Setelah ada akun, status diubah admin lewat Dashboard Admin.
function canSimulateStatus() {
  return getCurrentUser() === null;
}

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

// Bagian ulasan di dalam detail booking:
// sudah diulas -> tampilkan ulasan | boleh mengulas -> form | selain itu -> keterangan singkat
function buildReviewSection(booking) {
  const eligibility = getReviewEligibility(booking, getCurrentUser());
  let body = "";

  if (booking.review) {
    body = '<p class="review-stars" aria-label="Rating ' + escapeHtml(booking.review.rating) + ' dari 5">' +
             starsText(booking.review.rating) + "</p>" +
           '<p class="review-comment">' + safeText(booking.review.comment) + "</p>";
  } else if (eligibility.allowed) {
    let stars = "";
    for (let i = 1; i <= 5; i++) {
      stars += '<button type="button" class="star-btn" data-value="' + i + '" ' +
               'aria-label="' + i + ' bintang" aria-pressed="false">★</button>';
    }
    const commentId = "review-comment-" + escapeHtml(booking.id);
    body = '<form class="review-form" data-id="' + escapeHtml(booking.id) + '" novalidate>' +
             '<div class="star-input" role="group" aria-label="Rating bintang">' + stars + "</div>" +
             '<input type="hidden" name="rating" value="">' +
             '<label for="' + commentId + '">Komentar</label>' +
             '<textarea id="' + commentId + '" name="comment" rows="3" maxlength="' + REVIEW_COMMENT_MAX + '" ' +
               'placeholder="Ceritakan pengalaman servis Anda"></textarea>' +
             '<small class="error-msg" role="alert"></small>' +
             '<button type="submit" class="btn btn-primary btn-review">Kirim Ulasan</button>' +
           "</form>";
  } else if (eligibility.reason === "not-completed") {
    body = '<p class="review-hint">Ulasan dapat diberikan setelah status servis Completed.</p>';
  } else if (eligibility.reason === "login") {
    body = '<p class="review-hint">Ulasan hanya untuk booking yang dibuat saat login. Booking tamu tidak dapat diulas.</p>';
  } else {
    return "";   // admin: tidak memberi ulasan
  }

  return '<div class="review-box"><p class="review-title">Ulasan</p>' + body + "</div>";
}

// Membuat HTML satu booking (strukturnya sama dengan komentar di garage.html)
function buildBookingItem(booking) {
  const currentIndex = STATUS_FLOW.indexOf(booking.status);
  const isCompleted = currentIndex === STATUS_FLOW.length - 1;
  const isCancelled = booking.status === STATUS_CANCELLED;   // hanya bisa diatur admin
  const statusLabel = isCancelled ? STATUS_CANCELLED : (currentIndex === -1 ? STATUS_FLOW[0] : booking.status);
  const badgeClass = isCancelled ? "status-badge is-cancelled" : "status-badge";

  const motorText = safeText(booking.motorBrand + " " + booking.motorModel) +
                    " · " + safeText(booking.plateNumber);
  const detailStyle = jqueryAvailable ? "" : ' style="display:block"';
  const buttonText = isCompleted ? "Servis Selesai" : "Simulasi: Lanjut Status";
  const buttonDisabled = isCompleted ? " disabled" : "";

  // Timeline diganti keterangan jika dibatalkan
  const timelineHtml = isCancelled
    ? '<p class="cancel-note">Booking ini dibatalkan oleh admin.</p>'
    : '<ol class="status-timeline">' + buildTimeline(booking.status) + "</ol>";

  // Tombol simulasi hanya untuk tamu. Pelanggan/admin yang login: status diatur admin.
  const buttonHtml = canSimulateStatus() && !isCancelled
    ? '<button type="button" class="btn btn-outline btn-advance"' + buttonDisabled + ">" + buttonText + "</button>"
    : "";

  return '<article class="booking-item" data-id="' + escapeHtml(booking.id) + '">' +
    '<button type="button" class="booking-summary" aria-expanded="false">' +
      '<span class="booking-id">' + safeText(booking.id) + "</span>" +
      '<span class="booking-motor">' + motorText + "</span>" +
      '<span class="booking-service">' + safeText(booking.serviceName) + "</span>" +
      '<span class="' + badgeClass + '">' + escapeHtml(statusLabel) + "</span>" +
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
      timelineHtml +
      '<div class="booking-actions">' +
        buttonHtml +
        '<a class="btn btn-outline btn-invoice" href="invoice.html?id=' + encodeURIComponent(booking.id) + '">Lihat Invoice</a>' +
      "</div>" +
      buildReviewSection(booking) +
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
  const allBookings = getBookingsForCurrentUser();   // tamu / pelanggan / admin melihat bagian masing-masing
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
  if (!canSimulateStatus()) {
    return;   // sudah login: status hanya diubah admin
  }
  const bookings = getBookings();

  for (let i = 0; i < bookings.length; i++) {
    if (bookings[i].id === bookingId) {
      let index = STATUS_FLOW.indexOf(bookings[i].status);
      if (index === -1) {
        index = 0;
      }
      if (index >= STATUS_FLOW.length - 1 || bookings[i].status === STATUS_CANCELLED) {
        return;   // sudah Completed / dibatalkan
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
   4b. RATING & ULASAN
   ========================================================================== */

// Menandai bintang 1..value pada satu form dan menyimpan nilainya di input tersembunyi
function setStarRating(form, value) {
  form.elements.rating.value = value;
  const buttons = form.querySelectorAll(".star-btn");
  for (let i = 0; i < buttons.length; i++) {
    const buttonValue = Number(buttons[i].getAttribute("data-value"));
    buttons[i].classList.toggle("is-active", buttonValue <= value);
    buttons[i].setAttribute("aria-pressed", String(buttonValue === value));
  }
}

function handleReviewSubmit(event) {
  const form = event.target.closest(".review-form");
  if (!form) {
    return;
  }
  event.preventDefault();

  const errorBox = form.querySelector(".error-msg");
  const comment = form.elements.comment.value;
  const validationError = validateReviewInput(form.elements.rating.value, comment);

  if (validationError !== "") {
    errorBox.textContent = validationError;
    form.elements.comment.classList.toggle("is-invalid", validationError.indexOf("Komentar") === 0);
    return;
  }

  // submitReview memeriksa ulang semua aturan (Completed, pemilik, belum pernah diulas)
  const result = submitReview(form.getAttribute("data-id"), form.elements.rating.value, comment);
  showNotification(result.message, result.ok ? "success" : "error");
  renderBookings(searchInputElement.value);   // menggambar ulang: form berubah menjadi ulasan
}


/* ==========================================================================
   5. INISIALISASI
   ========================================================================== */

// Catatan di atas daftar disesuaikan dengan role. Untuk tamu, teks asli di HTML dipertahankan.
function updateGarageNote() {
  const note = document.getElementById("garage-note");
  const user = getCurrentUser();
  if (!note || user === null) {
    return;
  }

  if (user.role === "admin") {
    note.innerHTML = "<strong>Catatan:</strong> Anda login sebagai admin, jadi semua booking tampil di sini. " +
                     'Ubah status servis melalui <a href="admin.html"><u>Dashboard Admin</u></a>.';
  } else {
    note.innerHTML = "<strong>Catatan:</strong> halaman ini menampilkan booking milik akun Anda. " +
                     "Status servis diperbarui oleh admin dan hanya simulasi lokal, tidak terhubung " +
                     "dengan sistem bengkel atau mekanik sungguhan.";
  }
}

function initGaragePage() {
  if (!bookingListElement || !emptyStateElement || !searchInputElement) {
    return;   // bukan halaman Garage
  }

  updateGarageNote();

  renderBookings("");
  setupDetailToggle();

  // Pencarian: daftar disaring setiap kali pengguna mengetik
  searchInputElement.addEventListener("input", function () {
    renderBookings(searchInputElement.value);
  });

  // Rating bintang + kirim ulasan (event delegation: form dibuat ulang oleh JS)
  bookingListElement.addEventListener("click", function (event) {
    const star = event.target.closest(".star-btn");
    if (star) {
      setStarRating(star.closest(".review-form"), Number(star.getAttribute("data-value")));
      star.closest(".review-form").querySelector(".error-msg").textContent = "";
    }
  });
  bookingListElement.addEventListener("submit", handleReviewSubmit);
  bookingListElement.addEventListener("input", function (event) {
    const form = event.target.closest(".review-form");
    if (form) {
      form.querySelector(".error-msg").textContent = "";   // pesan error hilang saat pengguna memperbaiki
      form.elements.comment.classList.remove("is-invalid");
    }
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
