import React, { useState } from 'react';
import { 
  ShieldAlert, 
  ShieldCheck, 
  AlertTriangle, 
  Loader2, 
  FileText, 
  ExternalLink,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function App() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [expandedFlag, setExpandedFlag] = useState(null);

  // Helper to grab the active tab's URL inside Chrome and reset stale output
  const useCurrentTabUrl = async () => {
    setError(null);
    setResult(null);
    setExpandedFlag(null);
    try {
      if (typeof chrome !== 'undefined' && chrome.tabs) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab?.url) {
          setUrl(tab.url);
        }
      }
    } catch (err) {
      console.warn('Could not retrieve Chrome active tab URL', err);
    }
  };

  const handleAnalyze = async (e) => {
    e?.preventDefault();
    const targetUrl = url.trim();
    if (!targetUrl) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setExpandedFlag(null);

    try {
      let extractedText = null;

      // If the URL matches the active tab, grab the JS-rendered text directly from Chrome
      if (typeof chrome !== 'undefined' && chrome.tabs && chrome.scripting) {
        try {
          const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
          if (activeTab?.id && activeTab.url === targetUrl) {
            const injectionResults = await chrome.scripting.executeScript({
              target: { tabId: activeTab.id },
              func: () => document.body.innerText
            });
            const pageText = injectionResults?.[0]?.result;
            if (pageText && pageText.trim().length >= 150) {
              extractedText = pageText.trim().slice(0, 40000);
            }
          }
        } catch (scriptErr) {
          // Gracefully fall back to backend scraping if script injection is blocked
          console.warn('DOM extraction skipped, falling back to backend scraper:', scriptErr.message);
        }
      }

      const response = await fetch(`${API_BASE_URL}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: targetUrl,
          rawText: extractedText
        })
      });

      const json = await response.json();
      if (!response.ok) {
        throw new Error(json.error || 'Failed to analyze policy.');
      }

      setResult(json.data);
    } catch (err) {
      setResult(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 75) return 'text-emerald-600 bg-emerald-50 border-emerald-200';
    if (score >= 45) return 'text-amber-600 bg-amber-50 border-amber-200';
    return 'text-rose-600 bg-rose-50 border-rose-200';
  };

  return (
    <div className="flex flex-col min-h-screen p-4 space-y-4 max-w-md mx-auto text-sm">
      {/* Header */}
      <header className="flex items-center justify-between border-b pb-3">
        <div className="flex items-center space-x-2">
          <ShieldAlert className="w-5 h-5 text-indigo-600" />
          <h1 className="font-bold text-base tracking-tight">TermsOfBrevity</h1>
        </div>
        <span className="text-xs bg-indigo-100 text-indigo-800 font-medium px-2 py-0.5 rounded-full">
          AI Auditor
        </span>
      </header>

      {/* Input Section */}
      <form onSubmit={handleAnalyze} className="space-y-2">
        <div className="flex gap-2">
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste Privacy Policy or TOS URL..."
            className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs bg-white"
            required
          />
          <button
            type="button"
            onClick={useCurrentTabUrl}
            title="Use current active tab"
            className="px-2.5 py-2 border border-slate-300 rounded-lg bg-white hover:bg-slate-50 text-slate-600 transition"
          >
            <ExternalLink className="w-4 h-4" />
          </button>
        </div>

        <button
          type="submit"
          disabled={loading || !url}
          className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 rounded-lg transition disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Scanning & Analyzing...
            </>
          ) : (
            'Audit Agreement'
          )}
        </button>
      </form>

      {/* Error Banner */}
      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs flex gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Results View */}
      {result && (
        <div className="space-y-4">
          {/* Fairness Score Card */}
          <div className={`p-4 border rounded-xl flex items-center justify-between ${getScoreColor(result.fairnessScore)}`}>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider">Fairness Score</p>
              <h2 className="text-3xl font-extrabold">{result.fairnessScore} / 100</h2>
            </div>
            {result.fairnessScore >= 75 ? (
              <ShieldCheck className="w-10 h-10 text-emerald-500" />
            ) : (
              <ShieldAlert className="w-10 h-10 text-rose-500" />
            )}
          </div>

          {/* AI Summary */}
          <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1">
            <h3 className="font-semibold text-xs text-slate-700 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-500" /> Key Takeaway
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">{result.summary}</p>
          </div>

          {/* Flags Section */}
          <div className="space-y-2">
            <h3 className="font-semibold text-xs text-slate-700 uppercase tracking-wider">
              Flagged Clauses ({result.flags?.length || 0})
            </h3>

            {result.flags?.map((flag, idx) => {
              const isExpanded = expandedFlag === idx;
              return (
                <div key={idx} className="border border-slate-200 rounded-lg bg-white overflow-hidden text-xs">
                  <button
                    onClick={() => setExpandedFlag(isExpanded ? null : idx)}
                    className="w-full text-left p-3 flex items-start justify-between gap-2 hover:bg-slate-50 transition"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                          flag.severity === 'high' ? 'bg-rose-100 text-rose-700' :
                          flag.severity === 'medium' ? 'bg-amber-100 text-amber-700' :
                          'bg-blue-100 text-blue-700'
                        }`}>
                          {flag.severity}
                        </span>
                        <span className="text-[11px] text-slate-500">{flag.category}</span>
                      </div>
                      <p className="font-medium text-slate-800">{flag.title}</p>
                    </div>
                    {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                  </button>

                  {isExpanded && (
                    <div className="px-3 pb-3 pt-1 border-t border-slate-100 space-y-2 bg-slate-50">
                      <p className="text-slate-600 leading-relaxed">{flag.explanation}</p>
                      <blockquote className="border-l-2 border-slate-300 pl-2 text-[11px] italic text-slate-500 bg-white p-2 rounded">
                        "{flag.verbatimQuote}"
                      </blockquote>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
