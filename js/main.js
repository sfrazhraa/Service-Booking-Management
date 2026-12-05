/* ==========================================================================
   main.js — dipakai di SEMUA halaman (dimuat lebih dulu dari booking.js / garage.js)

   Isi file ini:
   1. Data         : array layanan, alur status, key LocalStorage
   2. Fungsi bantu : format rupiah/tanggal, escapeHtml, LocalStorage, notifikasi
   3. Tampilan     : katalog layanan (Home), menu hamburger, tahun di footer
   4. Inisialisasi : menjalankan semua fungsi setelah halaman siap

   Setiap fungsi memeriksa dulu apakah elemennya ada di halaman,
   sehingga file ini aman dipakai di index, booking, maupun garage.
   ========================================================================== */


/* ==========================================================================
   1. DATA
   ========================================================================== */

// Key tunggal untuk menyimpan semua booking di LocalStorage
const STORAGE_KEY = "veltronBookings";

// Urutan status servis (simulasi lokal)
const STATUS_FLOW = [
  "Waiting for Inspection",
  "Under Inspection",
  "In Progress",
  "Quality Control",
  "Completed"
];

// Daftar layanan: array berisi object. Harga adalah estimasi simulasi.
const SERVICES = [
  {
    id: "periodic-service",
    name: "Periodic Service",
    description: "Penggantian oli dan filter serta pemeriksaan umum sesuai jadwal servis berkala.",
    price: 650000
  },
  {
    id: "complete-service",
    name: "Complete Service",
    description: "Servis menyeluruh untuk mesin, rem, rantai, suspensi, dan kelistrikan.",
    price: 1250000
  },
  {
    id: "engine-tune-up",
    name: "Engine Tune-Up",
    description: "Penyetelan mesin agar tenaga dan respons gas kembali optimal.",
    price: 1800000
  },
  {
    id: "brake-service",
    name: "Brake System Service",
    description: "Pemeriksaan dan perawatan kampas rem, cakram, dan minyak rem.",
    price: 850000
  },
  {
    id: "electronic-diagnostic",
    name: "Electronic Diagnostic",
    description: "Pembacaan kode kesalahan dan pemeriksaan sensor serta sistem kelistrikan.",
    price: 500000
  },
  {
    id: "premium-detailing",
    name: "Premium Detailing & Coating",
    description: "Pembersihan detail dan pelapisan pelindung bodi untuk tampilan maksimal.",
    price: 1500000
  }
];


/* ==========================================================================
   2. FUNGSI BANTU
   ========================================================================== */

// Mencari satu layanan berdasarkan id. Mengembalikan object layanan, atau null.
function findServiceById(serviceId) {
  for (let i = 0; i < SERVICES.length; i++) {
    if (SERVICES[i].id === serviceId) {
      return SERVICES[i];
    }
  }
  return null;
}

// 650000 -> "Rp 650.000"
function formatRupiah(amount) {
  return "Rp " + Number(amount).toLocaleString("id-ID");
}

// "2026-12-01" -> "1 Desember 2026"
// Teks dipecah manual (bukan new Date) supaya tidak terkena pergeseran zona waktu.
function formatDateID(dateString) {
  const monthNames = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  const parts = String(dateString).split("-");

  if (parts.length !== 3 || !monthNames[Number(parts[1]) - 1]) {
    return String(dateString);
  }
  return Number(parts[2]) + " " + monthNames[Number(parts[1]) - 1] + " " + parts[0];
}

// Mengubah karakter khusus HTML agar teks dari pengguna aman ditampilkan lewat innerHTML
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Mengambil semua booking dari LocalStorage.
// Jika kosong atau datanya rusak, mengembalikan array kosong (tidak error).
function getBookings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch (error) {
    return [];
  }
}

// Menyimpan array booking ke LocalStorage. Mengembalikan true jika berhasil.
function saveBookings(bookings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
    return true;
  } catch (error) {
    return false;
  }
}

// Menampilkan notifikasi. type: "success" atau "error" (class sudah ada di CSS)
let notificationTimer = null;

function showNotification(message, type) {
  const box = document.getElementById("notification");
  if (!box) {
    return;
  }

  box.textContent = message;
  box.className = "notification notification-" + type;
  box.hidden = false;

  // Hilang otomatis setelah 4 detik
  clearTimeout(notificationTimer);
  notificationTimer = setTimeout(function () {
    box.hidden = true;
  }, 4000);
}


/* ==========================================================================
   3. TAMPILAN
   ========================================================================== */

// Katalog layanan di Home: dibuat dari array SERVICES memakai looping
function renderServices() {
  const list = document.getElementById("service-list");
  if (!list) {
    return;   // bukan halaman Home
  }

  let html = "";
  for (let i = 0; i < SERVICES.length; i++) {
    const service = SERVICES[i];
    html += '<article class="service-item">' +
              '<div class="service-info">' +
                "<h3>" + escapeHtml(service.name) + "</h3>" +
                "<p>" + escapeHtml(service.description) + "</p>" +
              "</div>" +
              '<p class="service-price">' + formatRupiah(service.price) + "</p>" +
              '<a href="booking.html?service=' + encodeURIComponent(service.id) + '" class="btn btn-outline">Book</a>' +
            "</article>";
  }
  list.innerHTML = html;
}

// Menu hamburger (layar kecil). CSS membuka menu saat aria-expanded="true".
function setupNavToggle() {
  const toggleButton = document.getElementById("nav-toggle");
  const nav = document.getElementById("main-nav");
  if (!toggleButton || !nav) {
    return;
  }

  function setMenuOpen(isOpen) {
    toggleButton.setAttribute("aria-expanded", String(isOpen));
    toggleButton.setAttribute("aria-label", isOpen ? "Tutup menu" : "Buka menu");
  }

  // Klik tombol: buka / tutup
  toggleButton.addEventListener("click", function () {
    const isOpen = toggleButton.getAttribute("aria-expanded") === "true";
    setMenuOpen(!isOpen);
  });

  // Klik salah satu menu: tutup kembali (berguna untuk tautan #layanan)
  const links = nav.querySelectorAll("a");
  for (let i = 0; i < links.length; i++) {
    links[i].addEventListener("click", function () {
      setMenuOpen(false);
    });
  }
}

// Tahun otomatis di footer
function setFooterYear() {
  const yearElement = document.getElementById("year");
  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }
}


/* ==========================================================================
   4. INISIALISASI
   ========================================================================== */
document.addEventListener("DOMContentLoaded", function () {
  setupNavToggle();
  renderServices();
  setFooterYear();
});
