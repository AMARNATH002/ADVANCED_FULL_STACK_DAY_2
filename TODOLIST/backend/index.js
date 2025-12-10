const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const app = express();
require('dotenv').config();
const PORT = process.env.PORT || 5000;

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');


app.use(cors());
app.use(express.json());
const Todo = require('./models/Todo');

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true }
});
const User = mongoose.model("User", UserSchema);

mongoose.connect(process.env.MONGODB_URL)
  .then(() => console.log('MongoDB connected'))
  .catch(err => {
    console.error('MongoDB connection error', err);
    process.exit(1);
  });

const verifyToken = (req, res, next) => {
  let token = req.headers["authorization"];
  if (!token) return res.status(403).send("Token required");

  token = token.replace("Bearer ", "");

  jwt.verify(token, "your_jwt_secret", (err, decoded) => {
    if (err) return res.status(401).send("Invalid Token");
    req.userId = decoded.userId;
    next();
  });
};


app.post("/api/register", async (req, res) => {
  try {
    const { username, password } = req.body;

    const hash = await bcrypt.hash(password, 10);

    const user = new User({ username, password: hash });
    await user.save();

    res.status(201).json({ message: "User registered" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Registration failed" });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({ username });
    if (!user) return res.status(401).send("Invalid credentials");

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).send("Invalid password");

    const token = jwt.sign({ userId: user._id }, "your_jwt_secret", {
      expiresIn: "1h"
    });

    res.json({ token, userId: user._id });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Login failed" });
  }
});

app.post('/insert', verifyToken, async (req, res) => {
  const { todoname, description } = req.body;

  try {
    const newTodo = new Todo({
      todoname,
      description,
      user: req.userId
    });

    await newTodo.save();

    res.status(201).json({ message: 'Todo created', newTodo });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error creating todo' });
  }
});


app.get('/todos', verifyToken, async (req, res) => {
  try {
    const todos = await Todo.find({ user: req.userId });

    res.status(200).json(todos);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error reading todos' });
  }
});


app.put('/update/:id', verifyToken, async (req, res) => {
  const { id } = req.params;
  const { todoname, description } = req.body;

  try {
    const updatedTodo = await Todo.findOneAndUpdate(
      { _id: id, user: req.userId },
      { todoname, description },
      { new: true }
    );

    if (!updatedTodo) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    res.status(200).json({ message: 'Todo updated', updatedTodo });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error updating todo' });
  }
});


app.delete('/delete/:id', verifyToken, async (req, res) => {
  const id = req.params.id;

  try {
    await Todo.findOneAndDelete({ _id: id, user: req.userId });

    res.status(200).json({ message: 'Todo deleted' });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error deleting todo' });
  }
});


app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
