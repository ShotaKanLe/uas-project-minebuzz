const FAQ = require("../models/faqModel"); // Ubah model dari News ke FAQ
const Users = require("../models/userModel");
// Hapus multer, path, fs karena FAQ tidak menggunakan image/upload file
const jwt = require("jsonwebtoken");

const isLogin = (req) => {
  if (req.cookies.token) {
    return true;
  } else {
    return false;
  }
};

// Fungsi getUserData dipertahankan karena diperlukan untuk otentikasi dashboard
const getUserData = async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) {
      // Jika di dashboard dan tidak ada token, paksa redirect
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

// --- VIEW HANDLERS ---

// Untuk halaman publik FAQ (jika ada)
exports.showFAQList = (req, res) => {
  FAQ.getAll((err, results) => {
    if (err) {
      console.error("Error fetching FAQ:", err);
      return res.status(500).send("Database error");
    }

    // console.log(results);

    res.render("pages/faq", {
      id: "faqHome",
      title: "FAQ",
      layout: "layout/layout",
      data: results,
      isLogin: isLogin(req),
    });
  });
};

// Untuk dashboard
exports.showFAQListDashboard = async (req, res) => {
  try {
    const [faqs, user] = await Promise.all([
      // Ubah variabel 'news' menjadi 'faqs'
      new Promise((resolve, reject) => {
        FAQ.getAll((err, results) => {
          // Gunakan FAQ Model
          if (err) return reject(err);
          resolve(results);
        });
      }),
      getUserData(req, res),
    ]);

    if (!user) {
      // Jika getUserData melakukan redirect (karena error token), hentikan di sini
      return;
    }

    // console.log("User data in dashboard:", user);

    res.render("dashboard/faq", {
      // Ubah path view
      id: "dashboardFAQ",
      title: "FAQ List",
      layout: "layout/dashboardLayout",
      data: faqs, // Kirim data FAQ
      dataUser: user,
    });
  } catch (err) {
    console.error("Error fetching data:", err);
    res.status(500).send("Database error");
  }
};

// --- API JSON HANDLERS ---

exports.getFAQList = (req, res) => {
  FAQ.getAll((err, results) => {
    // Gunakan FAQ Model
    if (err) {
      console.error("Error fetching FAQ:", err);
      return res.status(500).send("Database error");
    }

    return res.json(results);
  });
};

// --- CRUD HANDLERS ---

// Tambah data
exports.addFAQ = async (req, res) => {
  try {
    // Ambil hanya question dan answer
    const { question, answer } = req.body;
    // Hapus baris const newsImg = req.file ? ...

    const token = req.cookies.token;

    if (!token) {
      // Tambahkan validasi token
      return res.redirect(
        "/auth?status=error&message=You+must+login+to+add+data."
      );
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey");

    const newItem = {
      question,
      answer,
      // Hapus newsCategory, newsImg, createdAt, updatedAt
      userId: decoded.userId, // Simpan ID pengguna yang membuat FAQ
    };

    await FAQ.create(newItem); // Gunakan FAQ Model
    res.redirect(
      "/dashboard/faq?status=success&message=FAQ+successfully+added" // Ubah URL redirect
    );
  } catch (err) {
    console.error("Error adding FAQ:", err);
    res.redirect("/dashboard/faq?status=error&message=Failed+to+add+FAQ"); // Ubah URL redirect
  }
};

exports.updateFAQ = (req, res) => {
  const faqId = req.params.faqId; // Ambil ID dari param route
  // Ambil hanya question dan answer
  const { question, answer } = req.body;
  // Hapus baris const newsImg = req.file ? ...

  FAQ.getById(faqId, (err, oldData) => {
    // Gunakan FAQ Model
    if (err) {
      console.error("Error fetching old FAQ:", err);
      return res.redirect("/dashboard/faq?status=error&message=Database+error");
    }

    if (!oldData || oldData.length === 0) {
      return res.redirect("/dashboard/faq?status=error&message=FAQ+not+found");
    }

    oldData = oldData[0];

    // Siapkan data update
    const updatedItem = {
      question,
      answer,
      // Hapus newsCategory, newsImg
    };

    // Hapus seluruh logika penanganan gambar (isHasNoImg, fs.access, fs.unlink)

    // Update database
    FAQ.update(faqId, updatedItem, (err) => {
      // Gunakan FAQ Model
      if (err) {
        console.error("Error updating FAQ:", err);
        return res.redirect(
          "/dashboard/faq?status=error&message=Database+error"
        );
      }

      res.redirect(
        "/dashboard/faq?status=success&message=FAQ+successfully+updated"
      );
    });
  });
};

exports.deleteFAQ = (req, res) => {
  const { faqId } = req.params; // Ambil ID dari params

  FAQ.getById(faqId, (err, oldData) => {
    // Gunakan FAQ Model
    if (err) {
      console.error("Error fetching old FAQ:", err);
      return res.redirect("/dashboard/faq?status=error&message=Database+error");
    }

    if (!oldData || oldData.length === 0) {
      return res.redirect("/dashboard/faq?status=error&message=FAQ+not+found");
    }

    // Hapus seluruh logika penghapusan gambar (oldData.newsImg, fs.access, fs.unlink)

    FAQ.delete(faqId, (err, results) => {
      // Gunakan FAQ Model
      if (err) {
        console.error("Error deleting FAQ:", err);
        return res.redirect(
          "/dashboard/faq?status=error&message=Database+error"
        );
      }

      res.redirect(
        "/dashboard/faq?status=success&message=FAQ+successfully+deleted"
      );
    });
  });
};

exports.testResponse = (req, res) => {
  res.json({ message: "Test response from faqController" });
};
