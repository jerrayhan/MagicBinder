"use strict";

const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });
const express = require("express");
const bodyParser = require("body-parser");
const session = require("express-session");
const mongoose = require("mongoose");
const { accountRoutes } = require("./routes/accounts");
const { User } = require("./models/User");
const { MONGODB_URI, SESSION_SECRET, PORT = 3000 } = process.env;
const portNumber = Number(PORT) || 3000;
const collectionRoutes = require("./routes/collection");

if (!MONGODB_URI || !SESSION_SECRET) {
  console.error("Set MONGODB_URI and SESSION_SECRET in .env.");
  process.exit(1);
}

const app = express();
const publicPath = path.resolve(__dirname, "public");
app.set("view engine", "ejs");
app.set("views", path.resolve(__dirname, "templates"));
app.use(express.static(publicPath));
app.use(bodyParser.urlencoded({ extended: false }));

//https://expressjs.com/en/resources/middleware/session/#options
app.use(
  session({
    name: "tcg.sid",
    resave: false,
    saveUninitialized: false,
    secret: SESSION_SECRET,
  }),
);

app.use(accountRoutes);
app.use("/collection", collectionRoutes);
app.use((req, res) => {
  res.status(404).send("Page not found.");
});

// https://expressjs.com/en/guide/error-handling/
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  console.error(err);
  res.status(err.status || 500).send("Something went wrong. Please try again.");
});

(async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    // https://mongoosejs.com/docs/api/model.html#Model.init()
    await User.init();
    app.listen(portNumber, () => {
      console.log(`TCG Collector is running at http://localhost:${portNumber}`);
    });
  } catch (err) {
    console.error(err);
    // https://nodejs.org/api/process.html#processexitcode_1
    process.exitCode = 1;
    await mongoose.disconnect();
  }
})();
