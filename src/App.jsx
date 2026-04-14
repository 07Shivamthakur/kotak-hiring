import { useState, useEffect, useRef, useCallback } from "react";

// ─── Storage adapter (localStorage instead of window.storage) ───
const storage = {
  async get(key) {
    const val = localStorage.getItem(key);
    return val ? { key, value: val } : null;
  },
  async set(key, value) {
    localStorage.setItem(key, value);
    return { key, value };
  },
  async delete(key) {
    localStorage.removeItem(key);
    return { key, deleted: true };
  }
};

// ─── Constants ───
const WEBHOOK_URL = "https://n8n.srv1042888.hstgr.cloud/webhook-test/apply";

const JOBS = [
  {
    id: "ai-engineer-quant",
    title: "AI Engineer",
    subtitle: "Quantitative Finance",
    location: "Mumbai, India",
    department: "Quant Trading",
    type: "Hybrid",
    experience: "0–5 years",
    salary: "₹25L–₹65L",
    posted: "April 2026",
    description: [
      "You're an engineer at the frontier of machine learning and financial markets — building models that generate alpha, optimizing inference pipelines for sub-millisecond latency, and collaborating with quantitative researchers who think in equations.",
      "At Kotak's Quantitative Trading Division, you'll work on systems that directly impact trading decisions. This isn't another ML role — this is where your models meet real markets, real money, and real-time constraints.",
      "We're looking for someone who's deeply technical, intellectually curious, and thrives in high-stakes environments where precision matters."
    ],
    responsibilities: [
      "Research, develop, and deploy ML models for signal generation, alpha discovery, and trade execution optimization",
      "Build and maintain production inference pipelines with sub-millisecond latency requirements",
      "Collaborate with quantitative researchers to translate trading strategies into deployable ML systems",
      "Design data pipelines for high-frequency market data — tick data, order book, trades",
      "Monitor model performance, detect drift, and implement retraining workflows",
      "Optimize model serving for throughput and latency in real-time trading environments"
    ],
    requirements: [
      "Strong foundations in deep learning, NLP, reinforcement learning, or time-series modeling",
      "Familiarity with quantitative finance: statistical arbitrage, pairs trading, market making, momentum strategies",
      "Understanding of market microstructure, order book dynamics, and HFT considerations",
      "Production ML experience: deployment, A/B testing, monitoring, CI/CD for ML",
      "Proficiency in Python (required); C++, Rust, or CUDA is a strong plus",
      "Experience with PyTorch, TensorFlow, JAX, SQL, Kafka, Redis"
    ],
    niceToHave: [
      "Published research in ML, NLP, or quantitative finance",
      "Experience with low-latency systems or real-time data processing",
      "Background in stochastic calculus, time-series econometrics, or options pricing",
      "Contributions to open-source ML projects"
    ]
  }
];

const EDUCATION_OPTIONS = ["B.Sc / B.Tech", "M.Sc / M.Tech", "PhD", "Other"];
const EXPERIENCE_OPTIONS = ["0–1 years", "1–3 years", "3–5 years", "5+ years"];
const HFT_OPTIONS = ["No experience", "Theoretical knowledge only", "Some hands-on experience", "Significant production experience", "Expert-level"];
const SOURCE_OPTIONS = ["LinkedIn", "Referral", "Job Portal", "Social Media", "Other"];
const TECH_SKILLS = ["Python", "C++", "Rust", "CUDA", "PyTorch", "TensorFlow", "JAX", "SQL", "Kafka", "Redis", "Docker/K8s", "AWS/GCP", "Git"];

const PATTERN_QUESTIONS = [
  { sequence: ["2", "6", "18", "54", "?"], options: ["108", "162", "148", "216"], answer: "162", hint: "×3" },
  { sequence: ["1", "1", "2", "3", "5", "?"], options: ["7", "8", "10", "13"], answer: "8", hint: "Fibonacci" },
  { sequence: ["3", "9", "27", "81", "?"], options: ["162", "243", "324", "189"], answer: "243", hint: "×3" },
  { sequence: ["1", "4", "9", "16", "25", "?"], options: ["30", "35", "36", "49"], answer: "36", hint: "n²" },
  { sequence: ["2", "3", "5", "7", "11", "?"], options: ["12", "13", "14", "15"], answer: "13", hint: "Primes" }
];

const MATH_QUESTIONS = [
  { question: "A trading algorithm executes 1,200 trades per second. If each trade has a 0.3% profit margin on a $1,000 position, what is the gross profit per minute?", options: ["$2,160", "$3,600", "$21,600", "$36,000"], answer: "$21,600" },
  { question: "If a stock's price follows a geometric Brownian motion with drift μ=0.05 and volatility σ=0.2, what is the expected price after 1 year if the current price is $100?", options: ["$105.00", "$105.13", "$107.00", "$105.50"], answer: "$105.13" },
  { question: "A model has 95% accuracy on 10,000 samples. If precision is 0.92 and recall is 0.88, what is the F1 score?", options: ["0.90", "0.8996", "0.91", "0.8800"], answer: "0.8996" },
  { question: "Server A processes requests in 4ms, Server B in 6ms. Running in parallel, what's the expected latency for the first response?", options: ["2.4ms", "4.0ms", "5.0ms", "10.0ms"], answer: "2.4ms" },
  { question: "A portfolio has Sharpe ratio 1.8. If risk-free rate is 4% and portfolio std dev is 15%, what is the expected return?", options: ["27%", "31%", "23%", "35%"], answer: "31%" }
];

const DEBUG_QUESTIONS = [
  {
    code: `def moving_average(prices, window):\n    result = []\n    for i in range(len(prices)):\n        avg = sum(prices[i:i+window]) / window\n        result.append(avg)\n    return result`,
    question: "This moving average function has a bug. What's wrong?",
    options: ["Should start from index 'window-1' not 0", "Division should use len(prices[i:i+window])", "Range should be range(window, len(prices))", "Both A and B are correct"],
    answer: "Both A and B are correct"
  },
  {
    code: `async function fetchOrderBook(symbol) {\n  const data = await fetch(\`/api/\${symbol}\`);\n  const book = data.json();\n  return book.bids[0].price;\n}`,
    question: "Why might this function fail silently?",
    options: ["Missing await on data.json()", "No error handling for network failures", "Symbol injection vulnerability", "All of the above"],
    answer: "All of the above"
  },
  {
    code: `import numpy as np\ndef sharpe_ratio(returns, rf=0.04):\n    excess = returns - rf\n    return np.mean(excess) / np.std(returns)`,
    question: "What's the issue with this Sharpe ratio calculation?",
    options: ["Should use std of excess returns, not raw returns", "Missing annualization factor", "rf should be divided by 252 for daily returns", "All of the above"],
    answer: "All of the above"
  },
  {
    code: `def binary_search(arr, target):\n    lo, hi = 0, len(arr)\n    while lo < hi:\n        mid = (lo + hi) // 2\n        if arr[mid] == target:\n            return mid\n        elif arr[mid] < target:\n            lo = mid\n        else:\n            hi = mid\n    return -1`,
    question: "This binary search can infinite loop. Why?",
    options: ["lo = mid should be lo = mid + 1", "hi should start at len(arr) - 1", "while condition should be lo <= hi", "mid calculation causes overflow"],
    answer: "lo = mid should be lo = mid + 1"
  },
  {
    code: `class OrderQueue:\n    def __init__(self):\n        self.orders = []\n    def add(self, order):\n        self.orders.append(order)\n        self.orders.sort(key=lambda x: x['price'])\n    def get_best(self):\n        return self.orders.pop(0)`,
    question: "What's the performance issue for an HFT system?",
    options: ["sort() on every add is O(n log n) — use heapq instead", "pop(0) is O(n) — use collections.deque", "Both A and B", "No issue, this is optimal"],
    answer: "Both A and B"
  }
];

// ─── Styles ───
const font = `'JetBrains Mono', 'SF Mono', 'Fira Code', monospace`;
const displayFont = `'Instrument Serif', Georgia, serif`;

const styles = {
  app: {
    background: "#0A0A0A",
    color: "#E8E8E3",
    minHeight: "100vh",
    fontFamily: font,
    fontSize: "13px",
    letterSpacing: "0.02em",
    position: "relative",
    overflow: "hidden"
  },
  nav: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "20px 40px",
    background: "rgba(10,10,10,0.9)",
    backdropFilter: "blur(20px)",
    borderBottom: "1px solid rgba(255,255,255,0.06)"
  },
  logo: { fontFamily: displayFont, fontSize: "28px", fontWeight: 400, color: "#E8E8E3", cursor: "pointer", letterSpacing: "-0.02em" },
  navRight: { display: "flex", alignItems: "center", gap: "24px", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.15em" },
  navLink: { color: "#888", cursor: "pointer", transition: "color 0.2s", background: "none", border: "none", fontFamily: font, fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.15em", padding: 0 },
  navBtn: { color: "#E8E8E3", background: "none", border: "1px solid rgba(255,255,255,0.2)", padding: "8px 20px", cursor: "pointer", fontFamily: font, fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.15em", transition: "all 0.2s" },
  hero: { padding: "180px 40px 60px", maxWidth: "900px" },
  heroTitle: { fontFamily: displayFont, fontSize: "clamp(48px, 8vw, 96px)", fontWeight: 400, lineHeight: 1.05, color: "#E8E8E3", marginBottom: "24px", letterSpacing: "-0.03em" },
  heroSub: { fontSize: "15px", color: "#888", lineHeight: 1.7, maxWidth: "560px" },
  sectionLabel: { fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.2em", color: "#555", marginBottom: "32px" },
  filterRow: { display: "flex", gap: "16px", alignItems: "center", marginBottom: "8px" },
  filterPill: (active) => ({ padding: "6px 16px", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.12em", background: active ? "#E8E8E3" : "transparent", color: active ? "#0A0A0A" : "#888", border: active ? "1px solid #E8E8E3" : "1px solid rgba(255,255,255,0.15)", cursor: "pointer", transition: "all 0.2s", fontFamily: font }),
  jobRow: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 0", borderTop: "1px solid rgba(255,255,255,0.08)", cursor: "pointer", transition: "all 0.3s", position: "relative" },
  jobTitle: { fontSize: "18px", fontFamily: displayFont, fontWeight: 400, letterSpacing: "-0.01em" },
  jobLocation: { fontSize: "14px", color: "#888", fontFamily: displayFont },
  applyTag: { fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.15em", color: "#E8E8E3", border: "1px solid rgba(255,255,255,0.3)", padding: "8px 20px", opacity: 0, transition: "opacity 0.2s", background: "none", fontFamily: font, cursor: "pointer" },
  detailOverlay: (open) => ({ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, zIndex: 200, display: "flex", pointerEvents: open ? "all" : "none" }),
  detailLeft: (open) => ({ width: "45%", background: "#060606", transition: "opacity 0.5s ease", opacity: open ? 1 : 0, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }),
  detailRight: (open) => ({ width: "55%", background: "#0F0F0F", overflowY: "auto", transform: open ? "translateX(0)" : "translateX(100%)", transition: "transform 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94)", padding: "40px 60px 80px", position: "relative" }),
  closeBtn: { position: "absolute", top: "24px", right: "24px", background: "none", border: "1px solid rgba(255,255,255,0.2)", color: "#E8E8E3", width: "40px", height: "40px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: "18px", zIndex: 10, fontFamily: font },
  detailMeta: { fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.15em", color: "#888", marginBottom: "48px", display: "flex", gap: "24px" },
  detailTitle: { fontFamily: displayFont, fontSize: "42px", fontWeight: 400, lineHeight: 1.1, marginBottom: "8px", letterSpacing: "-0.02em" },
  detailSalary: { fontSize: "22px", color: "#888", fontFamily: displayFont, marginBottom: "60px" },
  detailSection: { marginBottom: "48px" },
  detailSectionTitle: { fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.2em", color: "#555", marginBottom: "20px" },
  detailText: { fontSize: "15px", lineHeight: 1.75, color: "#BBB", fontFamily: displayFont, marginBottom: "16px" },
  detailList: { listStyle: "none", padding: 0, margin: 0 },
  detailListItem: { fontSize: "14px", lineHeight: 1.7, color: "#BBB", fontFamily: displayFont, padding: "6px 0", paddingLeft: "20px", position: "relative" },
  applyForRole: { position: "absolute", top: "24px", right: "80px", background: "none", border: "1px solid rgba(255,255,255,0.3)", color: "#E8E8E3", padding: "12px 28px", cursor: "pointer", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.15em", fontFamily: font, transition: "all 0.2s", zIndex: 10 },
  authContainer: { minHeight: "100vh", display: "flex" },
  authLeft: { width: "45%", background: "#060606", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", padding: "60px" },
  authRight: { width: "55%", background: "#0F0F0F", display: "flex", flexDirection: "column", justifyContent: "center", padding: "60px 80px" },
  authTitle: { fontFamily: displayFont, fontSize: "36px", fontWeight: 400, marginBottom: "12px", letterSpacing: "-0.02em" },
  authSub: { fontSize: "14px", color: "#888", marginBottom: "48px", fontFamily: displayFont },
  input: { width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", color: "#E8E8E3", padding: "14px 16px", fontSize: "14px", fontFamily: font, marginBottom: "4px", outline: "none", transition: "border-color 0.2s", boxSizing: "border-box" },
  inputLabel: { fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.15em", color: "#666", marginBottom: "8px", display: "block" },
  inputGroup: { marginBottom: "20px" },
  primaryBtn: { width: "100%", background: "#E8E8E3", color: "#0A0A0A", border: "none", padding: "14px", fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.15em", fontFamily: font, cursor: "pointer", transition: "all 0.2s", fontWeight: 600, marginTop: "12px" },
  link: { color: "#888", fontSize: "12px", cursor: "pointer", background: "none", border: "none", fontFamily: font, textDecoration: "underline", textUnderlineOffset: "3px", padding: 0 },
  select: { width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", color: "#E8E8E3", padding: "14px 16px", fontSize: "14px", fontFamily: font, outline: "none", appearance: "none", boxSizing: "border-box", cursor: "pointer" },
  textarea: { width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", color: "#E8E8E3", padding: "14px 16px", fontSize: "14px", fontFamily: font, outline: "none", resize: "vertical", minHeight: "120px", lineHeight: 1.6, boxSizing: "border-box" },
  chip: (selected) => ({ padding: "8px 16px", fontSize: "12px", background: selected ? "rgba(255,255,255,0.12)" : "transparent", border: selected ? "1px solid rgba(255,255,255,0.3)" : "1px solid rgba(255,255,255,0.08)", color: selected ? "#E8E8E3" : "#888", cursor: "pointer", transition: "all 0.2s", fontFamily: font }),
  stepIndicator: { display: "flex", gap: "4px", marginBottom: "48px", alignItems: "center" },
  stepDot: (active, completed) => ({ width: completed ? "24px" : active ? "32px" : "24px", height: "3px", background: completed ? "#E8E8E3" : active ? "#E8E8E3" : "rgba(255,255,255,0.1)", transition: "all 0.3s" }),
  stepLabel: { fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.2em", color: "#555", marginBottom: "8px" },
  gameContainer: { maxWidth: "680px", margin: "0 auto" },
  timer: (urgent) => ({ fontSize: "32px", fontFamily: font, color: urgent ? "#FF4444" : "#E8E8E3", fontWeight: 600, textAlign: "center", marginBottom: "32px", fontVariantNumeric: "tabular-nums" }),
  gameOption: (selected, correct, revealed) => ({ padding: "16px 20px", background: revealed ? (correct ? "rgba(16,185,129,0.15)" : selected ? "rgba(239,68,68,0.15)" : "transparent") : selected ? "rgba(255,255,255,0.08)" : "transparent", border: revealed ? (correct ? "1px solid rgba(16,185,129,0.4)" : selected ? "1px solid rgba(239,68,68,0.4)" : "1px solid rgba(255,255,255,0.08)") : selected ? "1px solid rgba(255,255,255,0.3)" : "1px solid rgba(255,255,255,0.08)", color: "#E8E8E3", cursor: "pointer", transition: "all 0.2s", fontFamily: font, fontSize: "14px", textAlign: "left", width: "100%", display: "block" }),
  codeBlock: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", padding: "20px", fontFamily: font, fontSize: "13px", lineHeight: 1.7, color: "#AAA", whiteSpace: "pre-wrap", marginBottom: "24px", overflowX: "auto" },
  scoreCard: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", padding: "24px", textAlign: "center" },
  pipeline: { display: "flex", alignItems: "center", gap: "0", margin: "40px 0", flexWrap: "wrap" },
  pipelineStep: (state) => ({ display: "flex", alignItems: "center", gap: "8px", padding: "12px 20px", fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.1em", color: state === "completed" ? "#10B981" : state === "active" ? "#E8E8E3" : "#444", fontFamily: font }),
  pipelineLine: (completed) => ({ width: "40px", height: "1px", background: completed ? "#10B981" : "rgba(255,255,255,0.1)" }),
  statusBadge: (status) => {
    const colors = { SHORTLISTED: { bg: "rgba(16,185,129,0.1)", border: "rgba(16,185,129,0.3)", color: "#10B981" }, UNDER_REVIEW: { bg: "rgba(245,158,11,0.1)", border: "rgba(245,158,11,0.3)", color: "#F59E0B" }, REJECTED: { bg: "rgba(255,255,255,0.03)", border: "rgba(255,255,255,0.1)", color: "#888" }, PROCESSING: { bg: "rgba(59,130,246,0.1)", border: "rgba(59,130,246,0.3)", color: "#3B82F6" } };
    const c = colors[status] || colors.PROCESSING;
    return { padding: "8px 20px", background: c.bg, border: `1px solid ${c.border}`, color: c.color, fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.15em", fontFamily: font, display: "inline-block" };
  },
  dropZone: (dragging) => ({ border: `2px dashed ${dragging ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.08)"}`, padding: "60px 40px", textAlign: "center", cursor: "pointer", transition: "all 0.2s", background: dragging ? "rgba(255,255,255,0.02)" : "transparent" }),
  errorText: { color: "#EF4444", fontSize: "11px", marginTop: "4px" }
};

const Spacer = ({ h }) => <div style={{ height: h }} />;

function GameTimer({ seconds, total }) {
  const pct = seconds / total;
  const urgent = pct < 0.2;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return (
    <div>
      <div style={styles.timer(urgent)}>{mins}:{secs.toString().padStart(2, "0")}</div>
      <div style={{ height: "2px", background: "rgba(255,255,255,0.06)", marginBottom: "32px" }}>
        <div style={{ height: "2px", background: urgent ? "#FF4444" : "#E8E8E3", width: `${pct * 100}%`, transition: "width 1s linear" }} />
      </div>
    </div>
  );
}

// ─── Main App ───
export default function App() {
  const [page, setPage] = useState("home");
  const [selectedJob, setSelectedJob] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [hoveredJob, setHoveredJob] = useState(null);
  const [authForm, setAuthForm] = useState({ name: "", email: "", phone: "", password: "", confirmPassword: "" });
  const [authError, setAuthError] = useState("");
  const [appStep, setAppStep] = useState(0);
  const [appData, setAppData] = useState({ education: "", experience: "", source: "", aiAnswer: "", quantAnswer: "", hftLevel: "", techStack: [], extraInfo: "", resumeFile: null, resumeName: "" });
  const [gamePhase, setGamePhase] = useState("intro");
  const [gameScores, setGameScores] = useState({ pattern: 0, math: 0, debug: 0 });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [applicationId, setApplicationId] = useState("");
  const [appStatus, setAppStatus] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const u = await storage.get("currentUser");
        if (u) {
          const parsed = JSON.parse(u.value);
          setUser(parsed);
          try {
            const s = await storage.get(`status_${parsed.email}`);
            if (s) setAppStatus(JSON.parse(s.value));
          } catch {}
        }
      } catch {}
    })();
  }, []);

  const handleSignUp = async () => {
    setAuthError("");
    if (!authForm.name || !authForm.email || !authForm.password) { setAuthError("All fields are required"); return; }
    if (authForm.password !== authForm.confirmPassword) { setAuthError("Passwords do not match"); return; }
    if (authForm.password.length < 6) { setAuthError("Password must be at least 6 characters"); return; }
    const userData = { name: authForm.name, email: authForm.email, phone: authForm.phone };
    try {
      await storage.set(`user_${authForm.email}`, JSON.stringify({ ...userData, password: authForm.password }));
      await storage.set("currentUser", JSON.stringify(userData));
      setUser(userData);
      setPage("apply");
    } catch (e) { setAuthError("Failed to create account"); }
  };

  const handleSignIn = async () => {
    setAuthError("");
    if (!authForm.email || !authForm.password) { setAuthError("Email and password required"); return; }
    try {
      const stored = await storage.get(`user_${authForm.email}`);
      if (!stored) { setAuthError("Account not found"); return; }
      const parsed = JSON.parse(stored.value);
      if (parsed.password !== authForm.password) { setAuthError("Incorrect password"); return; }
      const userData = { name: parsed.name, email: parsed.email, phone: parsed.phone };
      await storage.set("currentUser", JSON.stringify(userData));
      setUser(userData);
      try {
        const s = await storage.get(`status_${userData.email}`);
        if (s) { setAppStatus(JSON.parse(s.value)); setPage("status"); return; }
      } catch {}
      setPage("home");
    } catch { setAuthError("Sign in failed"); }
  };

  const handleSignOut = async () => {
    try { await storage.delete("currentUser"); } catch {}
    setUser(null); setAppStatus(null); setPage("home");
  };

  const openJob = (job) => { setSelectedJob(job); setTimeout(() => setDetailOpen(true), 10); };
  const closeJob = () => { setDetailOpen(false); setTimeout(() => setSelectedJob(null), 500); };
  const startApply = () => {
    closeJob();
    if (!user) { setTimeout(() => setPage("signup"), 500); }
    else { setTimeout(() => { setPage("apply"); setAppStep(0); }, 500); }
  };

  const submitApplication = async () => {
    setSubmitting(true);
    const id = "APP-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") + "-" + String(Math.floor(Math.random() * 10000)).padStart(4, "0");
    setApplicationId(id);
    const total = gameScores.pattern + gameScores.math + gameScores.debug;
    const payload = { fullName: user.name, email: user.email, phone: user.phone || "", education: appData.education, experience: appData.experience, source: appData.source, aiAnswer: appData.aiAnswer, quantAnswer: appData.quantAnswer, hftLevel: appData.hftLevel, techStack: appData.techStack.join(", "), extraInfo: appData.extraInfo, resumeFileName: appData.resumeName || "resume.pdf", gameScores, totalGameScore: total, applicationId: id };
    try { await fetch(WEBHOOK_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }); } catch (e) { console.log("Webhook error:", e); }
    const statusData = { applicationId: id, status: "PROCESSING", submittedAt: new Date().toISOString(), position: JOBS[0].title + " — " + JOBS[0].subtitle, gameScores, totalGameScore: total };
    try { await storage.set(`status_${user.email}`, JSON.stringify(statusData)); } catch {}
    setAppStatus(statusData);
    setSubmitted(true);
    setSubmitting(false);
  };

  const Nav = () => (
    <nav style={styles.nav}>
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <span style={styles.logo} onClick={() => { setPage("home"); closeJob(); }}>Kotak</span>
        <span style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.15em", color: "#555" }}>Quant</span>
      </div>
      <div style={styles.navRight}>
        {user ? (
          <>
            <button style={styles.navLink} onClick={() => { if (appStatus) setPage("status"); }}>Status</button>
            <span style={{ color: "#555" }}>{user.name.split(" ")[0]}</span>
            <button style={styles.navBtn} onClick={handleSignOut}>Sign Out</button>
          </>
        ) : (
          <>
            <button style={styles.navLink} onClick={() => { setPage("signin"); setAuthForm({ name: "", email: "", phone: "", password: "", confirmPassword: "" }); setAuthError(""); }}>Sign In</button>
            <button style={styles.navBtn} onClick={() => { setPage("signup"); setAuthForm({ name: "", email: "", phone: "", password: "", confirmPassword: "" }); setAuthError(""); }}>Apply</button>
          </>
        )}
      </div>
    </nav>
  );

  const HomePage = () => (
    <div>
      <div style={styles.hero}>
        <h1 style={styles.heroTitle}>Where AI<br />meets markets.</h1>
        <p style={styles.heroSub}>Join our quantitative trading team. Build machine learning systems that generate alpha, optimize execution, and move billions — in milliseconds.</p>
      </div>
      <div style={{ padding: "0 40px 120px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "20px" }}>
          <div style={styles.sectionLabel}>Current Openings</div>
          <div style={styles.filterRow}>
            <button style={styles.filterPill(true)}>All</button>
            <button style={styles.filterPill(false)}>Mumbai</button>
            <button style={styles.filterPill(false)}>Remote</button>
          </div>
        </div>
        {JOBS.map((job) => (
          <div key={job.id} style={{...styles.jobRow, background: hoveredJob === job.id ? "rgba(255,255,255,0.02)" : "transparent" }}
            onMouseEnter={() => setHoveredJob(job.id)} onMouseLeave={() => setHoveredJob(null)} onClick={() => openJob(job)}>
            <div>
              <div style={styles.jobTitle}>{job.title} — {job.subtitle}</div>
              <div style={{ fontSize: "12px", color: "#555", marginTop: "4px" }}>{job.department} · {job.experience}</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
              <span style={styles.jobLocation}>{job.location}</span>
              <span style={{...styles.applyTag, opacity: hoveredJob === job.id ? 1 : 0 }}>Apply ↗</span>
            </div>
          </div>
        ))}
        <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }} />
        <Spacer h={80} />
        <div style={styles.sectionLabel}>Why Kotak Quant</div>
        {[["01", "Real alpha generation", "Your models directly impact trading P&L — not dashboards nobody reads."], ["02", "Sub-millisecond latency", "Build inference pipelines where every microsecond matters."], ["03", "World-class team", "Collaborate with PhDs in mathematics, physics, and computer science."], ["04", "AI-first culture", "We invest heavily in ML infrastructure, research, and tooling."], ["05", "Competitive compensation", "Top-of-market pay with performance-linked bonuses."], ["06", "Hybrid flexibility", "Mumbai HQ with flexible work arrangements."]].map(([num, title, desc]) => (
          <div key={num} style={{ display: "flex", gap: "40px", padding: "24px 0", borderTop: "1px solid rgba(255,255,255,0.04)" }}>
            <span style={{ fontSize: "12px", color: "#333", fontFamily: font, minWidth: "28px" }}>{num}</span>
            <div>
              <div style={{ fontSize: "16px", fontFamily: displayFont, marginBottom: "6px" }}>{title}</div>
              <div style={{ fontSize: "14px", color: "#666", fontFamily: displayFont }}>{desc}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const JobDetailPanel = () => {
    if (!selectedJob) return null;
    const job = selectedJob;
    return (
      <div style={styles.detailOverlay(detailOpen)}>
        <div style={styles.detailLeft(detailOpen)}>
          <div style={{ fontFamily: displayFont, fontSize: "64px", color: "rgba(255,255,255,0.03)", letterSpacing: "-0.03em" }}>K</div>
        </div>
        <div style={styles.detailRight(detailOpen)}>
          <button style={styles.closeBtn} onClick={closeJob}>✕</button>
          <button style={styles.applyForRole} onClick={startApply}>Apply for Role ↓</button>
          <div style={styles.detailMeta}><span>{job.location}</span><span>{job.department}</span></div>
          <h2 style={styles.detailTitle}>{job.title}</h2>
          <div style={styles.detailSalary}>{job.salary}</div>
          <div style={styles.detailSection}>
            <div style={styles.detailSectionTitle}>The Role</div>
            {job.description.map((p, i) => <p key={i} style={styles.detailText}>{p}</p>)}
          </div>
          <div style={styles.detailSection}>
            <div style={styles.detailSectionTitle}>Your Responsibilities</div>
            <ol style={styles.detailList}>{job.responsibilities.map((r, i) => <li key={i} style={styles.detailListItem}><span style={{ position: "absolute", left: 0, color: "#333" }}>{i + 1}.</span>{r}</li>)}</ol>
          </div>
          <div style={styles.detailSection}>
            <div style={styles.detailSectionTitle}>What We're Looking For</div>
            <ol style={styles.detailList}>{job.requirements.map((r, i) => <li key={i} style={styles.detailListItem}><span style={{ position: "absolute", left: 0, color: "#333" }}>{i + 1}.</span>{r}</li>)}</ol>
          </div>
          <div style={styles.detailSection}>
            <div style={styles.detailSectionTitle}>Nice to Have</div>
            <ol style={styles.detailList}>{job.niceToHave.map((r, i) => <li key={i} style={styles.detailListItem}><span style={{ position: "absolute", left: 0, color: "#333" }}>+</span>{r}</li>)}</ol>
          </div>
          <Spacer h={40} />
          <button style={{...styles.primaryBtn, maxWidth: "320px" }} onClick={startApply}>Apply for this Role →</button>
        </div>
      </div>
    );
  };

  const AuthPage = ({ mode }) => (
    <div style={styles.authContainer}>
      <div style={styles.authLeft}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: displayFont, fontSize: "48px", color: "#E8E8E3", marginBottom: "16px", letterSpacing: "-0.03em" }}>Kotak</div>
          <div style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.2em", color: "#444" }}>Quantitative Trading Division</div>
        </div>
      </div>
      <div style={styles.authRight}>
        <h2 style={styles.authTitle}>{mode === "signup" ? "Create Account" : "Welcome Back"}</h2>
        <p style={styles.authSub}>{mode === "signup" ? "Start your application for the AI Engineer role." : "Sign in to continue your application."}</p>
        {mode === "signup" && <div style={styles.inputGroup}><label style={styles.inputLabel}>Full Name</label><input style={styles.input} value={authForm.name} onChange={e => setAuthForm(p => ({...p, name: e.target.value }))} placeholder="John Doe" /></div>}
        <div style={styles.inputGroup}><label style={styles.inputLabel}>Email Address</label><input style={styles.input} type="email" value={authForm.email} onChange={e => setAuthForm(p => ({...p, email: e.target.value }))} placeholder="john@example.com" /></div>
        {mode === "signup" && <div style={styles.inputGroup}><label style={styles.inputLabel}>Phone Number</label><input style={styles.input} value={authForm.phone} onChange={e => setAuthForm(p => ({...p, phone: e.target.value }))} placeholder="+91-XXXXXXXXXX" /></div>}
        <div style={styles.inputGroup}><label style={styles.inputLabel}>Password</label><input style={styles.input} type="password" value={authForm.password} onChange={e => setAuthForm(p => ({...p, password: e.target.value }))} placeholder="••••••••" /></div>
        {mode === "signup" && <div style={styles.inputGroup}><label style={styles.inputLabel}>Confirm Password</label><input style={styles.input} type="password" value={authForm.confirmPassword} onChange={e => setAuthForm(p => ({...p, confirmPassword: e.target.value }))} placeholder="••••••••" /></div>}
        {authError && <div style={styles.errorText}>{authError}</div>}
        <button style={styles.primaryBtn} onClick={mode === "signup" ? handleSignUp : handleSignIn}>{mode === "signup" ? "Create Account" : "Sign In"}</button>
        <Spacer h={20} />
        <button style={styles.link} onClick={() => { setPage(mode === "signup" ? "signin" : "signup"); setAuthError(""); setAuthForm({ name: "", email: "", phone: "", password: "", confirmPassword: "" }); }}>{mode === "signup" ? "Already have an account? Sign in" : "Don't have an account? Create one"}</button>
      </div>
    </div>
  );

  const STEPS = ["Personal", "Technical", "Resume", "Assessment", "Review"];

  const ApplicationForm = () => {
    const [dragOver, setDragOver] = useState(false);
    const fileRef = useRef(null);
    const StepBar = () => (
      <div>
        <div style={styles.stepLabel}>Step {String(appStep + 1).padStart(2, "0")} of {String(STEPS.length).padStart(2, "0")} — {STEPS[appStep]}</div>
        <div style={styles.stepIndicator}>{STEPS.map((_, i) => <div key={i} style={styles.stepDot(i === appStep, i < appStep)} />)}</div>
      </div>
    );
    const canContinue = () => {
      if (appStep === 0) return appData.education && appData.experience && appData.source;
      if (appStep === 1) return appData.aiAnswer.length >= 50 && appData.quantAnswer.length >= 50 && appData.hftLevel;
      if (appStep === 2) return appData.resumeFile;
      if (appStep === 3) return gamePhase === "summary";
      return true;
    };
    const handleFile = (file) => { if (file && file.type === "application/pdf") { setAppData(p => ({...p, resumeFile: file, resumeName: file.name })); } };

    return (
      <div style={{ minHeight: "100vh", display: "flex" }}>
        <div style={{ width: "45%", background: "#060606", display: "flex", flexDirection: "column", justifyContent: "center", padding: "60px", position: "sticky", top: 0, height: "100vh" }}>
          <div style={{ fontFamily: displayFont, fontSize: "32px", marginBottom: "16px", letterSpacing: "-0.02em" }}>AI Engineer</div>
          <div style={{ fontSize: "14px", color: "#555", fontFamily: displayFont, marginBottom: "40px" }}>Quantitative Finance · Mumbai</div>
          <div>{STEPS.map((step, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: "16px", padding: "12px 0", opacity: i <= appStep ? 1 : 0.3 }}>
              <span style={{ fontSize: "11px", color: i < appStep ? "#10B981" : i === appStep ? "#E8E8E3" : "#333", minWidth: "20px" }}>{i < appStep ? "✓" : String(i + 1).padStart(2, "0")}</span>
              <span style={{ fontSize: "13px", color: i === appStep ? "#E8E8E3" : "#666" }}>{step}</span>
            </div>
          ))}</div>
        </div>
        <div style={{ width: "55%", background: "#0F0F0F", padding: "100px 60px 60px", overflowY: "auto" }}>
          <StepBar />
          {appStep === 0 && (
            <div>
              <h3 style={{ fontFamily: displayFont, fontSize: "28px", marginBottom: "32px", fontWeight: 400 }}>Personal Information</h3>
              <div style={styles.inputGroup}><label style={styles.inputLabel}>Full Name</label><input style={styles.input} value={user?.name || ""} disabled /></div>
              <div style={styles.inputGroup}><label style={styles.inputLabel}>Email</label><input style={styles.input} value={user?.email || ""} disabled /></div>
              <div style={styles.inputGroup}><label style={styles.inputLabel}>Highest Education</label><select style={styles.select} value={appData.education} onChange={e => setAppData(p => ({...p, education: e.target.value }))}><option value="">Select</option>{EDUCATION_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
              <div style={styles.inputGroup}><label style={styles.inputLabel}>Years of Experience</label><select style={styles.select} value={appData.experience} onChange={e => setAppData(p => ({...p, experience: e.target.value }))}><option value="">Select</option>{EXPERIENCE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
              <div style={styles.inputGroup}><label style={styles.inputLabel}>How did you hear about this role?</label><select style={styles.select} value={appData.source} onChange={e => setAppData(p => ({...p, source: e.target.value }))}><option value="">Select</option>{SOURCE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
            </div>
          )}
          {appStep === 1 && (
            <div>
              <h3 style={{ fontFamily: displayFont, fontSize: "28px", marginBottom: "32px", fontWeight: 400 }}>Technical Questions</h3>
              <div style={styles.inputGroup}><label style={styles.inputLabel}>AI/ML Project</label><p style={{ fontSize: "13px", color: "#888", marginBottom: "12px", lineHeight: 1.6 }}>Describe your most impactful AI/ML project. Include the model architecture, dataset scale, key challenges, and measurable outcomes.</p><textarea style={styles.textarea} value={appData.aiAnswer} onChange={e => setAppData(p => ({...p, aiAnswer: e.target.value }))} /><div style={{ fontSize: "11px", color: appData.aiAnswer.length >= 50 ? "#555" : "#EF4444", textAlign: "right", marginTop: "4px" }}>{appData.aiAnswer.length} chars (min 50)</div></div>
              <div style={styles.inputGroup}><label style={styles.inputLabel}>Quant Strategy</label><p style={{ fontSize: "13px", color: "#888", marginBottom: "12px", lineHeight: 1.6 }}>Explain a quantitative trading strategy you've worked on or studied. What market inefficiency does it exploit? What's the mathematical basis?</p><textarea style={styles.textarea} value={appData.quantAnswer} onChange={e => setAppData(p => ({...p, quantAnswer: e.target.value }))} /><div style={{ fontSize: "11px", color: appData.quantAnswer.length >= 50 ? "#555" : "#EF4444", textAlign: "right", marginTop: "4px" }}>{appData.quantAnswer.length} chars (min 50)</div></div>
              <div style={styles.inputGroup}><label style={styles.inputLabel}>HFT Familiarity</label><select style={styles.select} value={appData.hftLevel} onChange={e => setAppData(p => ({...p, hftLevel: e.target.value }))}><option value="">Select level</option>{HFT_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
              <div style={styles.inputGroup}><label style={styles.inputLabel}>Technical Skills</label><div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "8px" }}>{TECH_SKILLS.map(skill => <button key={skill} style={styles.chip(appData.techStack.includes(skill))} onClick={() => setAppData(p => ({...p, techStack: p.techStack.includes(skill) ? p.techStack.filter(s => s !== skill) : [...p.techStack, skill] }))}>{skill}</button>)}</div></div>
              <div style={styles.inputGroup}><label style={styles.inputLabel}>Anything else? (Optional)</label><textarea style={{...styles.textarea, minHeight: "80px" }} value={appData.extraInfo} onChange={e => setAppData(p => ({...p, extraInfo: e.target.value }))} /></div>
            </div>
          )}
          {appStep === 2 && (
            <div>
              <h3 style={{ fontFamily: displayFont, fontSize: "28px", marginBottom: "32px", fontWeight: 400 }}>Upload Resume</h3>
              {!appData.resumeFile ? (
                <div style={styles.dropZone(dragOver)} onDragOver={e => { e.preventDefault(); setDragOver(true); }} onDragLeave={() => setDragOver(false)} onDrop={e => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); }} onClick={() => fileRef.current?.click()}>
                  <input ref={fileRef} type="file" accept=".pdf" style={{ display: "none" }} onChange={e => handleFile(e.target.files[0])} />
                  <div style={{ fontSize: "32px", marginBottom: "16px", opacity: 0.3 }}>↑</div>
                  <div style={{ fontSize: "15px", fontFamily: displayFont, marginBottom: "8px" }}>Drop your resume here, or click to browse</div>
                  <div style={{ fontSize: "12px", color: "#555" }}>PDF only · Max 10MB</div>
                </div>
              ) : (
                <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", padding: "24px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                    <span style={{ fontSize: "24px", opacity: 0.5 }}>📄</span>
                    <div><div style={{ fontSize: "14px" }}>{appData.resumeName}</div><div style={{ fontSize: "12px", color: "#555" }}>{(appData.resumeFile.size / 1024).toFixed(0)} KB · PDF</div></div>
                  </div>
                  <button style={{...styles.link, color: "#EF4444" }} onClick={() => setAppData(p => ({...p, resumeFile: null, resumeName: "" }))}>Remove</button>
                </div>
              )}
              <Spacer h={24} />
              <div style={{ fontSize: "12px", color: "#444", lineHeight: 1.6 }}>Your resume will be analyzed by our AI screening system alongside your responses.</div>
            </div>
          )}
          {appStep === 3 && <GameSection scores={gameScores} setScores={setGameScores} phase={gamePhase} setPhase={setGamePhase} />}
          {appStep === 4 && !submitted && (
            <div>
              <h3 style={{ fontFamily: displayFont, fontSize: "28px", marginBottom: "32px", fontWeight: 400 }}>Review & Submit</h3>
              {[["Personal", `${user?.name} · ${user?.email} · ${appData.education} · ${appData.experience}`], ["Technical", `AI/ML: ${appData.aiAnswer.slice(0, 80)}... · HFT: ${appData.hftLevel} · Skills: ${appData.techStack.join(", ")}`], ["Resume", appData.resumeName || "No file uploaded"], ["Assessment", `Pattern: ${gameScores.pattern}/100 · Math: ${gameScores.math}/100 · Debug: ${gameScores.debug}/100 · Total: ${gameScores.pattern + gameScores.math + gameScores.debug}/300`]].map(([label, val]) => (
                <div key={label} style={{ borderTop: "1px solid rgba(255,255,255,0.06)", padding: "20px 0" }}>
                  <div style={styles.sectionLabel}>{label}</div>
                  <div style={{ fontSize: "13px", color: "#AAA", lineHeight: 1.7 }}>{val}</div>
                </div>
              ))}
              <Spacer h={24} />
              <button style={{...styles.primaryBtn, opacity: submitting ? 0.5 : 1 }} onClick={submitApplication} disabled={submitting}>{submitting ? "Submitting..." : "Submit Application →"}</button>
            </div>
          )}
          {appStep === 4 && submitted && (
            <div style={{ textAlign: "center", paddingTop: "60px" }}>
              <div style={{ fontSize: "48px", marginBottom: "24px" }}>✓</div>
              <h3 style={{ fontFamily: displayFont, fontSize: "32px", marginBottom: "12px", fontWeight: 400 }}>Application Submitted</h3>
              <div style={{ fontSize: "14px", color: "#888", fontFamily: displayFont, marginBottom: "32px" }}>We'll review your application and notify you by email.</div>
              <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", padding: "20px", display: "inline-block", marginBottom: "32px" }}>
                <div style={{ fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.2em", color: "#555", marginBottom: "8px" }}>Application ID</div>
                <div style={{ fontSize: "18px", fontFamily: font }}>{applicationId}</div>
              </div>
              <br /><button style={{...styles.primaryBtn, maxWidth: "280px", display: "inline-block" }} onClick={() => setPage("status")}>View Status →</button>
            </div>
          )}
          {appStep < 4 && !submitted && (
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "40px" }}>
              {appStep > 0 ? <button style={styles.link} onClick={() => { if (appStep === 3 && gamePhase !== "intro") setGamePhase("intro"); else setAppStep(s => s - 1); }}>← Back</button> : <div />}
              <button style={{...styles.primaryBtn, width: "auto", padding: "14px 40px", opacity: canContinue() ? 1 : 0.3 }} disabled={!canContinue()} onClick={() => setAppStep(s => s + 1)}>Continue →</button>
            </div>
          )}
        </div>
      </div>
    );
  };

  const GameSection = ({ scores, setScores, phase, setPhase }) => {
    const [qIndex, setQIndex] = useState(0);
    const [selected, setSelected] = useState(null);
    const [timeLeft, setTimeLeft] = useState(0);
    const [currentScore, setCurrentScore] = useState(0);
    const timerRef = useRef(null);

    const startGame = (gameName, time) => { setPhase(gameName); setQIndex(0); setSelected(null); setCurrentScore(0); setTimeLeft(time); };

    useEffect(() => {
      if (phase === "intro" || phase === "summary") return;
      timerRef.current = setInterval(() => {
        setTimeLeft(t => { if (t <= 1) { clearInterval(timerRef.current); return 0; } return t - 1; });
      }, 1000);
      return () => clearInterval(timerRef.current);
    }, [phase]);

    const questions = phase === "pattern" ? PATTERN_QUESTIONS : phase === "math" ? MATH_QUESTIONS : DEBUG_QUESTIONS;
    const totalTime = phase === "pattern" ? 90 : 120;

    const handleAnswer = (option) => {
      if (selected) return;
      setSelected(option);
      const correct = questions[qIndex]?.answer === option;
      const newScore = correct ? currentScore + 1 : currentScore;
      if (correct) setCurrentScore(s => s + 1);
      setTimeout(() => {
        if (qIndex < 4) { setQIndex(i => i + 1); setSelected(null); }
        else {
          const pct = Math.round((newScore / 5) * 100);
          setScores(prev => ({...prev, [phase]: pct }));
          clearInterval(timerRef.current);
          if (phase === "pattern") setTimeout(() => startGame("math", 120), 1000);
          else if (phase === "math") setTimeout(() => startGame("debug", 120), 1000);
          else setPhase("summary");
        }
      }, 800);
    };

    if (phase === "intro") {
      return (
        <div>
          <h3 style={{ fontFamily: displayFont, fontSize: "28px", marginBottom: "12px", fontWeight: 400 }}>Cognitive Assessment</h3>
          <p style={{ fontSize: "14px", color: "#888", lineHeight: 1.7, fontFamily: displayFont, marginBottom: "40px" }}>Complete 3 timed challenges. Your scores are factored into the overall evaluation.</p>
          {[["01", "Pattern Recognition", "5 questions · 90 seconds", "Identify numerical sequences and patterns"], ["02", "Math & Logic", "5 questions · 120 seconds", "Quantitative reasoning and financial math"], ["03", "Code Debugging", "5 questions · 120 seconds", "Find bugs in Python and JavaScript code"]].map(([num, title, meta, desc]) => (
            <div key={num} style={{ display: "flex", gap: "24px", padding: "20px 0", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
              <span style={{ fontSize: "12px", color: "#333", minWidth: "24px" }}>{num}</span>
              <div><div style={{ fontSize: "15px", fontFamily: displayFont, marginBottom: "4px" }}>{title}</div><div style={{ fontSize: "12px", color: "#555" }}>{meta}</div><div style={{ fontSize: "12px", color: "#444", marginTop: "2px" }}>{desc}</div></div>
            </div>
          ))}
          <Spacer h={24} />
          <button style={styles.primaryBtn} onClick={() => startGame("pattern", 90)}>Begin Assessment →</button>
          <div style={{ fontSize: "11px", color: "#444", marginTop: "12px" }}>Once started, the timer cannot be paused.</div>
        </div>
      );
    }
    if (phase === "summary") {
      const total = scores.pattern + scores.math + scores.debug;
      return (
        <div>
          <h3 style={{ fontFamily: displayFont, fontSize: "28px", marginBottom: "32px", fontWeight: 400 }}>Assessment Complete</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px", marginBottom: "32px" }}>
            {[["Pattern", scores.pattern], ["Math & Logic", scores.math], ["Debugging", scores.debug]].map(([name, score]) => (
              <div key={name} style={styles.scoreCard}><div style={{ fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.15em", color: "#555", marginBottom: "12px" }}>{name}</div><div style={{ fontSize: "28px", fontFamily: font }}>{score}<span style={{ fontSize: "14px", color: "#555" }}>/100</span></div></div>
            ))}
          </div>
          <div style={{ textAlign: "center", padding: "24px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.15em", color: "#555", marginBottom: "8px" }}>Total Score</div>
            <div style={{ fontSize: "36px", fontFamily: font }}>{total}<span style={{ fontSize: "16px", color: "#555" }}>/300</span></div>
          </div>
        </div>
      );
    }
    const q = questions[qIndex];
    if (!q) return null;
    const gameName = phase === "pattern" ? "Pattern Recognition" : phase === "math" ? "Math & Logic" : "Code Debugging";
    return (
      <div style={styles.gameContainer}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <div style={{ fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.2em", color: "#555" }}>{gameName}</div>
          <div style={{ fontSize: "12px", color: "#555" }}>{qIndex + 1} / 5</div>
        </div>
        <GameTimer seconds={timeLeft} total={totalTime} />
        {phase === "debug" && <div style={styles.codeBlock}>{q.code}</div>}
        {phase === "pattern" && (
          <div style={{ textAlign: "center", marginBottom: "32px" }}>
            <div style={{ display: "flex", justifyContent: "center", gap: "16px", fontSize: "24px", fontFamily: font, marginBottom: "8px" }}>
              {q.sequence.map((n, i) => <span key={i} style={{ color: n === "?" ? "#3B82F6" : "#E8E8E3", padding: "8px 16px", background: n === "?" ? "rgba(59,130,246,0.1)" : "rgba(255,255,255,0.03)", border: `1px solid ${n === "?" ? "rgba(59,130,246,0.3)" : "rgba(255,255,255,0.06)"}` }}>{n}</span>)}
            </div>
          </div>
        )}
        {(phase === "math" || phase === "debug") && <div style={{ fontSize: "15px", lineHeight: 1.7, fontFamily: displayFont, marginBottom: phase === "debug" ? "24px" : "32px", color: "#CCC" }}>{q.question}</div>}
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {q.options.map(opt => <button key={opt} style={styles.gameOption(selected === opt, q.answer === opt, selected !== null)} onClick={() => handleAnswer(opt)} disabled={selected !== null}>{opt}</button>)}
        </div>
      </div>
    );
  };

  const StatusPage = () => {
    const steps = ["Submitted", "Under Review", "Assessment", "Decision", "Outcome"];
    const statusMap = { PROCESSING: 1, UNDER_REVIEW: 2, SHORTLISTED: 4, REJECTED: 4 };
    const currentStep = statusMap[appStatus?.status] || 1;
    const statusMessages = { PROCESSING: "Your application has been received and is being processed. We'll update you within 3–5 business days.", SHORTLISTED: "Congratulations! You've been shortlisted for the next round. Our team will reach out shortly.", UNDER_REVIEW: "Your application is under detailed review. You may receive an additional assessment.", REJECTED: "Thank you for your interest. We've decided to move forward with other candidates at this time." };
    return (
      <div style={{ minHeight: "100vh", paddingTop: "120px" }}>
        <div style={{ maxWidth: "800px", margin: "0 auto", padding: "0 40px" }}>
          <div style={styles.sectionLabel}>Application Status</div>
          <h2 style={{ fontFamily: displayFont, fontSize: "36px", fontWeight: 400, marginBottom: "8px", letterSpacing: "-0.02em" }}>{appStatus?.position || "AI Engineer — Quantitative Finance"}</h2>
          <div style={{ fontSize: "13px", color: "#555", marginBottom: "48px" }}>ID: {appStatus?.applicationId || "—"} · Submitted: {appStatus?.submittedAt ? new Date(appStatus.submittedAt).toLocaleDateString() : "—"}</div>
          <div style={styles.pipeline}>
            {steps.map((step, i) => (
              <div key={step} style={{ display: "flex", alignItems: "center" }}>
                <div style={styles.pipelineStep(i < currentStep ? "completed" : i === currentStep ? "active" : "pending")}><span>{i < currentStep ? "✓" : String(i + 1).padStart(2, "0")}</span><span>{step}</span></div>
                {i < steps.length - 1 && <div style={styles.pipelineLine(i < currentStep)} />}
              </div>
            ))}
          </div>
          <Spacer h={32} />
          <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", padding: "32px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px" }}>
              <div style={styles.sectionLabel}>Current Status</div>
              <div style={styles.statusBadge(appStatus?.status || "PROCESSING")}>{(appStatus?.status || "PROCESSING").replace("_", " ")}</div>
            </div>
            <p style={{ fontSize: "15px", color: "#AAA", lineHeight: 1.7, fontFamily: displayFont }}>{statusMessages[appStatus?.status] || statusMessages.PROCESSING}</p>
          </div>
          {appStatus?.gameScores && (
            <>
              <Spacer h={32} />
              <div style={styles.sectionLabel}>Assessment Scores</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
                {[["Pattern", appStatus.gameScores.pattern], ["Math", appStatus.gameScores.math], ["Debug", appStatus.gameScores.debug]].map(([name, score]) => (
                  <div key={name} style={styles.scoreCard}><div style={{ fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.15em", color: "#555", marginBottom: "8px" }}>{name}</div><div style={{ fontSize: "22px", fontFamily: font }}>{score}<span style={{ fontSize: "12px", color: "#555" }}>/100</span></div></div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div style={styles.app}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@300;400;500;600&display=swap');
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { background: #0A0A0A; }
        ::selection { background: rgba(59,130,246,0.3); color: #fff; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 3px; }
        select option { background: #1a1a1a; color: #E8E8E3; }
        input:focus, select:focus, textarea:focus { border-color: rgba(255,255,255,0.25) !important; }
        button:hover { opacity: 0.85; }
      `}</style>
      {page !== "signup" && page !== "signin" && page !== "apply" && <Nav />}
      {page === "home" && <HomePage />}
      {page === "signup" && <AuthPage mode="signup" />}
      {page === "signin" && <AuthPage mode="signin" />}
      {page === "apply" && <ApplicationForm />}
      {page === "status" && <StatusPage />}
      <JobDetailPanel />
      {page !== "signup" && page !== "signin" && page !== "apply" && page !== "status" && (
        <div style={{ padding: "60px 40px", borderTop: "1px solid rgba(255,255,255,0.04)", marginTop: "40px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div><div style={{ fontFamily: displayFont, fontSize: "20px", marginBottom: "8px" }}>Kotak Quantitative Trading</div><div style={{ fontSize: "12px", color: "#444" }}>Mumbai, India</div></div>
            <div style={{ fontSize: "11px", color: "#333" }}>© 2026 Kotak Securities</div>
          </div>
        </div>
      )}
    </div>
  );
}
