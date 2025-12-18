const db = require("../config/db");

const News = {
  getAll: (callback) => {
    const sql = `SELECT 
      news.newsId,
      news.newsTitle,
      news.newsContent,
      news.newsImg,
      news.newsCategory,
      user.nickname,
      user.userId,
      news.createdAt
    FROM news
    JOIN user ON news.userId = user.userId
    ORDER BY news.createdAt DESC`;
    db.query(sql, callback);
  },

  getById: (id, callback) => {
    const sql = `SELECT 
      news.newsId,
      news.newsTitle,
      news.newsContent,
      news.newsImg,
      news.newsCategory,
      user.nickname,
      user.userId,
      news.createdAt
    FROM news
    JOIN user ON news.userId = user.userId
    WHERE news.newsId = ?`;
    db.query(sql, [id], callback);
  },

  create: (data) => {
    return new Promise((resolve, reject) => {
      const sql = `
      INSERT INTO news 
      (newsTitle, newsContent, newsCategory, newsImg, userId, createdAt)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
      db.query(
        sql,
        [
          data.newsTitle,
          data.newsContent,
          data.newsCategory,
          data.newsImg,
          data.userId,
          data.createdAt,
        ],
        (err, results) => (err ? reject(err) : resolve(results))
      );
    });
  },

  update: (id, data, callback) => {
    const sql = `
    UPDATE news SET 
    newsTitle = ?, 
    newsContent = ?, 
    newsCategory = ?, 
    newsImg = ?
    WHERE newsId = ?
  `;
    db.query(
      sql,
      [data.newsTitle, data.newsContent, data.newsCategory, data.newsImg, id],
      (err, results) => callback(err, results)
    );
  },

  delete: (id, callback) => {
    const sql = `DELETE FROM news WHERE newsId = ?`;
    db.query(sql, [id], (err, results) => {
      if (err) return callback(err, null);
      callback(null, results);
    });
  },
};

module.exports = News;
