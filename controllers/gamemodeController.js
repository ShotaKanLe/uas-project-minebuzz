const Gamemode = require("../models/gamemodeModel"); // Ubah model dari News ke Gamemode
const Users = require("../models/userModel");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const jwt = require("jsonwebtoken");

// Konfigurasi Multer untuk upload
const storage = multer.diskStorage({
  // Ubah direktori tujuan upload
  destination: (req, file, cb) => cb(null, "public/uploads/gamemode"),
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
      // Jika tidak ada token, jangan arahkan ke /auth, tapi biarkan null jika di halaman publik
      // Namun, jika ini digunakan untuk halaman dashboard, redirect diperlukan
      return null;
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
    // Jika token tidak valid/expired, paksa logout dan redirect
    return res.redirect("/auth?status=error&message=Invalid+or+expired+token.");
  }
};

exports.upload = multer({ storage });

// --- VIEW HANDLERS ---

// Mengubah dari showNewsList ke showGamemodeList (Untuk halaman utama/non-dashboard jika ada)
exports.showGamemodeList = (req, res) => {
  Gamemode.getAll((err, results) => {
    if (err) {
      console.error("Error fetching gamemodes:", err);
      return res.status(500).send("Database error");
    }

    // Ubah nama file view jika diperlukan, diasumsikan tetap 'pages/gamemode'
    res.render("pages/gamemode", {
      id: "gamemodeHome",
      title: "Available Gamemodes", // Ubah judul
      layout: "layout/layout",
      data: results,
      isLogin: isLogin(req),
    });
  });
};

// Mengubah dari showNewsListDashboard ke showGamemodeListDashboard
exports.showGamemodeListDashboard = async (req, res) => {
  try {
    const [gamemodes, user] = await Promise.all([
      // Ubah variabel 'news' menjadi 'gamemodes'
      new Promise((resolve, reject) => {
        Gamemode.getAll((err, results) => {
          // Gunakan Gamemode Model
          if (err) return reject(err);
          resolve(results);
        });
      }),
      getUserData(req, res),
    ]);

    if (!user) {
      // Pengecekan jika getUserData redirect (error token)
      return; // Hentikan eksekusi karena redirect sudah dipanggil
    }

    // console.log("User data in dashboard:", user);

    // Ubah nama file view menjadi 'dashboard/gamemode'
    res.render("dashboard/gamemode", {
      id: "dashboardGamemode",
      title: "Gamemode List", // Ubah judul
      layout: "layout/dashboardLayout",
      data: gamemodes, // Kirim data gamemode
      dataUser: user,
    });
  } catch (err) {
    console.error("Error fetching data:", err);
    res.status(500).send("Database error");
  }
};

// --- API JSON HANDLERS ---

// Mengubah dari getNewsList ke getGamemodeList
exports.getGamemodeList = (req, res) => {
  Gamemode.getAll((err, results) => {
    // Gunakan Gamemode Model
    if (err) {
      console.error("Error fetching gamemodes:", err);
      return res.status(500).send("Database error");
    }

    return res.json(results); // Langsung kirim results, bukan variabel global
  });
};

// --- CRUD HANDLERS ---

// Tambah data (addGamemode)
exports.addGamemode = async (req, res) => {
  try {
    // Sesuaikan dengan field gamemode: gamemodeName, gamemodeDesc, serverIP
    const { gamemodeName, gamemodeDesc, serverIP } = req.body;
    const gamemodeImg = req.file ? req.file.filename : ""; // Sesuaikan nama file upload

    const token = req.cookies.token;

    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey");

      const newItem = {
        gamemodeName,
        gamemodeDesc,
        serverIP: serverIP || "", // Server IP bisa opsional
        gamemodeImg,
        userId: decoded.userId, // Jika Anda ingin mencatat siapa yang menambahkan
        createdAt: new Date(),
      };

      await Gamemode.create(newItem); // Gunakan Gamemode Model
      res.redirect(
        "/dashboard/gamemode?status=success&message=Gamemode+successfully+added" // Ubah URL redirect
      );
    }
  } catch (err) {
    console.error("Error adding gamemode:", err);
    res.redirect(
      "/dashboard/gamemode?status=error&message=Failed+to+add+gamemode"
    ); // Ubah URL redirect
  }
};

// Update data (updateGamemode)
exports.updateGamemode = (req, res) => {
  const gamemodeId = req.params.gamemodeId; // Ambil dari param route, sesuaikan nama ID
  // Sesuaikan dengan field gamemode: gamemodeName, gamemodeDesc, serverIP
  const { gamemodeName, gamemodeDesc, serverIP } = req.body;
  const gamemodeImg = req.file ? req.file.filename : ""; // Sesuaikan nama file upload

  Gamemode.getById(gamemodeId, (err, oldData) => {
    // Gunakan Gamemode Model & ID
    if (err) {
      console.error("Error fetching old gamemode data:", err);
      return res.redirect(
        "/dashboard/gamemode?status=error&message=Database+error"
      );
    }

    if (!oldData || oldData.length === 0) {
      return res.redirect(
        "/dashboard/gamemode?status=error&message=Gamemode+not+found"
      );
    }

    oldData = oldData[0];

    // Siapkan data update, sesuaikan nama field
    const updatedItem = {
      gamemodeName,
      gamemodeDesc,
      serverIP: serverIP || "",
      userId: oldData.userId,
      updatedAt: new Date(), // Set updatedAt menjadi waktu update saat ini
      gamemodeImg: oldData.gamemodeImg,
    };

    const isHasNoImg = gamemodeImg === "";

    // Jika ada gambar baru, update gamemodeImg dan hapus gambar lama
    if (!isHasNoImg) {
      updatedItem.gamemodeImg = gamemodeImg; // Sesuaikan nama field

      if (oldData.gamemodeImg) {
        // Sesuaikan nama field
        const oldImagePath = path.resolve(
          // Ubah direktori
          "public/uploads/gamemode",
          oldData.gamemodeImg // Sesuaikan nama field
        );
        fs.access(oldImagePath, fs.constants.F_OK, (err) => {
          if (!err) {
            fs.unlink(oldImagePath, (err) => {
              if (err) console.error("Failed to delete old image:", err);
              else
                console.log("Old gamemode image deleted:", oldData.gamemodeImg);
            });
          }
        });
      }
    }

    // Update database
    Gamemode.update(gamemodeId, updatedItem, (err) => {
      // Gunakan Gamemode Model & ID
      if (err) {
        console.error("Error updating gamemode:", err);
        return res.redirect(
          "/dashboard/gamemode?status=error&message=Database+error"
        );
      }

      res.redirect(
        "/dashboard/gamemode?status=success&message=Gamemode+successfully+updated"
      );
    });
  });
};

// Hapus data (deleteGamemode)
exports.deleteGamemode = (req, res) => {
  const { gamemodeId } = req.params; // Ambil dari param route, sesuaikan nama ID

  Gamemode.getById(gamemodeId, (err, oldData) => {
    // Gunakan Gamemode Model & ID
    if (err) {
      console.error("Error fetching old gamemode data:", err);
      return res.redirect(
        "/dashboard/gamemode?status=error&message=Database+error"
      );
    }

    if (!oldData || oldData.length === 0) {
      return res.redirect(
        "/dashboard/gamemode?status=error&message=Gamemode+not+found"
      );
    }

    oldData = oldData[0];

    if (oldData.gamemodeImg) {
      // Sesuaikan nama field
      const oldImagePath = path.resolve(
        "public/uploads/gamemode",
        oldData.gamemodeImg
      ); // Ubah direktori

      fs.access(oldImagePath, fs.constants.F_OK, (err) => {
        if (!err) {
          fs.unlink(oldImagePath, (err) => {
            if (err) console.error("Failed to delete image file:", err);
            else console.log("Image deleted:", oldData.gamemodeImg);
          });
        }
      });
    }

    Gamemode.delete(gamemodeId, (err, results) => {
      // Gunakan Gamemode Model & ID
      if (err) {
        console.error("Error deleting gamemode:", err);
        return res.redirect(
          "/dashboard/gamemode?status=error&message=Database+error"
        );
      }

      res.redirect(
        "/dashboard/gamemode?status=success&message=Gamemode+successfully+deleted"
      );
    });
  });
};

exports.testResponse = (req, res) => {
  res.json({ message: "Test response from gamemodeController" });
};
