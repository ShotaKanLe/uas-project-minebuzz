const Users = require("../models/userModel"); // Menggunakan Users Model
// Hapus referensi News karena ini userController
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs"); // Menggunakan bcryptjs sesuai permintaan

// Konfigurasi Multer untuk upload foto profil
const storage = multer.diskStorage({
  // Ubah direktori tujuan upload ke 'users'
  destination: (req, file, cb) => cb(null, "public/uploads/users"),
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
      // Jika di dashboard dan tidak ada token, paksa redirect ke login
      return res.redirect("/auth?status=error&message=You+must+login+first.");
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey");
    req.user = decoded;

    const user = await new Promise((resolve, reject) => {
      // Gunakan decoded.userId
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

// Digunakan untuk halaman publik (jika ada)
exports.showUserList = (req, res) => {
  Users.getAll((err, results) => {
    if (err) {
      console.error("Error fetching users:", err);
      return res.status(500).send("Database error");
    }

    res.render("pages/users", {
      // Ubah path view
      id: "userHome",
      title: "User List",
      layout: "layout/layout",
      data: results,
      isLogin: isLogin(req),
    });
  });
};

// Untuk dashboard (tabel daftar user)
exports.showUserListDashboard = async (req, res) => {
  try {
    const [users, user] = await Promise.all([
      // Ubah variabel 'news' menjadi 'users'
      new Promise((resolve, reject) => {
        Users.getAll((err, results) => {
          // Gunakan Users Model
          if (err) return reject(err);
          resolve(results);
        });
      }),
      getUserData(req, res),
    ]);

    if (!user) {
      return; // Hentikan eksekusi karena redirect sudah dipanggil
    }

    // console.log("User data in dashboard:", user);

    res.render("dashboard/user", {
      // Ubah path view
      id: "dashboardUser",
      title: "User List",
      layout: "layout/dashboardLayout",
      data: users, // Kirim data users
      dataUser: user,
    });
  } catch (err) {
    console.error("Error fetching data:", err);
    res.status(500).send("Database error");
  }
};

// --- API JSON HANDLERS ---

exports.getUserList = (req, res) => {
  Users.getAll((err, results) => {
    // Gunakan Users Model
    if (err) {
      console.error("Error fetching users:", err);
      return res.status(500).send("Database error");
    }

    // Perlu diubah agar tidak mengirimkan password
    const safeResults = results.map((u) => {
      const { password, ...safeUser } = u;
      return safeUser;
    });

    return res.json(safeResults);
  });
};

// --- CRUD HANDLERS ---

// Tambah data (Hanya bisa dilakukan oleh admin di dashboard)
exports.addUser = async (req, res) => {
  try {
    const { nickname, email, password, role, mcUUID } = req.body;
    const img = req.file ? req.file.filename : "";

    // Hash password sebelum disimpan
    const hashedPassword = await bcrypt.hash(password, 10);

    const newItem = {
      nickname,
      email,
      password: hashedPassword,
      role: role || "user",
      mcUUID: mcUUID || null,
      img: img || null,
    };

    await Users.create(newItem); // Gunakan Users Model
    res.redirect(
      "/dashboard/user?status=success&message=User+successfully+added"
    );
  } catch (err) {
    console.error("Error adding user:", err);
    res.redirect("/dashboard/user?status=error&message=Failed+to+add+user");
  }
};

// Update data (Untuk admin di dashboard)
exports.updateUser = (req, res) => {
  const userId = req.params.userId; // ambil dari param route
  const { nickname, email, password, role, mcUUID } = req.body;
  const img = req.file ? req.file.filename : "";

  Users.getById(userId, async (err, oldData) => {
    if (err) {
      console.error("Error fetching old user data:", err);
      return res.redirect(
        "/dashboard/user?status=error&message=Database+error"
      );
    }

    if (!oldData || oldData.length === 0) {
      return res.redirect(
        "/dashboard/user?status=error&message=User+not+found"
      );
    }

    const user = oldData[0];

    // Siapkan data update
    const updatedItem = {
      nickname,
      email,
      role,
      mcUUID: mcUUID || null,
      // Default: gunakan password lama dan gambar lama
      password: user.password,
      img: user.img,
    };

    // 1. Handle Password Update
    if (password) {
      updatedItem.password = await bcrypt.hash(password, 10);
    }

    // 2. Handle Image Update
    if (img) {
      updatedItem.img = img;

      // Hapus gambar lama (jika ada)
      if (user.img) {
        // Path disesuaikan karena kita sudah ada di controller
        const oldImagePath = path.join(
          path.resolve(__dirname, ".."), // Mendapatkan path root folder
          "public/uploads/users",
          user.img
        );

        fs.access(oldImagePath, fs.constants.F_OK, (err) => {
          if (!err) {
            fs.unlink(oldImagePath, (err) => {
              if (err) console.error("Failed to delete old image:", err);
              else console.log("Old image deleted:", user.img);
            });
          }
        });
      }
    }

    // Update database
    Users.updateAdmin(userId, updatedItem, (err) => {
      if (err) {
        console.error("Error updating user:", err);
        return res.redirect(
          "/dashboard/user?status=error&message=Database+error"
        );
      }

      res.redirect(
        "/dashboard/user?status=success&message=User+successfully+updated"
      );
    });
  });
};

// Fungsi yang Diberikan: Update Profiles (untuk pengguna biasa)
exports.updateProfiles = (req, res) => {
  const { nickname, email, mcUUID, userId } = req.body;
  // Perlu path karena tidak diimpor di awal file News Controller yang lama
  const img = req.file ? req.file.filename : "";

  Users.getById(userId, (err, oldData) => {
    if (err) {
      console.error("Error fetching old user data:", err);
      return res.redirect(
        "/dashboard/user?status=error&message=Database+error" // Ubah news ke user
      );
    }

    if (!oldData || oldData.length === 0) {
      return res.redirect(
        "/dashboard/user?status=error&message=User+not+found" // Ubah news ke user
      );
    }

    const user = oldData[0];

    // Siapkan data update
    const updatedItem = {
      nickname,
      email,
      mcUUID,
      img: img || user.img,
    };

    // Path harus disesuaikan di sini agar fungsional
    // __dirname merujuk ke folder controller, jadi kita naik satu tingkat (..)
    const uploadDir = path.join(
      path.resolve(__dirname, ".."),
      "public/uploads/users"
    );

    // Jika ada gambar baru, hapus gambar lama
    if (img && user.img) {
      const oldImagePath = path.join(uploadDir, user.img);
      fs.access(oldImagePath, fs.constants.F_OK, (err) => {
        if (!err) {
          fs.unlink(oldImagePath, (err) => {
            if (err) console.error("Failed to delete old image:", err);
            else console.log("Old image deleted:", user.img);
          });
        }
      });
    }

    // Update database
    Users.updateProfile(userId, updatedItem, (err) => {
      if (err) {
        console.error("Error updating user:", err);
        return res.redirect(
          "/dashboard/user?status=error&message=Database+error" // Ubah news ke user
        );
      }

      // Buat token baru dengan data terbaru
      const newToken = jwt.sign(
        {
          userId: user.userId, // tetap sama
          nickname: nickname, // update nickname
          role: user.role, // role tetap
        },
        process.env.JWT_SECRET || "secretkey",
        { expiresIn: "1d" }
      );

      // Set cookie token baru
      res.cookie("token", newToken, {
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000, // 1 hari
      });

      return res.redirect(
        "/dashboard/user?status=success&message=Profile+updated+successfully" // Ubah news ke user
      );
    });
  });
};

exports.deleteUser = (req, res) => {
  const { userId } = req.params;

  Users.getById(userId, (err, oldData) => {
    // Gunakan Users Model
    if (err) {
      console.error("Error fetching old user data:", err);
      return res.redirect(
        "/dashboard/user?status=error&message=Database+error"
      );
    }

    if (!oldData || oldData.length === 0) {
      return res.redirect(
        "/dashboard/user?status=error&message=User+not+found"
      );
    }

    oldData = oldData[0];

    if (oldData.img) {
      // Sesuaikan nama field
      // Path disesuaikan karena kita sudah ada di controller
      const oldImagePath = path.join(
        path.resolve(__dirname, ".."),
        "public/uploads/users",
        oldData.img // Sesuaikan nama field
      );

      fs.access(oldImagePath, fs.constants.F_OK, (err) => {
        if (!err) {
          fs.unlink(oldImagePath, (err) => {
            if (err) console.error("Failed to delete image file:", err);
            else console.log("Image deleted:", oldData.img);
          });
        }
      });
    }

    Users.delete(userId, (err, results) => {
      // Gunakan Users Model
      if (err) {
        console.error("Error deleting user:", err);
        return res.redirect(
          "/dashboard/user?status=error&message=Database+error"
        );
      }

      res.redirect(
        "/dashboard/user?status=success&message=User+successfully+deleted"
      );
    });
  });
};

exports.testResponse = (req, res) => {
  res.json({ message: "Test response from userController" });
};
