// transactionController.js

const Transaction = require("../models/transactionModel");
const jwt = require("jsonwebtoken");

// Helper function untuk mendapatkan userId dari token
const getUserIdFromToken = (req) => {
  try {
    const token = req.cookies.token;
    if (!token) return null;

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey");
    return decoded.userId;
  } catch (err) {
    console.error("Error decoding token:", err);
    return null;
  }
};

// Save Transaction
exports.saveTransaction = async (req, res) => {
  try {
    console.log("=== SAVE TRANSACTION START ===");
    console.log("Request body:", req.body);
    console.log("Cookies:", req.cookies);

    const {
      orderId,
      transactionId,
      status,
      total,
      items,
      paymentType,
      transactionTime,
      errorMessage,
    } = req.body;

    // Validasi data
    if (!orderId || !status || !total) {
      console.log("Missing required fields");
      return res.status(400).json({
        success: false,
        message: "Missing required fields: orderId, status, or total",
      });
    }

    // Ambil user ID dari token
    const userId = getUserIdFromToken(req);
    console.log("User ID from token:", userId);

    if (!userId) {
      console.log("User not authenticated");
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    // Data untuk disimpan
    const transactionData = {
      userId: userId,
      orderId: orderId,
      transactionId: transactionId || null,
      status: status,
      total: total,
      items: JSON.stringify(items),
      paymentType: paymentType || null,
      transactionTime: transactionTime || new Date().toISOString(),
      errorMessage: errorMessage || null,
    };

    console.log("Transaction data to save:", transactionData);

    // Simpan ke database menggunakan model
    const result = await Transaction.create(transactionData);
    console.log("Database insert result:", result);

    res.json({
      success: true,
      message: "Transaction saved successfully",
      transactionId: result.insertId,
    });

    console.log("=== SAVE TRANSACTION SUCCESS ===");
  } catch (error) {
    console.error("=== SAVE TRANSACTION ERROR ===");
    console.error("Error details:", error);
    console.error("Error stack:", error.stack);

    res.status(500).json({
      success: false,
      message: "Failed to save transaction",
      error: error.message,
    });
  }
};

// Get Transaction History
exports.getTransactionHistory = (req, res) => {
  try {
    console.log("=== GET TRANSACTION HISTORY START ===");
    console.log("Cookies:", req.cookies);

    // Ambil user ID dari token
    const userId = getUserIdFromToken(req);
    console.log("User ID from token:", userId);

    if (!userId) {
      console.log("User not authenticated");
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    // Query menggunakan model
    Transaction.getByUserId(userId, (err, transactions) => {
      if (err) {
        console.error("Get transaction history error:", err);
        console.error("Error stack:", err.stack);
        return res.status(500).json({
          success: false,
          message: "Failed to fetch transaction history",
          error: err.message,
        });
      }

      console.log("Transactions found:", transactions.length);
      console.log("Transactions data:", transactions);

      res.json({
        success: true,
        data: transactions || [],
      });

      console.log("=== GET TRANSACTION HISTORY SUCCESS ===");
    });
  } catch (error) {
    console.error("=== GET TRANSACTION HISTORY ERROR ===");
    console.error("Error details:", error);
    console.error("Error stack:", error.stack);

    res.status(500).json({
      success: false,
      message: "Failed to fetch transaction history",
      error: error.message,
    });
  }
};

// Get Transaction Detail
exports.getTransactionDetail = (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = getUserIdFromToken(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    Transaction.getByOrderId(orderId, userId, (err, transactions) => {
      if (err) {
        console.error("Get transaction detail error:", err);
        return res.status(500).json({
          success: false,
          message: "Failed to fetch transaction detail",
          error: err.message,
        });
      }

      if (!transactions || transactions.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Transaction not found",
        });
      }

      res.json({
        success: true,
        data: transactions[0],
      });
    });
  } catch (error) {
    console.error("Get transaction detail error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch transaction detail",
      error: error.message,
    });
  }
};

// Update Transaction Status (untuk webhook Midtrans)
exports.updateTransactionStatus = (req, res) => {
  try {
    const {
      order_id,
      transaction_status,
      fraud_status,
      payment_type,
      transaction_time,
    } = req.body;

    // Tentukan status berdasarkan response Midtrans
    let status = "pending";

    if (transaction_status === "capture") {
      status = fraud_status === "accept" ? "success" : "failed";
    } else if (transaction_status === "settlement") {
      status = "success";
    } else if (["cancel", "deny", "expire"].includes(transaction_status)) {
      status = "failed";
    }

    const updateData = {
      status: status,
      paymentType: payment_type,
      transactionTime: transaction_time,
    };

    Transaction.updateStatus(order_id, updateData, (err, results) => {
      if (err) {
        console.error("Update transaction status error:", err);
        return res.status(500).json({
          success: false,
          message: "Failed to update transaction status",
          error: err.message,
        });
      }

      res.json({
        success: true,
        message: "Transaction status updated",
        affectedRows: results.affectedRows,
      });
    });
  } catch (error) {
    console.error("Update transaction status error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update transaction status",
      error: error.message,
    });
  }
};

// Get All Transactions (untuk admin dashboard)
exports.showTransactionListDashboard = async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) {
      return res.redirect("/auth?status=error&message=You+must+login+first.");
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey");
    const userId = decoded.userId;

    // Cek apakah user adalah admin
    const Users = require("../models/userModel");
    Users.getById(userId, (err, userData) => {
      if (err || !userData || userData.length === 0) {
        return res.redirect("/auth?status=error&message=Invalid+user.");
      }

      const user = userData[0];

      // Jika bukan admin, redirect
      if (user.role !== "admin") {
        return res.redirect("/dashboard?status=error&message=Access+denied.");
      }

      // Ambil semua transaksi
      Transaction.getAll((err, transactions) => {
        if (err) {
          console.error("Error fetching transactions:", err);
          return res.status(500).send("Database error");
        }

        res.render("dashboard/transaction", {
          id: "dashboardTransaction",
          title: "Transaction List",
          layout: "layout/dashboardLayout",
          data: transactions,
          dataUser: user,
        });
      });
    });
  } catch (err) {
    console.error("Error in showTransactionListDashboard:", err);
    res.clearCookie("token");
    return res.redirect("/auth?status=error&message=Invalid+or+expired+token.");
  }
};

module.exports = exports;
