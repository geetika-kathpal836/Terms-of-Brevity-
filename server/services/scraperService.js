import axios from 'axios';
import * as cheerio from 'cheerio';

/**
 * Downloads a webpage and extracts clean, readable text
 * while discarding scripts, styles, navigation bars, and footers.
 */
export async function scrapeAndCleanText(url) {
  try {
    const { data: html } = await axios.get(url, {
      timeout: 10000,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      }
    });

    const $ = cheerio.load(html);

    // Strip unneeded tags that inject noise or code
    $('script, style, noscript, nav, footer, header, svg, form, iframe, button').remove();

    // Check semantic containers first for clean policy bodies
    let content = $('main, article, #content, .content, .policy, .terms, .legal').text();

    // Fallback to body text if no specific container matched
    if (!content || content.trim().length < 200) {
      content = $('body').text();
    }

    // Collapse erratic whitespace and linebreaks into clean spacing
    const cleaned = content
      .replace(/\s+/g, ' ')
      .replace(/\n+/g, ' ')
      .trim();

    // Limit text length to prevent overflowing LLM context bounds
    return cleaned.slice(0, 40000);
  } catch (error) {
    throw new Error(`Failed to extract text from ${url}: ${error.message}`);
  }
}