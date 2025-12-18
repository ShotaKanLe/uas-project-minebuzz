const News = require("../models/newsModel");
const Users = require("../models/userModel");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { data } = require("autoprefixer");
const jwt = require("jsonwebtoken");

// Konfigurasi Multer untuk upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "public/uploads/news"),
  filename: (req, file, cb) => {
    const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  },
});

const isLogin = (req) => {
  if (req.cookies.token) {
    return true;
  } else {
    return false;
  }
};

const getUserData = async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) {
      return res.redirect("/auth?status=error&message=You+must+login+first.");
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey");
    req.user = decoded;

    const user = await new Promise((resolve, reject) => {
      // Gunakan decoded.userId, bukan decoded.id
      Users.getById(decoded.userId, (err, results) => {
        if (err) return reject(err);
        if (!results || results.length === 0) return resolve(null);
        resolve(results[0]);
      });
    });

    return user;
  } catch (err) {
    console.error("Error getting user data:", err);
    res.clearCookie("token");
    return res.redirect("/auth?status=error&message=Invalid+or+expired+token.");
  }
};

exports.upload = multer({ storage });

exports.showNewsList = (req, res) => {
  News.getAll((err, results) => {
    if (err) {
      console.error("Error fetching news:", err);
      return res.status(500).send("Database error");
    }

    res.render("pages/news", {
      id: "newsHome",
      title: "Latest News",
      layout: "layout/layout",
      data: results,
      isLogin: isLogin(req),
    });
  });
};

exports.showNewsListDashboard = async (req, res) => {
  try {
    const [news, user] = await Promise.all([
      new Promise((resolve, reject) => {
        News.getAll((err, results) => {
          if (err) return reject(err);
          resolve(results);
        });
      }),
      getUserData(req, res),
    ]);

    // console.log(news);
    // console.log("User data in dashboard:", user);

    res.render("dashboard/news", {
      id: "dashboardNews",
      title: "News List",
      layout: "layout/dashboardLayout",
      data: news,
      dataUser: user,
    });
  } catch (err) {
    console.error("Error fetching data:", err);
    res.status(500).send("Database error");
  }
};

// API JSON handlers

exports.getNewsList = (req, res) => {
  newsList = News.getAll((err, results) => {
    if (err) {
      console.error("Error fetching news:", err);
      return res.status(500).send("Database error");
    }

    return res.json(newsList);
  });
};

// Tambah data
exports.addNews = async (req, res) => {
  try {
    const { newsTitle, newsContent, newsCategory } = req.body;
    const newsImg = req.file ? req.file.filename : "";

    const token = req.cookies.token;

    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey");

      // console.log("Decoded:", decoded);

      const newItem = {
        newsTitle,
        newsContent,
        newsCategory: newsCategory || "General",
        newsImg,
        userId: decoded.userId,
        createdAt: new Date(),
      };

      await News.create(newItem);
      res.redirect(
        "/dashboard/news?status=success&message=News+successfully+added"
      );
    }
  } catch (err) {
    console.error("Error adding news:", err);
    res.redirect("/dashboard/news?status=error&message=Failed+to+add+news");
  }
};

exports.updateNews = (req, res) => {
  const newsId = req.params.newsId; // ambil dari param route
  const { newsTitle, newsContent, newsCategory } = req.body;
  const newsImg = req.file ? req.file.filename : "";

  News.getById(newsId, (err, oldData) => {
    if (err) {
      console.error("Error fetching old news:", err);
      return res.redirect(
        "/dashboard/news?status=error&message=Database+error"
      );
    }

    if (!oldData) {
      return res.redirect(
        "/dashboard/news?status=error&message=News+not+found"
      );
    }

    oldData = oldData[0];

    // Siapkan data update
    const updatedItem = {
      newsTitle,
      newsContent,
      newsCategory: newsCategory || "General",
      userId: oldData.userId,
      updatedAt: oldData.createdAt,
      newsImg: oldData.newsImg,
    };

    const isHasNoImg = newsImg === "";

    // res.send(isHasNoImg);

    // Jika ada gambar baru, update newsImg dan hapus gambar lama
    if (!isHasNoImg) {
      updatedItem.newsImg = newsImg;

      if (oldData.newsImg) {
        const oldImagePath = path.resolve(
          "public/uploads/news",
          oldData.newsImg
        );
        fs.access(oldImagePath, fs.constants.F_OK, (err) => {
          if (!err) {
            fs.unlink(oldImagePath, (err) => {
              if (err) console.error("Failed to delete old image:", err);
              else console.log("Old image deleted:", oldData.newsImg);
            });
          }
        });
      }
    }
    // Jika tidak ada gambar baru, jangan update field newsImg → tetap pakai lama

    // Update database
    News.update(newsId, updatedItem, (err) => {
      if (err) {
        console.error("Error updating news:", err);
        return res.redirect(
          "/dashboard/news?status=error&message=Database+error"
        );
      }

      res.redirect(
        "/dashboard/news?status=success&message=News+successfully+updated"
      );
    });
  });
};

exports.deleteNews = (req, res) => {
  const { newsId } = req.params;

  News.getById(newsId, (err, oldData) => {
    if (err) {
      console.error("Error fetching old news:", err);
      return res.redirect(
        "/dashboard/news?status=error&message=Database+error"
      );
    }

    if (!oldData || oldData.length === 0) {
      return res.redirect(
        "/dashboard/news?status=error&message=News+not+found"
      );
    }

    oldData = oldData[0];

    if (oldData.newsImg) {
      const oldImagePath = path.resolve("public/uploads/news", oldData.newsImg);

      fs.access(oldImagePath, fs.constants.F_OK, (err) => {
        if (!err) {
          fs.unlink(oldImagePath, (err) => {
            if (err) console.error("Failed to delete image file:", err);
            else console.log("Image deleted:", oldData.newsImg);
          });
        }
      });
    }

    News.delete(newsId, (err, results) => {
      if (err) {
        console.error("Error deleting news:", err);
        return res.redirect(
          "/dashboard/news?status=error&message=Database+error"
        );
      }

      res.redirect(
        "/dashboard/news?status=success&message=News+successfully+deleted"
      );
    });
  });
};

exports.testResponse = (req, res) => {
  res.json({ message: "Test response from newsController" });
};
