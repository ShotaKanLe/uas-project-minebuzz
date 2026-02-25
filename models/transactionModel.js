// models/transactionModel.js

const db = require("../config/db");

const Transaction = {
  // Get semua transaksi (untuk admin)
  getAll: (callback) => {
    const sql = `
      SELECT 
        t.transactionId,
        t.userId,
        t.orderId,
        t.transactionId as midtransTransactionId,
        t.status,
        t.total,
        t.items,
        t.paymentType,
        t.transactionTime,
        t.errorMessage,
        t.createdAt,
        t.updatedAt,
        u.nickname,
        u.email
      FROM transactions t
      LEFT JOIN user u ON t.userId = u.userId
      ORDER BY t.createdAt DESC
    `;
    db.query(sql, callback);
  },

  // Get transaksi berdasarkan userId
  getByUserId: (userId, callback) => {
    console.log("=== MODEL getByUserId ===");
    console.log("User ID:", userId);

    const sql = `
      SELECT 
        transactionId,
        userId,
        orderId,
        status,
        total,
        items,
        paymentType,
        createdAt
      FROM transactions
      WHERE userId = ?
      ORDER BY createdAt DESC
      LIMIT 50
    `;

    console.log("SQL:", sql);
    console.log("Params:", [userId]);

    db.query(sql, [userId], (err, results) => {
      if (err) {
        console.error("Database query error:", err);
        return callback(err, null);
      }
      console.log("Query results count:", results.length);
      console.log("Query results:", results);
      callback(null, results);
    });
  },

  // Get transaksi berdasarkan orderId dan userId
  getByOrderId: (orderId, userId, callback) => {
    const sql = `
      SELECT 
        transactionId,
        orderId,
        transactionId as midtransTransactionId,
        status,
        total,
        items,
        paymentType,
        transactionTime,
        errorMessage,
        createdAt,
        updatedAt
      FROM transactions
      WHERE orderId = ? AND userId = ?
      LIMIT 1
    `;
    db.query(sql, [orderId, userId], callback);
  },

  // Get transaksi berdasarkan transactionId (Midtrans)
  getByTransactionId: (transactionId, callback) => {
    const sql = `
      SELECT 
        transactionId,
        userId,
        orderId,
        transactionId as midtransTransactionId,
        status,
        total,
        items,
        paymentType,
        transactionTime,
        errorMessage,
        createdAt,
        updatedAt
      FROM transactions
      WHERE transactionId = ?
      LIMIT 1
    `;
    db.query(sql, [transactionId], callback);
  },

  // Create transaksi baru (menggunakan Promise)
  create: (data) => {
    return new Promise((resolve, reject) => {
      console.log("=== TRANSACTION MODEL CREATE ===");
      console.log("Data to insert:", data);

      const sql = `
        INSERT INTO transactions 
        (userId, orderId, status, total, items, paymentType, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, NOW())
      `;

      const values = [
        data.userId,
        data.orderId,
        data.status,
        data.total,
        data.items,
        data.paymentType,
      ];

      console.log("SQL:", sql);
      console.log("Values:", values);

      db.query(sql, values, (err, results) => {
        if (err) {
          console.error("Database error:", err);
          return reject(err);
        }
        console.log("Insert success:", results);
        resolve(results);
      });
    });
  },

  // Update status transaksi (untuk webhook Midtrans)
  updateStatus: (orderId, data, callback) => {
    const sql = `
      UPDATE transactions 
      SET 
        status = ?,
        paymentType = ?,
        transactionTime = ?,
        updatedAt = NOW()
      WHERE orderId = ?
    `;
    db.query(
      sql,
      [data.status, data.paymentType, data.transactionTime, orderId],
      callback
    );
  },

  // Update transaksi (full update untuk admin)
  update: (transactionId, data, callback) => {
    const sql = `
      UPDATE transactions 
      SET 
        status = ?,
        total = ?,
        items = ?,
        paymentType = ?,
        transactionTime = ?,
        errorMessage = ?,
        updatedAt = NOW()
      WHERE transactionId = ?
    `;
    db.query(
      sql,
      [
        data.status,
        data.total,
        data.items,
        data.paymentType,
        data.transactionTime,
        data.errorMessage,
        transactionId,
      ],
      callback
    );
  },

  // Delete transaksi (untuk admin)
  delete: (transactionId, callback) => {
    const sql = `DELETE FROM transactions WHERE transactionId = ?`;
    db.query(sql, [transactionId], (err, results) => {
      if (err) return callback(err, null);
      callback(null, results);
    });
  },

  // Get statistik transaksi user
  getStatsByUserId: (userId, callback) => {
    const sql = `
      SELECT 
        COUNT(*) as totalTransactions,
        SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) as successCount,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pendingCount,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failedCount,
        SUM(CASE WHEN status = 'success' THEN total ELSE 0 END) as totalSpent
      FROM transactions
      WHERE userId = ?
    `;
    db.query(sql, [userId], callback);
  },

  // Get statistik transaksi keseluruhan (untuk admin)
  getOverallStats: (callback) => {
    const sql = `
      SELECT 
        COUNT(*) as totalTransactions,
        SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) as successCount,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pendingCount,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failedCount,
        SUM(CASE WHEN status = 'success' THEN total ELSE 0 END) as totalRevenue,
        COUNT(DISTINCT userId) as totalCustomers
      FROM transactions
    `;
    db.query(sql, callback);
  },
};

module.exports = Transaction;
