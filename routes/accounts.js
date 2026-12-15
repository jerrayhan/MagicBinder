const express = require("express");
const bcrypt = require("bcrypt");
const { User } = require("../models/User");
const router = express.Router();
const saltRounds = 10;

async function requireUser(req, res, next) {
  if (!req.session.userId) return res.redirect("/login");
  // https://mongoosejs.com/docs/api/model.html#Model.findById()
  const user = await User.findById(req.session.userId);
  if (!user) {
    //https://expressjs.com/en/resources/middleware/session/#sessiondestroycallback
    // https://expressjs.com/en/guide/error-handling/
    return req.session.destroy((err) => {
      if (err) return next(err);
      res.redirect("/login");
    });
  }
  req.user = user;
  next();
}

router.get("/", (req, res) => {
  res.redirect("/login");
});

router.get("/login", (req, res) => {
  res.render("index", { error: "", email: "" });
});

router.post("/login", async (req, res) => {
  const { email = "", password = "" } = req.body || {};
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    return res.status(400).render("index", {
      error: "Enter your email and password.",
      email: cleanEmail,
    });
  }
  // https://mongoosejs.com/docs/api/query.html#Query.prototype.select()
  const user = await User.findOne({ email: cleanEmail }).select(
    "+passwordHash",
  );
  //bcryptExample.js
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).render("index", {
      error: "Email or password is incorrect.",
      email: cleanEmail,
    });
  }
  req.session.userId = user.id;
  res.redirect("/collection/search");
});

router.get("/register", (req, res) => {
  res.render("register", { error: "", email: "" });
});

router.post("/register", async (req, res) => {
  const { email = "", password = "" } = req.body || {};
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    return res.status(400).render("register", {
      error: "Enter your email and password.",
      email: cleanEmail,
    });
  }
  //bcryptExample.js
  const passwordHash = await bcrypt.hash(password, saltRounds);
  try {
    const user = await User.create({
      usernameKey: cleanEmail,
      email: cleanEmail,
      passwordHash,
    });
    req.session.userId = user.id;
    res.redirect("/collection/search");
  } catch (err) {
    //https://mongoosejs.com/docs/validation.html#the-unique-option-is-not-a-validator
    if (err.code !== 11000) throw err;
    res.status(409).render("register", {
      error: "That email address is already in use.",
      email: cleanEmail,
    });
  }
});

router.post("/logout", (req, res, next) => {
  // https://expressjs.com/en/resources/middleware/session/#sessiondestroycallback
  req.session.destroy((err) => {
    if (err) return next(err);
    res.redirect("/login");
  });
});
module.exports = { accountRoutes: router, requireUser };
