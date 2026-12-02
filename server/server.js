import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import analyzeRoute from './routes/analyze.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS so the Chrome Extension can send requests here
app.use(cors());
// Parse incoming JSON request bodies
app.use(express.json({ limit: '10mb' }));

// Cached MongoDB connection helper for Vercel serverless functions
let isConnected = false;

async function connectDB() {
  if (isConnected || mongoose.connection.readyState === 1) {
    isConnected = true;
    return;
  }

  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is missing from environment variables');
  }

  await mongoose.connect(process.env.MONGO_URI);
  isConnected = true;
  console.log('✅ Connected to MongoDB Atlas successfully.');
}

// Basic health check route
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'TermsOfBrevity server is active' });
});

// Ensure MongoDB is connected before handling API requests
app.use('/api/analyze', async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error('❌ Database connection error:', error.message);
    res.status(500).json({ error: 'Database connection failed.' });
  }
}, analyzeRoute);

// Only bind a local port when running outside Vercel
if (!process.env.VERCEL) {
  connectDB()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`🚀 Server listening on http://localhost:${PORT}`);
      });
    })
    .catch((error) => {
      console.error('❌ Startup error:', error.message);
      process.exit(1);
    });
}

export default app;
