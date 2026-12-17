import React, { useState } from 'react';
import { Brain, ChevronDown, ChevronUp, Loader2, Send } from 'lucide-react';
import { aiService } from '../../services/aiService';

interface AiBusinessAdvisorPanelProps {
  metrics: Record<string, unknown>;
}

const PRESET_QUESTIONS = [
  'Aaj ki counter vs online sale aur kharchon ka jaiza len aur profit barhane ke mashware dein.',
  'Top selling items dekh kar batayen ke kaun si nayi deal ya combo profitable rahega?',
  'Online orders aur pending deliveries ko tez karne ke liye kya steps len?',
];

export function AiBusinessAdvisorPanel({ metrics }: AiBusinessAdvisorPanelProps) {
  const [question, setQuestion] = useState(PRESET_QUESTIONS[0]);
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [thoughtSummary, setThoughtSummary] = useState<string | null>(null);
  const [showThought, setShowThought] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (question.trim().length < 3) return;
    setLoading(true);
    setError(null);
    try {
      const res = await aiService.askBusinessAdvisor({
        question: question.trim(),
        metrics,
      });
      setAnswer(res.answer);
      setThoughtSummary(res.thoughtSummary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis fail ho gaya.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#f97316]/20 text-[#fb923c] flex items-center justify-center shrink-0">
            <Brain className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-white">Business & Menu Insights</h2>
            <p className="text-xs text-[#a7d8cb]">
              Sale, kharchay aur top items par gehra tajziya (Deep Thinking Mode)
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {PRESET_QUESTIONS.map((q, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setQuestion(q)}
            className="text-left text-xs font-semibold bg-[#0b453c] hover:bg-[#0e5a4d] text-[#d7f0e8] px-3 py-1.5 rounded-lg cursor-pointer transition-colors"
          >
            {q}
          </button>
        ))}
      </div>

      <form onSubmit={handleAsk} className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Apna sawal likhein... maslan: Aaj ka munafa kaise barhayen?"
          aria-label="Business advisor question"
          className="flex-1 px-4 py-2.5 rounded-xl bg-[#06231f] border border-[#0e5a4d] focus:border-[#f97316] text-white text-sm outline-none"
        />
        <button
          type="submit"
          disabled={loading || question.trim().length < 3}
          className="inline-flex items-center justify-center gap-2 bg-[#f97316] hover:bg-[#fb923c] disabled:opacity-50 text-white font-black text-sm px-5 py-2.5 rounded-xl cursor-pointer whitespace-nowrap"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          <span>{loading ? 'Soch Raha Hai...' : 'Tajziya Karein'}</span>
        </button>
      </form>

      {error && (
        <div className="bg-[#ef4444]/15 border border-[#ef4444]/50 rounded-xl p-3 text-xs font-bold text-[#fecaca]">
          {error}
        </div>
      )}

      {answer && (
        <div className="bg-[#06231f] border border-[#0e5a4d] rounded-xl p-4 space-y-3">
          <div className="text-sm text-[#d7f0e8] whitespace-pre-wrap leading-relaxed">{answer}</div>
          {thoughtSummary && (
            <div className="border-t border-[#0e5a4d] pt-2">
              <button
                type="button"
                onClick={() => setShowThought((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#a7d8cb] hover:text-white cursor-pointer"
              >
                {showThought ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>Reasoning Summary {showThought ? 'Chhupayein' : 'Dekhein'}</span>
              </button>
              {showThought && (
                <p className="text-xs text-[#a7d8cb]/85 mt-2 whitespace-pre-wrap leading-relaxed">
                  {thoughtSummary}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
