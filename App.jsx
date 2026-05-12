import { useState, useRef, useEffect } from "react";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const FULL_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const CATEGORIES = [
  { id: "health", label: "Health", color: "#86efac", icon: "🌿" },
  { id: "mind", label: "Mind", color: "#93c5fd", icon: "🧠" },
  { id: "work", label: "Work", color: "#fcd34d", icon: "⚡" },
  { id: "personal", label: "Personal", color: "#f9a8d4", icon: "✨" },
];

const defaultGoals = [
  { id: 1, title: "Morning run", category: "health", days: [0,1,2,3,4], streak: 5, completedToday: false },
  { id: 2, title: "Read 20 pages", category: "mind", days: [0,1,2,3,4,5,6], streak: 12, completedToday: false },
  { id: 3, title: "Drink 2L water", category: "health", days: [0,1,2,3,4,5,6], streak: 3, completedToday: true },
  { id: 4, title: "Journal", category: "personal", days: [0,1,2,3,4,5,6], streak: 7, completedToday: false },
];

function getCat(id) { return CATEGORIES.find(c => c.id === id) || CATEGORIES[0]; }
function getTodayIdx() { return (new Date().getDay() + 6) % 7; }

// ── Logo ──────────────────────────────────────────────────────────────────────
function RootineLogo({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
      {/* Root node */}
      <circle cx="18" cy="10" r="5" fill="#c8f5c2" />
      {/* Trunk */}
      <line x1="18" y1="15" x2="18" y2="22" stroke="#c8f5c2" strokeWidth="2" strokeLinecap="round"/>
      {/* Left branch */}
      <line x1="18" y1="19" x2="10" y2="28" stroke="#c8f5c2" strokeWidth="2" strokeLinecap="round"/>
      {/* Right branch */}
      <line x1="18" y1="19" x2="26" y2="28" stroke="#c8f5c2" strokeWidth="2" strokeLinecap="round"/>
      {/* Root tips */}
      <circle cx="10" cy="28" r="2.5" fill="#86efac" opacity="0.7"/>
      <circle cx="26" cy="28" r="2.5" fill="#86efac" opacity="0.7"/>
      <circle cx="18" cy="22" r="2" fill="#86efac" opacity="0.5"/>
    </svg>
  );
}

// ── AI Chat ───────────────────────────────────────────────────────────────────
function AIAssistant({ goals }) {
  const [messages, setMessages] = useState([
    { role: "assistant", text: "Hey! I'm your Rootine coach. Ask me anything — how to stay consistent, what to prioritise, or how to build better habits. 🌿" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const todayIdx = getTodayIdx();
  const todayGoals = goals.filter(g => g.days.includes(todayIdx));
  const completed = todayGoals.filter(g => g.completedToday).length;

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    const userMsg = { role: "user", text };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    const systemPrompt = `You are a warm, motivating personal habit coach inside an app called Rootine. 
The user's current goals are: ${goals.map(g => `"${g.title}" (${g.days.length}x/week, ${g.streak} day streak)`).join(", ")}.
Today they have completed ${completed} of ${todayGoals.length} goals.
Give concise, practical, encouraging advice in 2-4 sentences. Use light emoji where natural. Never use bullet lists — speak conversationally.`;

    const history = [...messages, userMsg].map(m => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.text }));

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: systemPrompt,
          messages: history,
        })
      });
      const data = await res.json();
      const reply = data.content?.map(b => b.text || "").join("") || "Something went wrong — try again!";
      setMessages(prev => [...prev, { role: "assistant", text: reply }]);
    } catch {
      setMessages(prev => [...prev, { role: "assistant", text: "Connection issue — please try again." }]);
    }
    setLoading(false);
  }

  function onKey(e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }

  const suggestions = ["How do I stay consistent?", "What should I focus on today?", "Help me build a morning routine"];

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 180px)", minHeight: 300 }}>
      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 14, paddingBottom: 16 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
            {m.role === "assistant" && (
              <div style={{ width: 28, height: 28, borderRadius: "50%", background: "rgba(134,239,172,0.15)", border: "1px solid rgba(134,239,172,0.3)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginRight: 10, marginTop: 2 }}>
                <RootineLogo size={16} />
              </div>
            )}
            <div style={{
              maxWidth: "78%",
              padding: "12px 16px",
              borderRadius: m.role === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
              background: m.role === "user" ? "rgba(134,239,172,0.15)" : "rgba(255,255,255,0.05)",
              border: `1px solid ${m.role === "user" ? "rgba(134,239,172,0.25)" : "rgba(255,255,255,0.08)"}`,
              fontFamily: "'DM Sans', sans-serif",
              fontSize: 14,
              lineHeight: 1.6,
              color: m.role === "user" ? "#c8f5c2" : "#e8e4de",
            }}>
              {m.text}
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 28, height: 28, borderRadius: "50%", background: "rgba(134,239,172,0.15)", border: "1px solid rgba(134,239,172,0.3)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <RootineLogo size={16} />
            </div>
            <div style={{ display: "flex", gap: 5, padding: "12px 16px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "18px 18px 18px 4px" }}>
              {[0,1,2].map(i => (
                <div key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: "#86efac", animation: `bounce 1s ease-in-out ${i * 0.2}s infinite` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggestions (only at start) */}
      {messages.length === 1 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
          {suggestions.map(s => (
            <button key={s} onClick={() => { setInput(s); }} style={{
              padding: "8px 14px",
              borderRadius: 20,
              border: "1px solid rgba(134,239,172,0.2)",
              background: "rgba(134,239,172,0.06)",
              color: "#86efac",
              fontFamily: "'DM Sans', sans-serif",
              fontSize: 12,
              cursor: "pointer",
              transition: "all 0.15s",
            }}>
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={onKey}
          placeholder="Ask your coach..."
          rows={1}
          style={{
            flex: 1,
            background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: 14,
            padding: "12px 16px",
            color: "#e8e4de",
            fontFamily: "'DM Sans', sans-serif",
            fontSize: 14,
            outline: "none",
            resize: "none",
            lineHeight: 1.5,
          }}
        />
        <button onClick={send} disabled={!input.trim() || loading} style={{
          width: 44, height: 44,
          borderRadius: "50%",
          background: input.trim() && !loading ? "#86efac" : "rgba(255,255,255,0.06)",
          border: "none",
          cursor: input.trim() && !loading ? "pointer" : "not-allowed",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 18,
          transition: "all 0.2s",
          flexShrink: 0,
        }}>
          ↑
        </button>
      </div>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [view, setView] = useState("today");
  const [goals, setGoals] = useState(defaultGoals);
  const [newGoal, setNewGoal] = useState({ title: "", category: "health", days: [0,1,2,3,4] });
  const [celebrating, setCelebrating] = useState(null);
  const todayIdx = getTodayIdx();

  const todayGoals = goals.filter(g => g.days.includes(todayIdx));
  const completed = todayGoals.filter(g => g.completedToday).length;
  const progress = todayGoals.length ? Math.round((completed / todayGoals.length) * 100) : 0;

  function toggleGoal(id) {
    setGoals(prev => prev.map(g => {
      if (g.id !== id) return g;
      const next = !g.completedToday;
      if (next) setCelebrating(id);
      return { ...g, completedToday: next, streak: next ? g.streak + 1 : Math.max(0, g.streak - 1) };
    }));
    setTimeout(() => setCelebrating(null), 600);
  }

  function addGoal() {
    if (!newGoal.title.trim()) return;
    setGoals(prev => [...prev, { id: Date.now(), ...newGoal, streak: 0, completedToday: false }]);
    setNewGoal({ title: "", category: "health", days: [0,1,2,3,4] });
    setView("goals");
  }

  function deleteGoal(id) { setGoals(prev => prev.filter(g => g.id !== id)); }
  function toggleDay(d) {
    setNewGoal(prev => ({
      ...prev,
      days: prev.days.includes(d) ? prev.days.filter(x => x !== d) : [...prev.days, d]
    }));
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "#080b0a",
      color: "#e8e4de",
      fontFamily: "'Cormorant Garamond', Georgia, serif",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      paddingBottom: 80,
      position: "relative",
      overflow: "hidden",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300&family=DM+Sans:wght@300;400;500&family=DM+Mono:wght@300;400&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { display: none; }

        @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-4px)} }
        @keyframes pop { 0%{transform:scale(1)} 40%{transform:scale(1.04)} 100%{transform:scale(1)} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }

        .goal-card {
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 18px;
          padding: 16px 18px;
          display: flex;
          align-items: center;
          gap: 14px;
          cursor: pointer;
          transition: background 0.2s, transform 0.2s;
          animation: fadeUp 0.3s ease both;
        }
        .goal-card:hover { background: rgba(255,255,255,0.06); }
        .goal-card.done { opacity: 0.45; }
        .goal-card.pop { animation: pop 0.5s ease; }

        .check {
          width: 30px; height: 30px;
          border-radius: 50%;
          border: 1.5px solid rgba(255,255,255,0.18);
          display: flex; align-items: center; justify-content: center;
          font-size: 13px;
          flex-shrink: 0;
          transition: all 0.25s ease;
        }

        .nav-btn {
          flex: 1; padding: 10px 0;
          background: none; border: none;
          color: rgba(232,228,222,0.35);
          font-family: 'DM Mono', monospace;
          font-size: 10px;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          cursor: pointer;
          transition: color 0.2s;
          display: flex; flex-direction: column; align-items: center; gap: 5px;
        }
        .nav-btn.active { color: #e8e4de; }
        .nav-btn .icon { font-size: 20px; }

        .day-chip {
          width: 36px; height: 36px; border-radius: 50%;
          border: 1px solid rgba(255,255,255,0.12);
          background: none; color: rgba(232,228,222,0.4);
          font-family: 'DM Mono', monospace; font-size: 10px;
          cursor: pointer; transition: all 0.15s;
        }
        .day-chip.on { background: #86efac; color: #080b0a; border-color: #86efac; font-weight: 500; }

        .cat-btn {
          flex: 1; padding: 10px 4px; border-radius: 12px;
          border: 1px solid rgba(255,255,255,0.08);
          background: none; color: rgba(232,228,222,0.45);
          font-family: 'DM Mono', monospace; font-size: 10px;
          cursor: pointer; transition: all 0.15s;
          display: flex; flex-direction: column; align-items: center; gap: 5px;
        }
        .cat-btn.on { background: rgba(255,255,255,0.07); color: #e8e4de; border-color: rgba(255,255,255,0.2); }

        .inp {
          width: 100%;
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 14px;
          padding: 14px 16px;
          color: #e8e4de;
          font-family: 'DM Sans', sans-serif;
          font-size: 15px; outline: none;
          transition: border-color 0.2s;
        }
        .inp:focus { border-color: rgba(134,239,172,0.4); }
        .inp::placeholder { color: rgba(232,228,222,0.25); }

        .submit-btn {
          width: 100%; padding: 16px;
          border-radius: 14px;
          background: #86efac; color: #080b0a;
          border: none;
          font-family: 'Cormorant Garamond', serif;
          font-size: 18px; font-weight: 500;
          cursor: pointer; transition: opacity 0.2s, transform 0.15s;
          letter-spacing: 0.02em;
        }
        .submit-btn:hover { opacity: 0.9; transform: translateY(-1px); }
        .submit-btn:disabled { opacity: 0.25; cursor: not-allowed; transform: none; }

        .label {
          font-family: 'DM Mono', monospace;
          font-size: 10px; letter-spacing: 0.14em;
          text-transform: uppercase;
          color: rgba(232,228,222,0.35);
          margin-bottom: 10px;
        }

        .del-btn {
          background: none; border: none;
          color: rgba(232,228,222,0.18); font-size: 14px;
          cursor: pointer; padding: 4px; margin-left: auto;
          transition: color 0.2s;
        }
        .del-btn:hover { color: #fca5a5; }

        .pill {
          font-family: 'DM Mono', monospace; font-size: 10px;
          padding: 3px 9px; border-radius: 20px;
          background: rgba(255,255,255,0.05);
          color: rgba(232,228,222,0.4);
        }
      `}</style>

      {/* Ambient glow */}
      <div style={{ position: "fixed", width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle, rgba(134,239,172,0.06) 0%, transparent 70%)", top: -100, left: "50%", transform: "translateX(-50%)", pointerEvents: "none", zIndex: 0 }} />
      <div style={{ position: "fixed", width: 300, height: 300, borderRadius: "50%", background: "radial-gradient(circle, rgba(147,197,253,0.04) 0%, transparent 70%)", bottom: 80, right: -60, pointerEvents: "none", zIndex: 0 }} />

      <div style={{ width: "100%", maxWidth: 420, padding: "0 20px", position: "relative", zIndex: 1 }}>

        {/* Header */}
        <div style={{ paddingTop: 50, paddingBottom: 30 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
            <RootineLogo size={32} />
            <span style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 300, letterSpacing: "0.08em", color: "#c8f5c2" }}>rootine</span>
          </div>
          <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, letterSpacing: "0.15em", color: "rgba(232,228,222,0.3)", textTransform: "uppercase", marginBottom: 4 }}>
            {FULL_DAYS[todayIdx]}, {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric" })}
          </div>
          <h1 style={{ fontSize: 30, fontWeight: 300, letterSpacing: "-0.01em", fontStyle: view === "today" ? "italic" : "normal" }}>
            {view === "today" && <><em>Today's</em> Routine</>}
            {view === "goals" && "All Goals"}
            {view === "add" && "New Goal"}
            {view === "coach" && "Your Coach"}
          </h1>
        </div>

        {/* TODAY */}
        {view === "today" && (
          <div>
            {/* Progress card */}
            <div style={{ background: "rgba(134,239,172,0.05)", border: "1px solid rgba(134,239,172,0.12)", borderRadius: 22, padding: "20px 22px", marginBottom: 24 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 14 }}>
                <div>
                  <div className="label" style={{ marginBottom: 6 }}>Daily Progress</div>
                  <div style={{ fontSize: 30, fontWeight: 300 }}>{completed}<span style={{ fontSize: 16, color: "rgba(232,228,222,0.35)" }}>/{todayGoals.length}</span></div>
                </div>
                <div style={{ fontSize: 36, fontWeight: 300, color: progress === 100 ? "#86efac" : "#e8e4de" }}>{progress}%</div>
              </div>
              <div style={{ height: 4, background: "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${progress}%`, background: "#86efac", borderRadius: 99, transition: "width 0.6s cubic-bezier(0.4,0,0.2,1)", boxShadow: "0 0 12px rgba(134,239,172,0.4)" }} />
              </div>
              {progress === 100 && <div style={{ marginTop: 10, fontFamily: "'DM Mono', monospace", fontSize: 11, color: "#86efac" }}>🎉 All done for today!</div>}
            </div>

            {/* Goals */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {todayGoals.length === 0 && (
                <div style={{ textAlign: "center", padding: "48px 0", color: "rgba(232,228,222,0.25)", fontFamily: "'DM Sans', sans-serif", fontSize: 14 }}>
                  No goals scheduled today.<br/>Add some in the Goals tab.
                </div>
              )}
              {todayGoals.map((g, i) => {
                const cat = getCat(g.category);
                return (
                  <div key={g.id} className={`goal-card${g.completedToday ? " done" : ""}${celebrating === g.id ? " pop" : ""}`}
                    style={{ animationDelay: `${i * 0.05}s` }}
                    onClick={() => toggleGoal(g.id)}>
                    <div className="check" style={{ borderColor: g.completedToday ? cat.color : "rgba(255,255,255,0.15)", background: g.completedToday ? cat.color : "transparent", color: "#080b0a" }}>
                      {g.completedToday ? "✓" : ""}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 17, fontWeight: 300, textDecoration: g.completedToday ? "line-through" : "none", marginBottom: 5 }}>{g.title}</div>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: cat.color }}>{cat.icon} {cat.label}</span>
                        {g.streak > 0 && <span className="pill">🔥 {g.streak}d</span>}

  
