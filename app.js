// app.js
const express = require("express");
const path = require("path");
const expressLayouts = require("express-ejs-layouts");
const app = express();
const cookieParser = require("cookie-parser");

// Middleware bawaan
app.use(expressLayouts);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.use(cookieParser());

app.set("view engine", "ejs");
app.set("views", "./views");
app.set("layout", "./layout/layout");

// Import routes
const indexRouter = require("./routes/index");
const authRouter = require("./routes/auth");
const dashboardRouter = require("./routes/dashboard");
const authMiddleware = require("./middleware/authMiddleware");
const transactionRoutes = require("./routes/transactionRoutes");

app.use(authMiddleware);

// Gunakan routes
app.use("/", indexRouter);
app.use("/auth", authRouter);
app.use("/dashboard", dashboardRouter);
app.use("/transaction", transactionRoutes);

// Jalankan server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log(`Server running at http://localhost:${PORT}`)
);
