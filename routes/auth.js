const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const { isGuest, isLogin } = require("../controllers/mainController");

router.get("/", isGuest, (req, res) => {
  res.render("auth", {
    id: "auth",
    title: "Minebuzz - Auth",
    layout: false,
  });
});
router.post("/login", authController.login);
router.post("/register", authController.register);
router.get("/logout", isLogin, authController.logout);

module.exports = router;
