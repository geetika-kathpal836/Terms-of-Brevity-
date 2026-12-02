import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import 'dotenv/config';
import analyzeRoute from './routes/analyze.js';



const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS so the Chrome Extension can send requests here
app.use(cors());
// Parse incoming JSON request bodies
app.use(express.json({ limit: '10mb' }));
app.use('/api/analyze', analyzeRoute);

// Basic health check route
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'TermsOfBrevity server is active' });
});

// Connect to MongoDB Atlas
async function startServer() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI is missing from server/.env');
    }
    
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB Atlas successfully.');

    app.listen(PORT, () => {
      console.log(`🚀 Server listening on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Database connection error:', error.message);
    process.exit(1);
  }
}

startServer();