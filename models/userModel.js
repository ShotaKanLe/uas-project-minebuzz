const db = require("../config/db");

const Users = {
  // [FUNGSI DARI KODE USER MODEL SEBELUMNYA]
  getAll: (callback) => {
    // Mengubah urutan ORDER BY dari 'id' ke 'userId' (asumsi id adalah userId)
    const sql = `SELECT userId, mcUUID, nickname, email, role, img FROM user ORDER BY userId ASC`;
    db.query(sql, callback);
  },

  // [FUNGSI DARI KODE USER MODEL SEBELUMNYA]
  getByNickname: (nickname, callback) => {
    const sql = `SELECT * FROM user WHERE nickname = ?`;
    db.query(sql, [nickname], callback);
  },

  // [FUNGSI DARI KODE USER MODEL SEBELUMNYA]
  getById: (userId, callback) => {
    const sql = `SELECT * FROM user WHERE userId = ?`;
    db.query(sql, [userId], callback);
  },

  // [FUNGSI CREATE DIPERBARUI & DIUBAH MENJADI PROMISE]
  // Digunakan untuk pendaftaran user baru atau penambahan oleh admin
  create: (data) => {
    return new Promise((resolve, reject) => {
      const sql = `
                INSERT INTO user 
                (mcUUID, nickname, email, password, role, img) 
                VALUES (?, ?, ?, ?, ?, ?)
            `;
      db.query(
        sql,
        [
          data.mcUUID,
          data.nickname,
          data.email,
          data.password,
          data.role,
          data.img,
        ],
        (err, results) => (err ? reject(err) : resolve(results))
      );
    });
  },

  // [FUNGSI UPDATE YANG LEBIH LENGKAP - DIGUNAKAN UNTUK ADMIN]
  // Fungsi ini mencakup pembaruan password dan role (untuk admin)
  updateAdmin: (userId, data, callback) => {
    const sql = `
            UPDATE user SET
                nickname = ?,
                email = ?,
                password = ?,
                role = ?,
                mcUUID = ?,
                img = ?
            WHERE userId = ?
        `;
    db.query(
      sql,
      [
        data.nickname,
        data.email,
        data.password,
        data.role,
        data.mcUUID,
        data.img,
        userId,
      ],
      (err, results) => callback(err, results)
    );
  },

  // [FUNGSI UPDATE DARI KODE USER MODEL SEBELUMNYA - DIGUNAKAN UNTUK PROFIL]
  // Fungsi ini dipertahankan, namun diberi nama 'updateProfile' agar lebih jelas,
  // dan hanya mengupdate field profil (tanpa password dan role)
  updateProfile: (userId, data, callback) => {
    const sql = `
            UPDATE user SET
                nickname = ?,
                email = ?,
                mcUUID = ?,
                img = ?
            WHERE userId = ?
        `;
    db.query(
      sql,
      [data.nickname, data.email, data.mcUUID, data.img, userId],
      (err, results) => callback(err, results)
    );
  },

  // [FUNGSI DELETE DITAMBAHKAN DARI REFERENSI NEWS MODEL]
  delete: (userId, callback) => {
    const sql = `DELETE FROM user WHERE userId = ?`;
    db.query(sql, [userId], (err, results) => {
      if (err) return callback(err, null);
      callback(null, results);
    });
  },
};

module.exports = Users;
