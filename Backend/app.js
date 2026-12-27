const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const { connectToDatabase } = require('./db');
const expenseRoutes = require('./routes/expenses');

const NETLIFY_FN_PREFIX = '/.netlify/functions/api';

function createApp({ enableCors = false } = {}) {
  const app = express();

  if (enableCors) {
    app.use(cors());
  }
  app.use(express.json({ limit: '4mb' }));

  // Normalize path when Netlify redirects /api/* -> /.netlify/functions/api/*
  app.use((req, _res, next) => {
    if (req.url.startsWith(NETLIFY_FN_PREFIX)) {
      req.url = '/api' + req.url.slice(NETLIFY_FN_PREFIX.length);
    }
    next();
  });

  app.get('/api/health', async (_req, res) => {
    try {
      await connectToDatabase();
      res.json({
        status: 'ok',
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      });
    } catch (err) {
      res.status(500).json({
        status: 'error',
        database: 'disconnected',
        message: err.message,
      });
    }
  });

  // Ensure MongoDB is connected before handling expense API requests
  app.use('/api/expenses', async (_req, res, next) => {
    try {
      await connectToDatabase();
      next();
    } catch (err) {
      res.status(500).json({ message: 'Database connection failed', error: err.message });
    }
  }, expenseRoutes);

  return app;
}

module.exports = { createApp };
