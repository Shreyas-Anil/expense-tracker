const dotenv = require('dotenv');

dotenv.config();

const { connectToDatabase } = require('./db');
const { createApp } = require('./app');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectToDatabase();
    console.log('Connected to MongoDB');

    const app = createApp({ enableCors: true });
    app.listen(PORT, () => {
      console.log(`Backend server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start backend:', err.message);
    process.exit(1);
  }
}

startServer();
