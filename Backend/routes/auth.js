const bcrypt = require('bcryptjs');
const express = require('express');
const User = require('../models/User');
const { requireAuth, signAuthToken } = require('../middleware/auth');

const router = express.Router();

const PASSWORD_POLICY_MESSAGE =
  'Password must be at least 6 characters and include a letter, a number, and a symbol (e.g. @, #, !).';

function isStrongPassword(password) {
  if (typeof password !== 'string' || password.length < 6) return false;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9\s]/.test(password);
  return hasLetter && hasNumber && hasSymbol;
}

function serializeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
  };
}

// POST /api/auth/register - Create a new user account
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const trimmedName = String(name || '').trim();

    if (!trimmedName || trimmedName.length < 2) {
      return res.status(400).json({ message: 'Please enter your name (at least 2 characters).' });
    }
    if (!normalizedEmail) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (!isStrongPassword(password)) {
      return res.status(400).json({ message: PASSWORD_POLICY_MESSAGE });
    }

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists. Please log in.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      passwordHash,
    });

    const token = signAuthToken(user);
    return res.status(201).json({ token, user: serializeUser(user) });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    if (err.code === 11000) {
      return res.status(409).json({ message: 'An account with this email already exists. Please log in.' });
    }
    return res.status(500).json({ message: 'Registration failed', error: err.message });
  }
});

// POST /api/auth/login - Authenticate with email and password
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (!normalizedEmail || typeof password !== 'string' || !password) {
      return res.status(400).json({ message: 'Please enter both email and password.' });
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signAuthToken(user);
    return res.json({ token, user: serializeUser(user) });
  } catch (err) {
    return res.status(500).json({ message: 'Login failed', error: err.message });
  }
});

// GET /api/auth/me - Verify token and return the active user
router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(401).json({ message: 'Account not found. Please log in again.' });
    }
    return res.json({ user: serializeUser(user) });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to verify session', error: err.message });
  }
});

module.exports = router;
