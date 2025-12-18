const db = require("../config/db");

const Store = {
  // Fungsi untuk mendapatkan semua data Store Item
  getAll: (callback) => {
    const sql = `SELECT 
      itemId,
      itemName,
      itemLink,
      itemDesc,
      price,
      promo,
      itemImg
    FROM store
    ORDER BY itemId DESC`; // Urutkan berdasarkan ID terbaru
    db.query(sql, callback);
  },

  // Fungsi untuk mendapatkan data Store Item berdasarkan ID
  getById: (id, callback) => {
    const sql = `SELECT 
      itemId,
      itemName,
      itemLink,
      itemDesc,
      price,
      promo,
      itemImg
    FROM store
    WHERE itemId = ?`;
    db.query(sql, [id], callback);
  },

  // Fungsi untuk membuat (menambahkan) data Store Item baru
  create: (data) => {
    return new Promise((resolve, reject) => {
      const sql = `
        INSERT INTO store 
        (itemName, itemLink, itemDesc, price, promo, itemImg)
        VALUES (?, ?, ?, ?, ?, ?)
      `;
      db.query(
        sql,
        [
          data.itemName,
          data.itemLink,
          data.itemDesc,
          data.price,
          data.promo,
          data.itemImg,
        ],
        (err, results) => (err ? reject(err) : resolve(results))
      );
    });
  },

  // Fungsi untuk memperbarui data Store Item
  update: (id, data, callback) => {
    const sql = `
      UPDATE store SET 
      itemName = ?, 
      itemLink = ?, 
      itemDesc = ?, 
      price = ?,
      promo = ?,
      itemImg = ?
      WHERE itemId = ?
    `;
    db.query(
      sql,
      [
        data.itemName,
        data.itemLink,
        data.itemDesc,
        data.price,
        data.promo,
        data.itemImg,
        id,
      ],
      (err, results) => callback(err, results)
    );
  },

  // Fungsi untuk menghapus data Store Item
  delete: (id, callback) => {
    const sql = `DELETE FROM store WHERE itemId = ?`;
    db.query(sql, [id], (err, results) => {
      if (err) return callback(err, null);
      callback(null, results);
    });
  },
};

module.exports = Store;
