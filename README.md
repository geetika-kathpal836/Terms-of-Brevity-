# 🛡️ TermsOfBrevity — AI Legal Policy Auditor

**TermsOfBrevity** is a real-time Chrome Side-Panel Extension backed by a Node.js, Express, and MongoDB microservice that audits Terms of Service and Privacy Policies on any webpage. Powered by the Google Gemini API, it calculates a **0–100 Fairness Score**, summarizes key takeaways, and surfaces consumer red flags backed by exact **verbatim quotes** from the source document.

---

## ✨ Key Features

- **Zero-Day Legal Auditing:** Analyzes any live Terms of Service or Privacy Policy URL on demand—not limited to crowdsourced databases of major websites.
- **Hybrid SPA + Server Extraction:** Uses Chrome Manifest V3 DOM injection (`chrome.scripting`) to extract rendered text directly from JavaScript/React Single-Page Applications, with an automatic `Axios` + `Cheerio` server-side scraper fallback.
- **Head-and-Tail Context Windowing:** Preserves the first **12,000** and last **12,000** characters of long legal agreements so high-risk clauses buried at the bottom (mandatory arbitration, class-action waivers, governing law) are never missed.
- **Content-Addressable SHA-256 Caching:** Hashes normalized policy text in MongoDB Atlas to serve repeat audits in milliseconds while automatically invalidating the cache if a website silently edits its terms.
- **Evidence-Grounded Red Flags:** Categorizes consumer risks into four taxonomies (*Data Monetization & Tracking*, *Dispute & Legal Rights Waiver*, *Billing & Dark Patterns*, *Content Ownership & IP*) with severity badges (`HIGH`, `MEDIUM`, `LOW`) and exact `verbatimQuote` proof.

---

## 🚀 Quick Install (No Coding Required)

1. Go to the **[Releases](https://github.com/geetika-kathpal836/Terms-of-Brevity-/releases/latest)** page and download the release archive (`dist.zip` / `TermsOfBrevity-v1.0.0.zip`).
2. Extract (unzip) the downloaded archive anywhere on your computer.
3. Open Google Chrome and navigate to `chrome://extensions`.
4. Toggle **Developer mode** ON in the top-right corner.
5. Click **Load unpacked** and select the extracted folder containing `manifest.json`. *(Note: If the archive contains an outer folder with an inner `dist` subfolder inside it, make sure to select the inner `dist` folder containing `manifest.json`.)*
6. Pin **TermsOfBrevity** to your Chrome toolbar, open any Terms of Service or Privacy Policy page, click the extension icon, and hit **Audit Agreement**.

---

## 🏗️ System Architecture

| Layer | Stack | Responsibility |
| :--- | :--- | :--- |
| **Chrome Extension** | React 18, Vite, Tailwind CSS, Lucide Icons, Manifest V3 | Side-panel UI (`sidePanel`), active tab detection (`tabs`), and live DOM text extraction (`scripting`). |
| **Backend API** | Node.js, Express, Axios, Cheerio, Node `crypto` | Serverless-compatible REST API (`POST /api/analyze`), fallback HTML scraping, and SHA-256 hashing. |
| **AI Inference** | Google Gemini API (`@
