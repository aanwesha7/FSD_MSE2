const dns = require('dns').promises;
dns.setServers(['8.8.8.8', '1.1.1.1']);
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// ─── MongoDB Connect ───────────────────────────────────────
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.log('❌ MongoDB Error:', err.message));

// ─── USER SCHEMA ───────────────────────────────────────────
const userSchema = new mongoose.Schema({
  name:     { type: String, required: true },
  email:    { type: String, required: true, unique: true },
  password: { type: String, required: true }
});
const User = mongoose.model('User', userSchema);

// ─── ITEM SCHEMA ───────────────────────────────────────────
const itemSchema = new mongoose.Schema({
  itemName:    { type: String, required: true },
  description: { type: String },
  type:        { type: String, enum: ['Lost', 'Found'], required: true },
  location:    { type: String, required: true },
  date:        { type: Date, default: Date.now },
  contactInfo: { type: String, required: true },
  postedBy:    { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });
const Item = mongoose.model('Item', itemSchema);

// ─── AUTH MIDDLEWARE ───────────────────────────────────────
const auth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer '))
    return res.status(401).json({ message: 'No token, unauthorized' });

  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};

// ═══════════════════════════════════════════════════════════
//  AUTH ROUTES
// ═══════════════════════════════════════════════════════════

// 🔹 Register
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ message: 'All fields required' });

    const existing = await User.findOne({ email });
    if (existing)
      return res.status(400).json({ message: 'Email already registered' });

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashed });

    res.status(201).json({ message: '✅ Registered successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 🔹 Login
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ message: 'Email and password required' });

    const user = await User.findOne({ email });
    if (!user)
      return res.status(400).json({ message: 'Invalid credentials' });

    const match = await bcrypt.compare(password, user.password);
    if (!match)
      return res.status(400).json({ message: 'Invalid credentials' });

    const token = jwt.sign(
      { id: user._id, email: user.email, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      message: '✅ Login successful',
      token,
      user: { name: user.name, email: user.email }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 🔹 Dashboard (Protected)
app.get('/api/dashboard', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ═══════════════════════════════════════════════════════════
//  ITEM ROUTES
// ═══════════════════════════════════════════════════════════

// 🔹 Add Item (Protected)
app.post('/api/items', auth, async (req, res) => {
  try {
    const { itemName, description, type, location, date, contactInfo } = req.body;

    if (!itemName || !type || !location || !contactInfo)
      return res.status(400).json({ message: 'itemName, type, location, contactInfo required' });

    const item = await Item.create({
      itemName, description, type, location,
      date: date || Date.now(),
      contactInfo,
      postedBy: req.user.id
    });

    res.status(201).json({ message: '✅ Item added', item });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 🔹 Get All Items (Protected)
app.get('/api/items', auth, async (req, res) => {
  try {
    const items = await Item.find()
      .populate('postedBy', 'name email')
      .sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 🔹 Search Items (Protected) — /api/items/search?name=xyz
app.get('/api/items/search', auth, async (req, res) => {
  try {
    const { name } = req.query;
    const items = await Item.find({
      $or: [
        { itemName:    { $regex: name, $options: 'i' } },
        { description: { $regex: name, $options: 'i' } },
        { type:        { $regex: name, $options: 'i' } }
      ]
    }).populate('postedBy', 'name email');
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 🔹 Get Item by ID (Protected)
app.get('/api/items/:id', auth, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id).populate('postedBy', 'name email');
    if (!item)
      return res.status(404).json({ message: 'Item not found' });
    res.json(item);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 🔹 Update Item (Protected)
app.put('/api/items/:id', auth, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item)
      return res.status(404).json({ message: 'Item not found' });

    if (item.postedBy.toString() !== req.user.id)
      return res.status(403).json({ message: 'Not authorized to update this item' });

    const updated = await Item.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    res.json({ message: '✅ Item updated', item: updated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 🔹 Delete Item (Protected)
app.delete('/api/items/:id', auth, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item)
      return res.status(404).json({ message: 'Item not found' });

    if (item.postedBy.toString() !== req.user.id)
      return res.status(403).json({ message: 'Not authorized to delete this item' });

    await Item.findByIdAndDelete(req.params.id);
    res.json({ message: '✅ Item deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── Server Start ──────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));