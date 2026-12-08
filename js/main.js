/* ==========================================================================
   main.js — dipakai di SEMUA halaman (dimuat lebih dulu dari booking.js / garage.js)

   Isi file ini:
   1. Data         : array layanan, alur status, key LocalStorage
   2. Fungsi bantu : format rupiah/tanggal, escapeHtml, LocalStorage, notifikasi
   3. Tampilan     : katalog layanan (Home), menu hamburger, tahun di footer
   4. Akun         : login/logout simulasi, role (customer/admin), menu sesuai role
   5. Inisialisasi : menjalankan semua fungsi setelah halaman siap

   Setiap fungsi memeriksa dulu apakah elemennya ada di halaman,
   sehingga file ini aman dipakai di semua halaman.
   ========================================================================== */


/* ==========================================================================
   1. DATA
   ========================================================================== */

// Key tunggal untuk menyimpan semua booking di LocalStorage
const STORAGE_KEY = "veltronBookings";

// Key LocalStorage untuk fitur akun (simulasi, tanpa server)
const USERS_KEY = "veltronUsers";        // daftar akun
const SESSION_KEY = "veltronSession";    // akun yang sedang login
const SERVICES_KEY = "veltronServices";  // layanan/harga yang diubah admin
const FLASH_KEY = "veltronFlash";        // pesan singkat yang dibawa ke halaman berikutnya (sessionStorage)

// Urutan status servis (simulasi lokal)
const STATUS_FLOW = [
  "Waiting for Inspection",
  "Under Inspection",
  "In Progress",
  "Quality Control",
  "Completed"
];

// Status tambahan di luar alur: booking dibatalkan (hanya bisa diatur admin)
const STATUS_CANCELLED = "Cancelled";
const ALL_STATUSES = STATUS_FLOW.concat([STATUS_CANCELLED]);

// Akun admin demo (SIMULASI). Password tidak ditulis langsung: yang disimpan
// hanya hasil hash SHA-256 dari "salt:password". Info akun ada di README/laporan.
const ADMIN_ID = "ADM-001";
const ADMIN_EMAIL = "admin@veltron.test";
const ADMIN_SALT = "veltron-demo-salt";
const ADMIN_HASH = "6051fb270df7026113e54ae85118678916b4373e36941090997d5dbb8b3b2673";

// Daftar layanan bawaan: array berisi object. Harga adalah estimasi simulasi.
// Admin dapat mengubah nama/deskripsi/harga (disimpan di LocalStorage),
// sedangkan array bawaan ini tidak pernah diubah.
const DEFAULT_SERVICES = [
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

// Layanan yang dipakai di seluruh website = bawaan + perubahan dari admin
const SERVICES = loadServices();


/* ==========================================================================
   2. FUNGSI BANTU
   ========================================================================== */

// Membaca layanan: mulai dari DEFAULT_SERVICES, lalu menimpa nama/deskripsi/harga
// dengan data admin dari LocalStorage (jika ada dan valid). id layanan tidak berubah.
function loadServices() {
  let saved = [];
  try {
    const data = JSON.parse(localStorage.getItem(SERVICES_KEY));
    if (Array.isArray(data)) {
      saved = data;
    }
  } catch (error) {
    saved = [];
  }

  const result = [];
  for (let i = 0; i < DEFAULT_SERVICES.length; i++) {
    const service = {
      id: DEFAULT_SERVICES[i].id,
      name: DEFAULT_SERVICES[i].name,
      description: DEFAULT_SERVICES[i].description,
      price: DEFAULT_SERVICES[i].price
    };

    for (let j = 0; j < saved.length; j++) {
      const item = saved[j];
      const isValid = item && item.id === service.id &&
                      typeof item.name === "string" && item.name.trim() !== "" &&
                      typeof item.description === "string" && item.description.trim() !== "" &&
                      Number.isFinite(item.price) && item.price > 0;
      if (isValid) {
        service.name = item.name;
        service.description = item.description;
        service.price = item.price;
      }
    }
    result.push(service);
  }
  return result;
}

// Menyimpan layanan hasil edit admin. Mengembalikan true jika berhasil.
function saveServices(services) {
  try {
    localStorage.setItem(SERVICES_KEY, JSON.stringify(services));
    return true;
  } catch (error) {
    return false;
  }
}

// Mengembalikan layanan ke data bawaan
function resetServices() {
  try {
    localStorage.removeItem(SERVICES_KEY);
    return true;
  } catch (error) {
    return false;
  }
}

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
  let box = document.getElementById("notification");

  // Halaman tanpa elemen #notification (misalnya Home): buat otomatis
  if (!box) {
    box = document.createElement("div");
    box.id = "notification";
    box.setAttribute("role", "status");
    box.setAttribute("aria-live", "polite");
    box.hidden = true;
    document.body.appendChild(box);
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
   4. AKUN (SIMULASI)
   Semua data akun ada di LocalStorage browser ini. Ini hanya simulasi untuk
   tugas kuliah: tanpa server, siapa pun yang membuka DevTools tetap bisa
   mengubah data. Jangan memakai password asli Anda.
   ========================================================================== */

// ----- Hash password (SHA-256) -----
// Fungsi standar SHA-256 versi JavaScript murni (tidak perlu dihafal).
// Dipakai agar password tidak disimpan sebagai teks biasa.
function rotateRight(value, bits) {
  return (value >>> bits) | (value << (32 - bits));
}

// Bagian pecahan dari bilangan -> 32 bit pertama (dipakai untuk konstanta SHA-256)
function fractionBits(number) {
  return Math.floor((number - Math.floor(number)) * 4294967296) | 0;
}

function sha256Hex(message) {
  // Konstanta SHA-256 = pecahan akar kuadrat/kubik dari bilangan prima pertama
  const K = [];
  const hash = [];
  for (let candidate = 2; K.length < 64; candidate++) {
    let isPrime = true;
    for (let d = 2; d * d <= candidate; d++) {
      if (candidate % d === 0) {
        isPrime = false;
        break;
      }
    }
    if (isPrime) {
      if (hash.length < 8) {
        hash.push(fractionBits(Math.sqrt(candidate)));
      }
      K.push(fractionBits(Math.cbrt(candidate)));
    }
  }

  // Ubah teks menjadi byte, tambah padding, lalu panjang pesan (64 bit)
  const bytes = Array.from(new TextEncoder().encode(message));
  const bitLength = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) {
    bytes.push(0);
  }
  const highBits = Math.floor(bitLength / 4294967296);
  const lowBits = bitLength >>> 0;
  for (let shift = 24; shift >= 0; shift -= 8) {
    bytes.push((highBits >>> shift) & 255);
  }
  for (let shift = 24; shift >= 0; shift -= 8) {
    bytes.push((lowBits >>> shift) & 255);
  }

  // Proses per blok 64 byte
  for (let offset = 0; offset < bytes.length; offset += 64) {
    const w = new Array(64);
    for (let i = 0; i < 16; i++) {
      const p = offset + i * 4;
      w[i] = (bytes[p] << 24) | (bytes[p + 1] << 16) | (bytes[p + 2] << 8) | bytes[p + 3];
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotateRight(w[i - 15], 7) ^ rotateRight(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotateRight(w[i - 2], 17) ^ rotateRight(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }

    let a = hash[0], b = hash[1], c = hash[2], d = hash[3];
    let e = hash[4], f = hash[5], g = hash[6], h = hash[7];
    for (let i = 0; i < 64; i++) {
      const S1 = rotateRight(e, 6) ^ rotateRight(e, 11) ^ rotateRight(e, 25);
      const choose = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + choose + K[i] + w[i]) | 0;
      const S0 = rotateRight(a, 2) ^ rotateRight(a, 13) ^ rotateRight(a, 22);
      const majority = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + majority) | 0;
      h = g; g = f; f = e;
      e = (d + temp1) | 0;
      d = c; c = b; b = a;
      a = (temp1 + temp2) | 0;
    }
    hash[0] = (hash[0] + a) | 0; hash[1] = (hash[1] + b) | 0;
    hash[2] = (hash[2] + c) | 0; hash[3] = (hash[3] + d) | 0;
    hash[4] = (hash[4] + e) | 0; hash[5] = (hash[5] + f) | 0;
    hash[6] = (hash[6] + g) | 0; hash[7] = (hash[7] + h) | 0;
  }

  let hex = "";
  for (let i = 0; i < 8; i++) {
    hex += (hash[i] >>> 0).toString(16).padStart(8, "0");
  }
  return hex;
}

// Hash password + salt (salt = teks acak per akun, agar password sama tidak berhash sama)
function hashPassword(password, salt) {
  return sha256Hex(salt + ":" + password);
}

// ----- Data akun -----
// Mengambil semua akun. Jika kosong atau rusak -> array kosong.
function getUsers() {
  try {
    const data = JSON.parse(localStorage.getItem(USERS_KEY));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    return [];
  }
}

function saveUsers(users) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    return true;
  } catch (error) {
    return false;
  }
}

// Mencari akun dari email (huruf besar/kecil dianggap sama). Mengembalikan object atau null.
function findUserByEmail(email) {
  const users = getUsers();
  const search = String(email).trim().toLowerCase();
  for (let i = 0; i < users.length; i++) {
    if (users[i].email === search) {
      return users[i];
    }
  }
  return null;
}

// Memastikan akun admin demo ada. Dipanggil oleh halaman Login/Register.
function ensureAdminAccount() {
  const users = getUsers();
  for (let i = 0; i < users.length; i++) {
    if (users[i].id === ADMIN_ID) {
      return;
    }
  }
  users.unshift({
    id: ADMIN_ID,
    name: "Admin VELTRON",
    email: ADMIN_EMAIL,
    salt: ADMIN_SALT,
    passwordHash: ADMIN_HASH,
    role: "admin",
    createdAt: "2026-01-01T00:00:00.000Z"
  });
  saveUsers(users);
}

// Data akun tanpa password/hash, aman dipakai untuk tampilan
function toSafeUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

// ----- Sesi login -----
// Akun yang sedang login, atau null. Role SELALU dibaca ulang dari daftar akun
// (bukan dari data sesi), jadi mengubah isi sesi saja tidak bisa menjadi admin.
function getCurrentUser() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY));
    if (!session || !session.userId) {
      return null;
    }
    const users = getUsers();
    for (let i = 0; i < users.length; i++) {
      if (users[i].id === session.userId) {
        return toSafeUser(users[i]);
      }
    }
    return null;
  } catch (error) {
    return null;
  }
}

// Mencoba login. Berhasil -> mengembalikan data akun; gagal -> null.
function loginUser(email, password) {
  ensureAdminAccount();
  const user = findUserByEmail(email);

  if (user === null || hashPassword(password, user.salt) !== user.passwordHash) {
    return null;
  }

  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({
      userId: user.id,
      loginAt: new Date().toISOString()
    }));
  } catch (error) {
    return null;
  }
  return toSafeUser(user);
}

function logoutUser() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch (error) {
    // abaikan: tidak ada yang perlu dihapus
  }
}

// Booking yang boleh dilihat akun saat ini:
// - admin  : semua booking
// - customer: hanya booking miliknya (userId sama)
// - tamu (belum login): hanya booking tanpa userId, seperti sebelum fitur akun ada
function canViewBooking(booking, user) {
  if (user !== null && user.role === "admin") {
    return true;
  }
  if (user === null) {
    return !booking.userId;
  }
  return booking.userId === user.id;
}

function getBookingsForCurrentUser() {
  const user = getCurrentUser();
  const all = getBookings();

  const result = [];
  for (let i = 0; i < all.length; i++) {
    if (canViewBooking(all[i], user)) {
      result.push(all[i]);
    }
  }
  return result;
}

// ----- Invoice & ulasan -----
// Tidak ada key LocalStorage baru: keduanya melekat pada objek booking yang sudah ada.
//   Invoice : nomor diturunkan dari ID booking (VM-2026-0003 -> INV-2026-0003), jadi pasti
//             cocok dengan booking-nya. Status pembayaran disimpan di booking.paymentStatus
//             (belum ada = "Belum Dibayar"), hanya diubah admin.
//   Ulasan  : disimpan di booking.review = { rating, comment, createdAt }.
//             Satu booking = satu objek review, jadi otomatis hanya satu ulasan.
const PAYMENT_UNPAID = "Belum Dibayar";
const PAYMENT_PAID = "Lunas";
const PAYMENT_CANCELLED = "Dibatalkan";   // otomatis jika booking Cancelled
const REVIEW_COMMENT_MIN = 5;
const REVIEW_COMMENT_MAX = 300;

function findBookingById(bookingId) {
  const bookings = getBookings();
  for (let i = 0; i < bookings.length; i++) {
    if (bookings[i].id === bookingId) {
      return bookings[i];
    }
  }
  return null;
}

// VM-2026-0003 -> INV-2026-0003
function getInvoiceNumber(booking) {
  return "INV-" + String(booking.id).replace(/^VM-/, "");
}

function getPaymentStatus(booking) {
  if (booking.status === STATUS_CANCELLED) {
    return PAYMENT_CANCELLED;
  }
  return booking.paymentStatus === PAYMENT_PAID ? PAYMENT_PAID : PAYMENT_UNPAID;
}

// Waktu ISO (UTC) -> "YYYY-MM-DD" menurut waktu lokal perangkat
function toLocalDateString(isoText) {
  const date = new Date(isoText);
  if (isNaN(date.getTime())) {
    return "";
  }
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" +
         String(date.getDate()).padStart(2, "0");
}

// 4 -> "★★★★☆"
function starsText(rating) {
  const value = Math.max(0, Math.min(5, Number(rating) || 0));
  return "★".repeat(value) + "☆".repeat(5 - value);
}

// Apakah akun ini boleh memberi ulasan untuk booking ini?
// Mengembalikan { allowed, reason }. reason: login | customer-only | not-owner | reviewed | not-completed
function getReviewEligibility(booking, user) {
  if (user === null) {
    return { allowed: false, reason: "login" };
  }
  if (user.role !== "customer") {
    return { allowed: false, reason: "customer-only" };     // admin tidak memberi ulasan
  }
  if (booking.userId !== user.id) {
    return { allowed: false, reason: "not-owner" };         // hanya booking miliknya
  }
  if (booking.review) {
    return { allowed: false, reason: "reviewed" };          // satu booking, satu ulasan
  }
  if (booking.status !== STATUS_FLOW[STATUS_FLOW.length - 1]) {
    return { allowed: false, reason: "not-completed" };     // hanya setelah Completed
  }
  return { allowed: true, reason: "" };
}

// Memeriksa isi ulasan. Mengembalikan pesan error ("" = valid).
function validateReviewInput(rating, comment) {
  const value = Number(rating);
  if (!Number.isInteger(value) || value < 1 || value > 5) {
    return "Pilih rating 1 sampai 5 bintang.";
  }
  const text = String(comment).trim();
  if (text === "") {
    return "Komentar wajib diisi.";
  }
  if (text.length < REVIEW_COMMENT_MIN) {
    return "Komentar minimal " + REVIEW_COMMENT_MIN + " karakter.";
  }
  if (text.length > REVIEW_COMMENT_MAX) {
    return "Komentar maksimal " + REVIEW_COMMENT_MAX + " karakter.";
  }
  return "";
}

// Menyimpan ulasan. Semua aturan diperiksa ulang di sini (bukan hanya di tampilan).
// Mengembalikan { ok, message }.
function submitReview(bookingId, rating, comment) {
  const bookings = getBookings();
  const user = getCurrentUser();

  for (let i = 0; i < bookings.length; i++) {
    if (bookings[i].id !== bookingId) {
      continue;
    }

    const eligibility = getReviewEligibility(bookings[i], user);
    if (!eligibility.allowed) {
      const messages = {
        reviewed: "Booking ini sudah diberi ulasan.",
        login: "Login terlebih dahulu untuk memberi ulasan.",
        "customer-only": "Hanya pelanggan yang dapat memberi ulasan.",
        "not-owner": "Anda hanya dapat mengulas booking milik Anda sendiri.",
        "not-completed": "Ulasan hanya dapat diberikan setelah status servis Completed."
      };
      return { ok: false, message: messages[eligibility.reason] };
    }

    const error = validateReviewInput(rating, comment);
    if (error !== "") {
      return { ok: false, message: error };
    }

    bookings[i].review = {
      rating: Number(rating),
      comment: String(comment).trim(),
      createdAt: new Date().toISOString()
    };
    if (!saveBookings(bookings)) {
      return { ok: false, message: "Ulasan gagal disimpan. Penyimpanan browser tidak tersedia." };
    }
    return { ok: true, message: "Terima kasih, ulasan Anda tersimpan." };
  }
  return { ok: false, message: "Booking tidak ditemukan." };
}

// ----- Pesan singkat antar halaman (misalnya "Anda sudah logout") -----
function setFlash(message, type) {
  try {
    sessionStorage.setItem(FLASH_KEY, JSON.stringify({ message: message, type: type }));
  } catch (error) {
    // abaikan: pesan hanya tambahan
  }
}

function showFlash() {
  try {
    const raw = sessionStorage.getItem(FLASH_KEY);
    if (!raw) {
      return;
    }
    sessionStorage.removeItem(FLASH_KEY);
    const flash = JSON.parse(raw);
    showNotification(flash.message, flash.type);
  } catch (error) {
    // abaikan
  }
}

// ----- Menu navigasi sesuai role -----
// Tamu: Login + Register | Customer: nama + Logout | Admin: Dashboard + nama + Logout
function setupAuthNav() {
  const list = document.querySelector("#main-nav ul");
  if (!list) {
    return;
  }

  const user = getCurrentUser();
  const currentFile = window.location.pathname.split("/").pop() || "index.html";

  function addLink(label, href, id) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.textContent = label;
    link.href = href;
    link.id = id;
    if (href === currentFile) {
      link.setAttribute("aria-current", "page");
    }
    item.appendChild(link);
    list.appendChild(item);
    return link;
  }

  if (user === null) {
    addLink("Login", "login.html", "nav-login");
    addLink("Register", "register.html", "nav-register");
    return;
  }

  if (user.role === "admin") {
    addLink("Dashboard", "admin.html", "nav-dashboard");
  }

  // Nama akun (bukan tautan). textContent otomatis aman dari HTML.
  const nameItem = document.createElement("li");
  const nameLabel = document.createElement("span");
  nameLabel.className = "nav-user";
  nameLabel.id = "nav-user";
  nameLabel.textContent = user.name;
  nameLabel.title = user.email + " (" + user.role + ")";
  nameItem.appendChild(nameLabel);
  list.appendChild(nameItem);

  const logoutLink = addLink("Logout", "login.html", "nav-logout");
  logoutLink.addEventListener("click", function (event) {
    event.preventDefault();
    logoutUser();
    setFlash("Anda sudah logout.", "success");
    window.location.href = "index.html";
  });
}


/* ========== CONTACT FORM ========== */
document.addEventListener("DOMContentLoaded", () => {
  const contactForm = document.getElementById("contact-form");

  if (contactForm) {
    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const name = document.getElementById("contact-name").value.trim();
      const email = document.getElementById("contact-email").value.trim();
      const subject = document.getElementById("contact-subject").value.trim();
      const message = document.getElementById("contact-message").value.trim();

      if (!name || !email || !subject || !message) {
        alert("Mohon lengkapi semua kolom.");
        return;
      }

      const body = `Nama: ${name}\nEmail: ${email}\n\nPesan:\n${message}`;

      const mailto = `mailto:info@veltron.test?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

      alert("Aplikasi email akan dibuka. Email ini masih berupa simulasi dan belum terkirim.");

      window.location.href = mailto;
    });
  }
});


/* =====================================================
   CUSTOMER REVIEWS - TAMPILAN DI HALAMAN HOME
===================================================== */

function renderCustomerReviews() {
  const container = document.getElementById("contact-reviews-list");

  // Berhenti jika bukan halaman yang memiliki bagian ulasan
  if (!container) return;

  // Ambil booking yang memiliki ulasan dan status Completed
  const reviews = getBookings()
    .filter(function (booking) {
      return booking &&
        booking.status === "Completed" &&
        booking.review &&
        Number(booking.review.rating) >= 1 &&
        Number(booking.review.rating) <= 5 &&
        typeof booking.review.comment === "string";
    })
    .sort(function (a, b) {
      return new Date(b.review.createdAt) - new Date(a.review.createdAt);
    });

  // Tampilkan pesan jika belum ada ulasan
  if (reviews.length === 0) {
    container.innerHTML =
      '<p class="review-empty">Belum ada ulasan pelanggan. Jadilah pelanggan pertama yang berbagi pengalaman!</p>';
    return;
  }

  // Tampilkan maksimal 6 ulasan terbaru
  const latestReviews = reviews.slice(0, 6);

  let html = '<div class="contact-review-grid">';

  latestReviews.forEach(function (booking) {
    const review = booking.review;

    const date = review.createdAt
      ? formatDateID(toLocalDateString(review.createdAt))
      : "";

    html +=
      '<article class="contact-review-card">' +
        '<div class="contact-review-stars" aria-label="Rating ' +
          Number(review.rating) + ' dari 5">' +
          starsText(review.rating) +
        '</div>' +

        '<p>' + escapeHtml(review.comment) + '</p>' +

        '<strong>' + escapeHtml(booking.customerName || "Pelanggan VELTRON") + '</strong>' +

        '<small>' +
          escapeHtml(booking.serviceName || "Layanan VELTRON MOTORS") +
          (date ? ' · ' + escapeHtml(date) : '') +
        '</small>' +
      '</article>';
  });

  html += '</div>';

  container.innerHTML = html;
}

/* ==========================================================================
   5. INISIALISASI
   ========================================================================== */
document.addEventListener("DOMContentLoaded", function () {
  setupAuthNav();
  setupNavToggle();
  renderServices();
  renderCustomerReviews();
  setFooterYear();
  showFlash();
});
