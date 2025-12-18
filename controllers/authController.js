const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Users = require("../models/userModel");

exports.register = (req, res) => {
  const { email, username, password, rePassword } = req.body;

  if (!email || !username || !password || !rePassword) {
    return res.redirect("/auth?status=error&message=All+fields+are+required.");
  }

  if (password !== rePassword) {
    return res.redirect("/auth?status=error&message=Passwords+do+not+match.");
  }

  Users.getByNickname(username, async (err, results) => {
    if (err) {
      console.error("Database error:", err);
      return res.redirect("/auth?status=error&message=Database+error");
    }

    const existingUser = results[0];
    if (existingUser) {
      return res.redirect(
        "/auth?status=error&message=Username+already+exists."
      );
    }

    try {
      const hashedPassword = await bcrypt.hash(password, 10);

      const newUser = {
        mcUUID: "",
        nickname: username,
        email,
        password: hashedPassword,
        role: "user",
        img: "",
      };

      Users.create(newUser, (err, result) => {
        if (err) {
          console.error("Insert error:", err);
          return res.redirect(
            "/auth?status=error&message=Failed+to+register+user."
          );
        }

        return res.redirect(
          "/auth?status=success&message=User+registered+successfully."
        );
      });
    } catch (error) {
      console.error("Server error:", error);
      return res.redirect("/auth?status=error&message=Server+error.");
    }
  });
};

exports.login = (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.redirect(
      "/auth?status=error&message=Username+and+password+are+required."
    );
  }

  const nickname = username;

  Users.getByNickname(nickname, async (err, results) => {
    if (err) {
      console.error("Database error:", err);
      return res.redirect("/auth?status=error&message=Database+error");
    }

    const user = results[0];

    if (!user) {
      return res.redirect("/auth?status=error&message=User+not+found.");
    }

    try {
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.redirect("/auth?status=error&message=Invalid+password.");
      }

      const token = jwt.sign(
        {
          userId: user.userId,
          nickname: user.nickname,
          role: user.role,
          email: user.email,
        },
        process.env.JWT_SECRET || "secretkey",
        { expiresIn: "1d" }
      );

      res.cookie("token", token, { httpOnly: true, maxAge: 86400000 });

      return res.redirect(
        "/dashboard/news?status=success&message=Login+successful."
      );
    } catch (error) {
      console.error("Server error:", error);
      return res.redirect("/auth?status=error&message=Server+error.");
    }
  });
};

exports.logout = (req, res) => {
  try {
    const role = req.role;
    res.clearCookie("token");

    // Redirect ke halaman login
    return res.redirect("/auth?status=success&message=You+have+logged+out.");
  } catch (error) {
    if (role === "admin") {
      return res.redirect(
        "/dashboard/news?status=error&message=Logout+failed."
      );
    } else {
      return res.redirect("/?status=error&message=Logout+failed.");
    }
  }
};
