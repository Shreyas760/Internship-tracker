// Server entry point - loads dotenv, connects to MongoDB, listens on PORT
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const app = require('./app');

function loadEnv() {
  // Load environment variables from .env file
  dotenv.config();
}

async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB connected successfully`);
  } catch (err) {
    console.error(`Failed to connect to MongoDB: ${err.message}`);
    process.exit(1); // Exit with clear message if DB connection fails
  }
}

function startServer() {
  loadEnv();
  connectDB();

  const port = process.env.PORT || 5000;
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

startServer();