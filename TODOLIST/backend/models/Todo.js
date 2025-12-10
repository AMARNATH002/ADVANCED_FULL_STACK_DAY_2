const mongoose = require("mongoose");

const TodoSchema = new mongoose.Schema({
  todoname: { type: String, required: true },
  description: { type: String },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
});

module.exports = mongoose.model("Todo", TodoSchema);
