const Store = require("../models/storeModel"); // Ubah model dari News ke Store
const Users = require("../models/userModel");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const jwt = require("jsonwebtoken");

// Konfigurasi Multer untuk upload
const storage = multer.diskStorage({
  // Ubah direktori tujuan upload ke 'store'
  destination: (req, file, cb) => cb(null, "public/uploads/store"),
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

// --- VIEW HANDLERS ---

// Untuk halaman publik Store (jika ada)
exports.showStoreList = (req, res) => {
  Store.getAll((err, results) => {
    // Gunakan Store Model
    if (err) {
      console.error("Error fetching store items:", err);
      return res.status(500).send("Database error");
    }

    res.render("pages/store", {
      id: "storeHome",
      title: "Store",
      layout: "layout/layout",
      data: results,
      isLogin: isLogin(req),
    });
  });
};

// Untuk dashboard
exports.showStoreListDashboard = async (req, res) => {
  try {
    const [items, user] = await Promise.all([
      // Ubah variabel 'news' menjadi 'items'
      new Promise((resolve, reject) => {
        Store.getAll((err, results) => {
          // Gunakan Store Model
          if (err) return reject(err);
          resolve(results);
        });
      }),
      getUserData(req, res),
    ]);

    if (!user) {
      return; // Hentikan eksekusi karena redirect sudah dipanggil di getUserData
    }

    // console.log("User data in dashboard:", user);

    res.render("dashboard/store", {
      // Ubah path view
      id: "dashboardStore",
      title: "Store Items List",
      layout: "layout/dashboardLayout",
      data: items, // Kirim data Store
      dataUser: user,
    });
  } catch (err) {
    console.error("Error fetching data:", err);
    res.status(500).send("Database error");
  }
};

// --- API JSON HANDLERS ---

exports.getStoreList = (req, res) => {
  Store.getAll((err, results) => {
    // Gunakan Store Model
    if (err) {
      console.error("Error fetching store items:", err);
      return res.status(500).send("Database error");
    }

    return res.json(results);
  });
};

// --- CRUD HANDLERS ---

// Tambah data
exports.addItem = async (req, res) => {
  try {
    // Sesuaikan dengan field Store
    const { itemName, itemLink, itemDesc, price, promo } = req.body;
    const itemImg = req.file ? req.file.filename : ""; // Sesuaikan nama file upload

    // Konversi price dan promo ke tipe numerik
    const priceNum = parseInt(price) || 0;
    const promoNum = parseInt(promo) || 0;

    // Tidak perlu token/decoded.userId karena tidak ada hubungan ke tabel user

    const newItem = {
      itemName,
      itemLink,
      itemDesc,
      price: priceNum,
      promo: promoNum,
      itemImg,
      // Hapus userId, createdAt
    };

    await Store.create(newItem); // Gunakan Store Model
    res.redirect(
      "/dashboard/store?status=success&message=Store+item+successfully+added" // Ubah URL redirect
    );
  } catch (err) {
    console.error("Error adding store item:", err);
    res.redirect(
      "/dashboard/store?status=error&message=Failed+to+add+store+item"
    ); // Ubah URL redirect
  }
};

exports.updateItem = (req, res) => {
  const itemId = req.params.itemId; // Ambil ID dari param route
  // Sesuaikan dengan field Store
  const { itemName, itemLink, itemDesc, price, promo } = req.body;
  const itemImg = req.file ? req.file.filename : ""; // Sesuaikan nama file upload

  Store.getById(itemId, (err, oldData) => {
    // Gunakan Store Model
    if (err) {
      console.error("Error fetching old item data:", err);
      return res.redirect(
        "/dashboard/store?status=error&message=Database+error"
      );
    }

    if (!oldData || oldData.length === 0) {
      return res.redirect(
        "/dashboard/store?status=error&message=Store+item+not+found"
      );
    }

    oldData = oldData[0];

    // Konversi price dan promo ke tipe numerik
    const priceNum = parseInt(price) || 0;
    const promoNum = parseInt(promo) || 0;

    // Siapkan data update
    const updatedItem = {
      itemName,
      itemLink,
      itemDesc,
      price: priceNum,
      promo: promoNum,
      // Hapus userId, updatedAt
      itemImg: oldData.itemImg, // Pertahankan itemImg lama
    };

    const isHasNoImg = itemImg === "";

    // Jika ada gambar baru, update itemImg dan hapus gambar lama
    if (!isHasNoImg) {
      updatedItem.itemImg = itemImg; // Sesuaikan nama field

      if (oldData.itemImg) {
        // Sesuaikan nama field
        const oldImagePath = path.resolve(
          // Ubah direktori
          "public/uploads/store",
          oldData.itemImg // Sesuaikan nama field
        );
        fs.access(oldImagePath, fs.constants.F_OK, (err) => {
          if (!err) {
            fs.unlink(oldImagePath, (err) => {
              if (err) console.error("Failed to delete old image:", err);
              else console.log("Old item image deleted:", oldData.itemImg);
            });
          }
        });
      }
    }

    // Update database
    Store.update(itemId, updatedItem, (err) => {
      // Gunakan Store Model
      if (err) {
        console.error("Error updating store item:", err);
        return res.redirect(
          "/dashboard/store?status=error&message=Database+error"
        );
      }

      res.redirect(
        "/dashboard/store?status=success&message=Store+item+successfully+updated"
      );
    });
  });
};

exports.deleteItem = (req, res) => {
  const { itemId } = req.params; // Ambil ID dari params

  Store.getById(itemId, (err, oldData) => {
    // Gunakan Store Model
    if (err) {
      console.error("Error fetching old item data:", err);
      return res.redirect(
        "/dashboard/store?status=error&message=Database+error"
      );
    }

    if (!oldData || oldData.length === 0) {
      return res.redirect(
        "/dashboard/store?status=error&message=Store+item+not+found"
      );
    }

    oldData = oldData[0];

    if (oldData.itemImg) {
      // Sesuaikan nama field
      const oldImagePath = path.resolve(
        "public/uploads/store",
        oldData.itemImg
      ); // Ubah direktori

      fs.access(oldImagePath, fs.constants.F_OK, (err) => {
        if (!err) {
          fs.unlink(oldImagePath, (err) => {
            if (err) console.error("Failed to delete image file:", err);
            else console.log("Image deleted:", oldData.itemImg);
          });
        }
      });
    }

    Store.delete(itemId, (err, results) => {
      // Gunakan Store Model
      if (err) {
        console.error("Error deleting store item:", err);
        return res.redirect(
          "/dashboard/store?status=error&message=Database+error"
        );
      }

      res.redirect(
        "/dashboard/store?status=success&message=Store+item+successfully+deleted"
      );
    });
  });
};

exports.testResponse = (req, res) => {
  res.json({ message: "Test response from storeController" });
};
