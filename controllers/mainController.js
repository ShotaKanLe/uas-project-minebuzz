const jwt = require("jsonwebtoken");

// 🔹 Middleware untuk memastikan user sudah login
exports.isLogin = (req, res, next) => {
  try {
    const token = req.cookies.token;

    if (!token) {
      return res.redirect("/auth?status=error&message=You+must+login+first.");
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey");
    req.user = decoded; // simpan info user agar bisa digunakan di controller lain

    // Jika role = user, maka tidak boleh akses dashboard
    if (decoded.role === "user" && req.originalUrl.startsWith("/dashboard")) {
      return res.redirect("/?status=error&message=Access+denied.");
    }

    next();
  } catch (err) {
    console.error("JWT verification failed:", err.message);
    return res.redirect("/auth?status=error&message=Invalid+or+expired+token.");
  }
};

// 🔹 Middleware untuk memastikan user belum login (akses halaman auth)
exports.isGuest = (req, res, next) => {
  try {
    const token = req.cookies.token;
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey");

      // Jika sudah login → redirect sesuai role
      if (decoded.role === "user") {
        return res.redirect(
          "/?status=warning&message=You+are+already+logged+in."
        );
      } else if (decoded.role === "admin") {
        return res.redirect(
          "/dashboard/news?status=warning&message=You+are+already+logged+in."
        );
      }
    }
    next(); // belum login → lanjut ke halaman auth
  } catch (err) {
    next(); // token invalid → lanjut ke halaman auth
  }
};

// 🔹 Middleware logout
exports.isLogout = (req, res) => {
  res.clearCookie("token"); // hapus token dari cookie
  return res.redirect("/auth?status=success&message=Logout+successful.");
};

// 🔹 Middleware khusus user (tidak boleh admin)
exports.isUser = (req, res, next) => {
  try {
    const token = req.cookies.token;
    if (!token)
      return res.redirect("/auth?status=error&message=Please+login+first.");

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey");
    if (decoded.role !== "user") {
      return res.redirect(
        "/dashboard/news?status=error&message=Admins+cannot+access+this+page."
      );
    }

    req.user = decoded;
    next();
  } catch (err) {
    return res.redirect("/auth?status=error&message=Invalid+token.");
  }
};

// 🔹 Middleware khusus admin
exports.isAdmin = (req, res, next) => {
  try {
    const token = req.cookies.token;
    if (!token)
      return res.redirect("/auth?status=error&message=Please+login+first.");

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey");
    if (decoded.role !== "admin") {
      return res.redirect("/?status=error&message=Access+denied.");
    }

    req.user = decoded;
    next();
  } catch (err) {
    return res.redirect("/auth?status=error&message=Invalid+token.");
  }
};
