const express = require("express");
const router = express.Router();
const newsController = require("../controllers/newsController");
const gamemodeController = require("../controllers/gamemodeController");
const faqController = require("../controllers/faqController");
const storeController = require("../controllers/storeController");
const userController = require("../controllers/userController");
const { isLogin, isUser, isAdmin } = require("../controllers/mainController");

router.get("/", (req, res) => {
  res.redirect("/dashboard/news");
});

router.get("/news", isAdmin, newsController.showNewsListDashboard);
router.post(
  "/news/add",
  newsController.upload.single("newsImg"),
  newsController.addNews
);
router.post(
  "/news/update/:newsId",
  newsController.upload.single("newsImg"),
  newsController.updateNews
);
router.post(
  "/news/delete/:newsId",
  newsController.upload.single("newsImg"),
  newsController.deleteNews
);

router.get("/gamemode", isAdmin, gamemodeController.showGamemodeListDashboard);
router.post(
  "/gamemode/add",
  gamemodeController.upload.single("gamemodeImg"),
  gamemodeController.addGamemode
);
router.post(
  "/gamemode/update/:gamemodeId",
  gamemodeController.upload.single("gamemodeImg"),
  gamemodeController.updateGamemode
);
router.post(
  "/gamemode/delete/:gamemodeId",
  gamemodeController.upload.single("gamemodeImg"),
  gamemodeController.deleteGamemode
);

router.get("/faq", isAdmin, faqController.showFAQListDashboard);
router.post("/faq/add", faqController.addFAQ);
router.post("/faq/update/:faqId", faqController.updateFAQ);
router.post("/faq/delete/:faqId", faqController.deleteFAQ);

router.get("/store", isAdmin, storeController.showStoreListDashboard);
router.post(
  "/store/add",
  storeController.upload.single("itemImg"),
  storeController.addItem
);
router.post(
  "/store/update/:itemId",
  storeController.upload.single("itemImg"),
  storeController.updateItem
);
router.post(
  "/store/delete/:itemId",
  storeController.upload.single("itemImg"),
  storeController.deleteItem
);

router.get("/user", isAdmin, userController.showUserListDashboard);
router.post(
  "/user/add",
  userController.upload.single("img"),
  userController.addUser
);
router.post(
  "/user/update/:userId",
  userController.upload.single("img"),
  userController.updateUser
);
router.post(
  "/user/delete/:userId",
  userController.upload.single("img"),
  userController.deleteUser
);

module.exports = router;
