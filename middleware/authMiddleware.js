const jwt = require("jsonwebtoken");

module.exports = function (req, res, next) {
  const token = req.cookies.token;

  if (!token) {
    req.user = null; // tidak login
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey");

    // isi token akan menjadi req.user
    req.user = {
      userId: decoded.userId,
      nickname: decoded.nickname,
      role: decoded.role,
      email: decoded.email,
    };

    next();
  } catch (error) {
    console.error("Invalid token:", error);
    req.user = null;
    next();
  }
};
