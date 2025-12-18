// routes/index.js
const express = require("express");
const router = express.Router();
const newsController = require("../controllers/newsController");
const gamemodeController = require("../controllers/gamemodeController");
const faqController = require("../controllers/faqController");
const storeController = require("../controllers/storeController");
const userController = require("../controllers/userController");
const midtransClient = require("midtrans-client");
const jwt = require("jsonwebtoken");

const isLogin = (req, res) => {
  if (req.cookies.token) {
    return true;
  } else {
    return false;
  }
};

router.get("/home", (req, res) => {
  res.redirect("/");
});

router.get("/", (req, res) => {
  res.render("pages/home", {
    id: "home",
    title: "Minebuzz",
    layout: "./layout/layout",
    isLogin: isLogin(req),
  });
});

router.get("/news", newsController.showNewsList);
router.get("/gamemode", gamemodeController.showGamemodeList);
router.get("/faq", faqController.showFAQList);
router.get("/store", storeController.showStoreList);

router.post(
  "/profile/update/:userId",
  userController.upload.single("img"),
  userController.updateProfiles
);

router.post("/checkout", async (req, res) => {
  try {
    const cart = req.body.cart;

    let grossAmount = 0;
    cart.forEach((item) => {
      grossAmount += item.price * item.qty;
    });

    // Midtrans SNAP Server Key
    let snap = new midtransClient.Snap({
      isProduction: false,
      serverKey: "SB-Mid-server-rFdXLYY4pzNl8NePAFpbMWIl",
    });

    const transaction = {
      transaction_details: {
        order_id: "ORDER-" + Date.now(),
        gross_amount: grossAmount,
      },
      item_details: cart.map((item) => ({
        id: item.name,
        price: item.price,
        quantity: item.qty,
        name: item.name,
      })),
      customer_details: {
        first_name: req.user?.nickname || "Guest",
        customer_id: req.user?.userId || null,
        email: req.user?.email || null,
      },
    };

    const token = await snap.createTransaction(transaction);

    res.json({ token: token.token });
  } catch (error) {
    console.error(error);
    res.json({ error: true });
  }
});

module.exports = router;
