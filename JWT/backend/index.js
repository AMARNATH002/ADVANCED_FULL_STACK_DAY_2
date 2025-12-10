const express = require('express');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 5000;
const mongoose = require('mongoose');
require('dotenv').config();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
app.use(cors());
app.use(express.json());

mongoose.connect("mongodb+srv://root:root@cluster0.trfqu29.mongodb.net/")
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.error("Mongo error:", err));

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true }
});
const User = mongoose.model("User", UserSchema);

const foodSchema = new mongoose.Schema({
  name: { type: String, required: true },
  daysSinceIAte: { type: Number, required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
});
const Food = mongoose.model("Food", foodSchema);

const verifyToken = (req, res, next) => {
  let token = req.headers["authorization"];
  if (!token) return res.status(403).send("A token is required for authentication");

  token = token.replace("Bearer ", "");

  jwt.verify(token, 'your_jwt_secret', (err, decoded) => {
    if (err) return res.status(401).send("Invalid Token");
    req.userId = decoded.userId;
    next();
  });
};

app.post("/api/register", async (req, res) => {
  try {
    const { username, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ username, password: hashedPassword });
    await user.save();
    res.status(201).send("User registered");
  } catch (error) {
    res.status(500).json({ message: "Error registering user" });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username });
    if (!user) return res.status(401).send("Invalid credentials");

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).send("Invalid username or password");

    const token = jwt.sign({ userId: user._id }, "your_jwt_secret", { expiresIn: "1h" });
    res.json({ token, userId: user._id });
  } catch (error) {
    res.status(500).json({ message: "Error logging in" });
  }
});

app.post("/api/food", verifyToken, async (req, res) => {
  try {
    const { name, daysSinceIAte } = req.body;
    const food = new Food({ name, daysSinceIAte, user: req.userId });
    await food.save();
    res.status(201).send("Food item added");
  } catch (error) {
    res.status(500).json({ message: "Error adding food item" });
  }
});

app.get("/api/food", verifyToken, async (req, res) => {
  try {
    const foods = await Food.find({ user: req.userId });
    res.status(200).json(foods);
  } catch (error) {
    res.status(500).json({ message: "Error reading food items" });
  }
});

app.put("/api/food/:id", verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, daysSinceIAte } = req.body;

    await Food.findOneAndUpdate(
      { _id: id, user: req.userId },
      { name, daysSinceIAte }
    );

    res.status(200).send("Food item updated");
  } catch (error) {
    res.status(500).json({ message: "Error updating food item" });
  }
});

app.delete("/api/food/:id", verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    await Food.findOneAndDelete({ _id: id, user: req.userId });
    res.status(200).send("Food item deleted");
  } catch (error) {
    res.status(500).json({ message: "Error deleting food item" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
