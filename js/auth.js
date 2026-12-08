/* ==========================================================================
   auth.js — khusus halaman Login dan Register
   Membutuhkan main.js (getUsers, saveUsers, findUserByEmail, loginUser,
   hashPassword, ensureAdminAccount, setFlash, showNotification, dll.)

   Isi file ini:
   1. Aturan validasi (object + fungsi check, sama polanya dengan booking.js)
   2. Menampilkan / menghapus pesan error
   3. Registrasi pelanggan
   4. Login
   5. Inisialisasi
   ========================================================================== */

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");


/* ==========================================================================
   1. ATURAN VALIDASI
   check(value, form) mengembalikan pesan error ("" artinya valid)
   ========================================================================== */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const LOGIN_RULES = [
  {
    id: "loginEmail",
    check: function (value) {
      if (!EMAIL_PATTERN.test(value)) {
        return "Masukkan email yang valid, contoh: nama@email.com.";
      }
      return "";
    }
  },
  {
    id: "loginPassword",
    check: function (value) {
      if (value === "") {
        return "Password wajib diisi.";
      }
      return "";
    }
  }
];

const REGISTER_RULES = [
  {
    id: "registerName",
    check: function (value) {
      if (value.length < 3) {
        return "Nama wajib diisi, minimal 3 karakter.";
      }
      if (value.length > 50) {
        return "Nama maksimal 50 karakter.";
      }
      return "";
    }
  },
  {
    id: "registerEmail",
    check: function (value) {
      if (!EMAIL_PATTERN.test(value)) {
        return "Masukkan email yang valid, contoh: nama@email.com.";
      }
      if (findUserByEmail(value) !== null) {
        return "Email ini sudah terdaftar. Silakan login.";
      }
      return "";
    }
  },
  {
    id: "registerPassword",
    check: function (value) {
      if (value.length < 8) {
        return "Password minimal 8 karakter.";
      }
      if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
        return "Password harus mengandung huruf dan angka.";
      }
      return "";
    }
  },
  {
    id: "registerConfirm",
    check: function (value) {
      if (value === "") {
        return "Ulangi password Anda.";
      }
      if (value !== document.getElementById("registerPassword").value) {
        return "Konfirmasi password tidak sama.";
      }
      return "";
    }
  }
];

// Nama dan email dirapikan (spasi di tepi dibuang); password dipakai apa adanya
function readFieldValue(fieldId) {
  const value = document.getElementById(fieldId).value;
  return fieldId.indexOf("Password") !== -1 || fieldId === "registerConfirm" ? value : value.trim();
}


/* ==========================================================================
   2. PESAN ERROR
   ========================================================================== */
function showFieldError(fieldId, message) {
  const field = document.getElementById(fieldId);
  const errorBox = document.getElementById(fieldId + "-error");

  errorBox.textContent = message;
  field.classList.toggle("is-invalid", message !== "");
  field.setAttribute("aria-invalid", message !== "" ? "true" : "false");
}

function validateField(rule) {
  const message = rule.check(readFieldValue(rule.id));
  showFieldError(rule.id, message);
  return message === "";
}

// Memeriksa semua aturan. Mengembalikan true hanya jika semua valid.
function validateRules(rules) {
  let allValid = true;
  let firstInvalidId = null;

  for (let i = 0; i < rules.length; i++) {
    if (!validateField(rules[i])) {
      allValid = false;
      if (firstInvalidId === null) {
        firstInvalidId = rules[i].id;
      }
    }
  }

  if (firstInvalidId !== null) {
    document.getElementById(firstInvalidId).focus();
  }
  return allValid;
}

// Kotak peringatan di atas tombol (untuk kegagalan yang bukan milik satu field)
function showFormAlert(alertId, message) {
  const box = document.getElementById(alertId);
  box.textContent = message;
  box.hidden = message === "";
}

// Field yang sudah ditandai salah diperiksa ulang saat pengguna memperbaikinya
function watchFieldsForFix(rules) {
  for (let i = 0; i < rules.length; i++) {
    const rule = rules[i];
    document.getElementById(rule.id).addEventListener("input", function () {
      if (document.getElementById(rule.id).classList.contains("is-invalid")) {
        validateField(rule);
      }
    });
  }
}


/* ==========================================================================
   3. REGISTRASI PELANGGAN
   ========================================================================== */

// Salt acak per akun (teks heksadesimal)
function createSalt() {
  const bytes = new Uint8Array(8);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let salt = "";
  for (let i = 0; i < bytes.length; i++) {
    salt += bytes[i].toString(16).padStart(2, "0");
  }
  return salt;
}

// ID akun pelanggan: USR-0001, USR-0002, ... (nomor terbesar + 1)
function generateUserId(users) {
  let highest = 0;
  for (let i = 0; i < users.length; i++) {
    const id = String(users[i].id);
    if (id.indexOf("USR-") === 0) {
      const number = parseInt(id.slice(4), 10);
      if (number > highest) {
        highest = number;
      }
    }
  }
  return "USR-" + String(highest + 1).padStart(4, "0");
}

function handleRegister(event) {
  event.preventDefault();
  showFormAlert("register-alert", "");

  if (!validateRules(REGISTER_RULES)) {
    return;
  }

  const users = getUsers();
  const salt = createSalt();
  const password = document.getElementById("registerPassword").value;

  // Role SELALU "customer" dan ditentukan di sini, bukan dari form.
  // Admin tidak bisa dibuat lewat halaman ini.
  users.push({
    id: generateUserId(users),
    name: document.getElementById("registerName").value.trim(),
    email: document.getElementById("registerEmail").value.trim().toLowerCase(),
    salt: salt,
    passwordHash: hashPassword(password, salt),
    role: "customer",
    createdAt: new Date().toISOString()
  });

  if (!saveUsers(users)) {
    showFormAlert("register-alert", "Akun gagal disimpan. Penyimpanan browser tidak tersedia.");
    return;
  }

  setFlash("Registrasi berhasil. Silakan login dengan akun Anda.", "success");
  window.location.href = "login.html";
}


/* ==========================================================================
   4. LOGIN
   ========================================================================== */

// Setelah login: admin ke Dashboard, pelanggan ke Home
function goToHomeOfRole(user) {
  window.location.href = user.role === "admin" ? "admin.html" : "index.html";
}

function handleLogin(event) {
  event.preventDefault();
  showFormAlert("login-alert", "");

  if (!validateRules(LOGIN_RULES)) {
    return;
  }

  const user = loginUser(
    document.getElementById("loginEmail").value.trim(),
    document.getElementById("loginPassword").value
  );

  if (user === null) {
    // Pesan sengaja umum: tidak memberi tahu apakah email atau password yang salah
    showFormAlert("login-alert", "Email atau password salah.");
    return;
  }

  setFlash("Selamat datang, " + user.name + ".", "success");
  goToHomeOfRole(user);
}


/* ==========================================================================
   5. INISIALISASI
   ========================================================================== */
function initAuthPages() {
  if (!loginForm && !registerForm) {
    return;   // bukan halaman Login/Register
  }

  // Admin demo dibuat otomatis jika belum ada (tanpa menghapus akun lain)
  ensureAdminAccount();

  // Sudah login? Tidak perlu melihat halaman ini lagi.
  const currentUser = getCurrentUser();
  if (currentUser !== null) {
    goToHomeOfRole(currentUser);
    return;
  }

  if (loginForm) {
    loginForm.addEventListener("submit", handleLogin);
    watchFieldsForFix(LOGIN_RULES);
  }
  if (registerForm) {
    registerForm.addEventListener("submit", handleRegister);
    watchFieldsForFix(REGISTER_RULES);
  }
}

document.addEventListener("DOMContentLoaded", initAuthPages);
