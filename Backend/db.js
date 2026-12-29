const mongoose = require('mongoose');
const { getEnv } = require('./env');

let cachedPromise = null;

async function connectToDatabase() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const mongoUri = getEnv('MONGO_URI');
  if (!mongoUri) {
    throw new Error(
      'Missing MONGO_URI environment variable. Set it in Backend/.env (local) or Netlify environment variables (production).'
    );
  }

  if (!cachedPromise) {
    cachedPromise = mongoose
      .connect(mongoUri, { serverSelectionTimeoutMS: 5000 })
      .catch((err) => {
        cachedPromise = null;
        throw err;
      });
  }

  await cachedPromise;
  return mongoose.connection;
}

module.exports = { connectToDatabase };
