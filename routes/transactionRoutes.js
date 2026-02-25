// routes/transactionRoutes.js

const express = require("express");
const router = express.Router();
const transactionController = require("../controllers/transactionController");

// Middleware sederhana untuk cek authentication via cookie
const isAuthenticated = (req, res, next) => {
  console.log("=== AUTH MIDDLEWARE ===");
  console.log("Cookies:", req.cookies);
  console.log("Has token:", !!req.cookies.token);

  if (req.cookies.token) {
    console.log("User authenticated");
    return next();
  }

  console.log("User NOT authenticated");
  return res.status(401).json({
    success: false,
    message: "Unauthorized - No token found",
  });
};

// ============================================
// API ROUTES (untuk frontend AJAX/Fetch)
// ============================================

// Save transaction (dipanggil dari frontend setelah payment)
router.post("/save", isAuthenticated, transactionController.saveTransaction);

// Get transaction history untuk user yang sedang login
router.get(
  "/history",
  isAuthenticated,
  transactionController.getTransactionHistory
);

// Get transaction detail by order ID
router.get(
  "/detail/:orderId",
  isAuthenticated,
  transactionController.getTransactionDetail
);

// Update transaction status (untuk Midtrans webhook)
// Catatan: Route ini tidak memerlukan authentication karena dipanggil oleh Midtrans
router.post("/webhook", transactionController.updateTransactionStatus);

// ============================================
// DASHBOARD ROUTES (untuk admin)
// ============================================

// Tampilkan halaman daftar transaksi di dashboard (hanya untuk admin)
// Route ini bisa ditambahkan ke file routes utama dashboard Anda
// Contoh: router.get('/dashboard/transaction', isAuthenticated, transactionController.showTransactionListDashboard);

module.exports = router;

// ============================================
// INTEGRASI KE APP.JS / SERVER.JS
// ============================================

/*
// Tambahkan di app.js atau server.js Anda:

const transactionRoutes = require('./routes/transactionRoutes');

// ... middleware lainnya ...

// Register transaction routes
app.use('/transaction', transactionRoutes);

// ... kode lainnya ...
*/

// ============================================
// ROUTE UNTUK DASHBOARD (OPSIONAL)
// ============================================

/*
// Jika Anda ingin menambahkan halaman dashboard transaksi untuk admin,
// tambahkan route berikut di file routes dashboard Anda:

// Di file routes/dashboardRoutes.js atau routes/index.js:

const transactionController = require('../controllers/transactionController');

// Halaman daftar transaksi (hanya admin)
router.get('/dashboard/transaction', isAuthenticated, transactionController.showTransactionListDashboard);

*/
