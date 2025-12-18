const db = require("../config/db");

const Gamemode = {
  // Fungsi untuk mendapatkan semua data gamemode
  getAll: (callback) => {
    const sql = `SELECT * FROM gamemode ORDER BY gamemodeId ASC`;
    db.query(sql, callback);
  },

  // Fungsi untuk mendapatkan data gamemode berdasarkan ID
  getById: (id, callback) => {
    const sql = `SELECT * FROM gamemode WHERE gamemodeId = ?`;
    db.query(sql, [id], callback);
  },

  // Fungsi untuk membuat (menambahkan) data gamemode baru
  create: (data) => {
    return new Promise((resolve, reject) => {
      const sql = `
        INSERT INTO gamemode 
        (gamemodeName, gamemodeDesc, serverIP, gamemodeImg)
        VALUES (?, ?, ?, ?)
      `;
      db.query(
        sql,
        [data.gamemodeName, data.gamemodeDesc, data.serverIP, data.gamemodeImg],
        (err, results) => (err ? reject(err) : resolve(results))
      );
    });
  },

  // Fungsi untuk memperbarui data gamemode
  update: (id, data, callback) => {
    const sql = `
      UPDATE gamemode SET 
      gamemodeName = ?, 
      gamemodeDesc = ?, 
      serverIP = ?, 
      gamemodeImg = ?
      WHERE gamemodeId = ?
    `;
    db.query(
      sql,
      [
        data.gamemodeName,
        data.gamemodeDesc,
        data.serverIP,
        data.gamemodeImg,
        id,
      ],
      (err, results) => callback(err, results)
    );
  },

  // Fungsi untuk menghapus data gamemode
  delete: (id, callback) => {
    const sql = `DELETE FROM gamemode WHERE gamemodeId = ?`;
    db.query(sql, [id], (err, results) => {
      if (err) return callback(err, null);
      callback(null, results);
    });
  },
};

module.exports = Gamemode;
