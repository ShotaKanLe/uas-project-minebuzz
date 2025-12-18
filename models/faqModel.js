const db = require("../config/db");

const FAQ = {
  // Fungsi untuk mendapatkan semua data FAQ
  getAll: (callback) => {
    const sql = `SELECT 
      f.faqId,
      f.question,
      f.answer,
      u.nickname,
      u.userId
    FROM faq f
    JOIN user u ON f.userId = u.userId
    ORDER BY f.faqId DESC`; // Urutkan berdasarkan ID terbaru
    db.query(sql, callback);
  },

  // Fungsi untuk mendapatkan data FAQ berdasarkan ID
  getById: (id, callback) => {
    const sql = `SELECT 
      f.faqId,
      f.question,
      f.answer,
      u.nickname,
      u.userId
    FROM faq f
    JOIN user u ON f.userId = u.userId
    WHERE f.faqId = ?`;
    db.query(sql, [id], callback);
  },

  // Fungsi untuk membuat (menambahkan) data FAQ baru
  create: (data) => {
    return new Promise((resolve, reject) => {
      const sql = `
        INSERT INTO faq 
        (question, answer, userId)
        VALUES (?, ?, ?)
      `;
      db.query(sql, [data.question, data.answer, data.userId], (err, results) =>
        err ? reject(err) : resolve(results)
      );
    });
  },

  // Fungsi untuk memperbarui data FAQ
  update: (id, data, callback) => {
    const sql = `
      UPDATE faq SET 
      question = ?, 
      answer = ?
      WHERE faqId = ?
    `;
    db.query(sql, [data.question, data.answer, id], (err, results) =>
      callback(err, results)
    );
  },

  // Fungsi untuk menghapus data FAQ
  delete: (id, callback) => {
    const sql = `DELETE FROM faq WHERE faqId = ?`;
    db.query(sql, [id], (err, results) => {
      if (err) return callback(err, null);
      callback(null, results);
    });
  },
};

module.exports = FAQ;
