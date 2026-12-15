const mongoose = require('mongoose');

let cachedPromise = null;

function getMongoUri() {
  if (typeof globalThis.Netlify !== 'undefined' && globalThis.Netlify.env) {
    return globalThis.Netlify.env.get('MONGO_URI') || process.env.MONGO_URI;
  }
  return process.env.MONGO_URI;
}

async function connectToDatabase() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const mongoUri = getMongoUri();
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
