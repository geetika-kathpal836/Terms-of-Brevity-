import mongoose from 'mongoose';

// Schema for individual flagged issues
const FlagSchema = new mongoose.Schema({
  category: {
    type: String,
    enum: [
      'Data Monetization & Tracking',
      'Dispute & Legal Rights Waiver',
      'Billing & Dark Patterns',
      'Content Ownership & IP'
    ],
    required: true
  },
  severity: {
    type: String,
    enum: ['high', 'medium', 'low'],
    required: true
  },
  title: {
    type: String,
    required: true
  },
  explanation: {
    type: String,
    required: true
  },
  verbatimQuote: {
    type: String,
    required: true
  }
});

// Main schema for document analyses
const PolicyAnalysisSchema = new mongoose.Schema({
  domain: {
    type: String,
    required: true,
    index: true // Makes lookups by domain fast
  },
  policyUrl: {
    type: String,
    required: true
  },
  textHash: {
    type: String,
    required: true,
    unique: true, // Prevents duplicate analyses of the identical text
    index: true
  },
  fairnessScore: {
    type: Number,
    min: 0,
    max: 100,
    required: true
  },
  summary: {
    type: String,
    required: true
  },
  flags: [FlagSchema],
  analyzedAt: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.model('PolicyAnalysis', PolicyAnalysisSchema);