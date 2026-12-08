/* ==========================================================================
   booking.js — khusus halaman Booking
   Membutuhkan main.js (SERVICES, STATUS_FLOW, getBookings, saveBookings, dll.)

   Isi file ini:
   1. Elemen & aturan validasi
   2. Pilihan layanan dan estimasi biaya
   3. Validasi form (menampilkan .is-invalid dan pesan error)
   4. Membuat dan menyimpan booking
   5. Panel konfirmasi
   6. Event listener dan inisialisasi
   ========================================================================== */


/* ==========================================================================
   1. ELEMEN & ATURAN VALIDASI
   ========================================================================== */
const bookingForm = document.getElementById("booking-form");

// Setiap aturan = object: id field + fungsi check().
// check() menerima isi field dan mengembalikan pesan error ("" artinya valid).
const FIELD_RULES = [
  {
    id: "customerName",
    check: function (value) {
      if (value.length < 3) {
        return "Nama wajib diisi, minimal 3 karakter.";
      }
      return "";
    }
  },
  {
    id: "phone",
    check: function (value) {
      // Awalan 08 + 8 sampai 11 angka = total 10 sampai 13 digit
      if (!/^08\d{8,11}$/.test(value)) {
        return "Nomor HP harus diawali 08 dan terdiri dari 10–13 digit angka.";
      }
      return "";
    }
  },
  {
    id: "motorBrand",
    check: function (value) {
      if (value === "") {
        return "Pilih merek motor.";
      }
      return "";
    }
  },
  {
    id: "motorModel",
    check: function (value) {
      if (value === "") {
        return "Model motor wajib diisi.";
      }
      return "";
    }
  },
  {
    id: "motorYear",
    check: function (value) {
      const currentYear = new Date().getFullYear();
      const year = Number(value);

      if (value === "") {
        return "Tahun motor wajib diisi.";
      }
      if (!Number.isInteger(year) || year < 1990 || year > currentYear) {
        return "Tahun harus antara 1990 dan " + currentYear + ".";
      }
      return "";
    }
  },
  {
    id: "plateNumber",
    check: function (value) {
      // 4–10 karakter: huruf, angka, atau spasi
      if (value.length < 4 || value.length > 10 || !/^[A-Za-z0-9 ]+$/.test(value)) {
        return "Nomor polisi 4–10 karakter (huruf, angka, dan spasi).";
      }
      return "";
    }
  },
  {
    id: "serviceId",
    check: function (value) {
      if (findServiceById(value) === null) {
        return "Pilih layanan servis.";
      }
      return "";
    }
  },
  {
    id: "bookingDate",
    check: function (value) {
      if (value === "") {
        return "Tanggal servis wajib dipilih.";
      }
      // Format YYYY-MM-DD bisa dibandingkan langsung sebagai teks
      if (value < getTodayString()) {
        return "Tanggal tidak boleh sebelum hari ini.";
      }
      return "";
    }
  },
  {
    id: "bookingTime",
    check: function (value) {
      if (value === "") {
        return "Jam servis wajib dipilih.";
      }
      if (value < "09:00" || value > "16:00") {
        return "Jam servis hanya pukul 09:00–16:00.";
      }
      return "";
    }
  },
  {
    id: "notes",
    check: function (value) {
      if (value.length > 200) {
        return "Catatan maksimal 200 karakter.";
      }
      return "";
    }
  }
];

// Tanggal hari ini dalam format "YYYY-MM-DD" memakai waktu lokal perangkat
// (toISOString() memakai UTC dan bisa salah satu hari, jadi tidak dipakai)
function getTodayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return now.getFullYear() + "-" + month + "-" + day;
}


/* ==========================================================================
   2. PILIHAN LAYANAN & ESTIMASI BIAYA
   ========================================================================== */

// Mengisi <select id="serviceId"> dari array SERVICES (looping)
function fillServiceOptions() {
  const select = document.getElementById("serviceId");

  for (let i = 0; i < SERVICES.length; i++) {
    const option = document.createElement("option");
    option.value = SERVICES[i].id;
    option.textContent = SERVICES[i].name + " — " + formatRupiah(SERVICES[i].price);
    select.appendChild(option);
  }
}

// Jika pengguna datang dari tombol "Book" di Home (?service=...), pilih layanan itu
function preselectServiceFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const serviceId = params.get("service");

  if (serviceId !== null && findServiceById(serviceId) !== null) {
    document.getElementById("serviceId").value = serviceId;
  }
}

// Memperbarui panel estimasi sesuai layanan yang dipilih
function updateEstimate() {
  const service = findServiceById(document.getElementById("serviceId").value);
  const serviceLabel = document.getElementById("estimate-service");
  const priceLabel = document.getElementById("estimate-price");

  if (service !== null) {
    serviceLabel.textContent = service.name;
    priceLabel.textContent = formatRupiah(service.price);
  } else {
    serviceLabel.textContent = "Belum dipilih";
    priceLabel.textContent = "Rp 0";
  }
}


/* ==========================================================================
   3. VALIDASI FORM
   ========================================================================== */

// Menampilkan / menghapus pesan error pada satu field
function showFieldError(fieldId, message) {
  const field = document.getElementById(fieldId);
  const errorBox = document.getElementById(fieldId + "-error");

  errorBox.textContent = message;
  field.classList.toggle("is-invalid", message !== "");
  field.setAttribute("aria-invalid", message !== "" ? "true" : "false");
}

// Memeriksa satu field. Mengembalikan true jika valid.
function validateField(rule) {
  const field = document.getElementById(rule.id);
  const message = rule.check(field.value.trim());

  showFieldError(rule.id, message);
  return message === "";
}

// Memeriksa semua field. Mengembalikan true hanya jika semuanya valid.
function validateForm() {
  let allValid = true;
  let firstInvalidField = null;

  for (let i = 0; i < FIELD_RULES.length; i++) {
    const isValid = validateField(FIELD_RULES[i]);

    if (!isValid) {
      allValid = false;
      if (firstInvalidField === null) {
        firstInvalidField = document.getElementById(FIELD_RULES[i].id);
      }
    }
  }

  // Arahkan kursor ke field pertama yang salah
  if (firstInvalidField !== null) {
    firstInvalidField.focus();
  }
  return allValid;
}

function clearAllErrors() {
  for (let i = 0; i < FIELD_RULES.length; i++) {
    showFieldError(FIELD_RULES[i].id, "");
  }
}


/* ==========================================================================
   4. MEMBUAT & MENYIMPAN BOOKING
   ========================================================================== */

// ID otomatis: VM-<tahun berjalan>-<nomor 4 digit>, misalnya VM-2026-0001
function generateBookingId(bookings) {
  const prefix = "VM-" + new Date().getFullYear() + "-";
  let highestNumber = 0;

  // Cari nomor terbesar yang sudah dipakai pada tahun ini
  for (let i = 0; i < bookings.length; i++) {
    const id = String(bookings[i].id);
    if (id.indexOf(prefix) === 0) {
      const number = parseInt(id.slice(prefix.length), 10);
      if (number > highestNumber) {
        highestNumber = number;
      }
    }
  }
  return prefix + String(highestNumber + 1).padStart(4, "0");
}

// Menyusun object booking dari isi form
function buildBooking(existingBookings) {
  const service = findServiceById(document.getElementById("serviceId").value);

  const booking = {
    id: generateBookingId(existingBookings),
    customerName: document.getElementById("customerName").value.trim(),
    phone: document.getElementById("phone").value.trim(),
    motorBrand: document.getElementById("motorBrand").value,
    motorModel: document.getElementById("motorModel").value.trim(),
    motorYear: Number(document.getElementById("motorYear").value),
    plateNumber: document.getElementById("plateNumber").value.trim().toUpperCase(),
    serviceName: service.name,
    servicePrice: service.price,
    bookingDate: document.getElementById("bookingDate").value,
    bookingTime: document.getElementById("bookingTime").value,
    notes: document.getElementById("notes").value.trim(),
    status: STATUS_FLOW[0],              // status awal: Waiting for Inspection
    createdAt: new Date().toISOString()
  };

  // Jika sedang login, booking ditautkan ke akun (userId). Booking tamu tidak punya userId.
  const user = getCurrentUser();
  if (user !== null) {
    booking.userId = user.id;
  }
  return booking;
}

// Dipanggil saat tombol "Konfirmasi Booking" ditekan
function handleSubmit(event) {
  event.preventDefault();   // cegah halaman reload

  if (!validateForm()) {
    showNotification("Periksa kembali data yang ditandai merah.", "error");
    return;
  }

  const bookings = getBookings();
  const booking = buildBooking(bookings);
  bookings.push(booking);

  if (!saveBookings(bookings)) {
    showNotification("Booking gagal disimpan. Penyimpanan browser tidak tersedia.", "error");
    return;
  }

  showConfirmation(booking);
  showNotification("Booking berhasil disimpan.", "success");

  // Kosongkan form untuk booking berikutnya
  bookingForm.reset();
  clearAllErrors();
  updateEstimate();
  prefillCustomerName();
}

// Pelanggan yang login: kolom nama terisi otomatis dari akunnya (masih bisa diubah)
function prefillCustomerName() {
  const user = getCurrentUser();
  if (user !== null && user.role === "customer") {
    document.getElementById("customerName").value = user.name;
  }
}

// Catatan di atas form: menjelaskan booking ini tersimpan atas nama siapa
function showAccountNote() {
  const note = document.getElementById("account-note");
  if (!note) {
    return;
  }

  const user = getCurrentUser();
  if (user === null) {
    note.innerHTML = "Anda belum login, jadi booking akan disimpan sebagai tamu. " +
                     '<a href="login.html"><u>Login</u></a> atau <a href="register.html"><u>daftar</u></a> ' +
                     "agar booking tertaut ke akun Anda.";
  } else if (user.role === "admin") {
    note.textContent = "Login sebagai admin (" + user.email + "). Booking ini akan tertaut ke akun admin.";
  } else {
    note.textContent = "Login sebagai " + user.name + ". Booking ini akan tertaut ke akun Anda dan muncul di Garage.";
  }
  note.hidden = false;
}


/* ==========================================================================
   5. PANEL KONFIRMASI
   ========================================================================== */
function showConfirmation(booking) {
  document.getElementById("confirm-id").textContent = booking.id;
  document.getElementById("confirm-name").textContent = booking.customerName;
  document.getElementById("confirm-motor").textContent =
    booking.motorBrand + " " + booking.motorModel + " (" + booking.motorYear + ") · " + booking.plateNumber;
  document.getElementById("confirm-service").textContent = booking.serviceName;
  document.getElementById("confirm-schedule").textContent =
    formatDateID(booking.bookingDate) + ", " + booking.bookingTime;
  document.getElementById("confirm-price").textContent = formatRupiah(booking.servicePrice);
  document.getElementById("confirm-status").textContent = booking.status;

  document.getElementById("booking-layout").hidden = true;
  const confirmation = document.getElementById("confirmation");
  confirmation.hidden = false;
  confirmation.scrollIntoView({ behavior: "smooth" });
}

// Tombol "Buat Booking Lain": kembali menampilkan form
function showFormAgain() {
  document.getElementById("confirmation").hidden = true;
  const layout = document.getElementById("booking-layout");
  layout.hidden = false;
  layout.scrollIntoView({ behavior: "smooth" });
}


/* ==========================================================================
   6. EVENT LISTENER & INISIALISASI
   ========================================================================== */
function initBookingPage() {
  if (!bookingForm) {
    return;   // bukan halaman Booking
  }

  fillServiceOptions();
  preselectServiceFromUrl();
  updateEstimate();
  showAccountNote();
  prefillCustomerName();

  // Pilihan tanggal sebelum hari ini dinonaktifkan di kalender
  document.getElementById("bookingDate").min = getTodayString();

  // Pilih layanan -> estimasi berubah
  document.getElementById("serviceId").addEventListener("change", updateEstimate);

  // Submit form -> validasi + simpan
  bookingForm.addEventListener("submit", handleSubmit);

  // Field yang sudah ditandai salah diperiksa ulang saat pengguna memperbaikinya
  for (let i = 0; i < FIELD_RULES.length; i++) {
    const rule = FIELD_RULES[i];
    const field = document.getElementById(rule.id);

    field.addEventListener("input", function () {
      if (field.classList.contains("is-invalid")) {
        validateField(rule);
      }
    });
    field.addEventListener("change", function () {
      if (field.classList.contains("is-invalid")) {
        validateField(rule);
      }
    });
  }

  // Tombol "Buat Booking Lain"
  document.getElementById("new-booking").addEventListener("click", showFormAgain);
}

document.addEventListener("DOMContentLoaded", initBookingPage);
