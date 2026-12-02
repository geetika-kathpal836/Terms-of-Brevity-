import express from 'express';
import crypto from 'crypto';
import PolicyAnalysis from '../models/PolicyAnalysis.js';
import { scrapeAndCleanText } from '../services/scraperService.js';
import { analyzeLegalText } from '../services/aiService.js';

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const { url, rawText, domain } = req.body;

    if (!url && !rawText) {
      return res.status(400).json({ error: 'Either a policy URL or rawText must be provided.' });
    }

    // 1. Prefer live DOM text from the extension (handles React/SPA pages); fallback to server scraper
    let textToAnalyze = '';
    if (typeof rawText === 'string' && rawText.trim().length >= 150) {
      textToAnalyze = rawText.trim().slice(0, 40000);
    } else if (url) {
      textToAnalyze = await scrapeAndCleanText(url);
    }

    if (!textToAnalyze || textToAnalyze.trim().length < 150) {
      return res.status(400).json({
        error: 'Insufficient text found to conduct a meaningful legal analysis.'
      });
    }

    // 2. Generate SHA-256 hash of the normalized text to check MongoDB cache
    const textHash = crypto
      .createHash('sha256')
      .update(textToAnalyze)
      .digest('hex');

    const cachedRecord = await PolicyAnalysis.findOne({ textHash });
    if (cachedRecord) {
      console.log(`⚡ Cache hit for domain: ${cachedRecord.domain}`);
      return res.json({ source: 'cache', data: cachedRecord });
    }

    // 3. No cache hit: Run AI analysis
    const targetDomain = domain || (url ? new URL(url).hostname : 'unknown');
    console.log(`🤖 Running fresh AI analysis for domain: ${targetDomain}...`);
    const aiResult = await analyzeLegalText(textToAnalyze);

    // 4. Save analysis to MongoDB
    const newRecord = await PolicyAnalysis.create({
      domain: targetDomain,
      policyUrl: url || 'direct-text-submission',
      textHash,
      fairnessScore: aiResult.fairnessScore,
      summary: aiResult.summary,
      flags: aiResult.flags
    });

    console.log(`💾 Saved fresh analysis to MongoDB for ${targetDomain}`);
    return res.json({ source: 'fresh', data: newRecord });
  } catch (error) {
    console.error('Analysis error:', error.message);
    return res.status(500).json({ error: error.message || 'Server encountered an error analyzing text.' });
  }
});

export default router;