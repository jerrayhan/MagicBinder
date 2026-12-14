const mongoose = require("mongoose");

// https://mongoosejs.com/docs/subdocs.html
const cardSchema = new mongoose.Schema(
  {
    cardUUID: { type: String, required: true },
    name: { type: String, required: true },
    setName: { type: String, required: true },
    rarity: { type: String, required: true },
    type: String,
    imageUrl: String,
    sourceUrl: String,
  },
  { _id: false },
);

const userSchema = new mongoose.Schema({
  // Existing databases still have a unique index on this field.
  // https://www.mongodb.com/docs/manual/core/index-unique/#missing-document-field-in-a-unique-single-field-index
  usernameKey: String,
  // https://mongoosejs.com/docs/validation.html#the-unique-option-is-not-a-validator
  email: {
    type: String,
    required: true,
    lowercase: true,
    maxlength: 254,
    unique: true,
  },
  passwordHash: { type: String, required: true, select: false },
  savedCards: [cardSchema],
});

const User = mongoose.model("User", userSchema);

module.exports = {
  User,
};
