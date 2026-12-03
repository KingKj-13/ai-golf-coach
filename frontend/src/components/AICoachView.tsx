import React, { useState, useEffect } from 'react';
import { 
  Bot, 
  Send, 
  Sparkles, 
  Compass
} from 'lucide-react';
import { askAICoach, getCoachContext } from '../services/api';

const QUICK_QUESTIONS = [
  "What is my biggest swing weakness?",
  "Why am I slicing my driver?",
  "Have I improved this month?",
  "What should I work on next?"
];

export const AICoachView: React.FC = () => {
  const [question, setQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ sender: 'user' | 'coach'; content: any }>>([]);
  const [loading, setLoading] = useState(false);
  const [contextStats, setContextStats] = useState<any>(null);

  useEffect(() => {
    loadContext();
  }, []);

  const loadContext = async () => {
    try {
      const ctx = await getCoachContext();
      setContextStats(ctx);
      if (ctx.has_data && ctx.total_swings > 0) {
        setChatHistory([
          {
            sender: 'coach',
            content: {
              answer_markdown: `Welcome to your **AI Head Coach** session! I've loaded your profile containing **${ctx.total_swings} recorded swings**. Your current scoring average is **${ctx.avg_score}/100** with an average tempo ratio of **${ctx.tempo_avg}:1**.\n\nAsk me anything about your mechanics, recurring faults, or what to practice today.`,
              grounded_evidence: { swings_recorded: ctx.total_swings },
              distinction: {
                observations: [`${ctx.total_swings} sessions loaded from SQLite database.`],
                estimates: [],
                hypotheses: [],
                recommendations: ["Select a quick question below or ask in your own words."]
              }
            }
          }
        ]);
      } else {
        setChatHistory([
          {
            sender: 'coach',
            content: {
              answer_markdown: "Hello! I am your personal AI Head Coach. No swings have been recorded yet. Step into the **Live Camera** or upload a video to begin building your baseline!",
              grounded_evidence: {},
              distinction: { observations: ["No recorded swings"], estimates: [], hypotheses: [], recommendations: ["Record a swing first"] }
            }
          }
        ]);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSend = async (qText?: string) => {
    const textToSend = qText || question;
    if (!textToSend.trim() || loading) return;

    setQuestion('');
    setChatHistory(prev => [...prev, { sender: 'user', content: textToSend }]);
    setLoading(true);

    try {
      const response = await askAICoach(textToSend);
      setChatHistory(prev => [...prev, { sender: 'coach', content: response }]);
    } catch (err) {
      setChatHistory(prev => [
        ...prev,
        {
          sender: 'coach',
          content: {
            answer_markdown: "I encountered an error retrieving your historical measurements. Please make sure the backend is active.",
            distinction: { observations: [], estimates: [], hypotheses: [], recommendations: [] }
          }
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
              <Bot className="w-8 h-8 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                Personalised AI Head Coach
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-medium">
                  Memory Active
                </span>
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                Grounded in your historical kinematics, recurring faults, and drill progress.
              </p>
            </div>
          </div>
        </div>

        {contextStats && contextStats.has_data && (
          <div className="flex items-center gap-3 bg-slate-950/70 border border-slate-800/80 rounded-xl p-3 px-4">
            <div className="text-right">
              <p className="text-xs text-slate-400">Total Swings</p>
              <p className="text-lg font-bold text-emerald-400">{contextStats.total_swings}</p>
            </div>
            <div className="h-8 w-px bg-slate-800 mx-1" />
            <div className="text-right">
              <p className="text-xs text-slate-400">Avg Score</p>
              <p className="text-lg font-bold text-white">{contextStats.avg_score}</p>
            </div>
            <div className="h-8 w-px bg-slate-800 mx-1" />
            <div className="text-right">
              <p className="text-xs text-slate-400">Tempo Avg</p>
              <p className="text-lg font-bold text-amber-400">{contextStats.tempo_avg}:1</p>
            </div>
          </div>
        )}
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {QUICK_QUESTIONS.map((q, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(q)}
            className="flex items-center gap-2 text-xs font-medium px-3.5 py-2 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-emerald-500/50 hover:bg-slate-850 text-slate-300 hover:text-white transition-all shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            {q}
          </button>
        ))}
      </div>

      {/* Chat Messages */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 min-h-[460px] max-h-[600px] overflow-y-auto space-y-6">
        {chatHistory.map((msg, index) => (
          <div
            key={index}
            className={`flex gap-4 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.sender === 'coach' && (
              <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 text-emerald-400" />
              </div>
            )}

            <div
              className={`max-w-2xl rounded-2xl p-5 text-sm leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'bg-slate-950 border border-slate-800 text-slate-200 shadow-md'
              }`}
            >
              {msg.sender === 'user' ? (
                <p className="font-medium">{msg.content}</p>
              ) : (
                <div className="space-y-4">
                  {/* Markdown Answer */}
                  <div className="whitespace-pre-wrap font-sans space-y-2">
                    {msg.content.answer_markdown}
                  </div>

                  {/* Factual Grounding Distinction Pill Box */}
                  {msg.content.distinction && (
                    <div className="pt-3 border-t border-slate-800/80 space-y-2 text-xs">
                      <div className="flex items-center gap-1.5 font-semibold text-slate-400">
                        <Compass className="w-3.5 h-3.5 text-emerald-400" />
                        Grounded Measurement Breakdown
                      </div>

                      {msg.content.distinction.observations?.length > 0 && (
                        <div className="bg-slate-900/80 border border-slate-800 p-2.5 rounded-lg">
                          <span className="font-semibold text-emerald-400">Factual Observations: </span>
                          <span className="text-slate-300">
                            {msg.content.distinction.observations.join(' ')}
                          </span>
                        </div>
                      )}

                      {msg.content.distinction.hypotheses?.length > 0 && (
                        <div className="bg-slate-900/80 border border-slate-800 p-2.5 rounded-lg">
                          <span className="font-semibold text-amber-400">Biomechanical Hypotheses: </span>
                          <span className="text-slate-300">
                            {msg.content.distinction.hypotheses.join(' ')}
                          </span>
                        </div>
                      )}

                      {msg.content.distinction.recommendations?.length > 0 && (
                        <div className="bg-slate-900/80 border border-slate-800 p-2.5 rounded-lg">
                          <span className="font-semibold text-sky-400">Action Recommendations: </span>
                          <span className="text-slate-300">
                            {msg.content.distinction.recommendations.join(' ')}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-4">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5 text-emerald-400 animate-pulse" />
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 text-sm text-slate-400 flex items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              Analyzing your stored swing kinematics & formulating coaching advice...
            </div>
          </div>
        )}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex gap-3"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask your coach anything (e.g. Why am I casting? What drill will help my early extension?)..."
          className="flex-1 bg-slate-900 border border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl px-5 py-3.5 text-sm text-white placeholder-slate-500 transition-colors"
        />
        <button
          type="submit"
          disabled={!question.trim() || loading}
          className="px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-medium flex items-center gap-2 transition-all shadow-md shrink-0"
        >
          <Send className="w-4 h-4" />
          Ask Coach
        </button>
      </form>
    </div>
  );
};
