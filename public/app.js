function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const {
  useState,
  useEffect,
  useRef,
  useMemo,
  createContext,
  useContext
} = React;

/* ============================ API CLIENT ============================ */

// Fired right after any action that we know creates a real server-side
// notification (interview completed, skill verified, project reviewed,
// resume analyzed) — Topbar listens for this so the bell badge updates the
// instant it happens, instead of waiting for its background poll or for the
// student to manually open the dropdown.
function pingNotifications() {
  window.dispatchEvent(new Event('skillgap:notify'));
}
function getToken() {
  return localStorage.getItem('skillgap_token');
}
function setToken(t) {
  if (t) localStorage.setItem('skillgap_token', t);else localStorage.removeItem('skillgap_token');
}
async function api(path, opts = {}) {
  const headers = Object.assign({}, opts.headers);
  let body = opts.body;
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  const token = getToken();
  if (token) headers['Authorization'] = 'Bearer ' + token;
  const res = await fetch('/api' + path, {
    ...opts,
    headers,
    body
  });
  let data = null;
  try {
    data = await res.json();
  } catch (e) {/* no body */}
  if (!res.ok) {
    const err = new Error(data && data.error || 'Request failed: ' + res.status);
    err.status = res.status;
    throw err;
  }
  return data;
}

// Posts a JSON body and triggers a real browser download of the binary
// response (PDF/DOCX) — separate from api() since that always expects JSON back.
async function downloadFile(path, body, filename) {
  const headers = {
    'Content-Type': 'application/json'
  };
  const token = getToken();
  if (token) headers['Authorization'] = 'Bearer ' + token;
  const res = await fetch('/api' + path, {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    let msg = 'Download failed: ' + res.status;
    try {
      const d = await res.json();
      if (d && d.error) msg = d.error;
    } catch (e) {}
    throw new Error(msg);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* ============================ SHARED UI ============================ */

function Btn({
  children,
  onClick,
  variant = 'primary',
  className = '',
  type = 'button',
  disabled,
  title
}) {
  const base = "px-5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]";
  const styles = {
    primary: "grad-bg hover:brightness-110 shadow-[0_10px_30px_-12px_rgba(45,226,181,0.7)]",
    ghost: "border border-[--border-hover] bg-white/[0.03] hover:bg-white/[0.07] hover:border-white/30 text-[--text]",
    subtle: "bg-white/[0.05] hover:bg-white/[0.09] text-[--text-dim] hover:text-white",
    danger: "bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-400/20"
  };
  return /*#__PURE__*/React.createElement("button", {
    type: type,
    disabled: disabled,
    onClick: onClick,
    title: title,
    className: `${base} ${styles[variant] || styles.primary} ${className}`
  }, children);
}
function Card({
  children,
  className = '',
  hover = true,
  onClick,
  id
}) {
  return /*#__PURE__*/React.createElement("div", {
    id: id,
    onClick: onClick,
    className: `glass ${hover ? 'glass-hover' : ''} rounded-[20px] p-6 ${onClick ? 'cursor-pointer' : ''} ${className}`
  }, children);
}
function Chip({
  children,
  tone = 'neutral'
}) {
  const tones = {
    neutral: "bg-white/[0.04] text-[--text-dim] border-white/10",
    success: "bg-emerald-400/10 text-emerald-300 border-emerald-400/25",
    danger: "bg-rose-400/10 text-rose-300 border-rose-400/25",
    accent: "bg-indigo-400/10 text-indigo-300 border-indigo-400/25",
    warning: "bg-amber-400/10 text-amber-300 border-amber-400/30"
  };
  return /*#__PURE__*/React.createElement("span", {
    className: `text-xs font-semibold px-2.5 py-1 rounded-full border ${tones[tone] || tones.neutral}`
  }, children);
}
function ProgressBar({
  value,
  tone = 'accent'
}) {
  const colors = {
    accent: 'linear-gradient(90deg,#14C79C,#2DE2B5)',
    success: '#2DE2B5',
    warning: '#FFB547'
  };
  const v = Math.max(0, Math.min(100, value || 0));
  return /*#__PURE__*/React.createElement("div", {
    className: "w-full h-2 rounded-full bg-white/[0.06] overflow-hidden",
    role: "progressbar",
    "aria-valuenow": v,
    "aria-valuemin": "0",
    "aria-valuemax": "100"
  }, /*#__PURE__*/React.createElement("div", {
    className: "h-full rounded-full transition-all duration-700",
    style: {
      width: `${v}%`,
      background: colors[tone] || colors.accent
    }
  }));
}
function PageHeader({
  eyebrow,
  title,
  subtitle,
  right
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "mb-8 flex flex-wrap items-end justify-between gap-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "min-w-0"
  }, eyebrow && /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] font-semibold text-indigo-300 mb-1.5"
  }, eyebrow), /*#__PURE__*/React.createElement("h1", {
    className: "font-display text-[32px] leading-tight font-bold text-white"
  }, title), subtitle && /*#__PURE__*/React.createElement("p", {
    className: "text-[--text-dim] text-[15px] mt-1.5 max-w-2xl"
  }, subtitle)), right);
}
let _ringId = 0;
function ScoreRing({
  value,
  size = 120,
  stroke = 10
}) {
  const id = useMemo(() => 'ring' + ++_ringId, []);
  const r = (size - stroke - 4) / 2,
    c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value || 0)) / 100;
  return /*#__PURE__*/React.createElement("svg", {
    width: size,
    height: size,
    className: "score-ring -rotate-90"
  }, /*#__PURE__*/React.createElement("circle", {
    cx: size / 2,
    cy: size / 2,
    r: r,
    stroke: "rgba(150,172,225,0.1)",
    strokeWidth: stroke,
    fill: "none"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: size / 2,
    cy: size / 2,
    r: r,
    stroke: `url(#${id})`,
    strokeWidth: stroke,
    fill: "none",
    strokeDasharray: c,
    strokeDashoffset: c - pct * c,
    strokeLinecap: "round",
    style: {
      transition: 'stroke-dashoffset 1.1s cubic-bezier(.16,1,.3,1)'
    }
  }), /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("linearGradient", {
    id: id,
    x1: "0%",
    y1: "0%",
    x2: "100%",
    y2: "100%"
  }, /*#__PURE__*/React.createElement("stop", {
    offset: "0%",
    stopColor: "#14C79C"
  }), /*#__PURE__*/React.createElement("stop", {
    offset: "100%",
    stopColor: "#7FE7FF"
  }))));
}

// Counts up from 0 to the real value once, so a freshly loaded score reads
// as a measurement rather than a static label.
function CountUp({
  value,
  duration = 900,
  suffix = ''
}) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const target = Number(value) || 0;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setShown(target);
      return;
    }
    let raf, start;
    const step = t => {
      if (!start) start = t;
      const p = Math.min(1, (t - start) / duration);
      setShown(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return /*#__PURE__*/React.createElement(React.Fragment, null, shown, suffix);
}

// Brand mark: two bars with a gap between them, the right one shifted up —
// the "gap" the product closes.
// The mark: two solid mint bars (skills you have proven) rising to a dashed
// saffron bar (the gap still to close). Same language as the skill chips.
let _logoSeq = 0;
function LogoMark({
  size = 36
}) {
  const id = useRef(null);
  if (id.current === null) id.current = `lg${++_logoSeq}`;
  const t = `${id.current}t`,
    m = `${id.current}m`;
  return /*#__PURE__*/React.createElement("svg", {
    width: size,
    height: size,
    viewBox: "0 0 32 32",
    className: "shrink-0 logo-mark",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("linearGradient", {
    id: t,
    x1: "0",
    y1: "0",
    x2: "1",
    y2: "1"
  }, /*#__PURE__*/React.createElement("stop", {
    offset: "0",
    stopColor: "#16285A"
  }), /*#__PURE__*/React.createElement("stop", {
    offset: "1",
    stopColor: "#0A1328"
  })), /*#__PURE__*/React.createElement("linearGradient", {
    id: m,
    x1: "0",
    y1: "0",
    x2: "0",
    y2: "1"
  }, /*#__PURE__*/React.createElement("stop", {
    offset: "0",
    stopColor: "#5BF0CB"
  }), /*#__PURE__*/React.createElement("stop", {
    offset: "1",
    stopColor: "#1FC79E"
  }))), /*#__PURE__*/React.createElement("rect", {
    x: "0.5",
    y: "0.5",
    width: "31",
    height: "31",
    rx: "8.5",
    fill: `url(#${t})`,
    stroke: "#2DE2B5",
    strokeOpacity: ".45"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "6",
    y: "17.5",
    width: "5.4",
    height: "8.5",
    rx: "1.8",
    fill: `url(#${m})`
  }), /*#__PURE__*/React.createElement("rect", {
    x: "13.3",
    y: "12.5",
    width: "5.4",
    height: "13.5",
    rx: "1.8",
    fill: `url(#${m})`
  }), /*#__PURE__*/React.createElement("rect", {
    x: "21.4",
    y: "7.4",
    width: "4.8",
    height: "17.8",
    rx: "1.6",
    fill: "#FFB547",
    fillOpacity: ".16",
    stroke: "#FFB547",
    strokeWidth: "1.3",
    strokeDasharray: "1.9 1.5"
  }));
}
function Wordmark({
  size = 36
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2.5"
  }, /*#__PURE__*/React.createElement(LogoMark, {
    size: size
  }), /*#__PURE__*/React.createElement("span", {
    className: "font-display font-bold text-white text-[17px] tracking-tight"
  }, "SkillGap", /*#__PURE__*/React.createElement("span", {
    className: "text-indigo-300"
  }, " AI")));
}
function GoogleIcon({
  size = 18,
  className = ''
}) {
  return /*#__PURE__*/React.createElement("svg", {
    width: size,
    height: size,
    viewBox: "0 0 48 48",
    className: className
  }, /*#__PURE__*/React.createElement("path", {
    fill: "#FFC107",
    d: "M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 8 3l6-6C34.9 5.1 29.7 3 24 3 12.4 3 3 12.4 3 24s9.4 21 21 21 21-9.4 21-21c0-1.4-.1-2.8-.4-4.5z"
  }), /*#__PURE__*/React.createElement("path", {
    fill: "#FF3D00",
    d: "M6.3 14.7l6.6 4.8C14.6 15.4 18.9 12 24 12c3.1 0 5.8 1.1 8 3l6-6C34.9 5.1 29.7 3 24 3 16.1 3 9.2 7.4 6.3 14.7z"
  }), /*#__PURE__*/React.createElement("path", {
    fill: "#4CAF50",
    d: "M24 45c5.6 0 10.7-2.1 14.5-5.6l-6.7-5.7C29.6 35.6 26.9 36.5 24 36.5c-5.2 0-9.6-3.3-11.3-8l-6.6 5.1C9.1 40.5 16 45 24 45z"
  }), /*#__PURE__*/React.createElement("path", {
    fill: "#1976D2",
    d: "M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.2 4.2-4.1 5.6l6.7 5.7C41.6 36 45 30.6 45 24c0-1.4-.1-2.8-.4-3.5z"
  }));
}
function Spinner({
  label
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "text-center py-16"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative w-11 h-11 mx-auto mb-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "loader-ring absolute inset-0"
  }), /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-0 flex items-center justify-center"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "sparkles",
    className: "w-4 h-4 text-indigo-300 pulse-dot"
  }))), label && /*#__PURE__*/React.createElement("div", {
    className: "text-[--text-dim] text-sm"
  }, label));
}
function ErrorBanner({
  message
}) {
  if (!message) return null;
  return /*#__PURE__*/React.createElement("div", {
    className: "mb-4 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-sm flex items-start gap-2"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "alert",
    className: "w-4 h-4 mt-0.5 shrink-0"
  }), message);
}

/* ============================ LANDING ============================ */

// Real role requirements (mirrors data/seed.js) with a sample student's
// skills, so the hero demonstrates the actual gap computation.
const DEMO_ROLES = [{
  id: 'full-stack',
  short: 'Full Stack',
  title: 'Full Stack Developer',
  need: ['JavaScript', 'React', 'Node.js', 'SQL', 'Git', 'Docker', 'AWS', 'REST APIs'],
  have: ['JavaScript', 'React', 'Git']
}, {
  id: 'data-analyst',
  short: 'Data Analyst',
  title: 'Data Analyst',
  need: ['SQL', 'Excel', 'Python', 'Power BI', 'Statistics', 'Tableau', 'Git'],
  have: ['Excel', 'Python']
}, {
  id: 'ai-eng',
  short: 'AI Engineer',
  title: 'AI Engineer',
  need: ['Python', 'Machine Learning', 'SQL', 'Deep Learning', 'Docker', 'TensorFlow', 'AWS', 'Git'],
  have: ['Python', 'SQL', 'Git']
}, {
  id: 'devops',
  short: 'DevOps',
  title: 'DevOps Engineer',
  need: ['Docker', 'Kubernetes', 'AWS', 'Linux', 'CI/CD', 'Git', 'Python'],
  have: ['Linux', 'Git']
}];

// The hero's one orchestrated moment: pick a role and watch the sample
// student's gap close one verified skill at a time.
function GapBridge() {
  const [roleIdx, setRoleIdx] = useState(0);
  const role = DEMO_ROLES[roleIdx];
  const [closed, setClosed] = useState(0);
  const missing = role.need.filter(s => !role.have.includes(s));
  const haveNow = new Set([...role.have, ...missing.slice(0, closed)]);
  const pct = Math.round(haveNow.size / role.need.length * 100);
  useEffect(() => {
    setClosed(0);
  }, [roleIdx]);
  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const t = setTimeout(() => {
      if (closed < missing.length) setClosed(c => c + 1);else {
        setRoleIdx(i => (i + 1) % DEMO_ROLES.length);
      }
    }, closed === 0 ? 1600 : closed < missing.length ? 1100 : 2600);
    return () => clearTimeout(t);
  }, [closed, roleIdx]);
  return /*#__PURE__*/React.createElement("div", {
    className: "glass rounded-[24px] p-6 md:p-7 relative overflow-hidden"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-1.5 mb-6",
    role: "tablist",
    "aria-label": "Target role"
  }, DEMO_ROLES.map((r, i) => /*#__PURE__*/React.createElement("button", {
    key: r.id,
    role: "tab",
    "aria-selected": i === roleIdx,
    onClick: () => setRoleIdx(i),
    className: `px-3 py-1.5 rounded-lg text-[13px] font-semibold transition-colors ${i === roleIdx ? 'bg-white/[0.09] text-white' : 'text-[--text-faint] hover:text-[--text-dim]'}`
  }, r.short))), /*#__PURE__*/React.createElement("div", {
    className: "flex items-end justify-between gap-4 mb-3"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] text-[--text-dim]"
  }, "Ready for ", role.title), /*#__PURE__*/React.createElement("div", {
    className: "font-display text-[56px] leading-none font-extrabold text-white mt-1 font-mono-num",
    "aria-live": "polite"
  }, pct, /*#__PURE__*/React.createElement("span", {
    className: "text-[28px] text-[--text-dim]"
  }, "%"))), /*#__PURE__*/React.createElement("div", {
    className: "text-right text-[13px] text-[--text-dim] pb-1"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-emerald-300 font-semibold"
  }, haveNow.size), " of ", role.need.length, " skills proven")), /*#__PURE__*/React.createElement("div", {
    className: "relative h-3 rounded-full bg-white/[0.05] overflow-hidden mb-7"
  }, /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-y-0 left-0 rounded-full transition-all duration-700",
    style: {
      width: `${pct}%`,
      background: 'linear-gradient(90deg,#14C79C,#2DE2B5)'
    }
  }), /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-y-0 right-0 rounded-full transition-all duration-700",
    style: {
      width: `${100 - pct}%`,
      background: 'repeating-linear-gradient(135deg, rgba(255,181,71,0.35) 0 6px, rgba(255,181,71,0.08) 6px 12px)'
    }
  })), /*#__PURE__*/React.createElement("div", {
    className: "grid sm:grid-cols-2 gap-5"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] font-semibold text-emerald-300 mb-2.5 flex items-center gap-1.5"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    className: "w-4 h-4"
  }), "You can prove"), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2 min-h-[40px]"
  }, role.need.filter(s => haveNow.has(s)).map(s => /*#__PURE__*/React.createElement("span", {
    key: role.id + s,
    className: "tok tok-have tok-enter"
  }, /*#__PURE__*/React.createElement("span", {
    className: "tok-dot"
  }), s)))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] font-semibold text-amber-300 mb-2.5 flex items-center gap-1.5"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "target",
    className: "w-4 h-4"
  }), "Still to close"), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2 min-h-[40px]"
  }, role.need.filter(s => !haveNow.has(s)).map(s => /*#__PURE__*/React.createElement("span", {
    key: role.id + s,
    className: "tok tok-gap"
  }, s)), role.need.every(s => haveNow.has(s)) && /*#__PURE__*/React.createElement("span", {
    className: "text-[13px] text-emerald-300 font-semibold py-1.5"
  }, "Gap closed. Time to apply.")))), /*#__PURE__*/React.createElement("div", {
    className: "hairline my-5"
  }), /*#__PURE__*/React.createElement("div", {
    className: "text-[12.5px] text-[--text-faint] leading-relaxed"
  }, "Sample student. Each skill moves to the left only after a passed AI quiz, a reviewed project or a proctored assessment \u2014 never from a checkbox."));
}
const JOURNEY = [{
  icon: 'shield-check',
  title: 'Take the placement check',
  body: 'A proctored aptitude and language assessment, with in-browser face detection, sets an honest baseline.'
}, {
  icon: 'file-text',
  title: 'Upload your resume, pick a role',
  body: 'We extract the real text from your PDF or Word file, score it for ATS-readiness and list the skills it proves.'
}, {
  icon: 'map',
  title: 'Follow your roadmap',
  body: 'Missing skills become a month-by-month plan with videos, docs and practice links for each one.'
}, {
  icon: 'award',
  title: 'Prove each skill',
  body: 'Pass a fresh AI-generated quiz, ship a reviewed project, run real code, or rehearse a voice mock interview.'
}, {
  icon: 'briefcase',
  title: 'Apply where you match',
  body: 'Roles ranked by real skill overlap, with live Naukri, LinkedIn and Indeed searches and a tracker for every application.'
}];
const TOOLKIT = [{
  group: 'Get ready',
  items: [['Resume analysis', 'ATS score and extracted skills'], ['Skill gap', 'Have vs. need for your role'], ['Roadmap', 'Monthly plan that tracks progress'], ['Study resources', 'Videos, docs and practice per skill'], ['Projects', 'AI review of what you built'], ['Coding practice', 'Python, Java, C, C++, C# and SQL that really run']]
}, {
  group: 'Interview',
  items: [['Mock interview', 'Voice mode with an avatar interviewer'], ['Interview prep', 'Question banks by topic'], ['Company prep', 'Salary bands and hiring focus']]
}, {
  group: 'Get hired',
  items: [['Job matches', 'Ranked by your verified skills'], ['Job tracker', 'Every application, every stage'], ['Career and salary', 'Readiness timeline and pay range']]
}, {
  group: 'AI writing',
  items: [['Career mentor', 'Chat grounded in your own gaps'], ['Resume builder', 'PDF and Word, built from real proof'], ['Cover letters', 'Specific to the company and role'], ['Emails', 'Follow-ups, thank-yous, outreach'], ['Networking', 'Who to reach and how'], ['Profile analysis', 'GitHub, LinkedIn and portfolio checks']]
}];
const PRINCIPLES = [{
  icon: 'shield-check',
  title: 'Answer keys stay on the server',
  body: 'Skill quizzes are generated fresh each time and graded server-side, so a pass means something.'
}, {
  icon: 'terminal',
  title: 'Code actually runs',
  body: 'Five languages execute in a sandbox; SQL runs on a real SQLite engine in your browser.'
}, {
  icon: 'link',
  title: 'Real data, real links',
  body: 'GitHub stats come from GitHub, job links go to live searches, and nothing is mocked.'
}, {
  icon: 'zap',
  title: 'Works with AI off too',
  body: 'If the AI service is unreachable, every feature falls back to transparent rule-based logic.'
}];

// Skill chips drifting behind the hero: proven skills in mint, gaps in
// saffron, echoing the product. Decorative only.
const FLOATERS = [['Python', 'have', '26%', '1%', '10s', '-1s', .5], ['SQL', 'gap', '47%', '5%', '12s', '-4s', .45], ['Docker', 'gap', '80%', '1%', '9s', '-3s', .45], ['React', 'have', '47.5%', '44%', '11s', '-2s', .4], ['Git', 'have', '47.8%', '78%', '13s', '-6s', .4], ['AWS', 'gap', '24%', '94%', '10s', '-5s', .4], ['Machine Learning', 'have', '56%', '94%', '14s', '-7s', .38], ['Node.js', 'gap', '84%', '94%', '12s', '-2s', .38]];
function HeroFloaters() {
  return /*#__PURE__*/React.createElement("div", {
    className: "floaters hidden md:block",
    "aria-hidden": "true"
  }, FLOATERS.map(([t, kind, x, y, dur, delay, op], i) => /*#__PURE__*/React.createElement("span", {
    key: t,
    className: "floater",
    style: {
      left: x,
      top: y,
      '--dur': dur,
      '--delay': delay,
      '--op': op,
      '--dx': `${(i % 2 ? 1 : -1) * (8 + i * 2)}px`,
      '--dy': `${-14 - i * 2}px`,
      animationDelay: `${0.9 + i * 0.12}s, ${delay}`
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: `tok ${kind === 'have' ? 'tok-have' : 'tok-gap'}`
  }, kind === 'have' && /*#__PURE__*/React.createElement("span", {
    className: "tok-dot"
  }), t))));
}

// Counts up once when scrolled into view.
function RevealCount({
  value,
  suffix = ''
}) {
  const ref = useRef(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const run = () => {
      if (reduce) {
        setN(value);
        return;
      }
      let start;
      const step = t => {
        if (!start) start = t;
        const p = Math.min(1, (t - start) / 1400);
        setN(Math.round(value * (1 - Math.pow(1 - p, 4))));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    if (!('IntersectionObserver' in window)) {
      run();
      return;
    }
    const io = new IntersectionObserver(es => {
      if (es[0].isIntersecting) {
        run();
        io.disconnect();
      }
    }, {
      threshold: 0.4
    });
    io.observe(el);
    return () => io.disconnect();
  }, [value]);
  return /*#__PURE__*/React.createElement("span", {
    ref: ref,
    className: "stat-num"
  }, n, suffix);
}
const MARQUEE_COMPANIES = ['TCS', 'Infosys', 'Wipro', 'Accenture', 'Cognizant', 'HCLTech', 'Capgemini', 'Tech Mahindra', 'Deloitte', 'IBM', 'Zoho', 'Oracle', 'Amazon', 'Microsoft', 'Google', 'Flipkart', 'Brainovision', 'Sky Web Technologies', 'Vstand4U Technologies', 'Value Laden'];

// Magical star trail that follows the cursor on the landing page, with a
// small burst on click. Drawn on one canvas; the loop sleeps when idle.
function StarTrail() {
  const ref = useRef(null);
  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const touchOnly = window.matchMedia && window.matchMedia('(hover: none)').matches;
    const cv = ref.current;
    if (!cv || reduce || touchOnly) return;
    const ctx = cv.getContext('2d');
    // Each star is drawn once, glow included, into a small sprite. Every frame
    // then only copies sprites, which is far cheaper than live blur.
    const sprite = (color, dot) => {
      const S = 24,
        c = document.createElement('canvas');
      c.width = c.height = S;
      const g = c.getContext('2d');
      g.translate(S / 2, S / 2);
      const glow = g.createRadialGradient(0, 0, 0, 0, 0, S / 2);
      glow.addColorStop(0, color + '55');
      glow.addColorStop(1, color + '00');
      g.fillStyle = glow;
      g.fillRect(-S / 2, -S / 2, S, S);
      g.fillStyle = color;
      g.beginPath();
      if (dot) {
        g.arc(0, 0, 2.2, 0, Math.PI * 2);
      } else {
        for (let i = 0; i < 8; i++) {
          const rr = i % 2 ? 1.9 : 6;
          const an = i * Math.PI / 4;
          g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr);
        }
        g.closePath();
      }
      g.fill();
      return c;
    };
    const COLORS = ['#2DE2B5', '#2DE2B5', '#FFB547', '#FFFFFF'];
    const STARS = COLORS.map(c => sprite(c, false)),
      DOTS = COLORS.map(c => sprite(c, true));
    let parts = [],
      raf = 0,
      last = null,
      pending = null;
    const size = () => {
      cv.width = innerWidth;
      cv.height = innerHeight;
    };
    size();
    const add = (x, y, burst) => {
      const n = burst ? 12 : 1;
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2,
          sp = burst ? 1.2 + Math.random() * 2.5 : Math.random() * 0.5;
        const k = Math.random() * COLORS.length | 0,
          dot = !burst && Math.random() < 0.4;
        parts.push({
          x: x + (burst ? 0 : (Math.random() - 0.5) * 8),
          y: y + (burst ? 0 : (Math.random() - 0.5) * 8),
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp + (burst ? 0 : 0.3),
          s: (burst ? 0.55 : 0.4) + Math.random() * 0.35,
          life: 1,
          decay: burst ? 0.025 : 0.035,
          img: dot ? DOTS[k] : STARS[k]
        });
      }
      if (parts.length > 70) parts.splice(0, parts.length - 70);
    };
    const tick = () => {
      if (pending) {
        const {
          x,
          y
        } = pending;
        pending = null;
        if (!last || Math.hypot(x - last.x, y - last.y) >= 14) {
          add(x, y, false);
          last = {
            x,
            y
          };
        }
      }
      ctx.clearRect(0, 0, cv.width, cv.height);
      for (const p of parts) {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.95;
        p.vy = p.vy * 0.95 + 0.03;
        p.life -= p.decay;
        if (p.life <= 0) continue;
        const w = 24 * p.s * (0.6 + 0.4 * p.life);
        ctx.globalAlpha = p.life;
        ctx.drawImage(p.img, p.x - w / 2, p.y - w / 2, w, w);
      }
      ctx.globalAlpha = 1;
      parts = parts.filter(p => p.life > 0);
      raf = parts.length || pending ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    // Mouse moves are only recorded; the work happens once per frame.
    const onMove = e => {
      pending = {
        x: e.clientX,
        y: e.clientY
      };
      wake();
    };
    const onOut = () => {
      last = null;
    };
    addEventListener('pointermove', onMove, {
      passive: true
    });
    addEventListener('resize', size);
    document.addEventListener('pointerleave', onOut);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('pointermove', onMove);
      removeEventListener('resize', size);
      document.removeEventListener('pointerleave', onOut);
    };
  }, []);
  return /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    "aria-hidden": "true",
    style: {
      position: 'fixed',
      inset: 0,
      width: '100vw',
      height: '100vh',
      pointerEvents: 'none',
      zIndex: 60
    }
  });
}

// Splits a headline into words that rise in one after another.
function RiseWords({
  text,
  start = 0.15,
  step = 0.07
}) {
  return text.split(' ').map((w, i) => /*#__PURE__*/React.createElement(React.Fragment, {
    key: i
  }, /*#__PURE__*/React.createElement("span", {
    className: "word"
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      animationDelay: `${start + i * step}s`
    }
  }, w)), ' '));
}
function Landing({
  onStart,
  onLogin,
  onFaculty,
  notice
}) {
  const rootRef = useRef(null);
  // Reveal each marked section once, the first time it scrolls into view.
  useEffect(() => {
    const els = rootRef.current ? rootRef.current.querySelectorAll('.reveal') : [];
    if (!('IntersectionObserver' in window)) {
      els.forEach(e => e.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) {
        en.target.classList.add('in');
        io.unobserve(en.target);
      }
    }), {
      threshold: 0.15,
      rootMargin: '0px 0px -40px 0px'
    });
    els.forEach(e => io.observe(e));
    return () => io.disconnect();
  }, []);
  const heroRef = useRef(null),
    tiltRef = useRef(null),
    spotRef = useRef(null),
    moveRef = useRef({
      raf: 0,
      e: null,
      box: null
    });
  // Cursor spotlight over the hero, and a gentle 3D tilt on the demo panel.
  // Batched to one update per frame, and the panel size is measured once per hover.
  const onHeroMove = e => {
    const m = moveRef.current;
    m.e = {
      x: e.clientX,
      y: e.clientY
    };
    if (m.raf) return;
    m.raf = requestAnimationFrame(() => {
      m.raf = 0;
      const h = heroRef.current;
      if (!h || !m.e) return;
      const r = h.getBoundingClientRect();
      if (spotRef.current) spotRef.current.style.transform = `translate3d(${m.e.x - r.left - 420}px, ${m.e.y - r.top - 320}px, 0)`;
      const t = tiltRef.current;
      if (t && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
        if (!m.box) m.box = t.getBoundingClientRect();
        const pr = m.box;
        const px = (m.e.x - (pr.left + pr.width / 2)) / pr.width,
          py = (m.e.y - (pr.top + pr.height / 2)) / pr.height;
        t.style.transform = `perspective(1100px) rotateY(${Math.max(-1, Math.min(1, px)) * 6}deg) rotateX(${Math.max(-1, Math.min(1, -py)) * 5}deg)`;
      }
    });
  };
  const onHeroLeave = () => {
    const m = moveRef.current;
    cancelAnimationFrame(m.raf);
    m.raf = 0;
    m.box = null;
    if (tiltRef.current) tiltRef.current.style.transform = '';
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "min-h-screen",
    ref: rootRef
  }, /*#__PURE__*/React.createElement(StarTrail, null), /*#__PURE__*/React.createElement("header", {
    className: "sticky top-0 z-30 border-b border-white/[0.06] bg-[#070D1C]/95"
  }, /*#__PURE__*/React.createElement("div", {
    className: "max-w-6xl mx-auto px-6 h-16 flex items-center justify-between"
  }, /*#__PURE__*/React.createElement(Wordmark, {
    size: 34
  }), /*#__PURE__*/React.createElement("nav", {
    className: "hidden md:flex items-center gap-7 text-sm text-[--text-dim]"
  }, /*#__PURE__*/React.createElement("a", {
    href: "#how",
    className: "hover:text-white transition-colors"
  }, "How it works"), /*#__PURE__*/React.createElement("a", {
    href: "#toolkit",
    className: "hover:text-white transition-colors"
  }, "What's inside"), /*#__PURE__*/React.createElement("a", {
    href: "#honest",
    className: "hover:text-white transition-colors"
  }, "Why trust it"), /*#__PURE__*/React.createElement("a", {
    href: "#colleges",
    className: "hover:text-white transition-colors"
  }, "For colleges")), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onLogin,
    className: "px-4 py-2 text-sm font-semibold text-[--text-dim] hover:text-white transition-colors"
  }, "Log in"), /*#__PURE__*/React.createElement(Btn, {
    onClick: onStart,
    className: "py-2"
  }, "Get started")))), /*#__PURE__*/React.createElement("section", {
    ref: heroRef,
    onMouseMove: onHeroMove,
    onMouseLeave: onHeroLeave,
    className: "hero-wrap max-w-6xl mx-auto px-6 pt-14 md:pt-20 pb-20 grid lg:grid-cols-[1.05fr_1fr] gap-12 items-center"
  }, /*#__PURE__*/React.createElement("div", {
    ref: spotRef,
    className: "hero-spot",
    "aria-hidden": "true"
  }), /*#__PURE__*/React.createElement(HeroFloaters, null), /*#__PURE__*/React.createElement("div", {
    className: "hero-seq"
  }, notice && /*#__PURE__*/React.createElement("div", {
    className: "mb-6 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-300 text-sm"
  }, notice), /*#__PURE__*/React.createElement("div", {
    className: "inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] pl-2 pr-3.5 py-1 text-[13px] text-[--text-dim] mb-7"
  }, /*#__PURE__*/React.createElement("span", {
    className: "w-2 h-2 rounded-full bg-emerald-400 pulse-dot"
  }), "Built for campus placements in India"), /*#__PURE__*/React.createElement("h1", {
    className: "font-display text-[44px] md:text-[60px] leading-[1.02] font-extrabold text-white",
    "aria-label": "Know exactly what stands between you and the offer."
  }, /*#__PURE__*/React.createElement(RiseWords, {
    text: "Know exactly what stands between you and the offer."
  })), /*#__PURE__*/React.createElement("p", {
    className: "text-[--text-dim] text-lg mt-6 max-w-[34rem] leading-relaxed"
  }, "SkillGap AI reads your resume, measures it against what your target role really asks for, and turns every missing skill into a plan you can finish and prove."), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-center gap-3 mt-9"
  }, /*#__PURE__*/React.createElement(Btn, {
    onClick: onStart,
    className: "px-7 py-3.5 text-[15px] btn-glow btn-shine"
  }, "Find my skill gap"), /*#__PURE__*/React.createElement(Btn, {
    onClick: onLogin,
    variant: "ghost",
    className: "px-6 py-3.5 text-[15px]"
  }, "I have an account")), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-x-6 gap-y-2 mt-8 text-[13px] text-[--text-faint]"
  }, /*#__PURE__*/React.createElement("span", {
    className: "flex items-center gap-1.5"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    className: "w-4 h-4 text-emerald-400"
  }), "Free to use"), /*#__PURE__*/React.createElement("span", {
    className: "flex items-center gap-1.5"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    className: "w-4 h-4 text-emerald-400"
  }), "PDF or Word resumes"), /*#__PURE__*/React.createElement("span", {
    className: "flex items-center gap-1.5"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    className: "w-4 h-4 text-emerald-400"
  }), "19 tools, one account"))), /*#__PURE__*/React.createElement("div", {
    className: "hero-panel relative rounded-[24px]"
  }, /*#__PURE__*/React.createElement("div", {
    ref: tiltRef,
    className: "tilt rounded-[24px]"
  }, /*#__PURE__*/React.createElement(GapBridge, null)))), /*#__PURE__*/React.createElement("section", {
    className: "border-t border-white/[0.06] py-10 reveal",
    "aria-label": "Companies and numbers"
  }, /*#__PURE__*/React.createElement("div", {
    className: "max-w-6xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-6 mb-9"
  }, [[19, '', 'tools in one account'], [20, '', 'companies with mock tests'], [5, '', 'papers per company, all fresh'], [85, '%', 'score to unlock the next paper']].map(([v, suf, l]) => /*#__PURE__*/React.createElement("div", {
    key: l
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-display text-[40px] leading-none font-extrabold text-white"
  }, /*#__PURE__*/React.createElement(RevealCount, {
    value: v,
    suffix: suf
  })), /*#__PURE__*/React.createElement("div", {
    className: "text-[13.5px] text-[--text-dim] mt-2"
  }, l)))), /*#__PURE__*/React.createElement("div", {
    className: "marquee"
  }, /*#__PURE__*/React.createElement("div", {
    className: "marquee-track"
  }, [...MARQUEE_COMPANIES, ...MARQUEE_COMPANIES].map((c, i) => /*#__PURE__*/React.createElement("span", {
    key: i,
    className: "flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] whitespace-nowrap"
  }, /*#__PURE__*/React.createElement("span", {
    className: "w-7 h-7 rounded-lg bg-white/[0.07] flex items-center justify-center text-[12px] font-bold text-white"
  }, c[0]), /*#__PURE__*/React.createElement("span", {
    className: "text-[14px] font-semibold text-[--text-dim]"
  }, c)))))), /*#__PURE__*/React.createElement("section", {
    id: "how",
    className: "border-t border-white/[0.06] bg-[#0A1126]/60"
  }, /*#__PURE__*/React.createElement("div", {
    className: "max-w-6xl mx-auto px-6 py-20"
  }, /*#__PURE__*/React.createElement("div", {
    className: "max-w-2xl mb-12 reveal"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "font-display text-[34px] leading-tight font-bold text-white"
  }, "From first login to first offer"), /*#__PURE__*/React.createElement("p", {
    className: "text-[--text-dim] mt-3"
  }, "Five steps, in this order. Each one feeds the next, so your readiness score always reflects work you have actually done.")), /*#__PURE__*/React.createElement("ol", {
    className: "grid md:grid-cols-5 gap-6 md:gap-4 relative reveal"
  }, /*#__PURE__*/React.createElement("div", {
    className: "hidden md:block absolute left-0 right-0 top-[22px] h-px bg-gradient-to-r from-emerald-400/60 via-emerald-400/30 to-amber-400/60 draw-x",
    "aria-hidden": "true"
  }), JOURNEY.map((j, i) => /*#__PURE__*/React.createElement("li", {
    key: j.title,
    className: "relative pop",
    style: {
      transitionDelay: `${0.25 + i * 0.18}s`
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative w-11 h-11 rounded-full bg-[#0F1830] border border-emerald-400/40 flex items-center justify-center text-emerald-300 mb-4"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: j.icon,
    className: "w-5 h-5"
  }), /*#__PURE__*/React.createElement("span", {
    className: "absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#070D1C] border border-white/15 text-[11px] font-bold text-[--text-dim] flex items-center justify-center"
  }, i + 1)), /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white leading-snug"
  }, j.title), /*#__PURE__*/React.createElement("p", {
    className: "text-[14px] text-[--text-dim] mt-2 leading-relaxed"
  }, j.body)))))), /*#__PURE__*/React.createElement("section", {
    id: "toolkit",
    className: "max-w-6xl mx-auto px-6 py-20"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-end justify-between gap-6 mb-10 reveal"
  }, /*#__PURE__*/React.createElement("div", {
    className: "max-w-xl"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "font-display text-[34px] leading-tight font-bold text-white"
  }, "Everything a placement season needs"), /*#__PURE__*/React.createElement("p", {
    className: "text-[--text-dim] mt-3"
  }, "Nineteen tools that share one profile, so a skill you prove in a quiz shows up in your resume, your job matches and your mentor's advice.")), /*#__PURE__*/React.createElement(Btn, {
    onClick: onStart,
    variant: "ghost"
  }, "Try it free")), /*#__PURE__*/React.createElement("div", {
    className: "grid md:grid-cols-2 lg:grid-cols-4 gap-px rounded-[24px] overflow-hidden border border-white/[0.08] bg-white/[0.08]"
  }, TOOLKIT.map((col, ci) => /*#__PURE__*/React.createElement("div", {
    key: col.group,
    className: "bg-[#0B1328] p-6 reveal",
    style: {
      transitionDelay: `${ci * 0.12}s`
    }
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[15px] font-semibold text-indigo-300 mb-4"
  }, col.group), /*#__PURE__*/React.createElement("ul", {
    className: "space-y-3.5"
  }, col.items.map(([name, desc]) => /*#__PURE__*/React.createElement("li", {
    key: name
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-[15px] font-semibold text-white"
  }, name), /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] text-[--text-faint] mt-0.5"
  }, desc)))))))), /*#__PURE__*/React.createElement("section", {
    id: "honest",
    className: "border-t border-white/[0.06] bg-[#0A1126]/60"
  }, /*#__PURE__*/React.createElement("div", {
    className: "max-w-6xl mx-auto px-6 py-20 grid lg:grid-cols-[0.9fr_1.1fr] gap-12"
  }, /*#__PURE__*/React.createElement("div", {
    className: "reveal"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "font-display text-[34px] leading-tight font-bold text-white"
  }, "A readiness score you can defend in an interview"), /*#__PURE__*/React.createElement("p", {
    className: "text-[--text-dim] mt-3 max-w-md"
  }, "Most career tools tell you what you want to hear. This one only counts skills you have shown, and it tells you how each number was produced.")), /*#__PURE__*/React.createElement("div", {
    className: "grid sm:grid-cols-2 gap-x-8 gap-y-8"
  }, PRINCIPLES.map((p, pi) => /*#__PURE__*/React.createElement("div", {
    key: p.title,
    className: "reveal",
    style: {
      transitionDelay: `${pi * 0.12}s`
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-10 h-10 rounded-xl bg-amber-400/10 border border-amber-400/25 text-amber-300 flex items-center justify-center mb-3"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: p.icon,
    className: "w-5 h-5"
  })), /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white"
  }, p.title), /*#__PURE__*/React.createElement("p", {
    className: "text-[14px] text-[--text-dim] mt-1.5 leading-relaxed"
  }, p.body)))))), /*#__PURE__*/React.createElement("section", {
    id: "colleges",
    className: "max-w-6xl mx-auto px-6 pt-20 grid lg:grid-cols-[1fr_1.1fr] gap-12 items-center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "reveal"
  }, /*#__PURE__*/React.createElement("span", {
    className: "inline-block text-[12.5px] font-semibold px-2.5 py-1 rounded-md bg-amber-400/10 text-amber-300 border border-amber-400/25 mb-4"
  }, "For placement cells"), /*#__PURE__*/React.createElement("h2", {
    className: "font-display text-[34px] leading-tight font-bold text-white"
  }, "See who is preparing, and who needs a push"), /*#__PURE__*/React.createElement("p", {
    className: "text-[--text-dim] mt-3 max-w-md"
  }, "Faculty get a live view of their students: readiness, company test results, proctoring flags, applications and offers. Students opt in with a college code, and faculty only ever see their own college."), /*#__PURE__*/React.createElement("ul", {
    className: "mt-6 space-y-3 text-[15px] text-[--text-dim]"
  }, ['Placement funnel from first login to offer', 'Students not testing or applying, flagged automatically', 'Company-wise pass rates and papers ended by the proctor', 'Skills the whole class is missing, for planning workshops', 'One-click CSV report for NAAC and NIRF data'].map(t => /*#__PURE__*/React.createElement("li", {
    key: t,
    className: "flex gap-3"
  }, /*#__PURE__*/React.createElement("span", {
    className: "mt-0.5 w-5 h-5 rounded-full bg-emerald-400/15 text-emerald-300 flex items-center justify-center shrink-0"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    className: "w-3.5 h-3.5"
  })), t))), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-3 mt-8"
  }, /*#__PURE__*/React.createElement(Btn, {
    onClick: onFaculty,
    className: "px-6 py-3"
  }, "Create a faculty account"), /*#__PURE__*/React.createElement(Btn, {
    onClick: onLogin,
    variant: "ghost",
    className: "px-6 py-3"
  }, "Faculty log in"))), /*#__PURE__*/React.createElement("ol", {
    className: "glass rounded-[24px] p-7 space-y-6 reveal",
    style: {
      transitionDelay: '.15s'
    }
  }, [['building', 'Create a faculty account', 'Enter your college name. You get a student code to share and a faculty code for colleagues.'], ['users', 'Students enter the code', 'From their profile or dashboard. Sharing is their choice, and they can stop at any time.'], ['trending-up', 'Track progress as it happens', 'Readiness, company test results, proctoring flags, applications and offers update from real activity.']].map(([ic, t, d], i) => /*#__PURE__*/React.createElement("li", {
    key: t,
    className: "flex gap-4"
  }, /*#__PURE__*/React.createElement("span", {
    className: "relative w-11 h-11 rounded-full bg-[#0F1830] border border-emerald-400/40 text-emerald-300 flex items-center justify-center shrink-0"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: ic,
    className: "w-5 h-5"
  }), /*#__PURE__*/React.createElement("span", {
    className: "absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#070D1C] border border-white/15 text-[11px] font-bold text-[--text-dim] flex items-center justify-center"
  }, i + 1)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white"
  }, t), /*#__PURE__*/React.createElement("p", {
    className: "text-[14px] text-[--text-dim] mt-1 leading-relaxed"
  }, d)))))), /*#__PURE__*/React.createElement("section", {
    className: "max-w-6xl mx-auto px-6 py-20"
  }, /*#__PURE__*/React.createElement("div", {
    className: "reveal rounded-[28px] border border-emerald-400/25 p-10 md:p-14 relative overflow-hidden",
    style: {
      background: 'radial-gradient(600px 300px at 0% 0%, rgba(45,226,181,0.16), transparent 70%), #0C1429'
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "max-w-2xl relative"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "font-display text-[34px] md:text-[40px] leading-tight font-bold text-white"
  }, "Your gap is smaller than it looks. Measure it."), /*#__PURE__*/React.createElement("p", {
    className: "text-[--text-dim] mt-4 text-lg"
  }, "It takes about ten minutes to get a real readiness score and your first roadmap."), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-3 mt-8"
  }, /*#__PURE__*/React.createElement(Btn, {
    onClick: onStart,
    className: "px-7 py-3.5 text-[15px] btn-shine"
  }, "Create free account"), /*#__PURE__*/React.createElement(Btn, {
    onClick: onLogin,
    variant: "ghost",
    className: "px-6 py-3.5 text-[15px]"
  }, "Log in"))))), /*#__PURE__*/React.createElement("footer", {
    className: "border-t border-white/[0.06]"
  }, /*#__PURE__*/React.createElement("div", {
    className: "max-w-6xl mx-auto px-6 py-8 flex flex-wrap items-center justify-between gap-4 text-[13px] text-[--text-faint]"
  }, /*#__PURE__*/React.createElement(Wordmark, {
    size: 28
  }), /*#__PURE__*/React.createElement("span", null, "Express, SQLite and React. AI by Groq, with rule-based fallback."))));
}

/* ============================ REAL GOOGLE SIGN-IN ============================ */

// Polls for the Google Identity Services script (loaded via <script async
// defer> in index.html) since it may not be ready the instant this component
// mounts — real network load, not something we can fake being done with.
function waitForGoogleId(cb, triesLeft = 25) {
  if (window.google && window.google.accounts && window.google.accounts.id) {
    cb(window.google);
    return;
  }
  if (triesLeft <= 0) return;
  setTimeout(() => waitForGoogleId(cb, triesLeft - 1), 200);
}
function GoogleSignInButton({
  onSignedIn,
  onError
}) {
  const btnRef = useRef(null);
  const [config, setConfig] = useState(null); // null = loading, else {enabled, clientId}
  const [rendered, setRendered] = useState(false);
  useEffect(() => {
    let cancelled = false;
    api('/auth/google/config').then(cfg => {
      if (!cancelled) setConfig(cfg);
    }).catch(() => {
      if (!cancelled) setConfig({
        enabled: false
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    if (!config || !config.enabled || rendered) return;
    waitForGoogleId(google => {
      if (!btnRef.current) return;
      google.accounts.id.initialize({
        client_id: config.clientId,
        callback: async response => {
          try {
            // Real verification happens server-side against Google's own
            // public keys (routes/auth.js POST /google) — this credential is
            // just handed straight through, never trusted or decoded here.
            const data = await api('/auth/google', {
              method: 'POST',
              body: {
                credential: response.credential
              }
            });
            setToken(data.token);
            onSignedIn(data.user);
          } catch (e) {
            onError(e.message);
          }
        }
      });
      google.accounts.id.renderButton(btnRef.current, {
        theme: 'filled_black',
        size: 'large',
        shape: 'pill',
        width: 336,
        text: 'continue_with',
        logo_alignment: 'left'
      });
      setRendered(true);
    });
  }, [config, rendered]);
  if (config && !config.enabled) {
    return /*#__PURE__*/React.createElement("div", {
      className: "text-xs text-[--text-faint] text-center py-3 px-4 rounded-xl bg-white/5 border border-white/10"
    }, "Google Sign-In isn't configured on this server (missing GOOGLE_CLIENT_ID).");
  }
  return /*#__PURE__*/React.createElement("div", {
    className: "flex justify-center min-h-[44px] transition-transform hover:scale-[1.02]"
  }, /*#__PURE__*/React.createElement("div", {
    ref: btnRef,
    className: "rounded-full overflow-hidden shadow-lg shadow-black/30 ring-1 ring-white/10"
  }));
}

/* ============================ AUTH ============================ */

function AuthField({
  label,
  ...props
}) {
  return /*#__PURE__*/React.createElement("label", {
    className: "block"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[13px] font-semibold text-[--text-dim] mb-1.5 block"
  }, label), /*#__PURE__*/React.createElement("input", _extends({}, props, {
    className: "w-full bg-[#0B1328] border border-white/10 rounded-xl px-4 py-3 text-[15px] text-white transition-shadow"
  })));
}

// Login screen: a small sample of what "proof" looks like in the app. A skill
// moves from gap to proven and the readiness number follows. Plays once.
function AuthProofCard() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setStep(2);
      return;
    }
    const a = setTimeout(() => setStep(1), 900),
      b = setTimeout(() => setStep(2), 1900);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, []);
  const pct = step >= 2 ? 75 : 63;
  return /*#__PURE__*/React.createElement("div", {
    className: "proof-card glass rounded-[20px] p-5 max-w-md"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-[12.5px] text-[--text-faint]"
  }, "Sample student \xB7 Full Stack Developer"), /*#__PURE__*/React.createElement("div", {
    className: "font-display text-[30px] font-extrabold text-white leading-none mt-1.5 stat-num"
  }, pct, /*#__PURE__*/React.createElement("span", {
    className: "text-[16px] text-[--text-dim] font-semibold"
  }, "% ready"))), /*#__PURE__*/React.createElement("div", {
    className: `text-[12px] font-semibold px-2.5 py-1 rounded-full transition-all duration-500 ${step >= 2 ? 'bg-emerald-400/15 text-emerald-300 opacity-100' : 'opacity-0 translate-y-1'}`
  }, "+12 this week")), /*#__PURE__*/React.createElement("div", {
    className: "h-2 rounded-full bg-white/[0.06] mt-4 overflow-hidden"
  }, /*#__PURE__*/React.createElement("div", {
    className: "h-full rounded-full bg-[--mint] transition-[width] duration-1000 ease-out",
    style: {
      width: pct + '%'
    }
  })), /*#__PURE__*/React.createElement("ul", {
    className: "mt-4 space-y-2.5 text-[13.5px]"
  }, /*#__PURE__*/React.createElement("li", {
    className: "flex items-center gap-2.5 text-[--text-dim]"
  }, /*#__PURE__*/React.createElement("span", {
    className: "tok tok-have"
  }, /*#__PURE__*/React.createElement("span", {
    className: "tok-dot"
  }), "React"), "project reviewed"), /*#__PURE__*/React.createElement("li", {
    className: "flex items-center gap-2.5 text-[--text-dim]"
  }, /*#__PURE__*/React.createElement("span", {
    className: `tok transition-all duration-500 ${step >= 1 ? 'tok-have' : 'tok-gap'}`
  }, step >= 1 && /*#__PURE__*/React.createElement("span", {
    className: "tok-dot"
  }), "Docker"), /*#__PURE__*/React.createElement("span", {
    className: "transition-opacity duration-500"
  }, step >= 1 ? 'passed the AI quiz, 8 of 10' : 'taking the AI quiz…')), /*#__PURE__*/React.createElement("li", {
    className: "flex items-center gap-2.5 text-[--text-dim]"
  }, /*#__PURE__*/React.createElement("span", {
    className: "tok tok-gap"
  }, "AWS"), "next on the roadmap")));
}
function AuthScreen({
  onAuthed,
  initialMode = 'login',
  onBack
}) {
  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirm: '',
    department: '',
    collegeName: '',
    facultyCode: ''
  });
  const [collegeMode, setCollegeMode] = useState('new');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f => ({
    ...f,
    [k]: e.target.value
  }));
  const submit = async e => {
    e.preventDefault();
    setError('');
    if (mode !== 'login' && form.password !== form.confirm) {
      setError('Passwords do not match. Type the same password in both fields.');
      return;
    }
    setLoading(true);
    try {
      const path = mode === 'login' ? '/auth/login' : mode === 'faculty' ? '/faculty/register' : '/auth/register';
      const body = mode === 'login' ? {
        email: form.email,
        password: form.password
      } : mode === 'faculty' ? {
        name: form.name,
        email: form.email,
        password: form.password,
        department: form.department,
        ...(collegeMode === 'new' ? {
          collegeName: form.collegeName
        } : {
          facultyCode: form.facultyCode
        })
      } : {
        name: form.name,
        email: form.email,
        password: form.password
      };
      const data = await api(path, {
        method: 'POST',
        body
      });
      setToken(data.token);
      onAuthed(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "min-h-screen grid lg:grid-cols-2"
  }, /*#__PURE__*/React.createElement("aside", {
    className: "hidden lg:flex flex-col justify-between p-12 border-r border-white/[0.06]",
    style: {
      background: 'radial-gradient(700px 400px at 0% 0%, rgba(45,226,181,0.14), transparent 70%), #0A1126'
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onBack,
    className: "self-start",
    title: "Back to home"
  }, /*#__PURE__*/React.createElement(Wordmark, {
    size: 36
  })), /*#__PURE__*/React.createElement("div", {
    className: "max-w-md"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "font-display text-[36px] leading-tight font-bold text-white"
  }, "One profile. Every skill you prove counts everywhere."), /*#__PURE__*/React.createElement("ul", {
    className: "mt-8 space-y-4 text-[15px] text-[--text-dim]"
  }, ['A readiness score built from real evidence', 'A roadmap that updates as you learn', 'Job matches ranked by verified skills'].map(t => /*#__PURE__*/React.createElement("li", {
    key: t,
    className: "flex items-start gap-3"
  }, /*#__PURE__*/React.createElement("span", {
    className: "mt-0.5 w-5 h-5 rounded-full bg-emerald-400/15 text-emerald-300 flex items-center justify-center shrink-0"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    className: "w-3.5 h-3.5"
  })), t)))), /*#__PURE__*/React.createElement(AuthProofCard, null)), /*#__PURE__*/React.createElement("main", {
    className: "flex items-center justify-center px-6 py-12 page-enter"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-full max-w-[400px]"
  }, /*#__PURE__*/React.createElement("div", {
    className: "lg:hidden mb-10"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onBack
  }, /*#__PURE__*/React.createElement(Wordmark, {
    size: 34
  }))), mode === 'faculty' && /*#__PURE__*/React.createElement("span", {
    className: "inline-block text-[12px] font-semibold px-2 py-1 rounded-md bg-amber-400/10 text-amber-300 border border-amber-400/25 mb-3"
  }, "Faculty and placement cell"), /*#__PURE__*/React.createElement("h1", {
    className: "font-display text-[30px] font-bold text-white"
  }, mode === 'login' ? 'Welcome back' : mode === 'faculty' ? 'Create a faculty account' : 'Create your account'), /*#__PURE__*/React.createElement("p", {
    className: "text-[--text-dim] text-[15px] mt-1.5 mb-8"
  }, mode === 'login' ? 'Students and faculty both log in here.' : mode === 'faculty' ? "Track your students' placement preparation in one place." : 'Free, and it takes under a minute.'), /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  }), /*#__PURE__*/React.createElement("form", {
    onSubmit: submit,
    className: "space-y-4"
  }, mode !== 'login' && /*#__PURE__*/React.createElement(AuthField, {
    label: "Full name",
    required: true,
    value: form.name,
    onChange: set('name'),
    placeholder: mode === 'faculty' ? 'Dr. K. Lakshmi' : 'Shaik Sameer',
    autoComplete: "name"
  }), /*#__PURE__*/React.createElement(AuthField, {
    label: mode === 'faculty' ? 'Work email' : 'Email',
    required: true,
    type: "email",
    value: form.email,
    onChange: set('email'),
    placeholder: "you@college.edu",
    autoComplete: "email"
  }), mode === 'faculty' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "text-[13px] font-semibold text-[--text-dim] mb-1.5 block"
  }, "College"), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.07] mb-3"
  }, [['new', 'Set up my college'], ['join', 'Join a colleague']].map(([k, l]) => /*#__PURE__*/React.createElement("button", {
    type: "button",
    key: k,
    onClick: () => setCollegeMode(k),
    className: `flex-1 px-3 py-2 rounded-lg text-[13px] font-semibold transition-colors ${collegeMode === k ? 'bg-white/[0.09] text-white' : 'text-[--text-faint] hover:text-[--text-dim]'}`
  }, l))), collegeMode === 'new' ? /*#__PURE__*/React.createElement(AuthField, {
    label: "College name",
    required: true,
    value: form.collegeName,
    onChange: set('collegeName'),
    placeholder: "Mohan Babu University"
  }) : /*#__PURE__*/React.createElement(AuthField, {
    label: "Faculty code from a colleague",
    required: true,
    value: form.facultyCode,
    onChange: e => setForm(f => ({
      ...f,
      facultyCode: e.target.value.toUpperCase()
    })),
    placeholder: "FMBU-7K2QX"
  })), /*#__PURE__*/React.createElement(AuthField, {
    label: "Department (optional)",
    value: form.department,
    onChange: set('department'),
    placeholder: "Training & Placement"
  })), /*#__PURE__*/React.createElement(AuthField, {
    label: "Password",
    required: true,
    type: "password",
    value: form.password,
    onChange: set('password'),
    placeholder: "At least 6 characters",
    autoComplete: mode === 'login' ? 'current-password' : 'new-password'
  }), mode !== 'login' && /*#__PURE__*/React.createElement(AuthField, {
    label: "Confirm password",
    required: true,
    type: "password",
    value: form.confirm,
    onChange: set('confirm'),
    placeholder: "Type it again",
    autoComplete: "new-password"
  }), /*#__PURE__*/React.createElement(Btn, {
    type: "submit",
    disabled: loading,
    className: "w-full py-3 text-[15px]"
  }, loading ? 'Please wait…' : mode === 'login' ? 'Log in' : mode === 'faculty' ? 'Create faculty account' : 'Create account')), mode !== 'faculty' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-3 my-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "h-px bg-white/10 flex-1"
  }), /*#__PURE__*/React.createElement("span", {
    className: "text-xs text-[--text-faint]"
  }, "or"), /*#__PURE__*/React.createElement("div", {
    className: "h-px bg-white/10 flex-1"
  })), /*#__PURE__*/React.createElement(GoogleSignInButton, {
    onSignedIn: onAuthed,
    onError: setError
  })), /*#__PURE__*/React.createElement("p", {
    className: "text-center text-sm text-[--text-dim] mt-8"
  }, mode === 'login' ? "New here? " : "Already have an account? ", /*#__PURE__*/React.createElement("button", {
    className: "text-indigo-300 font-semibold hover:underline",
    onClick: () => {
      setMode(mode === 'login' ? 'register' : 'login');
      setError('');
    }
  }, mode === 'login' ? 'Create a student account' : 'Log in')), mode !== 'faculty' && /*#__PURE__*/React.createElement("p", {
    className: "text-center text-[13px] text-[--text-faint] mt-3"
  }, "Faculty or placement officer? ", /*#__PURE__*/React.createElement("button", {
    className: "text-amber-300 font-semibold hover:underline",
    onClick: () => {
      setMode('faculty');
      setError('');
    }
  }, "Create a faculty account")))));
}

/* ============================ ONBOARDING ============================ */

// Defined at module scope (not inside OnboardingProfile) so its identity stays
// stable across renders — otherwise React remounts the <input> on every
// keystroke and the field loses focus after a single character.
function ProfileField({
  label,
  k,
  value,
  onChange,
  placeholder,
  required
}) {
  return /*#__PURE__*/React.createElement("label", {
    className: "block"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-xs font-medium text-[--text-dim] mb-1.5 block"
  }, label), /*#__PURE__*/React.createElement("input", {
    required: required,
    value: value,
    onChange: onChange,
    placeholder: placeholder,
    className: "w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:border-indigo-400/50"
  }));
}
function OnboardingProfile({
  onNext
}) {
  const [form, setForm] = useState({
    rollNumber: '',
    college: '',
    department: '',
    graduationYear: '',
    cgpa: '',
    preferredLocation: '',
    currentSkills: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f => ({
    ...f,
    [k]: e.target.value
  }));
  const submit = async e => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api('/profile', {
        method: 'PUT',
        body: {
          rollNumber: form.rollNumber,
          college: form.college,
          department: form.department,
          graduationYear: form.graduationYear,
          cgpa: form.cgpa,
          preferredLocation: form.preferredLocation,
          currentSkills: form.currentSkills.split(',').map(s => s.trim()).filter(Boolean)
        }
      });
      onNext();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "min-h-screen flex items-center justify-center px-6 page-enter"
  }, /*#__PURE__*/React.createElement(Card, {
    className: "w-full max-w-2xl p-8",
    hover: false
  }, /*#__PURE__*/React.createElement(PageHeader, {
    eyebrow: "Step 1 of 2",
    title: "Complete your profile",
    subtitle: "Saved to your real account \u2014 this drives your skill gap and job matches."
  }), /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  }), /*#__PURE__*/React.createElement("form", {
    onSubmit: submit,
    className: "grid grid-cols-2 gap-4"
  }, /*#__PURE__*/React.createElement(ProfileField, {
    label: "Roll Number",
    value: form.rollNumber,
    onChange: set('rollNumber'),
    placeholder: "21A91A0501"
  }), /*#__PURE__*/React.createElement(ProfileField, {
    label: "College",
    value: form.college,
    onChange: set('college'),
    placeholder: "XYZ Institute of Technology"
  }), /*#__PURE__*/React.createElement(ProfileField, {
    label: "Department / Branch",
    value: form.department,
    onChange: set('department'),
    placeholder: "Computer Science"
  }), /*#__PURE__*/React.createElement(ProfileField, {
    label: "Graduation Year",
    value: form.graduationYear,
    onChange: set('graduationYear'),
    placeholder: "2026"
  }), /*#__PURE__*/React.createElement(ProfileField, {
    label: "CGPA",
    value: form.cgpa,
    onChange: set('cgpa'),
    placeholder: "8.4"
  }), /*#__PURE__*/React.createElement(ProfileField, {
    label: "Preferred Location",
    value: form.preferredLocation,
    onChange: set('preferredLocation'),
    placeholder: "Hyderabad"
  }), /*#__PURE__*/React.createElement("div", {
    className: "col-span-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-xs font-medium text-[--text-dim] mb-1.5 block"
  }, "Current Skills (comma-separated)"), /*#__PURE__*/React.createElement("input", {
    value: form.currentSkills,
    onChange: set('currentSkills'),
    placeholder: "Python, SQL, Machine Learning",
    className: "w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:border-indigo-400/50"
  })), /*#__PURE__*/React.createElement("div", {
    className: "col-span-2"
  }, /*#__PURE__*/React.createElement(Btn, {
    type: "submit",
    disabled: loading,
    className: "w-full py-3 mt-2"
  }, loading ? 'Saving…' : 'Continue →')))));
}
function OnboardingCareer({
  onNext
}) {
  const [careers, setCareers] = useState([]);
  const [sel, setSel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/profile/careers').then(d => {
      setCareers(d.careers);
      setLoading(false);
    }).catch(e => {
      setError(e.message);
      setLoading(false);
    });
  }, []);
  const confirm = async () => {
    setSaving(true);
    setError('');
    try {
      await api('/profile/career', {
        method: 'PUT',
        body: {
          careerId: sel
        }
      });
      onNext();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "min-h-screen flex items-center justify-center px-6 page-enter"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-full max-w-3xl"
  }, /*#__PURE__*/React.createElement(PageHeader, {
    eyebrow: "Step 2 of 2",
    title: "Select your dream career",
    subtitle: "Your roadmap, resources, and job matches will be computed from this in real time."
  }), /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  }), loading ? /*#__PURE__*/React.createElement(Spinner, null) : /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 md:grid-cols-3 gap-4 mb-8"
  }, careers.map(c => /*#__PURE__*/React.createElement("button", {
    key: c.id,
    onClick: () => setSel(c.id),
    className: `glass glass-hover rounded-2xl p-5 text-left transition-all ${sel === c.id ? 'ring-2 ring-indigo-400/60 bg-white/[0.08]' : ''}`
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-2xl mb-2"
  }, c.icon), /*#__PURE__*/React.createElement("div", {
    className: "font-semibold text-white text-sm"
  }, c.title), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-[--text-dim] mt-1"
  }, c.desc)))), /*#__PURE__*/React.createElement(Btn, {
    disabled: !sel || saving,
    onClick: confirm,
    className: "w-full py-3"
  }, saving ? 'Saving…' : 'Continue to Resume Upload →')));
}

/* ============================ PROCTORED PLACEMENT ASSESSMENT ============================ */

// Real TensorFlow.js + BlazeFace face-presence detection, loaded lazily only
// once the student actually starts the assessment (tf.min.js alone is
// ~1.5MB) — same lazy vendor-script pattern as loadSqlJs() above. The model
// graph/weights are fetched live from TF-Hub the first time this runs, so it
// needs real internet access on the student's machine.
let faceModelPromise = null;
function loadFaceModel() {
  if (faceModelPromise) return faceModelPromise;
  const loadScript = src => new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error('Failed to load ' + src));
    document.body.appendChild(s);
  });
  faceModelPromise = (async () => {
    if (!window.tf) await loadScript('/vendor/tf.min.js');
    if (!window.blazeface) await loadScript('/vendor/blazeface.min.umd.js');
    return window.blazeface.load();
  })();
  return faceModelPromise;
}
const ASSESSMENT_LANGUAGES = ['Python', 'Java', 'C', 'C++', 'C#'];

// One language's real quiz-or-self-declare flow, same shape as
// SkillQuizModal but rendered inline inside the proctored assessment page
// rather than as a modal.
function AssessmentQuiz({
  language,
  onDone
}) {
  const [state, setState] = useState('loading'); // loading | quiz | self-declared | grading | result | error
  const [questions, setQuestions] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/assessment/' + encodeURIComponent(language) + '/quiz', {
      method: 'POST'
    }).then(d => {
      if (d.mode === 'self-declared') {
        setState('self-declared');
        return;
      }
      setQuestions(d.questions);
      setState('quiz');
    }).catch(e => {
      setError(e.message);
      setState('error');
    });
  }, [language]);
  const submitQuiz = async () => {
    setState('grading');
    setError('');
    try {
      const answersArr = questions.map((_, i) => answers[i] ?? -1);
      const d = await api('/assessment/' + encodeURIComponent(language) + '/quiz/submit', {
        method: 'POST',
        body: {
          answers: answersArr
        }
      });
      setResult(d);
      setState('result');
    } catch (e) {
      setError(e.message);
      setState('error');
    }
  };
  const submitSelfDeclare = async level => {
    setState('grading');
    setError('');
    try {
      const d = await api('/assessment/' + encodeURIComponent(language) + '/self-declare', {
        method: 'POST',
        body: {
          level
        }
      });
      setResult({
        level: d.level,
        source: 'self-declared'
      });
      setState('result');
    } catch (e) {
      setError(e.message);
      setState('error');
    }
  };
  return /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "p-6"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display font-semibold text-white mb-1"
  }, language), /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  }), state === 'loading' && /*#__PURE__*/React.createElement(Spinner, {
    label: 'Generating a real ' + language + ' quiz…'
  }), state === 'quiz' && questions && /*#__PURE__*/React.createElement("div", {
    className: "space-y-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-[--text-dim]"
  }, "Answer honestly \u2014 this sets your real starting knowledge level for ", language, "."), questions.map((q, i) => /*#__PURE__*/React.createElement("div", {
    key: i
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-white font-medium mb-2"
  }, i + 1, ". ", q.question), /*#__PURE__*/React.createElement("div", {
    className: "space-y-1.5"
  }, q.options.map((opt, oi) => /*#__PURE__*/React.createElement("label", {
    key: oi,
    className: `flex items-center gap-2 px-3 py-2 rounded-lg text-sm cursor-pointer ${answers[i] === oi ? 'bg-indigo-400/20 text-white' : 'bg-white/5 text-[--text-dim] hover:bg-white/10'}`
  }, /*#__PURE__*/React.createElement("input", {
    type: "radio",
    name: `aq${i}`,
    className: "accent-indigo-400",
    checked: answers[i] === oi,
    onChange: () => setAnswers(prev => ({
      ...prev,
      [i]: oi
    }))
  }), opt))))), /*#__PURE__*/React.createElement(Btn, {
    onClick: submitQuiz,
    disabled: Object.keys(answers).length < questions.length,
    className: "w-full"
  }, "Submit ", language, " Quiz")), state === 'self-declared' && /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-[--text-dim] bg-white/5 rounded-xl p-3"
  }, "AI is off right now, so there's no auto-generated quiz \u2014 honestly self-report your level in ", language, ":"), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, ['Beginner', 'Intermediate', 'Advanced'].map(l => /*#__PURE__*/React.createElement(Btn, {
    key: l,
    variant: "subtle",
    className: "flex-1",
    onClick: () => submitSelfDeclare(l)
  }, l)))), state === 'grading' && /*#__PURE__*/React.createElement(Spinner, null), state === 'result' && result && /*#__PURE__*/React.createElement("div", {
    className: "text-center py-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-3xl mb-2"
  }, "\u2705"), /*#__PURE__*/React.createElement("div", {
    className: "text-white font-semibold mb-1"
  }, result.level, typeof result.score === 'number' ? ` (${result.score}%)` : ' — self-declared'), /*#__PURE__*/React.createElement(Btn, {
    className: "mt-4",
    onClick: () => onDone(result)
  }, "Continue \u2192")));
}

// The mandatory, proctored onboarding gate: fullscreen + camera required,
// real per-language quizzes, and a hard invalidate-and-logout if the student
// leaves fullscreen, switches tabs/apps, or the camera can't see a face for
// too long. Browsers can only *detect* these things, not physically prevent
// them — that limitation is disclosed to the student up front.
function OnboardingAssessment({
  onNext,
  onInvalidated
}) {
  const [phase, setPhase] = useState('intro'); // intro | starting | face-check | quiz | between | done
  const [selected, setSelected] = useState([]);
  const [error, setError] = useState('');
  const [queue, setQueue] = useState([]);
  const [current, setCurrent] = useState(null);
  const [faceOk, setFaceOk] = useState(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const modelRef = useRef(null);
  const noFaceStreakRef = useRef(0);
  const invalidatedRef = useRef(false); // guards against double-fire from multiple listeners

  const toggleLang = l => setSelected(prev => prev.includes(l) ? prev.filter(x => x !== l) : [...prev, l]);
  const cleanupMedia = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  };
  const invalidate = async reason => {
    if (invalidatedRef.current) return;
    invalidatedRef.current = true;
    cleanupMedia();
    try {
      await api('/assessment/invalidate', {
        method: 'POST'
      });
    } catch (e) {/* best effort */}
    setToken(null);
    onInvalidated(reason);
  };

  // Violation detection — only armed once the proctored window is actually
  // live (fullscreen + camera granted), never during the intro screen.
  useEffect(() => {
    const active = phase === 'face-check' || phase === 'quiz' || phase === 'between';
    if (!active) return;
    const onVisibility = () => {
      if (document.hidden) invalidate("You switched tabs or minimized the window during the proctored assessment, so this attempt was discarded and you've been signed out. Log back in to try again.");
    };
    const onBlur = () => {
      invalidate("The assessment window lost focus during the test, so this attempt was discarded and you've been signed out. Log back in to try again.");
    };
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) invalidate("You exited fullscreen during the proctored assessment, so this attempt was discarded and you've been signed out. Log back in to try again.");
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, [phase]);

  // Real BlazeFace inference against the live camera frame, roughly every
  // 1.5s, once the model + camera are both ready.
  useEffect(() => {
    const active = phase === 'face-check' || phase === 'quiz' || phase === 'between';
    if (!active || !modelRef.current || !videoRef.current) return;
    let stopped = false;
    const tick = async () => {
      if (stopped) return;
      try {
        const preds = await modelRef.current.estimateFaces(videoRef.current, false);
        const hasFace = preds && preds.length > 0;
        setFaceOk(hasFace);
        noFaceStreakRef.current = hasFace ? 0 : noFaceStreakRef.current + 1;
        if (noFaceStreakRef.current >= 6) {
          // ~9s of no face visible
          invalidate("No face was visible to the camera for too long during the proctored assessment, so this attempt was discarded and you've been signed out. Log back in to try again, and make sure your face stays in view.");
          return;
        }
      } catch (e) {/* transient inference hiccup — ignore this tick */}
      if (!stopped) setTimeout(tick, 1500);
    };
    tick();
    return () => {
      stopped = true;
    };
  }, [phase]);
  useEffect(() => {
    if (phase === 'quiz' && !current && queue.length > 0) setCurrent(queue[0]);
  }, [phase, queue, current]);
  const start = async () => {
    if (selected.length === 0) {
      setError('Pick at least one language to be assessed on.');
      return;
    }
    setError('');
    setPhase('starting');
    try {
      await document.documentElement.requestFullscreen();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      modelRef.current = await loadFaceModel();
      setQueue(selected);
      setPhase('face-check');
      setTimeout(() => setPhase('quiz'), 1500);
    } catch (e) {
      cleanupMedia();
      setError('Could not start the proctored assessment: ' + e.message + '. Camera access and fullscreen are both required to continue.');
      setPhase('intro');
    }
  };
  const onLanguageDone = () => {
    const rest = queue.slice(1);
    setQueue(rest);
    setCurrent(null);
    if (rest.length === 0) finish();else setPhase('quiz');
  };
  const finish = async () => {
    setPhase('between');
    try {
      await api('/assessment/complete', {
        method: 'POST'
      });
    } catch (e) {/* status endpoint will just show incomplete */}
    cleanupMedia();
    setPhase('done');
    setTimeout(onNext, 1000);
  };

  // The <video> element stays mounted at this exact same tree position for
  // every phase (just hidden/shown + repositioned via CSS) so the camera
  // stream stays attached across phase transitions — if it were in a
  // different JSX position per phase, React would remount a fresh <video>
  // node each time and drop the live stream.
  const live = phase === 'face-check' || phase === 'quiz' || phase === 'between';
  return /*#__PURE__*/React.createElement("div", {
    className: "min-h-screen page-enter"
  }, /*#__PURE__*/React.createElement("video", {
    ref: videoRef,
    muted: true,
    playsInline: true,
    className: live ? 'fixed top-4 right-4 w-14 h-10 rounded-md object-cover bg-black z-50 border border-white/20' : 'hidden'
  }), phase === 'intro' && /*#__PURE__*/React.createElement("div", {
    className: "min-h-screen flex items-center justify-center px-6"
  }, /*#__PURE__*/React.createElement(Card, {
    className: "w-full max-w-2xl p-8",
    hover: false
  }, /*#__PURE__*/React.createElement(PageHeader, {
    eyebrow: "Before you begin",
    title: "Proctored language placement test",
    subtitle: "A short, real quiz to find out which languages you actually know and how well \u2014 this happens once, before you can use the rest of the app."
  }), /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  }), /*#__PURE__*/React.createElement("div", {
    className: "bg-white/5 rounded-xl p-4 text-sm text-[--text-dim] mb-5 space-y-2"
  }, /*#__PURE__*/React.createElement("div", null, "This test runs in fullscreen with your camera on for a basic face-presence check. If you exit fullscreen, switch tabs or apps, or the camera can't see a face for too long, the attempt is discarded and you'll be signed out \u2014 no result is recorded."), /*#__PURE__*/React.createElement("div", {
    className: "text-xs"
  }, "Note: your browser can only detect these things, not physically stop them \u2014 please don't leave this tab once you start.")), /*#__PURE__*/React.createElement("div", {
    className: "mb-6"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-xs font-medium text-[--text-dim] mb-2 block"
  }, "Which languages do you want to be assessed on?"), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2"
  }, ASSESSMENT_LANGUAGES.map(l => /*#__PURE__*/React.createElement("button", {
    key: l,
    onClick: () => toggleLang(l),
    className: `px-4 py-2 rounded-xl text-sm font-medium border transition-all ${selected.includes(l) ? 'grad-bg text-white border-transparent' : 'bg-white/5 text-[--text-dim] border-white/10 hover:bg-white/10'}`
  }, l)))), /*#__PURE__*/React.createElement(Btn, {
    onClick: start,
    className: "w-full py-3"
  }, "Enable Camera & Start Fullscreen Test \u2192"))), phase === 'starting' && /*#__PURE__*/React.createElement("div", {
    className: "min-h-screen flex items-center justify-center"
  }, /*#__PURE__*/React.createElement(Spinner, {
    label: "Requesting camera and fullscreen access\u2026"
  })), phase === 'done' && /*#__PURE__*/React.createElement("div", {
    className: "min-h-screen flex items-center justify-center"
  }, /*#__PURE__*/React.createElement(Spinner, {
    label: "Assessment complete \u2014 loading your dashboard\u2026"
  })), live && /*#__PURE__*/React.createElement("div", {
    className: "px-6 py-10"
  }, /*#__PURE__*/React.createElement("div", {
    className: "max-w-2xl mx-auto"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-6 glass rounded-xl px-4 py-2.5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 text-xs font-semibold text-rose-300"
  }, /*#__PURE__*/React.createElement("span", {
    className: "w-1.5 h-1.5 rounded-full bg-rose-400 pulse-dot"
  }), " PROCTORED \u2014 stay in fullscreen, keep this tab active"), /*#__PURE__*/React.createElement("span", {
    className: `text-xs font-medium ${faceOk === false ? 'text-amber-300' : 'text-emerald-300'}`
  }, faceOk === false ? 'No face detected' : 'Face detected')), phase === 'face-check' && /*#__PURE__*/React.createElement(Spinner, {
    label: "Checking your camera\u2026"
  }), (phase === 'quiz' || phase === 'between') && current && /*#__PURE__*/React.createElement(AssessmentQuiz, {
    key: current,
    language: current,
    onDone: onLanguageDone
  }), phase === 'between' && !current && /*#__PURE__*/React.createElement(Spinner, {
    label: "Saving your results\u2026"
  }))));
}

/* ============================ APP SHELL ============================ */

// Crisp stroke-based SVG icons (Lucide-style path data, MIT-licensed icon
// set) rendered inline — no icon font or extra network request, and much
// crisper at any size than emoji, which render inconsistently across OSes.
const ICON_PATHS = {
  'check': /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
    d: "M20 6 9 17l-5-5"
  })),
  'shield-check': /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
    d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
  }), /*#__PURE__*/React.createElement("path", {
    d: "m9 12 2 2 4-4"
  })),
  'award': /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "8",
    r: "6"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"
  })),
  'zap': /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
    d: "M13 2 3 14h9l-1 8 10-12h-9l1-8z"
  })),
  'alert': /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "10"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M12 8v4M12 16h.01"
  })),
  'command': /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
    d: "M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3z"
  })),
  'arrow-right': /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
    d: "M5 12h14M12 5l7 7-7 7"
  })),
  'menu': /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
    d: "M4 6h16M4 12h16M4 18h16"
  })),
  'corner-down-left': /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
    d: "M9 10 4 15l5 5"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M20 4v7a4 4 0 0 1-4 4H4"
  })),
  'flame': /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
    d: "M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"
  })),
  'calendar': /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("rect", {
    x: "3",
    y: "4",
    width: "18",
    height: "18",
    rx: "2"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M16 2v4M8 2v4M3 10h18"
  })),
  home: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
    d: "M3 9.5 12 3l9 6.5"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"
  })),
  'file-text': /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
    d: "M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2Z"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M14 2v6h6"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M16 13H8"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M16 17H8"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M10 9H8"
  })),
  target: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "9"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "5"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "1.5"
  })),
  map: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
    d: "M3 6.5 9 4l6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5Z"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M9 4v13.5"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M15 6.5V20"
  })),
  'book-open': /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
    d: "M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2Z"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7Z"
  })),
  wrench: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
    d: "m14.7 6.3 3 3L21.4 6a5 5 0 0 1-6.6 6.6l-7.3 7.3a2 2 0 1 1-2.8-2.8l7.3-7.3A5 5 0 0 1 18 2.6l-3.3 3.7Z"
  })),
  terminal: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("polyline", {
    points: "4,17 10,11 4,5"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "12",
    y1: "19",
    x2: "20",
    y2: "19"
  })),
  edit: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
    d: "M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4Z"
  })),
  mic: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("rect", {
    x: "9",
    y: "2",
    width: "6",
    height: "12",
    rx: "3"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M5 10v1a7 7 0 0 0 14 0v-1"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "12",
    y1: "19",
    x2: "12",
    y2: "22"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "8",
    y1: "22",
    x2: "16",
    y2: "22"
  })),
  'help-circle': /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "9"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M9.2 9a3 3 0 0 1 5.6 1.5c0 2-2.8 2.5-2.8 4.5"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "12",
    y1: "17.5",
    x2: "12",
    y2: "17.6"
  })),
  building: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("rect", {
    x: "4",
    y: "3",
    width: "10",
    height: "18",
    rx: "1"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M14 8h6v13h-6"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "7",
    y1: "7",
    x2: "7",
    y2: "7"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "11",
    y1: "7",
    x2: "11",
    y2: "7"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "7",
    y1: "11",
    x2: "7",
    y2: "11"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "11",
    y1: "11",
    x2: "11",
    y2: "11"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "7",
    y1: "15",
    x2: "7",
    y2: "15"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "11",
    y1: "15",
    x2: "11",
    y2: "15"
  })),
  briefcase: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("rect", {
    x: "2",
    y: "7",
    width: "20",
    height: "13",
    rx: "2"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M16 20V6a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v14"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "2",
    y1: "12",
    x2: "22",
    y2: "12"
  })),
  bookmark: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
    d: "M18 21 12 16l-6 5V4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5Z"
  })),
  sparkles: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
    d: "m12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6Z"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M5 3v3.5"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M3.3 4.8h3.4"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M18.5 16v3.5"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M16.8 17.8h3.4"
  })),
  'trending-up': /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("polyline", {
    points: "3,17 10,10 14,14 21,6"
  }), /*#__PURE__*/React.createElement("polyline", {
    points: "15,6 21,6 21,12"
  })),
  mail: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("rect", {
    x: "2",
    y: "4",
    width: "20",
    height: "16",
    rx: "2"
  }), /*#__PURE__*/React.createElement("path", {
    d: "m22 6-10 7L2 6"
  })),
  send: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("line", {
    x1: "21",
    y1: "3",
    x2: "10.5",
    y2: "13.5"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M21 3 14.5 21l-3.5-7.5L3 10Z"
  })),
  users: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("circle", {
    cx: "9",
    cy: "8",
    r: "3.5"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M3 20v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M16 4.3a3.5 3.5 0 0 1 0 6.9"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M20 20v-1a5 5 0 0 0-3.2-4.7"
  })),
  link: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
    d: "M9.5 15.5 15.5 9.5"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M8 17H6.5a4.5 4.5 0 0 1 0-9H8"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M16 7h1.5a4.5 4.5 0 0 1 0 9H16"
  })),
  'log-out': /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
    d: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"
  }), /*#__PURE__*/React.createElement("polyline", {
    points: "16,17 21,12 16,7"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "21",
    y1: "12",
    x2: "9",
    y2: "12"
  })),
  'chevron-left': /*#__PURE__*/React.createElement("polyline", {
    points: "15,18 9,12 15,6"
  }),
  'chevron-right': /*#__PURE__*/React.createElement("polyline", {
    points: "9,18 15,12 9,6"
  }),
  search: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("circle", {
    cx: "11",
    cy: "11",
    r: "7"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "21",
    y1: "21",
    x2: "16.65",
    y2: "16.65"
  })),
  bell: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
    d: "M18 8a6 6 0 0 0-12 0c0 6.5-2.5 8.5-2.5 8.5h17S18 14.5 18 8Z"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M13.7 20.5a2 2 0 0 1-3.4 0"
  })),
  x: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("line", {
    x1: "18",
    y1: "6",
    x2: "6",
    y2: "18"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "6",
    y1: "6",
    x2: "18",
    y2: "18"
  })),
  phone: /*#__PURE__*/React.createElement("path", {
    d: "M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z"
  }),
  pin: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
    d: "M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0Z"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "10",
    r: "3"
  }))
};
function Icon({
  name,
  className = 'w-[18px] h-[18px]'
}) {
  const paths = ICON_PATHS[name];
  if (!paths) return null;
  return /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.8",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className: className
  }, paths);
}
const NAV = [{
  id: 'dashboard',
  label: 'Dashboard',
  icon: 'home',
  group: 'Overview'
}, {
  id: 'resume',
  label: 'Resume Analysis',
  icon: 'file-text',
  group: 'Career Readiness'
}, {
  id: 'skillgap',
  label: 'Skill Gap',
  icon: 'target',
  group: 'Career Readiness'
}, {
  id: 'roadmap',
  label: 'Roadmap',
  icon: 'map',
  group: 'Career Readiness'
}, {
  id: 'resources',
  label: 'Study Resources',
  icon: 'book-open',
  group: 'Career Readiness'
}, {
  id: 'projects',
  label: 'Projects',
  icon: 'wrench',
  group: 'Career Readiness'
}, {
  id: 'coding',
  label: 'Coding Practice',
  icon: 'terminal',
  group: 'Career Readiness'
}, {
  id: 'interview',
  label: 'Mock Interview',
  icon: 'mic',
  group: 'Interview Prep'
}, {
  id: 'prep',
  label: 'Interview Prep',
  icon: 'help-circle',
  group: 'Interview Prep'
}, {
  id: 'companies',
  label: 'Company Prep',
  icon: 'building',
  group: 'Interview Prep'
}, {
  id: 'jobs',
  label: 'Job Recommendations',
  icon: 'briefcase',
  group: 'Job Search'
}, {
  id: 'tracker',
  label: 'Job Tracker',
  icon: 'bookmark',
  group: 'Job Search'
}, {
  id: 'mentor',
  label: 'AI Career Mentor',
  icon: 'sparkles',
  group: 'AI Tools & Documents'
}, {
  id: 'career-outlook',
  label: 'Career & Salary',
  icon: 'trending-up',
  group: 'AI Tools & Documents'
}, {
  id: 'builder',
  label: 'Resume Builder',
  icon: 'edit',
  group: 'AI Tools & Documents'
}, {
  id: 'coverletter',
  label: 'Cover Letter',
  icon: 'mail',
  group: 'AI Tools & Documents'
}, {
  id: 'emailgen',
  label: 'Email Generator',
  icon: 'send',
  group: 'AI Tools & Documents'
}, {
  id: 'networking',
  label: 'Networking',
  icon: 'users',
  group: 'AI Tools & Documents'
}, {
  id: 'profileanalysis',
  label: 'Profile Analysis',
  icon: 'link',
  group: 'AI Tools & Documents'
}];
const NAV_GROUPS = ['Overview', 'Career Readiness', 'Interview Prep', 'Job Search', 'AI Tools & Documents'];

// Readiness at a glance in the sidebar, refreshed whenever the page changes
// (finishing a quiz or interview on one page updates it on the next).
function SidebarReadiness({
  page,
  collapsed,
  onOpen
}) {
  const [d, setD] = useState(null);
  useEffect(() => {
    let on = true;
    api('/dashboard').then(r => {
      if (on) setD(r);
    }).catch(() => {});
    return () => {
      on = false;
    };
  }, [page]);
  if (!d || !d.stats) return null;
  const v = d.stats.overall || 0;
  if (collapsed) return /*#__PURE__*/React.createElement("button", {
    onClick: onOpen,
    title: `Placement readiness ${v}%`,
    className: "hidden lg:flex mx-auto mb-3 w-11 h-11 rounded-full items-center justify-center font-display font-bold text-[13px] text-white side-ring",
    style: {
      '--v': v
    }
  }, v);
  return /*#__PURE__*/React.createElement("button", {
    onClick: onOpen,
    className: "mx-3 mb-3 p-3 rounded-[14px] border border-white/[0.07] bg-white/[0.025] hover:border-emerald-400/30 hover:bg-emerald-400/[0.05] transition-colors flex items-center gap-3 text-left"
  }, /*#__PURE__*/React.createElement("span", {
    className: "w-11 h-11 rounded-full flex items-center justify-center font-display font-bold text-[13px] text-white shrink-0 side-ring",
    style: {
      '--v': v
    }
  }, v), /*#__PURE__*/React.createElement("span", {
    className: "min-w-0"
  }, /*#__PURE__*/React.createElement("span", {
    className: "block text-[13px] font-semibold text-white"
  }, "Placement readiness"), /*#__PURE__*/React.createElement("span", {
    className: "block text-[12px] text-[--text-faint] truncate"
  }, d.career && d.career.title)));
}
function Sidebar({
  page,
  setPage,
  collapsed,
  setCollapsed,
  onLogout,
  mobileOpen,
  setMobileOpen
}) {
  return /*#__PURE__*/React.createElement(React.Fragment, null, mobileOpen && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-30 bg-black/60 lg:hidden",
    onClick: () => setMobileOpen(false)
  }), /*#__PURE__*/React.createElement("aside", {
    className: `h-screen fixed lg:sticky top-0 z-40 bg-[#0A1126]/95 lg:bg-[#0A1126]/[0.97] border-r border-white/[0.06] flex flex-col transition-all duration-300 ${collapsed ? 'lg:w-[76px]' : 'lg:w-[248px]'} w-[260px] shrink-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`
  }, /*#__PURE__*/React.createElement("div", {
    className: `flex items-center h-16 ${collapsed ? 'lg:justify-center px-5 lg:px-0' : 'px-5'}`
  }, collapsed ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", {
    className: "hidden lg:block"
  }, /*#__PURE__*/React.createElement(LogoMark, {
    size: 34
  })), /*#__PURE__*/React.createElement("span", {
    className: "lg:hidden"
  }, /*#__PURE__*/React.createElement(Wordmark, {
    size: 34
  }))) : /*#__PURE__*/React.createElement(Wordmark, {
    size: 34
  })), /*#__PURE__*/React.createElement("nav", {
    className: "flex-1 overflow-y-auto scrollbar-thin px-3 pt-2 pb-3 space-y-5",
    "aria-label": "Main"
  }, NAV_GROUPS.map(group => /*#__PURE__*/React.createElement("div", {
    key: group
  }, !collapsed && /*#__PURE__*/React.createElement("div", {
    className: "px-3 mb-1.5 text-[12px] font-semibold text-[--text-faint]"
  }, group), collapsed && /*#__PURE__*/React.createElement("div", {
    className: "hidden lg:block mx-3 mb-2 hairline"
  }), /*#__PURE__*/React.createElement("div", {
    className: "space-y-0.5"
  }, NAV.filter(item => item.group === group).map(item => {
    const active = page === item.id;
    return /*#__PURE__*/React.createElement("button", {
      key: item.id,
      onClick: () => {
        setPage(item.id);
        setMobileOpen(false);
      },
      title: collapsed ? item.label : undefined,
      "aria-current": active ? 'page' : undefined,
      className: `group relative w-full flex items-center gap-3 px-3 py-2 rounded-[10px] text-[14px] font-medium transition-colors duration-150 ${collapsed ? 'lg:justify-center' : ''} ${active ? 'bg-emerald-400/[0.09] text-white nav-active-bar' : 'text-[--text-dim] hover:bg-white/[0.04] hover:text-white'}`
    }, /*#__PURE__*/React.createElement(Icon, {
      name: item.icon,
      className: `w-[18px] h-[18px] shrink-0 ${active ? 'text-emerald-300' : ''}`
    }), !collapsed && /*#__PURE__*/React.createElement("span", {
      className: "truncate"
    }, item.label), collapsed && /*#__PURE__*/React.createElement("span", {
      className: "truncate lg:hidden"
    }, item.label));
  }))))), /*#__PURE__*/React.createElement(SidebarReadiness, {
    page: page,
    collapsed: collapsed,
    onOpen: () => {
      setPage('dashboard');
      setMobileOpen(false);
    }
  }), /*#__PURE__*/React.createElement("div", {
    className: "p-3 border-t border-white/[0.06] space-y-0.5"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onLogout,
    className: `w-full flex items-center gap-3 px-3 py-2 rounded-[10px] text-[14px] text-[--text-dim] hover:text-rose-300 hover:bg-rose-500/10 transition-colors ${collapsed ? 'lg:justify-center' : ''}`
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "log-out",
    className: "w-[18px] h-[18px] shrink-0"
  }), !collapsed && /*#__PURE__*/React.createElement("span", null, "Log out")), /*#__PURE__*/React.createElement("button", {
    onClick: () => setCollapsed(!collapsed),
    className: `hidden lg:flex w-full items-center gap-3 px-3 py-2 rounded-[10px] text-[14px] text-[--text-faint] hover:bg-white/[0.04] hover:text-white transition-colors ${collapsed ? 'justify-center' : ''}`
  }, /*#__PURE__*/React.createElement(Icon, {
    name: collapsed ? 'chevron-right' : 'chevron-left',
    className: "w-[18px] h-[18px] shrink-0"
  }), !collapsed && /*#__PURE__*/React.createElement("span", null, "Collapse")))));
}

// Ctrl/Cmd+K palette: jump to any of the 19 tools, or search the real
// skills, companies and jobs data (same /api/search as before), all from the
// keyboard.
function CommandPalette({
  open,
  onClose,
  onNavigate,
  onSearchSelect
}) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const timer = useRef(null);
  useEffect(() => {
    if (open) {
      setQ('');
      setResults(null);
      setActive(0);
      setTimeout(() => inputRef.current && inputRef.current.focus(), 10);
    }
  }, [open]);
  useEffect(() => {
    clearTimeout(timer.current);
    if (!q.trim()) {
      setResults(null);
      setSearching(false);
      return;
    }
    setSearching(true);
    timer.current = setTimeout(() => {
      api('/search?q=' + encodeURIComponent(q.trim())).then(d => {
        setResults(d);
        setSearching(false);
      }).catch(() => {
        setResults({
          skills: [],
          companies: [],
          jobs: []
        });
        setSearching(false);
      });
    }, 200);
    return () => clearTimeout(timer.current);
  }, [q]);
  const term = q.trim().toLowerCase();
  const pages = NAV.filter(n => !term || n.label.toLowerCase().includes(term) || n.group.toLowerCase().includes(term));
  const items = [...pages.map(n => ({
    kind: 'page',
    key: 'p-' + n.id,
    icon: n.icon,
    title: n.label,
    sub: n.group,
    run: () => onNavigate(n.id)
  })), ...(results && results.skills || []).map(r => ({
    kind: 'skill',
    key: 's-' + r.name,
    icon: 'book-open',
    title: r.name,
    sub: 'Skill · open study resources',
    run: () => onSearchSelect(r)
  })), ...(results && results.companies || []).map(r => ({
    kind: 'company',
    key: 'c-' + r.name,
    icon: 'building',
    title: r.name,
    sub: r.salary ? 'Company · ' + r.salary : 'Company',
    run: () => onSearchSelect(r)
  })), ...(results && results.jobs || []).map(r => ({
    kind: 'job',
    key: 'j-' + r.id,
    icon: 'briefcase',
    title: r.role,
    sub: `${r.company} · ${r.location}`,
    run: () => onSearchSelect(r)
  }))];
  useEffect(() => {
    if (active >= items.length) setActive(0);
  }, [items.length]);
  if (!open) return null;
  const choose = it => {
    if (!it) return;
    it.run();
    onClose();
  };
  const onKey = e => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive(a => Math.min(items.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(a => Math.max(0, a - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(items[active]);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };
  let lastKind = null;
  const kindLabel = {
    page: 'Go to',
    skill: 'Skills',
    company: 'Companies',
    job: 'Jobs'
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-[60] bg-[#030712]/70 backdrop-blur-sm flex items-start justify-center pt-[12vh] px-4",
    onMouseDown: onClose
  }, /*#__PURE__*/React.createElement("div", {
    className: "modal-panel w-full max-w-[620px] rounded-[18px] overflow-hidden",
    onMouseDown: e => e.stopPropagation(),
    role: "dialog",
    "aria-label": "Command palette"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-3 px-4 border-b border-white/[0.08]"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "search",
    className: "w-[18px] h-[18px] text-[--text-faint]"
  }), /*#__PURE__*/React.createElement("input", {
    ref: inputRef,
    autoFocus: true,
    value: q,
    onChange: e => {
      setQ(e.target.value);
      setActive(0);
    },
    onKeyDown: onKey,
    placeholder: "Jump to a tool, or search skills, companies, jobs",
    className: "flex-1 bg-transparent py-4 text-[15px] text-white !shadow-none !border-0"
  }), searching && /*#__PURE__*/React.createElement("div", {
    className: "loader-ring w-4 h-4"
  }), /*#__PURE__*/React.createElement("span", {
    className: "kbd"
  }, "Esc")), /*#__PURE__*/React.createElement("div", {
    className: "max-h-[52vh] overflow-y-auto scrollbar-thin p-2"
  }, items.length === 0 && !searching && /*#__PURE__*/React.createElement("div", {
    className: "px-3 py-10 text-center text-sm text-[--text-faint]"
  }, "Nothing matches \"", q, "\". Try a skill like Python, or a company name."), items.map((it, i) => {
    const header = it.kind !== lastKind ? kindLabel[it.kind] : null;
    lastKind = it.kind;
    return /*#__PURE__*/React.createElement("div", {
      key: it.key
    }, header && /*#__PURE__*/React.createElement("div", {
      className: "px-3 pt-3 pb-1.5 text-[12px] font-semibold text-[--text-faint]"
    }, header), /*#__PURE__*/React.createElement("button", {
      onMouseEnter: () => setActive(i),
      onClick: () => choose(it),
      "data-active": i === active,
      className: "search-result-btn w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left"
    }, /*#__PURE__*/React.createElement("span", {
      className: "search-icon-chip"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: it.icon,
      className: "w-4 h-4"
    })), /*#__PURE__*/React.createElement("span", {
      className: "flex-1 min-w-0"
    }, /*#__PURE__*/React.createElement("span", {
      className: "block text-[14px] text-white truncate"
    }, it.title), /*#__PURE__*/React.createElement("span", {
      className: "block text-[12px] text-[--text-faint] truncate"
    }, it.sub)), i === active && /*#__PURE__*/React.createElement(Icon, {
      name: "corner-down-left",
      className: "w-4 h-4 text-[--text-faint]"
    })));
  })), /*#__PURE__*/React.createElement("div", {
    className: "px-4 py-2.5 border-t border-white/[0.08] flex items-center gap-4 text-[12px] text-[--text-faint]"
  }, /*#__PURE__*/React.createElement("span", {
    className: "flex items-center gap-1.5"
  }, /*#__PURE__*/React.createElement("span", {
    className: "kbd"
  }, "\u2191"), /*#__PURE__*/React.createElement("span", {
    className: "kbd"
  }, "\u2193"), " move"), /*#__PURE__*/React.createElement("span", {
    className: "flex items-center gap-1.5"
  }, /*#__PURE__*/React.createElement("span", {
    className: "kbd"
  }, "Enter"), " open"), /*#__PURE__*/React.createElement("span", {
    className: "ml-auto"
  }, items.length, " results"))));
}

// Turns a stored notification line into something easy to scan: a type
// (icon, colour, where clicking takes you), a short headline and the detail.
const NOTIF_TYPES = [{
  test: /^nudge-/,
  kind: 'Roadmap',
  icon: 'map',
  tone: 'mint',
  page: 'roadmap',
  byId: true
}, {
  test: /ended after .*proctoring/i,
  kind: 'Company test',
  icon: 'alert',
  tone: 'danger',
  page: 'companies'
}, {
  test: /paper \d/i,
  kind: 'Company test',
  icon: 'building',
  tone: 'mint',
  page: 'companies'
}, {
  test: /resume/i,
  kind: 'Resume',
  icon: 'file-text',
  tone: 'mint',
  page: 'resume'
}, {
  test: /mock interview/i,
  kind: 'Mock interview',
  icon: 'mic',
  tone: 'mint',
  page: 'interview'
}, {
  test: /interview scheduled/i,
  kind: 'Job tracker',
  icon: 'calendar',
  tone: 'saffron',
  page: 'tracker'
}, {
  test: /^applied to/i,
  kind: 'Job tracker',
  icon: 'briefcase',
  tone: 'neutral',
  page: 'tracker'
}, {
  test: /reviewed/i,
  kind: 'Project',
  icon: 'wrench',
  tone: 'mint',
  page: 'projects'
}, {
  test: /verified skills|added to your/i,
  kind: 'Skill verified',
  icon: 'award',
  tone: 'mint',
  page: 'skillgap'
}, {
  test: /joined .*placement cell/i,
  kind: 'College',
  icon: 'users',
  tone: 'saffron',
  page: 'dashboard'
}];
function describeNotif(n) {
  const raw = String(n.title || '').replace(/^[^A-Za-z0-9"(]+/u, '').trim();
  const t = NOTIF_TYPES.find(x => x.byId ? x.test.test(String(n.id)) : x.test.test(raw)) || {
    kind: 'Update',
    icon: 'bell',
    tone: 'neutral',
    page: null
  };
  const parts = raw.split(/(?<=[.!?])\s+|\s+—\s+/);
  const head = parts[0].replace(/[.!]$/, '');
  let body = parts.slice(1).join(' ');
  body = body.charAt(0).toUpperCase() + body.slice(1);
  return {
    ...t,
    head,
    body
  };
}
function notifAgo(iso) {
  const ms = Date.parse(String(iso).includes('T') ? iso : String(iso).replace(' ', 'T') + 'Z');
  if (!ms) return '';
  const m = Math.floor((Date.now() - ms) / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'Yesterday' : d < 7 ? `${d} days ago` : new Date(ms).toLocaleDateString();
}
const NOTIF_TONE = {
  mint: 'bg-emerald-400/[0.12] text-emerald-300 border-emerald-400/30',
  saffron: 'bg-amber-400/[0.12] text-amber-300 border-amber-400/30',
  danger: 'bg-rose-400/[0.12] text-rose-300 border-rose-400/30',
  neutral: 'bg-white/[0.06] text-[--text-dim] border-white/10'
};
function Topbar({
  user,
  career,
  page,
  onOpenPalette,
  onMenu,
  onNavigate
}) {
  const [notifs, setNotifs] = useState([]);
  const [show, setShow] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifBoxRef = useRef(null);
  const [toast, setToast] = useState(null);
  const seenIds = useRef(null);
  const refreshNotifs = () => api('/notifications').then(d => {
    const list = d.notifications || [];
    const ids = new Set(list.filter(n => typeof n.id === 'number').map(n => n.id));
    if (seenIds.current) {
      const fresh = list.find(n => typeof n.id === 'number' && !n.read && !seenIds.current.has(n.id));
      if (fresh) {
        setToast(fresh);
        clearTimeout(window.__notifToast);
        window.__notifToast = setTimeout(() => setToast(null), 6000);
      }
    }
    seenIds.current = ids;
    setNotifs(list);
  }).catch(() => {});
  const markAllRead = () => {
    setNotifs(prev => prev.map(x => ({
      ...x,
      read: true
    })));
    api('/notifications/read-all', {
      method: 'POST'
    }).catch(() => {});
  };
  useEffect(() => {
    refreshNotifs();
    const t = setInterval(refreshNotifs, 45000);
    window.addEventListener('skillgap:notify', refreshNotifs);
    return () => {
      clearInterval(t);
      window.removeEventListener('skillgap:notify', refreshNotifs);
    };
  }, []);
  const unreadCount = notifs.filter(n => !n.read).length;
  const markNotifRead = n => {
    if (!n.read && typeof n.id === 'number') {
      setNotifs(prev => prev.map(x => x === n ? {
        ...x,
        read: true
      } : x));
      api('/notifications/' + n.id + '/read', {
        method: 'POST'
      }).catch(() => {});
    }
    setShow(false);
    const info = describeNotif(n);
    if (info.page && onNavigate) onNavigate(info.page);
  };
  const deleteNotif = (e, n) => {
    e.stopPropagation();
    setNotifs(prev => prev.filter(x => x !== n));
    api('/notifications/' + n.id, {
      method: 'DELETE'
    }).catch(() => {});
  };
  useEffect(() => {
    const onDocClick = e => {
      if (notifBoxRef.current && !notifBoxRef.current.contains(e.target)) setShow(false);
    };
    const onKeyDown = e => {
      if (e.key === 'Escape') setShow(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);
  const current = NAV.find(n => n.id === page);
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || '');
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "sticky top-0 z-20 bg-[#070D1C]/95 border-b border-white/[0.06] px-4 md:px-8 h-16 flex items-center gap-4"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onMenu,
    className: "lg:hidden w-9 h-9 rounded-xl bg-white/[0.05] flex items-center justify-center text-[--text-dim]",
    title: "Open menu"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "menu",
    className: "w-5 h-5"
  })), /*#__PURE__*/React.createElement("div", {
    className: "hidden md:block text-[14px] text-[--text-faint] min-w-0 truncate"
  }, current && /*#__PURE__*/React.createElement(React.Fragment, null, current.group, " ", /*#__PURE__*/React.createElement("span", {
    className: "mx-1.5 text-white/20"
  }, "/"), /*#__PURE__*/React.createElement("span", {
    className: "text-white font-semibold"
  }, current.label))), /*#__PURE__*/React.createElement("button", {
    onClick: onOpenPalette,
    className: "ml-auto md:ml-6 flex-1 max-w-[420px] flex items-center gap-2.5 bg-white/[0.04] hover:bg-white/[0.07] border border-white/10 rounded-xl pl-3 pr-2 py-2 text-[14px] text-[--text-faint] transition-colors"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "search",
    className: "w-4 h-4"
  }), /*#__PURE__*/React.createElement("span", {
    className: "truncate"
  }, "Search or jump to\u2026"), /*#__PURE__*/React.createElement("span", {
    className: "ml-auto flex gap-1"
  }, /*#__PURE__*/React.createElement("span", {
    className: "kbd"
  }, isMac ? '⌘' : 'Ctrl'), /*#__PURE__*/React.createElement("span", {
    className: "kbd"
  }, "K"))), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-3 md:ml-auto"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative",
    ref: notifBoxRef
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setShow(v => !v);
      refreshNotifs();
    },
    title: "Notifications",
    className: "relative w-9 h-9 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] flex items-center justify-center text-[--text-dim] hover:text-white transition-colors"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "bell",
    className: "w-[18px] h-[18px]"
  }), unreadCount > 0 && /*#__PURE__*/React.createElement("span", {
    className: "absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-amber-400 text-[10px] flex items-center justify-center font-bold text-[#2A1A00]"
  }, unreadCount)), show && /*#__PURE__*/React.createElement("div", {
    className: "search-dropdown absolute right-0 mt-2 w-[min(440px,calc(100vw-24px))] rounded-[18px] overflow-hidden",
    role: "dialog",
    "aria-label": "Notifications"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between px-4 py-3 border-b border-white/[0.08]"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "font-display text-[16px] font-semibold text-white"
  }, "Notifications"), unreadCount > 0 && /*#__PURE__*/React.createElement("span", {
    className: "text-[12px] font-bold px-2 py-0.5 rounded-full bg-amber-400 text-[#2A1A00]"
  }, unreadCount, " new")), unreadCount > 0 && /*#__PURE__*/React.createElement("button", {
    onClick: markAllRead,
    className: "text-[13px] font-semibold text-emerald-300 hover:text-emerald-200"
  }, "Mark all as read")), /*#__PURE__*/React.createElement("div", {
    className: "max-h-[min(70vh,560px)] overflow-y-auto scrollbar-thin p-2"
  }, notifs.length === 0 && /*#__PURE__*/React.createElement("div", {
    className: "px-4 py-10 text-center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-11 h-11 rounded-full bg-white/[0.05] flex items-center justify-center mx-auto mb-3 text-[--text-faint]"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "bell",
    className: "w-5 h-5"
  })), /*#__PURE__*/React.createElement("div", {
    className: "text-[14px] font-semibold text-white"
  }, "You're all caught up"), /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] text-[--text-faint] mt-1"
  }, "Resume scores, verified skills, test results and interview reports will show up here.")), notifs.map(n => {
    const info = describeNotif(n);
    return /*#__PURE__*/React.createElement("div", {
      key: n.id,
      onClick: () => markNotifRead(n),
      role: "button",
      tabIndex: 0,
      onKeyDown: e => {
        if (e.key === 'Enter') markNotifRead(n);
      },
      className: `group relative flex gap-3 px-3 py-3 rounded-[14px] cursor-pointer transition-colors ${!n.read ? 'bg-emerald-400/[0.06] hover:bg-emerald-400/[0.1]' : 'hover:bg-white/[0.04]'}`
    }, /*#__PURE__*/React.createElement("span", {
      className: `w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${NOTIF_TONE[info.tone]}`
    }, /*#__PURE__*/React.createElement(Icon, {
      name: info.icon,
      className: "w-[18px] h-[18px]"
    })), /*#__PURE__*/React.createElement("div", {
      className: "flex-1 min-w-0"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2 text-[12px]"
    }, /*#__PURE__*/React.createElement("span", {
      className: "font-semibold text-[--text-dim]"
    }, info.kind), /*#__PURE__*/React.createElement("span", {
      className: "text-[--text-faint]"
    }, notifAgo(n.created_at)), !n.read && /*#__PURE__*/React.createElement("span", {
      className: "ml-auto w-2 h-2 rounded-full bg-emerald-400 shrink-0",
      "aria-label": "Unread"
    })), /*#__PURE__*/React.createElement("div", {
      className: `text-[14.5px] leading-snug mt-0.5 ${!n.read ? 'text-white font-semibold' : 'text-[--text] font-medium'}`
    }, info.head), info.body && /*#__PURE__*/React.createElement("div", {
      className: "text-[13px] text-[--text-dim] leading-relaxed mt-1"
    }, info.body), info.page && /*#__PURE__*/React.createElement("div", {
      className: "text-[12px] font-semibold text-[--text-faint] group-hover:text-emerald-300 mt-1.5 transition-colors"
    }, "Open ", info.kind.toLowerCase(), " \u2192")), typeof n.id === 'number' && /*#__PURE__*/React.createElement("button", {
      onClick: e => deleteNotif(e, n),
      title: "Dismiss",
      className: "absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 w-6 h-6 rounded-full flex items-center justify-center text-[--text-faint] hover:text-white hover:bg-white/10 transition-opacity"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "x",
      className: "w-3.5 h-3.5"
    })));
  })))), /*#__PURE__*/React.createElement("button", {
    onClick: () => setProfileOpen(true),
    title: "View your profile",
    className: "flex items-center gap-2.5 hover:bg-white/[0.05] rounded-xl pl-1 pr-2 py-1 transition-colors"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-9 h-9 rounded-full grad-bg flex items-center justify-center text-sm font-bold shrink-0"
  }, user.name?.[0] || 'S'), /*#__PURE__*/React.createElement("div", {
    className: "hidden xl:block text-left"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-[14px] font-semibold text-white leading-tight"
  }, user.name || 'Student'), /*#__PURE__*/React.createElement("div", {
    className: "text-[12px] text-[--text-faint] leading-tight"
  }, career?.title || 'Career explorer'))))), profileOpen && /*#__PURE__*/React.createElement(ProfileModal, {
    user: user,
    onClose: () => setProfileOpen(false)
  }), toast && (() => {
    const info = describeNotif(toast);
    return /*#__PURE__*/React.createElement("div", {
      className: "fixed bottom-5 right-5 z-[80] w-[min(380px,calc(100vw-40px))] modal-panel rounded-[16px] p-4 flex gap-3 cursor-pointer",
      role: "status",
      "aria-live": "polite",
      onClick: () => {
        setToast(null);
        markNotifRead(toast);
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: `w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${NOTIF_TONE[info.tone]}`
    }, /*#__PURE__*/React.createElement(Icon, {
      name: info.icon,
      className: "w-[18px] h-[18px]"
    })), /*#__PURE__*/React.createElement("div", {
      className: "flex-1 min-w-0"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-[12px] font-semibold text-[--text-dim]"
    }, info.kind, " \xB7 New"), /*#__PURE__*/React.createElement("div", {
      className: "text-[14.5px] font-semibold text-white leading-snug mt-0.5"
    }, info.head), info.body && /*#__PURE__*/React.createElement("div", {
      className: "text-[13px] text-[--text-dim] mt-1 line-clamp-2"
    }, info.body)), /*#__PURE__*/React.createElement("button", {
      onClick: e => {
        e.stopPropagation();
        setToast(null);
      },
      className: "self-start text-[--text-faint] hover:text-white",
      title: "Close"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "x",
      className: "w-4 h-4"
    })));
  })());
}
function ProfileDetail({
  label,
  value
}) {
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-[--text-faint] text-xs"
  }, label), /*#__PURE__*/React.createElement("div", {
    className: "text-white text-sm mt-0.5"
  }, value || '—'));
}

// Real "full profile" view: pulls the student's actual onboarding profile
// (education, location, self-listed skills) plus their live skill-gap match
// for their chosen domain — shown as a donut/pie readiness percentage, the
// same visual language as the Dashboard's readiness ring.
function ProfileModal({
  user,
  onClose
}) {
  const [profile, setProfile] = useState(null);
  const [gap, setGap] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    Promise.all([api('/profile'), api('/skills/gap')]).then(([p, g]) => {
      setProfile(p.profile);
      setGap(g);
    }).catch(e => setError(e.message)).finally(() => setLoading(false));
  }, []);
  return /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-50 bg-black/80 overflow-y-auto scrollbar-thin",
    onClick: onClose
  }, /*#__PURE__*/React.createElement("div", {
    className: "min-h-screen flex items-center justify-center p-4"
  }, /*#__PURE__*/React.createElement("div", {
    onClick: e => e.stopPropagation(),
    className: "max-w-lg w-full my-8"
  }, /*#__PURE__*/React.createElement("div", {
    className: "modal-panel rounded-2xl p-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-5"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display font-semibold text-white text-lg"
  }, "Your Profile"), /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    className: "text-[--text-dim] hover:text-white"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "x",
    className: "w-4 h-4"
  }))), loading && /*#__PURE__*/React.createElement(Spinner, null), !loading && error && /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  }), !loading && !error && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-4 mb-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-16 h-16 rounded-full grad-bg flex items-center justify-center text-2xl font-bold shrink-0"
  }, user.name?.[0] || 'S'), /*#__PURE__*/React.createElement("div", {
    className: "min-w-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-white font-semibold text-lg truncate"
  }, user.name || 'Student'), /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-[--text-faint] truncate"
  }, user.email))), gap && gap.career && /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-5 mb-6 bg-black/25 border border-white/10 rounded-2xl p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative shrink-0"
  }, /*#__PURE__*/React.createElement(ScoreRing, {
    value: gap.matchPct,
    size: 84
  }), /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-0 flex items-center justify-center"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-base font-bold text-white"
  }, gap.matchPct, "%"))), /*#__PURE__*/React.createElement("div", {
    className: "min-w-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-[--text-faint] uppercase tracking-wider mb-0.5"
  }, "Domain"), /*#__PURE__*/React.createElement("div", {
    className: "text-white font-semibold truncate"
  }, gap.career.title), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-[--text-dim] mt-1"
  }, (gap.have || []).length, " of ", (gap.have || []).length + (gap.missing || []).length, " required skills matched"))), /*#__PURE__*/React.createElement("div", {
    className: "mb-5"
  }, /*#__PURE__*/React.createElement(CollegeConnect, null)), profile ? /*#__PURE__*/React.createElement("div", {
    className: "mb-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-[--text-faint] uppercase tracking-wider mb-2.5"
  }, "Education"), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 gap-x-4 gap-y-3"
  }, /*#__PURE__*/React.createElement(ProfileDetail, {
    label: "College",
    value: profile.college
  }), /*#__PURE__*/React.createElement(ProfileDetail, {
    label: "Department",
    value: profile.department
  }), /*#__PURE__*/React.createElement(ProfileDetail, {
    label: "Roll Number",
    value: profile.roll_number
  }), /*#__PURE__*/React.createElement(ProfileDetail, {
    label: "Graduation Year",
    value: profile.graduation_year
  }), /*#__PURE__*/React.createElement(ProfileDetail, {
    label: "CGPA",
    value: profile.cgpa
  }), /*#__PURE__*/React.createElement(ProfileDetail, {
    label: "Preferred Location",
    value: profile.preferred_location
  }))) : /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-[--text-faint] mb-5"
  }, "You haven't completed your student profile yet."), profile && profile.current_skills && profile.current_skills.length > 0 && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-[--text-faint] uppercase tracking-wider mb-2"
  }, "Skills you listed"), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-1.5"
  }, profile.current_skills.map(s => /*#__PURE__*/React.createElement(Chip, {
    key: s,
    tone: "accent"
  }, s)))))))));
}

/* ============================ PAGES ============================ */

// Five readiness dimensions on one radar. Pure SVG, values straight from
// /api/dashboard.
function ReadinessRadar({
  dims
}) {
  const size = 260,
    cx = size / 2,
    cy = size / 2,
    R = 92;
  const n = dims.length;
  const pt = (i, v) => {
    const a = -Math.PI / 2 + i * 2 * Math.PI / n;
    return [cx + Math.cos(a) * R * v, cy + Math.sin(a) * R * v];
  };
  const poly = dims.map((d, i) => pt(i, Math.max(0.04, d.value / 100)).join(',')).join(' ');
  return /*#__PURE__*/React.createElement("svg", {
    viewBox: `0 0 ${size} ${size}`,
    className: "w-full max-w-[280px] mx-auto",
    role: "img",
    "aria-label": 'Readiness by area: ' + dims.map(d => `${d.label} ${d.value}%`).join(', ')
  }, [0.25, 0.5, 0.75, 1].map(r => /*#__PURE__*/React.createElement("polygon", {
    key: r,
    points: dims.map((_, i) => pt(i, r).join(',')).join(' '),
    fill: "none",
    stroke: "rgba(150,172,225,0.12)",
    strokeWidth: "1"
  })), dims.map((_, i) => {
    const [x, y] = pt(i, 1);
    return /*#__PURE__*/React.createElement("line", {
      key: i,
      x1: cx,
      y1: cy,
      x2: x,
      y2: y,
      stroke: "rgba(150,172,225,0.1)"
    });
  }), /*#__PURE__*/React.createElement("polygon", {
    points: poly,
    fill: "rgba(45,226,181,0.16)",
    stroke: "#2DE2B5",
    strokeWidth: "2",
    strokeLinejoin: "round",
    style: {
      transition: 'all .8s ease'
    }
  }), dims.map((d, i) => {
    const [x, y] = pt(i, Math.max(0.04, d.value / 100));
    return /*#__PURE__*/React.createElement("circle", {
      key: i,
      cx: x,
      cy: y,
      r: "3.5",
      fill: "#2DE2B5"
    });
  }), dims.map((d, i) => {
    const [x, y] = pt(i, 1.24);
    return /*#__PURE__*/React.createElement("g", {
      key: 'l' + i
    }, /*#__PURE__*/React.createElement("text", {
      x: x,
      y: y - 2,
      textAnchor: "middle",
      fill: "#9AA6C6",
      fontSize: "11.5",
      fontWeight: "600"
    }, d.label), /*#__PURE__*/React.createElement("text", {
      x: x,
      y: y + 12,
      textAnchor: "middle",
      fill: "#E8EEFB",
      fontSize: "11.5",
      fontWeight: "700"
    }, d.value, "%"));
  }));
}
const DIM_ACTIONS = {
  resume: {
    page: 'resume',
    icon: 'file-text',
    label: 'Resume',
    action: 'Upload or sharpen your resume',
    why: 'Your resume score feeds a quarter of your readiness.'
  },
  skills: {
    page: 'skillgap',
    icon: 'target',
    label: 'Skills',
    action: 'Verify one missing skill',
    why: 'Pass a 5-question AI quiz to move a skill into your profile.'
  },
  interview: {
    page: 'interview',
    icon: 'mic',
    label: 'Interview',
    action: 'Run a mock interview',
    why: 'Spoken answers are scored on confidence, clarity and depth.'
  },
  projects: {
    page: 'projects',
    icon: 'wrench',
    label: 'Projects',
    action: 'Finish a recommended project',
    why: 'A reviewed project is the strongest proof on a resume.'
  },
  coding: {
    page: 'coding',
    icon: 'terminal',
    label: 'Coding',
    action: 'Solve a coding question',
    why: 'Code runs for real, so solved means solved.'
  }
};
function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}
function Dashboard({
  setPage,
  user,
  onExploreSkill
}) {
  const [data, setData] = useState(null);
  const [gap, setGap] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/dashboard').then(setData).catch(e => setError(e.message));
    api('/skills/gap').then(setGap).catch(() => {});
  }, []);
  if (error) return /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  });
  if (!data) return /*#__PURE__*/React.createElement(Spinner, {
    label: "Measuring your readiness\u2026"
  });
  const s = data.stats;
  const dims = [{
    key: 'resume',
    label: 'Resume',
    value: s.resume
  }, {
    key: 'skills',
    label: 'Skills',
    value: s.skills
  }, {
    key: 'interview',
    label: 'Interview',
    value: s.interview
  }, {
    key: 'projects',
    label: 'Projects',
    value: s.projects
  }, {
    key: 'coding',
    label: 'Coding',
    value: s.coding
  }];
  const nextActions = [...dims].sort((a, b) => a.value - b.value).slice(0, 3);
  const firstName = (user?.name || '').split(' ')[0];
  const verdict = s.overall >= 75 ? 'Interview-ready. Start applying.' : s.overall >= 45 ? 'Getting close. A few gaps left.' : 'Early days. Start with your weakest area.';
  const nextGap = gap && gap.missing && gap.missing[0];
  return /*#__PURE__*/React.createElement("div", {
    className: "page-enter"
  }, /*#__PURE__*/React.createElement(PageHeader, {
    eyebrow: `Target role: ${data.career.title}`,
    title: `${greeting()}${firstName ? ', ' + firstName : ''}`,
    subtitle: "Every number here comes from something you have actually done in the app.",
    right: /*#__PURE__*/React.createElement("div", {
      className: "flex gap-2"
    }, /*#__PURE__*/React.createElement(Btn, {
      variant: "ghost",
      onClick: () => setPage('resume')
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "file-text",
      className: "w-4 h-4"
    }), "Resume"), /*#__PURE__*/React.createElement(Btn, {
      onClick: () => setPage('mentor')
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "sparkles",
      className: "w-4 h-4"
    }), "Ask the mentor"))
  }), /*#__PURE__*/React.createElement(CollegeConnect, {
    compact: true
  }), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 lg:grid-cols-12 gap-5 mb-5"
  }, /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "lg:col-span-5 p-7"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative shrink-0"
  }, /*#__PURE__*/React.createElement(ScoreRing, {
    value: s.overall,
    size: 152,
    stroke: 12
  }), /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-0 flex flex-col items-center justify-center"
  }, /*#__PURE__*/React.createElement("span", {
    className: "font-display text-[40px] leading-none font-extrabold text-white font-mono-num"
  }, /*#__PURE__*/React.createElement(CountUp, {
    value: s.overall
  }), /*#__PURE__*/React.createElement("span", {
    className: "text-[20px] text-[--text-dim]"
  }, "%")), /*#__PURE__*/React.createElement("span", {
    className: "text-[12px] text-[--text-faint] mt-1"
  }, "readiness"))), /*#__PURE__*/React.createElement("div", {
    className: "min-w-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-display text-[20px] font-bold text-white leading-snug"
  }, verdict), /*#__PURE__*/React.createElement("p", {
    className: "text-[13.5px] text-[--text-dim] mt-2"
  }, "Average of resume, skill match, interview and project scores."), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 mt-4 text-[13px]"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[--text-faint]"
  }, "Applications tracked"), /*#__PURE__*/React.createElement("button", {
    onClick: () => setPage('tracker'),
    className: "font-bold text-white hover:text-indigo-300"
  }, data.applicationsCount)))), /*#__PURE__*/React.createElement("div", {
    className: "hairline my-6"
  }), /*#__PURE__*/React.createElement("div", {
    className: "space-y-3.5"
  }, dims.map(d => /*#__PURE__*/React.createElement("button", {
    key: d.key,
    onClick: () => setPage(DIM_ACTIONS[d.key].page),
    className: "w-full text-left group"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-1.5 text-[13.5px]"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[--text-dim] group-hover:text-white transition-colors flex items-center gap-2"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: DIM_ACTIONS[d.key].icon,
    className: "w-4 h-4"
  }), d.label), /*#__PURE__*/React.createElement("span", {
    className: "font-semibold text-white font-mono-num"
  }, d.value, "%")), /*#__PURE__*/React.createElement(ProgressBar, {
    value: d.value,
    tone: d.value < 35 ? 'warning' : 'accent'
  }))))), /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "lg:col-span-4 flex flex-col"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white"
  }, "Shape of your readiness"), /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint] mt-1"
  }, "A balanced shape beats one spike."), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 flex items-center justify-center py-2"
  }, /*#__PURE__*/React.createElement(ReadinessRadar, {
    dims: dims
  }))), /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "lg:col-span-3"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white mb-1"
  }, "Do this next"), /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint] mb-4"
  }, "Your three weakest areas."), /*#__PURE__*/React.createElement("div", {
    className: "space-y-2.5"
  }, nextActions.map((d, i) => {
    const a = DIM_ACTIONS[d.key];
    return /*#__PURE__*/React.createElement("button", {
      key: d.key,
      onClick: () => setPage(a.page),
      className: `w-full text-left rounded-[14px] p-3.5 border transition-colors ${i === 0 ? 'bg-amber-400/[0.07] border-amber-400/30 hover:bg-amber-400/[0.12]' : 'bg-white/[0.03] border-white/[0.07] hover:bg-white/[0.06]'}`
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2.5"
    }, /*#__PURE__*/React.createElement("span", {
      className: `w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${i === 0 ? 'bg-amber-400/15 text-amber-300' : 'bg-white/[0.05] text-[--text-dim]'}`
    }, /*#__PURE__*/React.createElement(Icon, {
      name: a.icon,
      className: "w-4 h-4"
    })), /*#__PURE__*/React.createElement("span", {
      className: "text-[14px] font-semibold text-white leading-snug"
    }, a.action)), /*#__PURE__*/React.createElement("div", {
      className: "text-[12.5px] text-[--text-faint] mt-2 leading-relaxed"
    }, a.why));
  })))), /*#__PURE__*/React.createElement(Card, {
    hover: false
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-start justify-between gap-4 mb-5"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white"
  }, "Your gap for ", data.career.title), /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint] mt-1"
  }, gap ? `${gap.have.length} of ${gap.have.length + gap.missing.length} required skills proven.` : 'Loading your skills…')), nextGap ? /*#__PURE__*/React.createElement(Btn, {
    onClick: () => onExploreSkill && onExploreSkill(nextGap)
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "target",
    className: "w-4 h-4"
  }), "Close next gap: ", nextGap) : gap && /*#__PURE__*/React.createElement(Btn, {
    onClick: () => setPage('jobs')
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "briefcase",
    className: "w-4 h-4"
  }), "See job matches")), gap && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "relative h-3 rounded-full bg-white/[0.05] overflow-hidden mb-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-y-0 left-0 rounded-full transition-all duration-700",
    style: {
      width: `${gap.matchPct}%`,
      background: 'linear-gradient(90deg,#14C79C,#2DE2B5)'
    }
  }), /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-y-0 right-0 transition-all duration-700",
    style: {
      width: `${100 - gap.matchPct}%`,
      background: 'repeating-linear-gradient(135deg, rgba(255,181,71,0.35) 0 6px, rgba(255,181,71,0.08) 6px 12px)'
    }
  })), /*#__PURE__*/React.createElement("div", {
    className: "grid md:grid-cols-2 gap-6"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] font-semibold text-emerald-300 mb-2.5 flex items-center gap-1.5"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    className: "w-4 h-4"
  }), "You can prove"), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2"
  }, gap.have.length ? gap.have.map(x => /*#__PURE__*/React.createElement("span", {
    key: x,
    className: "tok tok-have"
  }, /*#__PURE__*/React.createElement("span", {
    className: "tok-dot"
  }), x)) : /*#__PURE__*/React.createElement("span", {
    className: "text-[13px] text-[--text-faint]"
  }, "None yet. Upload a resume or pass a skill quiz."))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] font-semibold text-amber-300 mb-2.5 flex items-center gap-1.5"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "target",
    className: "w-4 h-4"
  }), "Still to close"), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2"
  }, gap.missing.length ? gap.missing.map(x => /*#__PURE__*/React.createElement("button", {
    key: x,
    onClick: () => onExploreSkill && onExploreSkill(x),
    className: "tok tok-gap hover:bg-amber-400/10",
    title: `Study ${x}`
  }, x)) : /*#__PURE__*/React.createElement("span", {
    className: "text-[13px] text-emerald-300 font-semibold"
  }, "Gap closed. Time to apply.")))))));
}
function ResumePage() {
  const [resume, setResume] = useState(undefined);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);
  const load = () => api('/resume/latest').then(d => setResume(d.resume)).catch(e => setError(e.message));
  useEffect(() => {
    load();
  }, []);
  const handleFile = async file => {
    if (!file) return;
    if (!/\.(pdf|docx)$/i.test(file.name)) {
      setError('That file type is not supported. Upload a PDF or a Word (.docx) file.');
      return;
    }
    setUploading(true);
    setError('');
    const fd = new FormData();
    fd.append('resume', file);
    try {
      const result = await api('/resume/upload', {
        method: 'POST',
        body: fd
      });
      setResume({
        ...result,
        extractedSkills: result.extractedSkills,
        uploadedAt: new Date().toISOString()
      });
      pingNotifications();
    } catch (e) {
      setError(e.message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };
  const onDrop = e => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files && e.dataTransfer.files[0]);
  };
  const checks = resume ? Object.entries(resume.checks || {}) : [];
  const passed = checks.filter(([, ok]) => ok).length;
  const band = !resume ? null : resume.score >= 80 ? {
    label: 'Strong',
    tone: 'text-emerald-300'
  } : resume.score >= 55 ? {
    label: 'Decent, with fixes to make',
    tone: 'text-indigo-300'
  } : {
    label: 'Needs work before you apply',
    tone: 'text-amber-300'
  };
  const Dropzone = ({
    compact
  }) => /*#__PURE__*/React.createElement("div", {
    onDragOver: e => {
      e.preventDefault();
      setDragOver(true);
    },
    onDragLeave: () => setDragOver(false),
    onDrop: onDrop,
    onClick: () => fileRef.current.click(),
    role: "button",
    tabIndex: 0,
    onKeyDown: e => {
      if (e.key === 'Enter') fileRef.current.click();
    },
    className: `rounded-[20px] border-2 border-dashed cursor-pointer transition-colors text-center ${compact ? 'p-5' : 'py-16 px-6'} ${dragOver ? 'border-emerald-400/70 bg-emerald-400/[0.06]' : 'border-white/15 hover:border-white/30 bg-white/[0.02]'}`
  }, /*#__PURE__*/React.createElement("div", {
    className: `mx-auto rounded-2xl bg-emerald-400/10 border border-emerald-400/25 text-emerald-300 flex items-center justify-center ${compact ? 'w-10 h-10 mb-2' : 'w-14 h-14 mb-4'}`
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "file-text",
    className: compact ? 'w-5 h-5' : 'w-7 h-7'
  })), /*#__PURE__*/React.createElement("div", {
    className: "text-white font-semibold"
  }, dragOver ? 'Drop it here' : compact ? 'Upload a new version' : 'Drop your resume here, or click to choose'), /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] text-[--text-faint] mt-1"
  }, "PDF or Word (.docx), up to 10 MB"));
  return /*#__PURE__*/React.createElement("div", {
    className: "page-enter"
  }, /*#__PURE__*/React.createElement(PageHeader, {
    title: "Resume analysis",
    subtitle: "We read the actual text of your file, check it against what recruiters and ATS filters look for, and list the skills it proves."
  }), /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  }), /*#__PURE__*/React.createElement("input", {
    ref: fileRef,
    type: "file",
    accept: ".pdf,.docx",
    className: "hidden",
    onChange: e => handleFile(e.target.files[0])
  }), resume === undefined && /*#__PURE__*/React.createElement(Spinner, null), resume !== undefined && !resume && !uploading && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Dropzone, null), /*#__PURE__*/React.createElement("div", {
    className: "grid sm:grid-cols-3 gap-4 mt-5"
  }, [['shield-check', 'ATS check', 'Sections, contact details and formatting that parsers need.'], ['target', 'Skill extraction', 'Skills found in your text count toward your gap.'], ['sparkles', 'Specific fixes', 'Suggestions tied to what is missing from your file.']].map(([ic, t, d]) => /*#__PURE__*/React.createElement("div", {
    key: t,
    className: "flex gap-3"
  }, /*#__PURE__*/React.createElement("span", {
    className: "w-9 h-9 rounded-xl bg-white/[0.05] text-[--text-dim] flex items-center justify-center shrink-0"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: ic,
    className: "w-4 h-4"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-[14px] font-semibold text-white"
  }, t), /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] text-[--text-faint]"
  }, d)))))), uploading && /*#__PURE__*/React.createElement(Card, {
    hover: false
  }, /*#__PURE__*/React.createElement(Spinner, {
    label: "Reading your file and scoring it\u2026"
  })), resume && !uploading && /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 lg:grid-cols-12 gap-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "lg:col-span-4 space-y-5"
  }, /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "text-center p-7"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative w-[164px] h-[164px] mx-auto"
  }, /*#__PURE__*/React.createElement(ScoreRing, {
    value: resume.score,
    size: 164,
    stroke: 12
  }), /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-0 flex flex-col items-center justify-center"
  }, /*#__PURE__*/React.createElement("span", {
    className: "font-display text-[44px] leading-none font-extrabold text-white font-mono-num"
  }, /*#__PURE__*/React.createElement(CountUp, {
    value: resume.score
  })), /*#__PURE__*/React.createElement("span", {
    className: "text-[12px] text-[--text-faint] mt-1"
  }, "out of 100"))), /*#__PURE__*/React.createElement("div", {
    className: `font-display text-[18px] font-bold mt-4 ${band.tone}`
  }, band.label), /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] text-[--text-faint] mt-1"
  }, passed, " of ", checks.length, " checks passed"), /*#__PURE__*/React.createElement("div", {
    className: "hairline my-5"
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-center gap-2 text-[13px] text-[--text-dim] min-w-0"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "file-text",
    className: "w-4 h-4 shrink-0"
  }), /*#__PURE__*/React.createElement("span", {
    className: "truncate"
  }, resume.fileName)), /*#__PURE__*/React.createElement("div", {
    className: "mt-2"
  }, /*#__PURE__*/React.createElement(Chip, {
    tone: resume.source === 'ai' ? 'accent' : 'neutral'
  }, resume.source === 'ai' ? 'Scored by AI' : 'Rule-based scoring'))), /*#__PURE__*/React.createElement(Dropzone, {
    compact: true
  })), /*#__PURE__*/React.createElement("div", {
    className: "lg:col-span-8 space-y-5"
  }, /*#__PURE__*/React.createElement(Card, {
    hover: false
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white mb-4"
  }, "Checks"), /*#__PURE__*/React.createElement("div", {
    className: "grid sm:grid-cols-2 gap-2.5"
  }, checks.map(([label, ok]) => /*#__PURE__*/React.createElement("div", {
    key: label,
    className: `flex items-center gap-3 rounded-xl px-3.5 py-3 border ${ok ? 'border-emerald-400/20 bg-emerald-400/[0.05]' : 'border-amber-400/25 bg-amber-400/[0.05]'}`
  }, /*#__PURE__*/React.createElement("span", {
    className: `w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${ok ? 'bg-emerald-400/15 text-emerald-300' : 'bg-amber-400/15 text-amber-300'}`
  }, /*#__PURE__*/React.createElement(Icon, {
    name: ok ? 'check' : 'alert',
    className: "w-3.5 h-3.5"
  })), /*#__PURE__*/React.createElement("span", {
    className: "text-[14px] text-white"
  }, label))))), /*#__PURE__*/React.createElement(Card, {
    hover: false
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white mb-4"
  }, "What to fix"), resume.suggestions.length ? /*#__PURE__*/React.createElement("ul", {
    className: "space-y-3"
  }, resume.suggestions.map(s => /*#__PURE__*/React.createElement("li", {
    key: s,
    className: "flex gap-3 text-[14px] text-[--text-dim] leading-relaxed"
  }, /*#__PURE__*/React.createElement("span", {
    className: "mt-2 w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0"
  }), s))) : /*#__PURE__*/React.createElement("div", {
    className: "text-[14px] text-emerald-300"
  }, "Nothing major to fix. Tailor the summary for each application.")), /*#__PURE__*/React.createElement(Card, {
    hover: false
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white mb-1"
  }, "Skills found in your resume"), /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint] mb-4"
  }, "These now count toward your skill gap and job matches."), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2"
  }, (resume.extractedSkills || []).length ? resume.extractedSkills.map(s => /*#__PURE__*/React.createElement("span", {
    key: s,
    className: "tok tok-have"
  }, /*#__PURE__*/React.createElement("span", {
    className: "tok-dot"
  }), s)) : /*#__PURE__*/React.createElement("span", {
    className: "text-[13px] text-[--text-faint]"
  }, "No known skills found. Add a clear Skills section."))))));
}
function SkillGapPage({
  onExploreSkill
}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/skills/gap').then(setData).catch(e => setError(e.message));
  }, []);
  if (error) return /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  });
  if (!data) return /*#__PURE__*/React.createElement(Spinner, {
    label: "Comparing your skills with the role\u2026"
  });
  const total = data.have.length + data.missing.length;
  return /*#__PURE__*/React.createElement("div", {
    className: "page-enter"
  }, /*#__PURE__*/React.createElement(PageHeader, {
    title: "Skill gap",
    subtitle: `What ${data.career.title} roles ask for, against what your profile, resume and verified quizzes prove.`
  }), /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "p-7 mb-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-end justify-between gap-6 mb-5"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] text-[--text-dim]"
  }, "Match for ", data.career.title), /*#__PURE__*/React.createElement("div", {
    className: "font-display text-[64px] leading-none font-extrabold text-white mt-1 font-mono-num"
  }, /*#__PURE__*/React.createElement(CountUp, {
    value: data.matchPct
  }), /*#__PURE__*/React.createElement("span", {
    className: "text-[30px] text-[--text-dim]"
  }, "%"))), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-8 text-[13.5px]"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "font-display text-[28px] font-bold text-emerald-300 font-mono-num"
  }, data.have.length), /*#__PURE__*/React.createElement("div", {
    className: "text-[--text-faint]"
  }, "proven")), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "font-display text-[28px] font-bold text-amber-300 font-mono-num"
  }, data.missing.length), /*#__PURE__*/React.createElement("div", {
    className: "text-[--text-faint]"
  }, "to close")), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "font-display text-[28px] font-bold text-white font-mono-num"
  }, total), /*#__PURE__*/React.createElement("div", {
    className: "text-[--text-faint]"
  }, "required")))), /*#__PURE__*/React.createElement("div", {
    className: "relative h-3.5 rounded-full bg-white/[0.05] overflow-hidden"
  }, /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-y-0 left-0 rounded-full transition-all duration-700",
    style: {
      width: `${data.matchPct}%`,
      background: 'linear-gradient(90deg,#14C79C,#2DE2B5)'
    }
  }), /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-y-0 right-0 transition-all duration-700",
    style: {
      width: `${100 - data.matchPct}%`,
      background: 'repeating-linear-gradient(135deg, rgba(255,181,71,0.35) 0 6px, rgba(255,181,71,0.08) 6px 12px)'
    }
  }))), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 md:grid-cols-2 gap-5"
  }, /*#__PURE__*/React.createElement(Card, {
    hover: false
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white mb-1 flex items-center gap-2"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    className: "w-5 h-5 text-emerald-300"
  }), "You can prove"), /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint] mb-4"
  }, "From your profile, resume and passed skill quizzes."), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2"
  }, data.have.length ? data.have.map(s => /*#__PURE__*/React.createElement("span", {
    key: s,
    className: "tok tok-have"
  }, /*#__PURE__*/React.createElement("span", {
    className: "tok-dot"
  }), s)) : /*#__PURE__*/React.createElement("span", {
    className: "text-sm text-[--text-faint]"
  }, "Nothing yet. Upload a resume or add skills to your profile."))), /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "border-amber-400/20"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white mb-1 flex items-center gap-2"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "target",
    className: "w-5 h-5 text-amber-300"
  }), "Still to close"), /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint] mb-4"
  }, "Pick one to open its study resources, then pass the quiz to move it across."), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2"
  }, data.missing.length ? data.missing.map(s => /*#__PURE__*/React.createElement("button", {
    key: s,
    onClick: () => onExploreSkill && onExploreSkill(s),
    className: "tok tok-gap hover:bg-amber-400/10",
    title: `Study ${s}`
  }, s, /*#__PURE__*/React.createElement(Icon, {
    name: "arrow-right",
    className: "w-3.5 h-3.5"
  }))) : /*#__PURE__*/React.createElement("span", {
    className: "text-sm text-emerald-300 font-semibold"
  }, "Every required skill is proven. Head to Job Recommendations.")))));
}
function RoadmapPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/skills/roadmap').then(setData).catch(e => setError(e.message));
  }, []);
  if (error) return /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  });
  if (!data) return /*#__PURE__*/React.createElement(Spinner, {
    label: "Building your roadmap\u2026"
  });
  const months = data.roadmap;
  const overall = months.length ? Math.round(months.reduce((s, m) => s + m.progress, 0) / months.length) : 0;
  const currentIdx = months.findIndex(m => m.progress < 100);
  const tokFor = state => state === 'have' ? 'tok tok-have' : state === 'started' ? 'tok tok-progress' : 'tok tok-gap';
  return /*#__PURE__*/React.createElement("div", {
    className: "page-enter"
  }, /*#__PURE__*/React.createElement(PageHeader, {
    title: "Learning roadmap",
    subtitle: `Month by month toward ${data.career.title}. A skill turns blue when you open its study material and mint when you prove it.`
  }), /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "mb-6 p-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-center gap-6"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] text-[--text-dim]"
  }, "Plan complete"), /*#__PURE__*/React.createElement("div", {
    className: "font-display text-[44px] leading-none font-extrabold text-white mt-1 font-mono-num"
  }, /*#__PURE__*/React.createElement(CountUp, {
    value: overall
  }), /*#__PURE__*/React.createElement("span", {
    className: "text-[22px] text-[--text-dim]"
  }, "%"))), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 min-w-[200px]"
  }, /*#__PURE__*/React.createElement(ProgressBar, {
    value: overall
  })), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2 text-[12.5px]"
  }, /*#__PURE__*/React.createElement("span", {
    className: "tok tok-have"
  }, /*#__PURE__*/React.createElement("span", {
    className: "tok-dot"
  }), "Proven"), /*#__PURE__*/React.createElement("span", {
    className: "tok tok-progress"
  }, /*#__PURE__*/React.createElement("span", {
    className: "tok-dot"
  }), "Studying"), /*#__PURE__*/React.createElement("span", {
    className: "tok tok-gap"
  }, "Not started")))), /*#__PURE__*/React.createElement("ol", {
    className: "relative"
  }, months.map((m, i) => {
    const done = m.progress === 100,
      current = i === currentIdx;
    return /*#__PURE__*/React.createElement("li", {
      key: m.month,
      className: "relative pl-14 pb-6 last:pb-0"
    }, i < months.length - 1 && /*#__PURE__*/React.createElement("span", {
      className: `absolute left-[19px] top-11 bottom-0 w-[2px] ${done ? 'bg-emerald-400/50' : 'bg-white/[0.08]'}`
    }), /*#__PURE__*/React.createElement("span", {
      className: `absolute left-0 top-1 w-10 h-10 rounded-full flex items-center justify-center font-bold text-[14px] border ${done ? 'bg-emerald-400 text-[#04261E] border-emerald-400' : current ? 'bg-amber-400/15 text-amber-300 border-amber-400/60' : 'bg-[#0F1830] text-[--text-faint] border-white/10'}`
    }, done ? /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      className: "w-5 h-5"
    }) : i + 1), /*#__PURE__*/React.createElement("div", {
      className: `glass rounded-[18px] p-5 ${current ? 'border-amber-400/35' : ''}`
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex flex-wrap items-center justify-between gap-3 mb-3"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2.5"
    }, /*#__PURE__*/React.createElement("h3", {
      className: "font-display text-[17px] font-semibold text-white"
    }, m.month), current && /*#__PURE__*/React.createElement(Chip, {
      tone: "warning"
    }, "You are here"), done && /*#__PURE__*/React.createElement(Chip, {
      tone: "success"
    }, "Complete")), /*#__PURE__*/React.createElement("span", {
      className: "text-[13px] font-semibold text-[--text-dim] font-mono-num"
    }, m.progress, "%")), /*#__PURE__*/React.createElement("div", {
      className: "flex flex-wrap gap-2 mb-4"
    }, m.focusStates && m.focusStates.length ? m.focusStates.map(f => /*#__PURE__*/React.createElement("span", {
      key: f.skill,
      className: tokFor(f.state)
    }, f.state !== 'not-started' && /*#__PURE__*/React.createElement("span", {
      className: "tok-dot"
    }), f.skill)) : m.focus.map(f => /*#__PURE__*/React.createElement("span", {
      key: f,
      className: "tok tok-gap"
    }, f))), /*#__PURE__*/React.createElement(ProgressBar, {
      value: m.progress,
      tone: done ? 'success' : 'accent'
    })));
  })));
}
function ResourcesPage({
  initialSkill,
  onConsumeInitialSkill
}) {
  const [skills, setSkills] = useState([]);
  const [skill, setSkill] = useState(null);
  const [resources, setResources] = useState(null);
  const [started, setStarted] = useState(false);
  const [alreadyHave, setAlreadyHave] = useState(false);
  const [startedSkills, setStartedSkills] = useState(new Set());
  const [error, setError] = useState('');
  const [quizOpen, setQuizOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [practiceQuizOpen, setPracticeQuizOpen] = useState(false);
  useEffect(() => {
    api('/skills/resources').then(d => {
      setSkills(d.skills);
      const initial = initialSkill && d.skills.includes(initialSkill) ? initialSkill : d.skills[0];
      setSkill(initial);
      setStartedSkills(new Set(d.started || []));
      if (onConsumeInitialSkill) onConsumeInitialSkill();
    }).catch(e => setError(e.message));
  }, []);
  useEffect(() => {
    if (skill) api('/skills/resources/' + encodeURIComponent(skill)).then(d => {
      setResources(d.resources);
      setStarted(d.started);
      setAlreadyHave(d.alreadyHave);
    }).catch(e => setError(e.message));
  }, [skill]);

  // Fires the real engagement signal that feeds the Roadmap's progress —
  // a skill only counts as "in progress" once you've actually clicked into
  // a resource for it. The link still opens normally in a new tab regardless.
  const markStarted = skillName => {
    api(`/skills/resources/${encodeURIComponent(skillName)}/started`, {
      method: 'POST'
    }).catch(() => {});
    setStarted(true);
    setStartedSkills(prev => new Set(prev).add(skillName));
  };
  if (error) return /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  });
  // yt/docs/practice are real clickable links ({label,url}); Notes opens a
  // real generated study-notes modal (AI cheat-sheet + honest fallback —
  // see SkillNotesModal); quiz/project are just descriptive labels for
  // in-app study aids that live elsewhere on this page, so they stay plain.
  const items = resources ? [['📺', 'YouTube Playlist', resources.yt, 'link'], ['📖', 'Notes', resources.notes, 'modal'], ['📚', 'Documentation', resources.docs, 'link'], ['💻', 'Practice Problems', resources.practice, 'link'], ['📝', 'Quizzes', resources.quiz, 'quiz-modal'], ['🎯', 'Mini Project', resources.project, 'static']] : [];
  return /*#__PURE__*/React.createElement("div", {
    className: "page-enter"
  }, /*#__PURE__*/React.createElement(PageHeader, {
    title: "Study Resources",
    subtitle: "Click a video, docs, or practice link to start it \u2014 that's what makes your Roadmap progress live."
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2 mb-6"
  }, skills.map(s => /*#__PURE__*/React.createElement("button", {
    key: s,
    onClick: () => setSkill(s),
    className: `relative px-4 py-2 rounded-xl text-sm font-medium transition-colors ${skill === s ? 'grad-bg text-white' : 'bg-white/5 text-[--text-dim] hover:bg-white/10'}`
  }, s, startedSkills.has(s) && /*#__PURE__*/React.createElement("span", {
    className: "ml-1.5 text-emerald-400"
  }, "\u25CF")))), !resources ? /*#__PURE__*/React.createElement(Spinner, null) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "mb-4 flex flex-wrap items-center gap-3"
  }, started && /*#__PURE__*/React.createElement("div", {
    className: "px-4 py-2.5 rounded-xl bg-emerald-400/10 border border-emerald-400/20 text-emerald-300 text-sm inline-block"
  }, "\u2713 In progress on your Roadmap"), alreadyHave ? /*#__PURE__*/React.createElement(Chip, {
    tone: "success"
  }, "\u2705 Already in your verified skills") : /*#__PURE__*/React.createElement(Btn, {
    variant: "primary",
    className: "!py-2 !px-4 text-xs",
    onClick: () => setQuizOpen(true)
  }, "\uD83E\uDDEA Verify & Add to My Skills")), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 md:grid-cols-3 gap-5"
  }, items.map(([icon, label, val, kind]) => {
    // 'link' items are {label,url} objects; 'modal'/'static' items
    // (notes/quiz/project) are plain descriptive strings.
    const display = kind === 'link' ? val.label : val;
    const isModalKind = kind === 'modal' || kind === 'quiz-modal';
    const body = /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      className: "flex items-start justify-between mb-3"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-2xl"
    }, icon), kind === 'link' && /*#__PURE__*/React.createElement("span", {
      className: "text-[--text-faint] text-sm"
    }, "\u2197"), isModalKind && /*#__PURE__*/React.createElement("span", {
      className: "text-[--text-faint] text-sm"
    }, "\uD83D\uDC41")), /*#__PURE__*/React.createElement("div", {
      className: "text-sm font-medium text-[--text-dim] mb-1"
    }, label), /*#__PURE__*/React.createElement("div", {
      className: "text-white font-semibold"
    }, display), isModalKind && /*#__PURE__*/React.createElement("div", {
      className: "text-xs text-indigo-300/80 mt-1"
    }, "\u2728 Generated by AI"));
    if (kind === 'link') return /*#__PURE__*/React.createElement("a", {
      key: label,
      href: val.url,
      target: "_blank",
      rel: "noopener noreferrer",
      onClick: () => markStarted(skill)
    }, /*#__PURE__*/React.createElement(Card, {
      className: "h-full"
    }, body));
    if (kind === 'modal') return /*#__PURE__*/React.createElement("button", {
      key: label,
      type: "button",
      className: "text-left w-full",
      onClick: () => {
        markStarted(skill);
        setNotesOpen(true);
      }
    }, /*#__PURE__*/React.createElement(Card, {
      className: "h-full"
    }, body));
    if (kind === 'quiz-modal') return /*#__PURE__*/React.createElement("button", {
      key: label,
      type: "button",
      className: "text-left w-full",
      onClick: () => {
        markStarted(skill);
        setPracticeQuizOpen(true);
      }
    }, /*#__PURE__*/React.createElement(Card, {
      className: "h-full"
    }, body));
    return /*#__PURE__*/React.createElement(Card, {
      key: label,
      hover: false
    }, body);
  }))), quizOpen && skill && /*#__PURE__*/React.createElement(SkillQuizModal, {
    skill: skill,
    onClose: () => setQuizOpen(false),
    onAdded: () => setAlreadyHave(true)
  }), notesOpen && skill && /*#__PURE__*/React.createElement(SkillNotesModal, {
    skill: skill,
    onClose: () => setNotesOpen(false)
  }), practiceQuizOpen && skill && /*#__PURE__*/React.createElement(PracticeQuizModal, {
    skill: skill,
    onClose: () => setPracticeQuizOpen(false)
  }));
}
const PRACTICE_QUIZ_LEVEL_LABEL = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced'
};

// The real 15-20 question practice quiz behind the Study Resources "Quizzes"
// card (see lib/practiceQuiz.js) — purely a study aid, doesn't gate anything
// in the profile. Difficulty is picked server-side from real signals (already
// verified vs. already engaged vs. neither), never guessed here. One question
// at a time with a progress bar since 15-20 at once would be a wall of text;
// ends with a full per-question review (your answer, correct answer, why).
function PracticeQuizModal({
  skill,
  onClose
}) {
  const [state, setState] = useState('loading'); // loading | quiz | unavailable | grading | result | error
  const [questions, setQuestions] = useState(null);
  const [level, setLevel] = useState('beginner');
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [why, setWhy] = useState(null);
  const load = regenerate => {
    setState('loading');
    setError('');
    setIdx(0);
    setAnswers({});
    setResult(null);
    api('/skills/practice-quiz/' + encodeURIComponent(skill) + (regenerate ? '?regenerate=true' : ''), {
      method: 'POST'
    }).then(d => {
      if (d.mode === 'unavailable') {
        setWhy({
          reason: d.reason,
          message: d.message,
          detail: d.detail
        });
        setState('unavailable');
        return;
      }
      setQuestions(d.questions);
      setLevel(d.level);
      setState('quiz');
    }).catch(e => {
      setError(e.message);
      setState('error');
    });
  };
  useEffect(() => {
    load(false);
  }, [skill]);
  const current = questions && questions[idx];
  const selected = answers[idx];
  const submitQuiz = async () => {
    setState('grading');
    setError('');
    try {
      const answersArr = questions.map((_, i) => answers[i] ?? -1);
      const d = await api('/skills/practice-quiz/' + encodeURIComponent(skill) + '/submit', {
        method: 'POST',
        body: {
          answers: answersArr
        }
      });
      setResult(d);
      setState('result');
    } catch (e) {
      setError(e.message);
      setState('error');
    }
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-50 bg-black/70 overflow-y-auto",
    onClick: onClose
  }, /*#__PURE__*/React.createElement("div", {
    className: "min-h-screen flex items-center justify-center p-4"
  }, /*#__PURE__*/React.createElement("div", {
    onClick: e => e.stopPropagation(),
    className: "max-w-xl w-full"
  }, /*#__PURE__*/React.createElement("div", {
    className: "modal-panel rounded-2xl p-7 max-h-[85vh] overflow-y-auto"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-1"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-xs uppercase tracking-wider text-indigo-300/80 font-medium"
  }, "Practice Quiz"), /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    className: "text-[--text-dim] hover:text-white text-sm"
  }, "\u2715")), /*#__PURE__*/React.createElement("h3", {
    className: "font-display font-bold text-xl text-white mb-4"
  }, skill), state === 'loading' && /*#__PURE__*/React.createElement(Spinner, {
    label: "Generating a real practice quiz\u2026"
  }), state === 'error' && /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  }), state === 'unavailable' && /*#__PURE__*/React.createElement("div", {
    className: "rounded-xl p-4 bg-amber-400/[0.07] border border-amber-400/25"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-[14px] font-semibold text-amber-300 mb-1"
  }, why && why.reason === 'no-key' ? 'AI is turned off' : 'Could not create the quiz this time'), /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-[--text-dim]"
  }, why && why.message || "The AI service didn't return a quiz. Try again in a moment."), /*#__PURE__*/React.createElement("div", {
    className: "text-[12.5px] text-[--text-faint] mt-2"
  }, "Practice questions are written fresh by AI, so nothing made-up is shown in their place."), why && why.detail && /*#__PURE__*/React.createElement("div", {
    className: "text-[11.5px] text-[--text-faint] mt-2 font-mono-num break-all"
  }, "Details: ", why.detail), (!why || why.reason !== 'no-key') && /*#__PURE__*/React.createElement(Btn, {
    className: "mt-4 !py-2",
    onClick: () => load(true)
  }, "Try again")), state === 'quiz' && current && /*#__PURE__*/React.createElement("div", {
    className: "space-y-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-3"
  }, /*#__PURE__*/React.createElement(Chip, {
    tone: "accent"
  }, PRACTICE_QUIZ_LEVEL_LABEL[level] || 'Beginner', " level"), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-[--text-faint]"
  }, "Question ", idx + 1, " of ", questions.length)), /*#__PURE__*/React.createElement("div", {
    className: "h-1.5 rounded-full bg-white/10 overflow-hidden"
  }, /*#__PURE__*/React.createElement("div", {
    className: "h-full grad-bg rounded-full transition-all",
    style: {
      width: (idx + 1) / questions.length * 100 + '%'
    }
  })), /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-white font-medium"
  }, current.question), /*#__PURE__*/React.createElement("div", {
    className: "space-y-1.5"
  }, current.options.map((opt, oi) => /*#__PURE__*/React.createElement("label", {
    key: oi,
    className: `flex items-center gap-2 px-3 py-2 rounded-lg text-sm cursor-pointer ${selected === oi ? 'bg-indigo-400/20 text-white' : 'bg-white/5 text-[--text-dim] hover:bg-white/10'}`
  }, /*#__PURE__*/React.createElement("input", {
    type: "radio",
    name: `pq${idx}`,
    className: "accent-indigo-400",
    checked: selected === oi,
    onChange: () => setAnswers(prev => ({
      ...prev,
      [idx]: oi
    }))
  }), opt))), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, idx > 0 && /*#__PURE__*/React.createElement(Btn, {
    variant: "subtle",
    onClick: () => setIdx(idx - 1)
  }, "Back"), idx < questions.length - 1 ? /*#__PURE__*/React.createElement(Btn, {
    className: "flex-1",
    disabled: selected == null,
    onClick: () => setIdx(idx + 1)
  }, "Next") : /*#__PURE__*/React.createElement(Btn, {
    className: "flex-1",
    disabled: Object.keys(answers).length < questions.length,
    onClick: submitQuiz
  }, "Submit Quiz"))), state === 'grading' && /*#__PURE__*/React.createElement(Spinner, {
    label: "Grading\u2026"
  }), state === 'result' && result && /*#__PURE__*/React.createElement("div", {
    className: "space-y-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-center py-2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-4xl font-display font-bold text-white"
  }, result.score, "%"), /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-[--text-dim] mt-1"
  }, result.correctCount, " of ", result.total, " correct \xB7 ", PRACTICE_QUIZ_LEVEL_LABEL[result.level] || 'Beginner', " level")), /*#__PURE__*/React.createElement("div", {
    className: "space-y-3"
  }, result.breakdown.map((b, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    className: `rounded-xl p-3 border ${b.correct ? 'bg-emerald-400/5 border-emerald-400/20' : 'bg-rose-500/5 border-rose-500/20'}`
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-white font-medium mb-1"
  }, i + 1, ". ", b.question), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-[--text-dim]"
  }, "Your answer: ", /*#__PURE__*/React.createElement("span", {
    className: b.correct ? 'text-emerald-300' : 'text-rose-300'
  }, b.givenIndex >= 0 ? b.options[b.givenIndex] : '(skipped)')), !b.correct && /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-emerald-300 mt-0.5"
  }, "Correct: ", b.options[b.correctIndex]), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-[--text-faint] mt-1.5"
  }, b.explanation)))), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, /*#__PURE__*/React.createElement(Btn, {
    variant: "subtle",
    className: "flex-1",
    onClick: () => load(true)
  }, "\uD83D\uDD04 New Quiz"), /*#__PURE__*/React.createElement(Btn, {
    className: "flex-1",
    onClick: onClose
  }, "Done")))))));
}

// Real study notes for a skill — a genuine AI-written cheat sheet, cached
// server-side per skill, with an honest rule-based fallback (a checklist
// pointing at this page's real links) when AI is unavailable. See
// lib/skillNotes.js.
function SkillNotesModal({
  skill,
  onClose
}) {
  const [sections, setSections] = useState(null);
  const [source, setSource] = useState('rule-based');
  const [error, setError] = useState('');
  const [regenerating, setRegenerating] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const load = regenerate => {
    if (regenerate) setRegenerating(true);
    return api('/skills/notes/' + encodeURIComponent(skill) + (regenerate ? '?regenerate=true' : '')).then(d => {
      setSections(d.sections);
      setSource(d.source);
    }).catch(e => setError(e.message)).finally(() => setRegenerating(false));
  };
  useEffect(() => {
    load(false);
  }, [skill]);

  // Exports the exact notes currently shown (same server-cached content) as
  // a real PDF — regenerates it server-side first if nothing was cached yet.
  const downloadPdf = async () => {
    setDownloading(true);
    setError('');
    try {
      await downloadFile('/skills/notes/' + encodeURIComponent(skill) + '/download/pdf', {}, `${skill.replace(/[^a-z0-9]+/gi, '-')}-notes.pdf`);
    } catch (e) {
      setError(e.message);
    } finally {
      setDownloading(false);
    }
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-50 bg-black/75 overflow-y-auto scrollbar-thin",
    onClick: onClose
  }, /*#__PURE__*/React.createElement("div", {
    className: "min-h-screen flex items-center justify-center p-4"
  }, /*#__PURE__*/React.createElement("div", {
    onClick: e => e.stopPropagation(),
    className: "max-w-xl w-full my-8"
  }, /*#__PURE__*/React.createElement("div", {
    className: "modal-panel rounded-2xl p-7 max-h-[85vh] overflow-y-auto"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-5"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-[11px] font-semibold tracking-widest uppercase text-indigo-300/70 mb-1"
  }, "Study Notes"), /*#__PURE__*/React.createElement("h3", {
    className: "font-display font-bold text-white text-2xl leading-tight"
  }, skill)), /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    className: "shrink-0 w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-[--text-dim] hover:text-white text-sm"
  }, "\u2715")), !sections && !error && /*#__PURE__*/React.createElement(Spinner, null), error && /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  }), sections && /*#__PURE__*/React.createElement("div", {
    className: "space-y-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between"
  }, /*#__PURE__*/React.createElement(Chip, {
    tone: source === 'ai' ? 'accent' : 'neutral'
  }, source === 'ai' ? '✨ AI-generated' : '📋 Starter checklist'), /*#__PURE__*/React.createElement("button", {
    onClick: () => load(true),
    disabled: regenerating,
    className: "text-xs font-medium text-[--text-faint] hover:text-white disabled:opacity-50 transition-colors"
  }, regenerating ? 'Regenerating…' : '🔄 Regenerate')), sections.map((sec, i) => /*#__PURE__*/React.createElement("div", {
    key: i
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-display font-semibold text-white text-[15px] mb-2.5 pb-2 border-b border-white/10"
  }, sec.heading), /*#__PURE__*/React.createElement("ul", {
    className: "space-y-2"
  }, sec.bullets.map((b, bi) => /*#__PURE__*/React.createElement("li", {
    key: bi,
    className: "text-[13.5px] leading-relaxed text-[--text-dim] flex gap-2.5"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-indigo-300 shrink-0 mt-0.5"
  }, "\u25C6"), /*#__PURE__*/React.createElement("span", null, b)))))), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, /*#__PURE__*/React.createElement(Btn, {
    variant: "primary",
    className: "flex-1",
    onClick: downloadPdf,
    disabled: downloading
  }, downloading ? 'Preparing PDF…' : '⬇ Download PDF'), /*#__PURE__*/React.createElement(Btn, {
    variant: "subtle",
    onClick: onClose
  }, "Close")))))));
}

// Verifies real understanding of a skill before it's added to the student's
// verified profile (which is what moves it from Missing to Have everywhere
// in the app). Prefers a fresh AI-generated quiz; if AI is off, falls back
// to an honest self-report confirmation instead of faking a quiz.
function SkillQuizModal({
  skill,
  onClose,
  onAdded
}) {
  const [state, setState] = useState('loading'); // loading | quiz | self-declared | grading | passed | failed | error
  const [questions, setQuestions] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [checks, setChecks] = useState({
    material: false,
    practice: false,
    explain: false
  });
  const [error, setError] = useState('');
  const [aiWhy, setAiWhy] = useState(null);
  useEffect(() => {
    api('/skills/quiz/' + encodeURIComponent(skill), {
      method: 'POST'
    }).then(d => {
      if (d.mode === 'already-have') {
        onAdded();
        onClose();
        return;
      }
      if (d.mode === 'self-declared') {
        setAiWhy(d.message || null);
        setState('self-declared');
        return;
      }
      setQuestions(d.questions);
      setState('quiz');
    }).catch(e => {
      setError(e.message);
      setState('error');
    });
  }, [skill]);
  const submitQuiz = async () => {
    setState('grading');
    setError('');
    try {
      const answersArr = questions.map((_, i) => answers[i] ?? -1);
      const d = await api('/skills/quiz/' + encodeURIComponent(skill) + '/submit', {
        method: 'POST',
        body: {
          answers: answersArr
        }
      });
      setResult(d);
      if (d.passed) {
        setState('passed');
        onAdded();
        pingNotifications();
      } else {
        setState('failed');
      }
    } catch (e) {
      setError(e.message);
      setState('error');
    }
  };
  const submitSelfDeclare = async () => {
    if (!(checks.material && checks.practice && checks.explain)) {
      setError('Please confirm all three before adding.');
      return;
    }
    setState('grading');
    setError('');
    try {
      await api('/skills/self-declare/' + encodeURIComponent(skill), {
        method: 'POST',
        body: {
          confirmed: true
        }
      });
      setState('passed');
      onAdded();
      pingNotifications();
    } catch (e) {
      setError(e.message);
      setState('error');
    }
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4",
    onClick: onClose
  }, /*#__PURE__*/React.createElement("div", {
    onClick: e => e.stopPropagation(),
    className: "max-w-xl w-full"
  }, /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "max-h-[85vh] overflow-y-auto"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-4"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display font-semibold text-white"
  }, "Verify ", skill), /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    className: "text-[--text-dim] hover:text-white text-sm"
  }, "\u2715")), state === 'loading' && /*#__PURE__*/React.createElement(Spinner, null), state === 'error' && /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  }), state === 'quiz' && questions && /*#__PURE__*/React.createElement("div", {
    className: "space-y-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-[--text-dim]"
  }, "Answer these to prove real understanding \u2014 pass 70%+ and ", skill, " gets added to your verified skills."), questions.map((q, i) => /*#__PURE__*/React.createElement("div", {
    key: i
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-white font-medium mb-2"
  }, i + 1, ". ", q.question), /*#__PURE__*/React.createElement("div", {
    className: "space-y-1.5"
  }, q.options.map((opt, oi) => /*#__PURE__*/React.createElement("label", {
    key: oi,
    className: `flex items-center gap-2 px-3 py-2 rounded-lg text-sm cursor-pointer ${answers[i] === oi ? 'bg-indigo-400/20 text-white' : 'bg-white/5 text-[--text-dim] hover:bg-white/10'}`
  }, /*#__PURE__*/React.createElement("input", {
    type: "radio",
    name: `q${i}`,
    className: "accent-indigo-400",
    checked: answers[i] === oi,
    onChange: () => setAnswers(prev => ({
      ...prev,
      [i]: oi
    }))
  }), opt))))), /*#__PURE__*/React.createElement(Btn, {
    onClick: submitQuiz,
    disabled: Object.keys(answers).length < questions.length,
    className: "w-full"
  }, "Submit Quiz")), state === 'self-declared' && /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-[--text-dim] bg-white/5 rounded-xl p-3"
  }, aiWhy ? aiWhy + ' Until then, confirm honestly instead:' : "The AI quiz isn't available right now, so confirm honestly instead:"), [['material', 'I actually watched/read the study material for this skill'], ['practice', 'I completed a real practice exercise or the mini project'], ['explain', 'I can explain the basics of this skill without notes']].map(([key, label]) => /*#__PURE__*/React.createElement("label", {
    key: key,
    className: "flex items-start gap-2 text-sm text-[--text-dim]"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    className: "mt-1 accent-indigo-400",
    checked: checks[key],
    onChange: e => setChecks(prev => ({
      ...prev,
      [key]: e.target.checked
    }))
  }), label)), error && /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-amber-300"
  }, error), /*#__PURE__*/React.createElement(Btn, {
    onClick: submitSelfDeclare,
    className: "w-full"
  }, "Add to My Skills")), state === 'grading' && /*#__PURE__*/React.createElement(Spinner, null), state === 'passed' && /*#__PURE__*/React.createElement("div", {
    className: "text-center py-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-3xl mb-2"
  }, "\uD83C\uDF89"), /*#__PURE__*/React.createElement("div", {
    className: "text-white font-semibold mb-1"
  }, skill, " added to your verified skills"), result && /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-[--text-dim]"
  }, "Scored ", result.score, "% (", result.correctCount, "/", result.total, ")"), /*#__PURE__*/React.createElement(Btn, {
    variant: "subtle",
    className: "mt-4",
    onClick: onClose
  }, "Close")), state === 'failed' && result && /*#__PURE__*/React.createElement("div", {
    className: "text-center py-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-3xl mb-2"
  }, "\uD83D\uDCDA"), /*#__PURE__*/React.createElement("div", {
    className: "text-white font-semibold mb-1"
  }, "Scored ", result.score, "% (", result.correctCount, "/", result.total, ") \u2014 not quite 70% yet"), /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-[--text-dim] mb-4"
  }, "Review the resources above and try again when ready."), /*#__PURE__*/React.createElement(Btn, {
    variant: "subtle",
    onClick: onClose
  }, "Close")))));
}
function ProjectSubmitForm({
  project,
  onDone
}) {
  const [text, setText] = useState(project.review ? project.review.submissionText || '' : '');
  const [url, setUrl] = useState(project.review ? project.review.submissionUrl || '' : '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const submit = async () => {
    if (text.trim().length < 20) {
      setError('Describe what you built in a bit more detail (at least 20 characters).');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const d = await api('/skills/projects/' + encodeURIComponent(project.name) + '/submit', {
        method: 'POST',
        body: {
          submissionText: text,
          submissionUrl: url
        }
      });
      if (d.repoWarning) setError('Note: ' + d.repoWarning + ' — reviewed your description without repo data.');
      onDone();
      pingNotifications();
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "mt-3 space-y-3"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs text-[--text-dim] block mb-1"
  }, "What did you build? Describe your approach, the tech you used, a challenge you hit, and the result."), /*#__PURE__*/React.createElement("textarea", {
    value: text,
    onChange: e => setText(e.target.value),
    rows: 5,
    className: "w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder:text-[--text-dim]",
    placeholder: "I built this using React and Node... I structured it as... The hardest part was... In the end it..."
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs text-[--text-dim] block mb-1"
  }, "GitHub repo link (optional, but strengthens the review)"), /*#__PURE__*/React.createElement("input", {
    value: url,
    onChange: e => setUrl(e.target.value),
    type: "text",
    className: "w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder:text-[--text-dim]",
    placeholder: "https://github.com/you/your-repo"
  })), error && /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-amber-300"
  }, error), /*#__PURE__*/React.createElement(Btn, {
    variant: "primary",
    className: "!py-2 !px-4 text-xs",
    onClick: submit,
    disabled: loading
  }, loading ? 'Analyzing…' : '🤖 Submit for AI Review'));
}
function ProjectCard({
  p,
  onChanged
}) {
  const [open, setOpen] = useState(false);
  return /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-2"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display font-semibold text-white"
  }, p.name), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, p.review && /*#__PURE__*/React.createElement(Chip, {
    tone: "accent"
  }, p.review.score, "%"), p.completed && /*#__PURE__*/React.createElement(Chip, {
    tone: "success"
  }, "Completed"))), /*#__PURE__*/React.createElement("p", {
    className: "text-sm text-[--text-dim] mb-3"
  }, p.desc), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2 mb-4"
  }, p.tags.map(t => /*#__PURE__*/React.createElement(Chip, {
    key: t
  }, t))), p.review && !open && /*#__PURE__*/React.createElement("div", {
    className: "mb-3"
  }, /*#__PURE__*/React.createElement(AnalysisResultCard, {
    result: p.review
  })), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, /*#__PURE__*/React.createElement(Btn, {
    variant: p.review ? 'subtle' : 'primary',
    className: "!py-2 !px-3 text-xs",
    onClick: () => setOpen(o => !o)
  }, p.review ? open ? 'Hide form' : '↺ Resubmit for review' : '🤖 Submit for AI Review')), open && /*#__PURE__*/React.createElement(ProjectSubmitForm, {
    project: p,
    onDone: () => {
      setOpen(false);
      onChanged();
    }
  }));
}
function ProjectsPage() {
  const [projects, setProjects] = useState(null);
  const [level, setLevel] = useState('Beginner');
  const [error, setError] = useState('');
  const load = () => api('/skills/projects').then(d => setProjects(d.projects)).catch(e => setError(e.message));
  useEffect(() => {
    load();
  }, []);
  if (error) return /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  });
  if (!projects) return /*#__PURE__*/React.createElement(Spinner, null);
  return /*#__PURE__*/React.createElement("div", {
    className: "page-enter"
  }, /*#__PURE__*/React.createElement(PageHeader, {
    title: "Project Recommendations",
    subtitle: "Build a portfolio that matches your target role \u2014 submit your work for a real AI review with a percentage score."
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 mb-6"
  }, Object.keys(projects).map(l => /*#__PURE__*/React.createElement("button", {
    key: l,
    onClick: () => setLevel(l),
    className: `px-4 py-2 rounded-xl text-sm font-medium ${level === l ? 'grad-bg text-white' : 'bg-white/5 text-[--text-dim] hover:bg-white/10'}`
  }, l))), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 md:grid-cols-2 gap-5"
  }, projects[level].map(p => /*#__PURE__*/React.createElement(ProjectCard, {
    key: p.name,
    p: p,
    onChanged: load
  }))));
}

// One question's expandable editor: language switcher + code textarea,
// autosaved to the account a moment after the student stops typing.
// Lazily loads real SQLite-compiled-to-WebAssembly (sql.js), once per page
// load, only when a student actually runs a SQL question — genuinely free
// forever, no API, no key, no rate limit, since it all runs in the browser.
let sqlJsPromise = null;
function loadSqlJs() {
  if (sqlJsPromise) return sqlJsPromise;
  sqlJsPromise = new Promise((resolve, reject) => {
    if (window.initSqlJs) {
      window.initSqlJs({
        locateFile: f => '/vendor/' + f
      }).then(resolve).catch(reject);
      return;
    }
    const script = document.createElement('script');
    script.src = '/vendor/sql-wasm.js';
    script.onload = () => window.initSqlJs({
      locateFile: f => '/vendor/' + f
    }).then(resolve).catch(reject);
    script.onerror = () => reject(new Error('Failed to load the SQL engine (sql-wasm.js)'));
    document.body.appendChild(script);
  });
  return sqlJsPromise;
}

// Runs the student's query for real against a fresh in-memory SQLite
// database seeded with the question's schema + sample rows.
async function runSqlQuery(seed, query) {
  const SQL = await loadSqlJs();
  const db = new SQL.Database();
  try {
    if (seed) db.run(seed);
    const results = db.exec(query);
    if (!results.length) return {
      stdout: '(query ran, no rows returned)',
      stderr: '',
      status: 'Accepted'
    };
    const {
      columns,
      values
    } = results[0];
    const widths = columns.map((c, i) => Math.max(String(c).length, ...values.map(r => String(r[i]).length)));
    const row = cells => cells.map((c, i) => String(c).padEnd(widths[i])).join('  ');
    const table = [row(columns), widths.map(w => '-'.repeat(w)).join('  '), ...values.map(row)].join('\n');
    return {
      stdout: table,
      stderr: '',
      status: 'Accepted'
    };
  } catch (e) {
    return {
      stdout: '',
      stderr: e.message,
      status: 'Error'
    };
  } finally {
    db.close();
  }
}

// Real syntax highlighting (CodeMirror 5, MIT-licensed) for the Coding
// Practice editor — lazily loaded only when a question is actually
// expanded, same pattern as loadSqlJs()/loadFaceModel() above. Core script
// first (attaches window.CodeMirror), then the 3 language-mode scripts +
// bracket-matching addon in parallel; the CSS is loaded statically in
// index.html since it's tiny.
let cmCorePromise = null;
function loadCodeMirror() {
  if (cmCorePromise) return cmCorePromise;
  const loadScript = src => new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error('Failed to load ' + src));
    document.body.appendChild(s);
  });
  cmCorePromise = (async () => {
    if (!window.CodeMirror) await loadScript('/vendor/codemirror.js');
    await Promise.all([loadScript('/vendor/cm-mode-python.js'), loadScript('/vendor/cm-mode-clike.js'), loadScript('/vendor/cm-mode-sql.js'), loadScript('/vendor/cm-addon-matchbrackets.js')]);
    return window.CodeMirror;
  })();
  return cmCorePromise;
}
const CM_MODE_BY_LANG = {
  Python: 'python',
  Java: 'text/x-java',
  C: 'text/x-csrc',
  'C++': 'text/x-c++src',
  'C#': 'text/x-csharp',
  SQL: 'text/x-sql'
};

// Thin imperative wrapper around a CodeMirror instance — kept as a small
// standalone component since CodeMirror manages its own DOM and can't be
// driven as a normal controlled React input. `value`/`language` changes
// coming from outside (switching languages, loading saved code) are pushed
// in via effects; keystrokes flow back out through onChange.
function CodeEditor({
  value,
  language,
  onChange
}) {
  const containerRef = useRef(null);
  const cmRef = useRef(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    loadCodeMirror().then(CM => {
      if (cancelled || !containerRef.current) return;
      const cm = CM(containerRef.current, {
        value,
        mode: CM_MODE_BY_LANG[language] || 'text/plain',
        theme: 'dracula',
        lineNumbers: true,
        matchBrackets: true,
        indentUnit: 4,
        tabSize: 4,
        viewportMargin: Infinity
      });
      cm.on('change', instance => onChange(instance.getValue()));
      cmRef.current = cm;
      setReady(true);
    }).catch(() => {});
    return () => {
      cancelled = true;
      cmRef.current = null;
    };
    // eslint-disable-next-line
  }, []);
  useEffect(() => {
    if (cmRef.current && cmRef.current.getValue() !== value) cmRef.current.setValue(value);
  }, [value]);
  useEffect(() => {
    if (cmRef.current) cmRef.current.setOption('mode', CM_MODE_BY_LANG[language] || 'text/plain');
  }, [language]);
  return /*#__PURE__*/React.createElement("div", {
    className: "cm-wrap"
  }, /*#__PURE__*/React.createElement("div", {
    ref: containerRef
  }), !ready && /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-[--text-faint] p-3 bg-black/40"
  }, "Loading editor\u2026"));
}
function CodingQuestionEditor({
  q,
  onSaved
}) {
  const [language, setLanguage] = useState(q.savedLanguage && q.languages.includes(q.savedLanguage) ? q.savedLanguage : q.languages[0]);
  const [code, setCode] = useState(q.savedLanguage === language && q.savedCode != null ? q.savedCode : q.starters[language]);
  const [status, setStatus] = useState(''); // '', 'saving', 'saved'
  const saveTimer = useRef(null);
  const [stdin, setStdin] = useState('');
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState(null); // { enabled, stdout, stderr, compileOutput, status, time, memory, error }
  const [copied, setCopied] = useState(false);
  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (e) {/* clipboard permission denied — silently ignore, not critical */}
  };
  const runCode = async () => {
    setRunning(true);
    setRunResult(null);
    try {
      if (language === 'SQL') {
        const r = await runSqlQuery(q.sqlSeed, code);
        setRunResult({
          enabled: true,
          ...r
        });
      } else {
        const d = await api(`/coding/${q.id}/execute`, {
          method: 'POST',
          body: {
            code,
            language,
            stdin
          }
        });
        setRunResult(d);
      }
    } catch (e) {
      setRunResult({
        enabled: true,
        error: e.message
      });
    } finally {
      setRunning(false);
    }
  };

  // Switching languages: show saved code for that language if we have it
  // (only possible if it was the last-saved language), otherwise the
  // language's starter template.
  const changeLanguage = lang => {
    setLanguage(lang);
    setCode(q.savedLanguage === lang && q.savedCode != null ? q.savedCode : q.starters[lang]);
  };
  const scheduleSave = (nextCode, lang) => {
    setStatus('saving');
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        await api(`/coding/${q.id}/code`, {
          method: 'POST',
          body: {
            code: nextCode,
            language: lang
          }
        });
        setStatus('saved');
        onSaved(q.id, nextCode, lang);
      } catch (e) {
        setStatus('');
      }
    }, 700);
  };
  const onCodeChange = val => {
    setCode(val);
    scheduleSave(val, language);
  };
  const onLanguageChange = lang => {
    changeLanguage(lang);
    scheduleSave(code, lang);
  };
  useEffect(() => () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
  }, []);
  return /*#__PURE__*/React.createElement("div", {
    className: "mt-3 pt-3 border-t border-white/10",
    onClick: e => e.stopPropagation()
  }, q.prompt && /*#__PURE__*/React.createElement("p", {
    className: "text-sm text-[--text-dim] mb-3"
  }, q.prompt), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-2 flex-wrap gap-2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex gap-1.5"
  }, q.languages.map(lang => /*#__PURE__*/React.createElement("button", {
    key: lang,
    onClick: () => onLanguageChange(lang),
    className: `px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${language === lang ? 'grad-bg text-white' : 'bg-white/5 text-[--text-dim] hover:bg-white/10'}`
  }, lang))), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-3"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-xs text-[--text-dim]"
  }, status === 'saving' ? 'Saving…' : status === 'saved' ? 'Saved ✓' : ''), /*#__PURE__*/React.createElement("button", {
    onClick: copyCode,
    className: "text-xs font-medium px-3 py-1.5 rounded-lg bg-white/5 text-[--text-dim] hover:bg-white/10 hover:text-white transition-colors"
  }, copied ? 'Copied ✓' : '⧉ Copy'))), /*#__PURE__*/React.createElement(CodeEditor, {
    value: code,
    language: language,
    onChange: onCodeChange
  }), language !== 'SQL' && /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-[--text-faint] mt-2"
  }, "Your code runs exactly as written \u2014 add a call to your function and print the result (e.g. ", /*#__PURE__*/React.createElement("code", {
    className: "bg-white/10 px-1 rounded"
  }, "print(two_sum([2,7,11,15], 9))"), ") to see output below."), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-3 mt-3"
  }, /*#__PURE__*/React.createElement(Btn, {
    variant: "primary",
    className: "!py-2 !px-4 text-xs",
    onClick: runCode,
    disabled: running
  }, running ? 'Running…' : '▶ Run Code'), language !== 'SQL' && /*#__PURE__*/React.createElement("input", {
    value: stdin,
    onChange: e => setStdin(e.target.value),
    placeholder: "stdin (optional)",
    className: "flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white placeholder:text-[--text-faint]"
  })), runResult && /*#__PURE__*/React.createElement("div", {
    className: "mt-3"
  }, runResult.enabled === false && /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-[--text-dim] bg-white/5 rounded-xl p-4"
  }, "Real execution needs a free OnlineCompiler.io API key (genuinely free up to 1M requests/month, no credit card) \u2014 sign up with Google at", ' ', /*#__PURE__*/React.createElement("a", {
    href: "https://api.onlinecompiler.io",
    target: "_blank",
    rel: "noopener noreferrer",
    className: "text-indigo-300 underline"
  }, "api.onlinecompiler.io"), ", create an API key, then add ", /*#__PURE__*/React.createElement("code", {
    className: "text-xs bg-white/10 px-1.5 py-0.5 rounded"
  }, "COMPILER_API_KEY"), " to your ", /*#__PURE__*/React.createElement("code", {
    className: "text-xs bg-white/10 px-1.5 py-0.5 rounded"
  }, ".env"), "."), runResult.error && /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-amber-300 bg-amber-400/10 rounded-xl p-4"
  }, runResult.error), runResult.enabled && !runResult.error && /*#__PURE__*/React.createElement("div", {
    className: "rounded-xl bg-black/40 border border-white/10 p-4 font-mono text-xs space-y-2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between text-[--text-faint]"
  }, /*#__PURE__*/React.createElement("span", null, runResult.status), runResult.time && /*#__PURE__*/React.createElement("span", null, runResult.time, "s \xB7 ", runResult.memory ? Math.round(runResult.memory / 1024) + ' MB' : '')), runResult.compileOutput && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-amber-300 mb-1"
  }, "Compile output"), /*#__PURE__*/React.createElement("pre", {
    className: "whitespace-pre-wrap text-amber-200"
  }, runResult.compileOutput)), runResult.stdout && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-emerald-300 mb-1"
  }, "stdout"), /*#__PURE__*/React.createElement("pre", {
    className: "whitespace-pre-wrap text-[--text]"
  }, runResult.stdout)), runResult.stderr && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-rose-300 mb-1"
  }, "stderr"), /*#__PURE__*/React.createElement("pre", {
    className: "whitespace-pre-wrap text-rose-200"
  }, runResult.stderr)), !runResult.stdout && !runResult.stderr && !runResult.compileOutput && /*#__PURE__*/React.createElement("div", {
    className: "text-[--text-faint]"
  }, "Ran with no output."))));
}
function CodingPage() {
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState('All');
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(null);
  const diffs = ['All', 'Easy', 'Medium', 'Hard'];
  const diffColor = {
    Easy: 'success',
    Medium: 'warning',
    Hard: 'danger'
  };
  const load = () => api('/coding').then(setData).catch(e => setError(e.message));
  useEffect(() => {
    load();
  }, []);
  const toggleSolved = async (e, id) => {
    e.stopPropagation();
    try {
      await api(`/coding/${id}/toggle`, {
        method: 'POST'
      });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  // Update local state in place after an autosave, so re-renders don't
  // reset the editor to the starter template mid-typing.
  const onSaved = (id, code, language) => {
    setData(prev => prev && {
      ...prev,
      questions: prev.questions.map(q => q.id === id ? {
        ...q,
        savedCode: code,
        savedLanguage: language
      } : q)
    });
  };
  if (error) return /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  });
  if (!data) return /*#__PURE__*/React.createElement(Spinner, null);
  const shown = filter === 'All' ? data.questions : data.questions.filter(q => q.diff === filter);
  return /*#__PURE__*/React.createElement("div", {
    className: "page-enter"
  }, /*#__PURE__*/React.createElement(PageHeader, {
    title: "Coding Practice",
    subtitle: "Click a question to open the editor and pick a language \u2014 code autosaves as you type, and Run Code actually compiles and executes it."
  }), /*#__PURE__*/React.createElement(Card, {
    className: "mb-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-sm text-[--text-dim]"
  }, "Progress"), /*#__PURE__*/React.createElement("span", {
    className: "text-sm font-bold text-white"
  }, data.solvedCount, "/", data.total, " solved")), /*#__PURE__*/React.createElement(ProgressBar, {
    value: Math.round(data.solvedCount / data.total * 100),
    tone: "success"
  })), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 mb-4"
  }, diffs.map(d => /*#__PURE__*/React.createElement("button", {
    key: d,
    onClick: () => setFilter(d),
    className: `px-4 py-2 rounded-xl text-sm font-medium ${filter === d ? 'grad-bg text-white' : 'bg-white/5 text-[--text-dim] hover:bg-white/10'}`
  }, d))), /*#__PURE__*/React.createElement("div", {
    className: "space-y-2.5"
  }, shown.map(q => /*#__PURE__*/React.createElement(Card, {
    key: q.id,
    className: "!p-4 cursor-pointer",
    onClick: () => setExpanded(x => x === q.id ? null : q.id)
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-3"
  }, /*#__PURE__*/React.createElement("span", {
    onClick: e => toggleSolved(e, q.id)
  }, q.solved ? '✅' : '⬜'), /*#__PURE__*/React.createElement("span", {
    className: "text-white text-sm font-medium"
  }, q.title), /*#__PURE__*/React.createElement(Chip, null, q.languages.length > 1 ? `${q.languages.length} languages` : q.lang)), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement(Chip, {
    tone: diffColor[q.diff]
  }, q.diff), /*#__PURE__*/React.createElement("span", {
    className: "text-[--text-dim] text-xs"
  }, expanded === q.id ? '▲' : '▼'))), expanded === q.id && /*#__PURE__*/React.createElement(CodingQuestionEditor, {
    q: q,
    onSaved: onSaved
  })))));
}
const RESUME_SECTIONS = [['summary', 'Summary'], ['education', 'Education'], ['skills', 'Skills'], ['experience', 'Experience'], ['projects', 'Projects'], ['certifications', 'Certifications']];
const DEFAULT_RESUME_SECTIONS = {
  summary: true,
  education: true,
  skills: true,
  experience: true,
  projects: true,
  certifications: true
};
function SectionHeading({
  icon,
  children,
  right
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-3"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "text-xs font-semibold tracking-widest uppercase text-indigo-300/70 flex items-center gap-1.5"
  }, icon && /*#__PURE__*/React.createElement(Icon, {
    name: icon,
    className: "w-3.5 h-3.5"
  }), children), right);
}
function LabeledInput({
  label,
  value,
  onChange,
  placeholder,
  disabled,
  className = ''
}) {
  return /*#__PURE__*/React.createElement("label", {
    className: `block ${className}`
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-[--text-faint] mb-1"
  }, label), /*#__PURE__*/React.createElement("input", {
    value: value || '',
    disabled: disabled,
    onChange: e => onChange(e.target.value),
    placeholder: placeholder || label,
    className: "w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder:text-[--text-faint] focus:border-indigo-400/50 disabled:opacity-50"
  }));
}
function ContactField({
  icon,
  value,
  placeholder,
  onChange,
  readOnly,
  className = ''
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: `flex items-center gap-2.5 bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 ${className}`
  }, /*#__PURE__*/React.createElement(Icon, {
    name: icon,
    className: "w-4 h-4 text-indigo-300 shrink-0"
  }), readOnly ? /*#__PURE__*/React.createElement("span", {
    className: "text-sm text-[--text-dim] truncate"
  }, value || '—') : /*#__PURE__*/React.createElement("input", {
    value: value || '',
    onChange: e => onChange(e.target.value),
    placeholder: placeholder,
    className: "flex-1 min-w-0 bg-transparent text-sm text-white placeholder:text-[--text-faint] focus:outline-none"
  }));
}
function emptyExperienceForm() {
  return {
    kind: 'internship',
    title: '',
    organization: '',
    location: '',
    startDate: '',
    endDate: '',
    current: false,
    description: ''
  };
}

// Manages the student's real work experience / internship entries — the one
// resume section this app has no other in-app signal for, so it's entirely
// hand-entered (unlike projects/certifications, which auto-populate from
// real platform activity).
function ExperienceManager({
  experience,
  onChange
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyExperienceForm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const openNew = () => {
    setForm(emptyExperienceForm());
    setEditingId(null);
    setError('');
    setFormOpen(true);
  };
  const openEdit = e => {
    setForm({
      kind: e.kind,
      title: e.title,
      organization: e.organization || '',
      location: e.location || '',
      startDate: e.startDate || '',
      endDate: e.endDate || '',
      current: e.current,
      description: e.description || ''
    });
    setEditingId(e.id);
    setError('');
    setFormOpen(true);
  };
  const setF = (key, value) => setForm(f => ({
    ...f,
    [key]: value
  }));
  const save = async () => {
    if (!form.title.trim()) {
      setError('A title / role is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const d = editingId ? await api('/builder/experience/' + editingId, {
        method: 'PUT',
        body: form
      }) : await api('/builder/experience', {
        method: 'POST',
        body: form
      });
      onChange(d.experience);
      setFormOpen(false);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };
  const remove = async id => {
    try {
      const d = await api('/builder/experience/' + id, {
        method: 'DELETE'
      });
      onChange(d.experience);
    } catch (e) {
      setError(e.message);
    }
  };
  return /*#__PURE__*/React.createElement("div", null, experience.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "space-y-2.5 mb-3"
  }, experience.map(e => /*#__PURE__*/React.createElement("div", {
    key: e.id,
    className: "bg-white/5 border border-white/10 rounded-xl p-3.5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-start justify-between gap-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "min-w-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 flex-wrap"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-white font-medium text-sm"
  }, e.title, e.organization ? ` — ${e.organization}` : ''), /*#__PURE__*/React.createElement(Chip, {
    tone: e.kind === 'work' ? 'success' : 'accent'
  }, e.kind === 'work' ? 'Job' : 'Internship')), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-[--text-faint] mt-0.5"
  }, [[e.startDate, e.current ? 'Present' : e.endDate].filter(Boolean).join(' – '), e.location].filter(Boolean).join('  ·  ')), e.description && /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-[--text-dim] mt-1.5"
  }, e.description)), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-1 shrink-0"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => openEdit(e),
    title: "Edit",
    className: "text-[--text-faint] hover:text-white p-1.5 rounded-lg hover:bg-white/5"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "edit",
    className: "w-3.5 h-3.5"
  })), /*#__PURE__*/React.createElement("button", {
    onClick: () => remove(e.id),
    title: "Remove",
    className: "text-[--text-faint] hover:text-rose-300 p-1.5 rounded-lg hover:bg-white/5"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "x",
    className: "w-3.5 h-3.5"
  }))))))), !experience.length && !formOpen && /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-[--text-faint] mb-3"
  }, "No experience added yet \u2014 add an internship or job below."), !formOpen ? /*#__PURE__*/React.createElement(Btn, {
    variant: "subtle",
    className: "!py-2 !px-4 text-xs",
    onClick: openNew
  }, "+ Add Experience") : /*#__PURE__*/React.createElement("div", {
    className: "bg-white/5 border border-white/10 rounded-xl p-4 space-y-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, [['internship', 'Internship'], ['work', 'Job']].map(([k, label]) => /*#__PURE__*/React.createElement("button", {
    key: k,
    onClick: () => setF('kind', k),
    className: `px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${form.kind === k ? 'grad-bg text-white' : 'bg-white/5 text-[--text-dim] hover:bg-white/10'}`
  }, label))), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 sm:grid-cols-2 gap-3"
  }, /*#__PURE__*/React.createElement(LabeledInput, {
    label: "Title / Role",
    value: form.title,
    onChange: v => setF('title', v),
    placeholder: "e.g. Frontend Developer Intern"
  }), /*#__PURE__*/React.createElement(LabeledInput, {
    label: "Organization",
    value: form.organization,
    onChange: v => setF('organization', v),
    placeholder: "Company / team name"
  }), /*#__PURE__*/React.createElement(LabeledInput, {
    label: "Location",
    value: form.location,
    onChange: v => setF('location', v),
    placeholder: "City or Remote"
  }), /*#__PURE__*/React.createElement(LabeledInput, {
    label: "Start Date",
    value: form.startDate,
    onChange: v => setF('startDate', v),
    placeholder: "e.g. Jun 2025"
  }), /*#__PURE__*/React.createElement(LabeledInput, {
    label: "End Date",
    value: form.endDate,
    onChange: v => setF('endDate', v),
    placeholder: "e.g. Aug 2025",
    disabled: form.current
  })), /*#__PURE__*/React.createElement("label", {
    className: "flex items-center gap-2 text-xs text-[--text-dim] cursor-pointer"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    className: "accent-indigo-400",
    checked: form.current,
    onChange: e => setF('current', e.target.checked)
  }), "I currently work here"), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-[--text-faint] mb-1"
  }, "Description"), /*#__PURE__*/React.createElement("textarea", {
    value: form.description,
    onChange: e => setF('description', e.target.value),
    rows: 2,
    placeholder: "What did you build, ship, or learn?",
    className: "w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder:text-[--text-faint] focus:border-indigo-400/50"
  })), error && /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-rose-300"
  }, error), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, /*#__PURE__*/React.createElement(Btn, {
    variant: "primary",
    className: "!py-2 !px-4 text-xs",
    onClick: save,
    disabled: saving
  }, saving ? 'Saving…' : editingId ? 'Save Changes' : 'Add'), /*#__PURE__*/React.createElement(Btn, {
    variant: "ghost",
    className: "!py-2 !px-4 text-xs",
    onClick: () => setFormOpen(false)
  }, "Cancel"))));
}
function BuilderPage() {
  const [data, setData] = useState(null);
  const [sections, setSections] = useState(DEFAULT_RESUME_SECTIONS);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState('');
  const [saveStatus, setSaveStatus] = useState(''); // '' | 'saving' | 'saved'
  const saveTimer = useRef(null);
  const load = () => {
    setError('');
    api('/builder/generate').then(d => {
      setData(d);
      setSections(DEFAULT_RESUME_SECTIONS);
    }).catch(e => setError(e.message));
  };
  useEffect(() => {
    load();
  }, []);
  const toggleSection = key => setSections(prev => ({
    ...prev,
    [key]: !prev[key]
  }));
  const updateField = (key, value) => setData(prev => ({
    ...prev,
    [key]: value
  }));
  const removeSkill = skill => setData(prev => ({
    ...prev,
    skills: prev.skills.filter(s => s !== skill)
  }));
  const updateBullet = (idx, text) => setData(prev => ({
    ...prev,
    projects: prev.projects.map((p, i) => i === idx ? {
      ...p,
      bullet: text
    } : p)
  }));

  // Autosaves manually-entered header/education fields back to the real
  // profile (debounced) — this is what lets "Full Stack Developer @
  // Company" phone/LinkedIn/GitHub/education persist for next time, not
  // just live in this one download.
  const saveProfilePatch = patch => {
    setSaveStatus('saving');
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        await api('/profile', {
          method: 'PUT',
          body: patch
        });
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus(''), 1500);
      } catch (e) {
        setSaveStatus('');
        setError(e.message);
      }
    }, 700);
  };
  const updateHeaderField = (key, value, profileKey) => {
    setData(prev => ({
      ...prev,
      header: {
        ...prev.header,
        [key]: value
      }
    }));
    if (profileKey) saveProfilePatch({
      [profileKey]: value
    });
  };
  const updateEducationField = (key, value, profileKey) => {
    setData(prev => ({
      ...prev,
      education: {
        ...(prev.education || {}),
        [key]: value
      }
    }));
    saveProfilePatch({
      [profileKey]: value
    });
  };
  const download = async format => {
    setDownloading(format);
    setError('');
    try {
      await downloadFile(`/builder/download/${format}`, {
        ...data,
        sections
      }, format === 'pdf' ? 'resume.pdf' : 'resume.docx');
    } catch (e) {
      setError(e.message);
    } finally {
      setDownloading('');
    }
  };
  if (error && !data) return /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  });
  if (!data) return /*#__PURE__*/React.createElement(Spinner, null);
  const edu = data.education || {};
  return /*#__PURE__*/React.createElement("div", {
    className: "page-enter"
  }, /*#__PURE__*/React.createElement(PageHeader, {
    title: "AI Resume Writing",
    subtitle: "A complete resume built from your real profile, verified skills, and completed projects \u2014 edit it your way, then download as PDF or Word."
  }), /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-4 flex-wrap gap-2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement(Chip, {
    tone: data.source === 'ai' ? 'accent' : 'neutral'
  }, data.source === 'ai' ? '✨ AI-written' : 'Rule-based'), saveStatus && /*#__PURE__*/React.createElement("span", {
    className: "text-xs text-[--text-faint]"
  }, saveStatus === 'saving' ? 'Saving…' : 'Saved ✓')), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, /*#__PURE__*/React.createElement(Btn, {
    variant: "ghost",
    onClick: load
  }, "\u2728 Regenerate with AI"), /*#__PURE__*/React.createElement(Btn, {
    variant: "subtle",
    onClick: () => download('pdf'),
    disabled: !!downloading
  }, downloading === 'pdf' ? 'Building…' : '⬇ Download PDF'), /*#__PURE__*/React.createElement(Btn, {
    variant: "subtle",
    onClick: () => download('docx'),
    disabled: !!downloading
  }, downloading === 'docx' ? 'Building…' : '⬇ Download Word'))), /*#__PURE__*/React.createElement(Card, {
    className: "max-w-3xl mb-5",
    hover: false
  }, /*#__PURE__*/React.createElement("h3", {
    className: "text-xs font-semibold tracking-widest uppercase text-indigo-300/70 mb-3"
  }, "Build it your way \u2014 choose what to include"), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-x-5 gap-y-2"
  }, RESUME_SECTIONS.map(([key, label]) => /*#__PURE__*/React.createElement("label", {
    key: key,
    className: "flex items-center gap-2 text-sm text-[--text-dim] cursor-pointer"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    className: "accent-indigo-400",
    checked: sections[key],
    onChange: () => toggleSection(key)
  }), label))), /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-[--text-faint] mt-3"
  }, "Every field below is editable \u2014 contact info and education save automatically to your profile as you type.")), /*#__PURE__*/React.createElement(Card, {
    className: "max-w-3xl overflow-hidden",
    hover: false
  }, /*#__PURE__*/React.createElement("div", {
    className: "h-1.5 -mx-6 -mt-6 mb-6 grad-bg"
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex items-start gap-4 mb-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-16 h-16 rounded-2xl grad-bg flex items-center justify-center text-2xl font-bold glow-sm shrink-0"
  }, (data.header.name || '?')[0]), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 min-w-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-baseline justify-between flex-wrap gap-2"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "font-display text-2xl font-bold text-white"
  }, data.header.name), /*#__PURE__*/React.createElement(Chip, {
    tone: "accent"
  }, "Target: ", data.header.targetRole)))), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-6"
  }, /*#__PURE__*/React.createElement(ContactField, {
    icon: "mail",
    value: data.header.email,
    readOnly: true
  }), /*#__PURE__*/React.createElement(ContactField, {
    icon: "phone",
    value: data.header.phone,
    placeholder: "Phone number",
    onChange: v => updateHeaderField('phone', v, 'phone')
  }), /*#__PURE__*/React.createElement(ContactField, {
    icon: "pin",
    value: data.header.location,
    placeholder: "City, State",
    onChange: v => updateHeaderField('location', v, 'preferredLocation')
  }), /*#__PURE__*/React.createElement(ContactField, {
    icon: "link",
    value: data.header.linkedin,
    placeholder: "linkedin.com/in/you",
    onChange: v => updateHeaderField('linkedin', v, 'linkedinUrl')
  }), /*#__PURE__*/React.createElement(ContactField, {
    icon: "link",
    value: data.header.github,
    placeholder: "github.com/you",
    onChange: v => updateHeaderField('github', v, 'githubUrl')
  }), /*#__PURE__*/React.createElement(ContactField, {
    icon: "pin",
    value: data.header.address,
    placeholder: "Full address (optional)",
    onChange: v => updateHeaderField('address', v, 'address')
  })), sections.summary && /*#__PURE__*/React.createElement("div", {
    className: "mb-6"
  }, /*#__PURE__*/React.createElement(SectionHeading, {
    icon: "sparkles"
  }, "Summary / Objective"), /*#__PURE__*/React.createElement("textarea", {
    value: data.summary,
    onChange: e => updateField('summary', e.target.value),
    rows: 3,
    className: "w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-[--text-dim] leading-relaxed focus:border-indigo-400/50"
  })), sections.education && /*#__PURE__*/React.createElement("div", {
    className: "mb-6"
  }, /*#__PURE__*/React.createElement(SectionHeading, {
    icon: "book-open"
  }, "Education"), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 sm:grid-cols-2 gap-3"
  }, /*#__PURE__*/React.createElement(LabeledInput, {
    label: "College / University",
    value: edu.college,
    onChange: v => updateEducationField('college', v, 'college')
  }), /*#__PURE__*/React.createElement(LabeledInput, {
    label: "Department",
    value: edu.department,
    onChange: v => updateEducationField('department', v, 'department')
  }), /*#__PURE__*/React.createElement(LabeledInput, {
    label: "Graduation Year",
    value: edu.graduationYear,
    onChange: v => updateEducationField('graduationYear', v, 'graduationYear')
  }), /*#__PURE__*/React.createElement(LabeledInput, {
    label: "CGPA",
    value: edu.cgpa,
    onChange: v => updateEducationField('cgpa', v, 'cgpa')
  }))), sections.skills && /*#__PURE__*/React.createElement("div", {
    className: "mb-6"
  }, /*#__PURE__*/React.createElement(SectionHeading, {
    icon: "target"
  }, "Technical Skills"), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2"
  }, data.skills.length ? data.skills.map(s => /*#__PURE__*/React.createElement("button", {
    key: s,
    onClick: () => removeSkill(s),
    title: "Remove from this resume",
    className: "group"
  }, /*#__PURE__*/React.createElement(Chip, {
    tone: "accent"
  }, s, " ", /*#__PURE__*/React.createElement("span", {
    className: "text-indigo-300/70 group-hover:text-white ml-1"
  }, "\u2715")))) : /*#__PURE__*/React.createElement("span", {
    className: "text-sm text-[--text-faint]"
  }, "Add skills to your profile to include them here."))), sections.experience && /*#__PURE__*/React.createElement("div", {
    className: "mb-6"
  }, /*#__PURE__*/React.createElement(SectionHeading, {
    icon: "briefcase"
  }, "Experience & Internships"), /*#__PURE__*/React.createElement(ExperienceManager, {
    experience: data.experience || [],
    onChange: exp => setData(prev => ({
      ...prev,
      experience: exp
    }))
  })), sections.projects && /*#__PURE__*/React.createElement("div", {
    className: "mb-6"
  }, /*#__PURE__*/React.createElement(SectionHeading, {
    icon: "wrench"
  }, "Projects"), data.projects.length ? /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, data.projects.map((p, i) => /*#__PURE__*/React.createElement("div", {
    key: p.name
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-white font-medium text-sm mb-1"
  }, p.name), /*#__PURE__*/React.createElement("textarea", {
    value: p.bullet,
    onChange: e => updateBullet(i, e.target.value),
    rows: 2,
    className: "w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-[--text-dim] focus:border-indigo-400/50"
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-1.5 mt-1.5"
  }, p.tags.map(t => /*#__PURE__*/React.createElement(Chip, {
    key: t
  }, t)))))) : /*#__PURE__*/React.createElement("span", {
    className: "text-sm text-[--text-faint]"
  }, "Mark projects complete in the Projects tab to include them here.")), sections.certifications && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(SectionHeading, {
    icon: "bookmark"
  }, "Certifications & Verified Learning"), data.certifications && data.certifications.length ? /*#__PURE__*/React.createElement("div", {
    className: "space-y-3"
  }, data.certifications.map(c => /*#__PURE__*/React.createElement("div", {
    key: c.kind + c.label,
    className: "flex items-start justify-between gap-3"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-white font-medium text-sm"
  }, c.label), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-[--text-faint]"
  }, c.detail)), /*#__PURE__*/React.createElement(Chip, {
    tone: "success"
  }, "Verified")))) : /*#__PURE__*/React.createElement("span", {
    className: "text-sm text-[--text-faint]"
  }, "Nothing verified yet \u2014 pass a skill quiz on the Roadmap or complete the placement assessment, and it'll show up here automatically."))));
}

// Simple animated avatar that reacts to speaking/listening state using the
// browser's free built-in speech APIs — no paid video-avatar service involved.
function InterviewAvatar({
  speaking,
  listening
}) {
  const state = speaking ? 'speaking' : listening ? 'listening' : 'idle';
  const color = speaking ? '#2DE2B5' : listening ? '#FFB547' : 'rgba(150,172,225,0.35)';
  return /*#__PURE__*/React.createElement("div", {
    className: "flex flex-col items-center justify-center py-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative w-36 h-36 flex items-center justify-center"
  }, state !== 'idle' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", {
    className: "absolute inset-0 rounded-full avatar-ring",
    style: {
      borderColor: color
    }
  }), /*#__PURE__*/React.createElement("span", {
    className: "absolute inset-0 rounded-full avatar-ring",
    style: {
      borderColor: color,
      animationDelay: '.6s'
    }
  })), /*#__PURE__*/React.createElement("div", {
    className: "relative w-28 h-28 rounded-full flex items-center justify-center",
    style: {
      background: 'radial-gradient(circle at 35% 30%, #1E2E5C, #0F1830)',
      border: `2px solid ${color}`,
      transition: 'border-color .3s ease'
    }
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 64 64",
    className: "w-16 h-16",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("circle", {
    cx: "32",
    cy: "24",
    r: "11",
    fill: "#9AA6C6"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M12 56c2-11 10-17 20-17s18 6 20 17",
    fill: "#9AA6C6"
  })), speaking && /*#__PURE__*/React.createElement("div", {
    className: "absolute -bottom-1 flex items-end gap-[3px] h-4"
  }, [0, 1, 2, 3, 4].map(i => /*#__PURE__*/React.createElement("span", {
    key: i,
    className: "w-[3px] rounded-full bg-emerald-300 eq-bar",
    style: {
      animationDelay: `${i * 0.12}s`
    }
  }))))), /*#__PURE__*/React.createElement("div", {
    className: `text-[13px] font-semibold mt-3 ${speaking ? 'text-emerald-300' : listening ? 'text-amber-300' : 'text-[--text-faint]'}`
  }, speaking ? 'Asking the question' : listening ? 'Listening to you' : 'Interviewer'));
}
const INTERVIEW_TYPE_LABELS = {
  intro: 'Introduction',
  technical: 'Technical',
  behavioral: 'Behavioral',
  closing: 'Closing'
};
function fmtElapsed(s) {
  const m = Math.floor(s / 60),
    sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

// A structured mock interview run the way a real one is conducted: a
// pre-interview briefing (format + how many questions + what kind), then
// one question at a time with no score shown mid-interview — exactly like a
// real interviewer, who doesn't grade you out loud after every answer —
// and a full Interview Report only once every question has been answered
// or skipped. Questions are real and role-aware (see routes/interview.js /
// lib/interviewQuestions.js): tailored to the student's chosen target
// career when AI is available, with a genuine rule-based fallback bank
// otherwise. Voice Mode/Avatar are unchanged from before.
function InterviewPage() {
  const [phase, setPhase] = useState('start'); // 'start' | 'interview' | 'report'
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [career, setCareer] = useState(null);
  const [source, setSource] = useState('rule-based');
  const [idx, setIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [answers, setAnswers] = useState([]); // one entry per question: { question, type, feedback|null, skipped }
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [voiceMode, setVoiceMode] = useState(false);
  const [avatarMode, setAvatarMode] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const recognitionRef = useRef(null);
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const sttSupported = typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  const loadQuestions = regenerate => {
    (regenerate ? setRegenerating : setLoading)(true);
    setError('');
    return api('/interview/questions' + (regenerate ? '?regenerate=true' : '')).then(d => {
      setQuestions(d.questions);
      setCareer(d.career);
      setSource(d.source);
    }).catch(e => setError(e.message)).finally(() => (regenerate ? setRegenerating : setLoading)(false));
  };
  useEffect(() => {
    loadQuestions(false);
  }, []);

  // A visible, real elapsed-time clock per question — no hard cutoff, just
  // the same time-awareness a real interview creates. Resets every time a
  // new question is shown.
  useEffect(() => {
    if (phase !== 'interview') return;
    setElapsed(0);
    const t = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(t);
  }, [phase, idx]);
  const speakQuestion = text => {
    if (!ttsSupported) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  // Auto-read each question aloud when voice mode is on and the question changes.
  useEffect(() => {
    if (phase === 'interview' && voiceMode && questions[idx]) speakQuestion(questions[idx].q);
    return () => {
      if (ttsSupported) window.speechSynthesis.cancel();
    };
    // eslint-disable-next-line
  }, [phase, voiceMode, idx, questions.length]);
  const startListening = () => {
    if (!sttSupported) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SR();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => setListening(true);
    recognition.onresult = e => {
      const transcript = e.results[0][0].transcript;
      setAnswer(prev => (prev ? prev + ' ' : '') + transcript);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
  };
  const stopListening = () => {
    recognitionRef.current && recognitionRef.current.stop();
  };
  const recordAnswer = entry => {
    setAnswers(prev => {
      const next = [...prev];
      next[idx] = entry;
      return next;
    });
    setAnswer('');
    if (idx + 1 >= questions.length) {
      setPhase('report');
      // Server recomputes the real average from this session's actual scored
      // answers and files a real notification — see routes/interview.js.
      api('/interview/complete', {
        method: 'POST'
      }).catch(() => {});
    } else setIdx(i => i + 1);
  };
  const submitAndContinue = async () => {
    setSubmitting(true);
    setError('');
    try {
      const d = await api('/interview/answer', {
        method: 'POST',
        body: {
          questionIndex: idx,
          answer
        }
      });
      recordAnswer({
        question: questions[idx].q,
        type: questions[idx].type,
        feedback: d.feedback,
        skipped: false
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };
  const skipQuestion = () => recordAnswer({
    question: questions[idx].q,
    type: questions[idx].type,
    feedback: null,
    skipped: true
  });
  const startInterview = () => {
    setPhase('interview');
    setIdx(0);
    setAnswers([]);
    setAnswer('');
    setError('');
  };
  const retakeSame = () => {
    setPhase('interview');
    setIdx(0);
    setAnswers([]);
    setAnswer('');
    setError('');
  };
  const newInterview = () => loadQuestions(true).then(() => {
    setPhase('start');
    setIdx(0);
    setAnswers([]);
    setAnswer('');
  });
  if (loading) return /*#__PURE__*/React.createElement(Spinner, {
    label: "Preparing your mock interview\u2026"
  });
  if (error && !questions.length) return /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  });
  const Toggle = ({
    on,
    onClick,
    icon,
    label,
    disabled
  }) => /*#__PURE__*/React.createElement("button", {
    onClick: onClick,
    disabled: disabled,
    "aria-pressed": on,
    className: `flex items-center gap-2 px-3.5 py-2 rounded-xl text-[13px] font-semibold border transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${on ? 'bg-emerald-400/10 text-emerald-300 border-emerald-400/40' : 'bg-white/[0.03] text-[--text-dim] border-white/10 hover:text-white'}`
  }, /*#__PURE__*/React.createElement(Icon, {
    name: icon,
    className: "w-4 h-4"
  }), label, /*#__PURE__*/React.createElement("span", {
    className: `ml-1 w-7 h-4 rounded-full relative transition-colors ${on ? 'bg-emerald-400' : 'bg-white/15'}`
  }, /*#__PURE__*/React.createElement("span", {
    className: `absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${on ? 'left-3.5' : 'left-0.5'}`
  })));
  const VoiceControls = () => /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 flex-wrap"
  }, /*#__PURE__*/React.createElement(Toggle, {
    on: voiceMode,
    onClick: () => setVoiceMode(v => !v),
    icon: "mic",
    label: "Voice",
    disabled: !ttsSupported && !sttSupported
  }), voiceMode && /*#__PURE__*/React.createElement(Toggle, {
    on: avatarMode,
    onClick: () => setAvatarMode(v => !v),
    icon: "users",
    label: "Avatar"
  }), !ttsSupported && !sttSupported && /*#__PURE__*/React.createElement("span", {
    className: "text-xs text-[--text-faint]"
  }, "Voice needs Chrome or Edge."));

  /* ---------------- START (pre-interview briefing) ---------------- */
  if (phase === 'start') {
    const typeCounts = questions.reduce((acc, q) => {
      const k = INTERVIEW_TYPE_LABELS[q.type] || 'Question';
      acc[k] = (acc[k] || 0) + 1;
      return acc;
    }, {});
    return /*#__PURE__*/React.createElement("div", {
      className: "page-enter"
    }, /*#__PURE__*/React.createElement(PageHeader, {
      title: "Mock interview",
      subtitle: "One question at a time, like the real thing. Scores stay hidden until your report at the end."
    }), /*#__PURE__*/React.createElement(ErrorBanner, {
      message: error
    }), /*#__PURE__*/React.createElement("div", {
      className: "grid lg:grid-cols-12 gap-5"
    }, /*#__PURE__*/React.createElement(Card, {
      hover: false,
      className: "lg:col-span-7 p-7"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-4 mb-6"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-14 h-14 rounded-2xl bg-emerald-400/10 border border-emerald-400/30 text-emerald-300 flex items-center justify-center shrink-0"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "mic",
      className: "w-7 h-7"
    })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h2", {
      className: "font-display text-[22px] font-bold text-white leading-tight"
    }, career ? `${career.title} interview` : 'General interview'), /*#__PURE__*/React.createElement("div", {
      className: "text-[13px] text-[--text-faint] mt-1"
    }, source === 'ai' ? 'Questions written by AI for this role' : 'From the curated question bank'))), /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-3 gap-3 mb-6"
    }, [[questions.length, 'questions'], [`~${questions.length * 2}`, 'minutes'], [Object.keys(typeCounts).length, 'round types']].map(([v, l]) => /*#__PURE__*/React.createElement("div", {
      key: l,
      className: "rounded-2xl bg-white/[0.03] border border-white/[0.07] p-4"
    }, /*#__PURE__*/React.createElement("div", {
      className: "font-display text-[26px] font-bold text-white font-mono-num"
    }, v), /*#__PURE__*/React.createElement("div", {
      className: "text-[12.5px] text-[--text-faint]"
    }, l)))), /*#__PURE__*/React.createElement("div", {
      className: "text-[13px] font-semibold text-[--text-dim] mb-3"
    }, "Running order"), /*#__PURE__*/React.createElement("ol", {
      className: "space-y-2 mb-6"
    }, questions.map((q, i) => /*#__PURE__*/React.createElement("li", {
      key: i,
      className: "flex items-center gap-3 text-[14px]"
    }, /*#__PURE__*/React.createElement("span", {
      className: "w-7 h-7 rounded-full bg-white/[0.05] flex items-center justify-center text-[12px] font-bold shrink-0 text-[--text-dim]"
    }, i + 1), /*#__PURE__*/React.createElement("span", {
      className: "text-white"
    }, INTERVIEW_TYPE_LABELS[q.type] || 'Question')))), !career && /*#__PURE__*/React.createElement("div", {
      className: "bg-indigo-400/10 border border-indigo-400/20 rounded-xl p-4 text-sm text-indigo-200 mb-5"
    }, "Pick a target role during setup to get questions written for that role."), /*#__PURE__*/React.createElement("div", {
      className: "flex gap-2 flex-wrap items-center"
    }, /*#__PURE__*/React.createElement(Btn, {
      onClick: startInterview,
      className: "px-6 py-3"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "mic",
      className: "w-4 h-4"
    }), "Start interview"), /*#__PURE__*/React.createElement(Btn, {
      variant: "ghost",
      onClick: () => loadQuestions(true),
      disabled: regenerating
    }, regenerating ? 'Writing new questions…' : 'New question set'))), /*#__PURE__*/React.createElement("div", {
      className: "lg:col-span-5 space-y-5"
    }, /*#__PURE__*/React.createElement(Card, {
      hover: false
    }, /*#__PURE__*/React.createElement("h3", {
      className: "font-display text-[17px] font-semibold text-white mb-1"
    }, "Answer out loud"), /*#__PURE__*/React.createElement("p", {
      className: "text-[13px] text-[--text-faint] mb-4"
    }, "Voice reads each question aloud and types what you say. Avatar adds an interviewer who reacts while speaking and listening."), /*#__PURE__*/React.createElement(VoiceControls, null)), /*#__PURE__*/React.createElement(Card, {
      hover: false
    }, /*#__PURE__*/React.createElement("h3", {
      className: "font-display text-[17px] font-semibold text-white mb-3"
    }, "How you are scored"), /*#__PURE__*/React.createElement("div", {
      className: "space-y-3"
    }, [['Confidence', 'Clear, direct answers without hedging'], ['Communication', 'Structure, examples, a clear ending'], ['Technical', 'Accurate, specific to the role']].map(([t, d]) => /*#__PURE__*/React.createElement("div", {
      key: t,
      className: "flex gap-3"
    }, /*#__PURE__*/React.createElement("span", {
      className: "mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
    }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
      className: "text-[14px] font-semibold text-white"
    }, t), /*#__PURE__*/React.createElement("div", {
      className: "text-[13px] text-[--text-faint]"
    }, d)))))))));
  }

  /* ---------------- INTERVIEW (one question at a time, no scores) ---------------- */
  if (phase === 'interview') {
    const q = questions[idx];
    const isLast = idx + 1 >= questions.length;
    const words = answer.trim() ? answer.trim().split(/\s+/).length : 0;
    return /*#__PURE__*/React.createElement("div", {
      className: "page-enter"
    }, /*#__PURE__*/React.createElement(ErrorBanner, {
      message: error
    }), /*#__PURE__*/React.createElement("div", {
      className: "flex flex-wrap items-center justify-between gap-4 mb-5"
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
      className: "text-[13px] text-[--text-dim]"
    }, career ? career.title + ' interview' : 'Mock interview'), /*#__PURE__*/React.createElement("div", {
      className: "font-display text-[24px] font-bold text-white"
    }, "Question ", idx + 1, " ", /*#__PURE__*/React.createElement("span", {
      className: "text-[--text-faint]"
    }, "of ", questions.length))), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-3 flex-wrap"
    }, /*#__PURE__*/React.createElement("span", {
      className: `font-mono-num text-[14px] font-semibold px-3 py-1.5 rounded-xl border ${elapsed > 150 ? 'bg-amber-400/10 text-amber-300 border-amber-400/30' : 'bg-white/[0.03] text-[--text-dim] border-white/10'}`
    }, fmtElapsed(elapsed)), /*#__PURE__*/React.createElement(VoiceControls, null))), /*#__PURE__*/React.createElement("div", {
      className: "flex gap-1.5 mb-6",
      "aria-hidden": "true"
    }, questions.map((_, i) => /*#__PURE__*/React.createElement("span", {
      key: i,
      className: `h-1.5 flex-1 rounded-full transition-colors ${i < idx ? 'bg-emerald-400' : i === idx ? 'bg-amber-400' : 'bg-white/[0.08]'}`
    }))), /*#__PURE__*/React.createElement("div", {
      className: "grid lg:grid-cols-12 gap-5"
    }, /*#__PURE__*/React.createElement(Card, {
      hover: false,
      className: "lg:col-span-4 flex flex-col items-center justify-center text-center"
    }, /*#__PURE__*/React.createElement(InterviewAvatar, {
      speaking: speaking,
      listening: listening
    }), voiceMode && ttsSupported && /*#__PURE__*/React.createElement(Btn, {
      variant: "subtle",
      className: "mt-2 !py-2 text-[13px]",
      onClick: () => speakQuestion(q.q)
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "mic",
      className: "w-4 h-4"
    }), "Repeat question"), !voiceMode && /*#__PURE__*/React.createElement("p", {
      className: "text-[12.5px] text-[--text-faint] mt-2 max-w-[220px]"
    }, "Turn on Voice to hear each question and answer by speaking.")), /*#__PURE__*/React.createElement(Card, {
      hover: false,
      className: "lg:col-span-8 p-7"
    }, /*#__PURE__*/React.createElement(Chip, {
      tone: "accent"
    }, INTERVIEW_TYPE_LABELS[q.type] || 'Question'), /*#__PURE__*/React.createElement("h3", {
      className: "font-display text-[22px] leading-snug font-semibold text-white mt-4"
    }, q.q), q.tip && /*#__PURE__*/React.createElement("div", {
      className: "flex gap-2 text-[13px] text-[--text-faint] mt-3"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "sparkles",
      className: "w-4 h-4 text-amber-300 shrink-0 mt-0.5"
    }), q.tip), /*#__PURE__*/React.createElement("div", {
      className: "relative mt-5"
    }, /*#__PURE__*/React.createElement("textarea", {
      value: answer,
      onChange: e => setAnswer(e.target.value),
      rows: 7,
      placeholder: voiceMode && sttSupported ? 'Click "Speak answer", or type here…' : 'Type your answer as you would say it…',
      className: "w-full bg-[#0B1328] border border-white/10 rounded-2xl p-4 text-[15px] leading-relaxed text-white resize-y"
    }), /*#__PURE__*/React.createElement("span", {
      className: "absolute right-3 bottom-3 text-[12px] text-[--text-faint] font-mono-num"
    }, words, " words")), /*#__PURE__*/React.createElement("div", {
      className: "flex gap-2 flex-wrap mt-4"
    }, /*#__PURE__*/React.createElement(Btn, {
      onClick: submitAndContinue,
      disabled: !answer || submitting,
      className: "px-6"
    }, submitting ? 'Scoring your answer…' : isLast ? 'Submit and see report' : 'Submit and continue'), voiceMode && sttSupported && /*#__PURE__*/React.createElement(Btn, {
      variant: listening ? 'danger' : 'ghost',
      onClick: listening ? stopListening : startListening
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "mic",
      className: "w-4 h-4"
    }), listening ? 'Stop listening' : 'Speak answer'), /*#__PURE__*/React.createElement(Btn, {
      variant: "subtle",
      onClick: skipQuestion,
      disabled: submitting,
      className: "ml-auto"
    }, "Skip")))));
  }

  /* ---------------- REPORT (final debrief, once everything is answered/skipped) ---------------- */
  const answered = answers.filter(a => a && !a.skipped && a.feedback);
  const avg = key => answered.length ? Math.round(answered.reduce((s, a) => s + a.feedback[key], 0) / answered.length) : 0;
  const overallAvg = avg('overall');
  const dimAvgs = ['confidence', 'communication', 'technical'].map(key => ({
    key,
    value: avg(key)
  }));
  const sortedDims = [...dimAvgs].sort((a, b) => b.value - a.value);
  const strongest = sortedDims[0],
    weakest = sortedDims[sortedDims.length - 1];
  const scoreTone = v => v >= 70 ? 'success' : v < 40 ? 'danger' : 'accent';
  const verdict = overallAvg >= 75 ? 'Ready for the real round.' : overallAvg >= 50 ? 'Solid base. Tighten a few answers.' : 'Keep practising. Focus on structure.';
  return /*#__PURE__*/React.createElement("div", {
    className: "page-enter"
  }, /*#__PURE__*/React.createElement(PageHeader, {
    title: "Interview report",
    subtitle: `${career ? career.title + ' mock interview' : 'Mock interview'}, complete.`
  }), /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  }), answered.length === 0 ? /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "max-w-2xl"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-[--text-dim] mb-4"
  }, "You skipped every question, so there is nothing to score. Even a rough answer gives you feedback to work with."), /*#__PURE__*/React.createElement(Btn, {
    onClick: retakeSame
  }, "Retake this set")) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 lg:grid-cols-12 gap-5 mb-5"
  }, /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "lg:col-span-5 p-7"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative shrink-0"
  }, /*#__PURE__*/React.createElement(ScoreRing, {
    value: overallAvg,
    size: 140,
    stroke: 12
  }), /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-0 flex flex-col items-center justify-center"
  }, /*#__PURE__*/React.createElement("span", {
    className: "font-display text-[38px] leading-none font-extrabold text-white font-mono-num"
  }, /*#__PURE__*/React.createElement(CountUp, {
    value: overallAvg
  })), /*#__PURE__*/React.createElement("span", {
    className: "text-[12px] text-[--text-faint] mt-1"
  }, "overall"))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "font-display text-[19px] font-bold text-white leading-snug"
  }, verdict), /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] text-[--text-faint] mt-2"
  }, answered.length, " of ", questions.length, " questions answered")))), /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "lg:col-span-7"
  }, /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, dimAvgs.map(d => /*#__PURE__*/React.createElement("div", {
    key: d.key
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-between text-[14px] mb-1.5"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[--text-dim] capitalize"
  }, d.key), /*#__PURE__*/React.createElement("span", {
    className: "text-white font-semibold font-mono-num"
  }, d.value)), /*#__PURE__*/React.createElement(ProgressBar, {
    value: d.value,
    tone: d.value < 40 ? 'warning' : 'accent'
  })))), /*#__PURE__*/React.createElement("div", {
    className: "hairline my-5"
  }), /*#__PURE__*/React.createElement("div", {
    className: "grid sm:grid-cols-2 gap-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "rounded-xl bg-emerald-400/[0.06] border border-emerald-400/20 p-3.5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-[12.5px] font-semibold text-emerald-300"
  }, "Strongest"), /*#__PURE__*/React.createElement("div", {
    className: "text-[15px] text-white capitalize mt-0.5"
  }, strongest.key, " \xB7 ", strongest.value)), /*#__PURE__*/React.createElement("div", {
    className: "rounded-xl bg-amber-400/[0.06] border border-amber-400/25 p-3.5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-[12.5px] font-semibold text-amber-300"
  }, "Work on next"), /*#__PURE__*/React.createElement("div", {
    className: "text-[15px] text-white capitalize mt-0.5"
  }, weakest.key, " \xB7 ", weakest.value))))), /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white mb-3"
  }, "Answer by answer"), /*#__PURE__*/React.createElement("div", {
    className: "space-y-3 mb-6"
  }, answers.map((a, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    className: "glass rounded-[16px] p-4 flex gap-4"
  }, /*#__PURE__*/React.createElement("span", {
    className: "w-8 h-8 rounded-full bg-white/[0.05] flex items-center justify-center text-[13px] font-bold text-[--text-dim] shrink-0"
  }, i + 1), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 min-w-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between gap-3 mb-1.5"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[12.5px] text-[--text-faint]"
  }, INTERVIEW_TYPE_LABELS[a.type] || 'Question'), a.skipped ? /*#__PURE__*/React.createElement(Chip, {
    tone: "neutral"
  }, "Skipped") : /*#__PURE__*/React.createElement(Chip, {
    tone: scoreTone(a.feedback.overall)
  }, a.feedback.overall, "/100")), /*#__PURE__*/React.createElement("div", {
    className: "text-[14.5px] text-white font-medium"
  }, a.question), !a.skipped && a.feedback.feedback && /*#__PURE__*/React.createElement("div", {
    className: "text-[13.5px] text-[--text-dim] mt-2 leading-relaxed"
  }, a.feedback.feedback))))), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 flex-wrap"
  }, /*#__PURE__*/React.createElement(Btn, {
    onClick: retakeSame
  }, "Retake these questions"), /*#__PURE__*/React.createElement(Btn, {
    variant: "ghost",
    onClick: newInterview,
    disabled: regenerating
  }, regenerating ? 'Writing new questions…' : 'New mock interview'))));
}
function PrepPage() {
  const [prep, setPrep] = useState(null);
  const [tab, setTab] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/interview/prep').then(d => {
      setPrep(d.prep);
      setTab(Object.keys(d.prep)[0]);
    }).catch(e => setError(e.message));
  }, []);
  if (error) return /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  });
  if (!prep) return /*#__PURE__*/React.createElement(Spinner, null);
  return /*#__PURE__*/React.createElement("div", {
    className: "page-enter"
  }, /*#__PURE__*/React.createElement(PageHeader, {
    title: "Interview Preparation",
    subtitle: "Role-based question bank across formats."
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 mb-5 flex-wrap"
  }, Object.keys(prep).map(t => /*#__PURE__*/React.createElement("button", {
    key: t,
    onClick: () => setTab(t),
    className: `px-4 py-2 rounded-xl text-sm font-medium ${tab === t ? 'grad-bg text-white' : 'bg-white/5 text-[--text-dim] hover:bg-white/10'}`
  }, t))), /*#__PURE__*/React.createElement("div", {
    className: "space-y-2.5"
  }, prep[tab].map((q, i) => /*#__PURE__*/React.createElement(Card, {
    key: i,
    className: "!p-4 flex items-center gap-3"
  }, /*#__PURE__*/React.createElement("span", {
    className: "w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-xs shrink-0"
  }, i + 1), /*#__PURE__*/React.createElement("span", {
    className: "text-sm text-[--text-dim]"
  }, q)))));
}

/* ======================= COMPANY MOCK TESTS ======================= */

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const fmtClock = s => {
  s = Math.max(0, Math.floor(s));
  const m = Math.floor(s / 60),
    r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
};
const attemptStatusChip = a => a.status === 'terminated' ? /*#__PURE__*/React.createElement(Chip, {
  tone: "danger"
}, "Ended by proctor") : a.status === 'abandoned' ? /*#__PURE__*/React.createElement(Chip, {
  tone: "neutral"
}, "Left unfinished") : a.passed ? /*#__PURE__*/React.createElement(Chip, {
  tone: "success"
}, "Passed") : a.status === 'expired' ? /*#__PURE__*/React.createElement(Chip, {
  tone: "warning"
}, "Time ran out") : /*#__PURE__*/React.createElement(Chip, {
  tone: "warning"
}, "Below ", 85, "%");

// Full-screen proctored exam. Media (fullscreen + camera) is acquired by
// the caller before the paper is generated, so a denied camera never
// burns an attempt. Every proctoring event is reported to the server,
// which owns the strike count and ends the paper at the limit.
function CompanyTestRunner({
  data,
  media,
  onFinished
}) {
  const {
    attempt,
    questions,
    sections,
    maxViolations
  } = data;
  const [answers, setAnswers] = useState(data.answers || Array(questions.length).fill(null));
  const [marked, setMarked] = useState(() => new Set());
  const [visited, setVisited] = useState(() => new Set([0]));
  const [cur, setCur] = useState(0);
  const [violations, setViolations] = useState(data.attempt.violations || 0);
  const [warning, setWarning] = useState(null);
  const [fsLost, setFsLost] = useState(false);
  const [faceState, setFaceState] = useState(media.model ? 'checking' : 'unavailable');
  const [confirm, setConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [saveState, setSaveState] = useState('saved');
  const offsetRef = useRef(Date.parse(data.serverNow) - Date.now());
  const [remaining, setRemaining] = useState(() => (Date.parse(data.deadline) - (Date.now() + offsetRef.current)) / 1000);
  const videoRef = useRef(null);
  const doneRef = useRef(false);
  const lastViolationRef = useRef(0);
  const noFaceRef = useRef(0);
  const multiFaceRef = useRef(0);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const saveTimer = useRef(null);
  useEffect(() => {
    if (videoRef.current && media.stream) {
      videoRef.current.srcObject = media.stream;
      videoRef.current.play().catch(() => {});
    }
  }, []);
  const stopMedia = () => {
    if (media.stream) media.stream.getTracks().forEach(t => t.stop());
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };
  const finish = async reason => {
    if (doneRef.current) return;
    doneRef.current = true;
    clearTimeout(saveTimer.current);
    setSubmitting(true);
    let result = null;
    try {
      result = await api(`/company-tests/attempts/${attempt.id}/submit`, {
        method: 'POST',
        body: {
          answers: answersRef.current
        }
      });
    } catch (e) {/* the server still has the autosaved answers */}
    stopMedia();
    pingNotifications();
    onFinished(attempt.id, reason);
  };
  const report = async (type, message) => {
    if (doneRef.current) return;
    const now = Date.now();
    if (now - lastViolationRef.current < 2500) return; // one event can fire blur + visibility together
    lastViolationRef.current = now;
    try {
      const r = await api(`/company-tests/attempts/${attempt.id}/violation`, {
        method: 'POST',
        body: {
          type
        }
      });
      setViolations(r.violations);
      if (r.terminated) {
        doneRef.current = true;
        stopMedia();
        pingNotifications();
        onFinished(attempt.id, 'terminated');
        return;
      }
      setWarning({
        message,
        count: r.violations
      });
    } catch (e) {
      setWarning({
        message,
        count: violations + 1
      });
    }
  };

  // Proctoring listeners.
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) report('tab-switch', 'You switched tabs or minimised the window.');
    };
    const onBlur = () => report('focus-lost', 'The test window lost focus (another app or window was opened).');
    const onFs = () => {
      if (!document.fullscreenElement && !doneRef.current) {
        setFsLost(true);
        report('fullscreen-exit', 'You left fullscreen mode.');
      }
    };
    const block = e => {
      e.preventDefault();
    };
    const onKey = e => {
      if ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x', 'p', 's', 'u'].includes(e.key.toLowerCase())) e.preventDefault();
      if (e.key === 'F12') e.preventDefault();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', onBlur);
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('copy', block);
    document.addEventListener('paste', block);
    document.addEventListener('cut', block);
    document.addEventListener('contextmenu', block);
    document.addEventListener('keydown', onKey);
    const beforeUnload = e => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('copy', block);
      document.removeEventListener('paste', block);
      document.removeEventListener('cut', block);
      document.removeEventListener('contextmenu', block);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('beforeunload', beforeUnload);
    };
  }, []);

  // Face presence: no face for ~9s, or two faces for ~4s, is a strike.
  useEffect(() => {
    if (!media.model) return;
    let stopped = false;
    const tick = async () => {
      if (stopped || doneRef.current) return;
      try {
        const preds = await media.model.estimateFaces(videoRef.current, false);
        const n = preds ? preds.length : 0;
        setFaceState(n === 0 ? 'none' : n > 1 ? 'multiple' : 'ok');
        noFaceRef.current = n === 0 ? noFaceRef.current + 1 : 0;
        multiFaceRef.current = n > 1 ? multiFaceRef.current + 1 : 0;
        if (noFaceRef.current >= 6) {
          noFaceRef.current = 0;
          report('no-face', 'Your face was not visible to the camera.');
        }
        if (multiFaceRef.current >= 3) {
          multiFaceRef.current = 0;
          report('multiple-faces', 'More than one person was detected by the camera.');
        }
      } catch (e) {/* skip a frame */}
      if (!stopped) setTimeout(tick, 1500);
    };
    const t = setTimeout(tick, 1200);
    return () => {
      stopped = true;
      clearTimeout(t);
    };
  }, []);

  // Countdown, synced to the server clock.
  useEffect(() => {
    const t = setInterval(() => {
      const left = (Date.parse(data.deadline) - (Date.now() + offsetRef.current)) / 1000;
      setRemaining(left);
      if (left <= 0) finish('time');
    }, 500);
    return () => clearInterval(t);
  }, []);

  // Autosave every change.
  const persist = next => {
    setSaveState('saving');
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      api(`/company-tests/attempts/${attempt.id}/answers`, {
        method: 'PUT',
        body: {
          answers: next
        }
      }).then(() => setSaveState('saved')).catch(() => setSaveState('error'));
    }, 400);
  };
  const choose = opt => {
    const next = [...answers];
    next[cur] = opt;
    setAnswers(next);
    persist(next);
  };
  const clear = () => {
    const next = [...answers];
    next[cur] = null;
    setAnswers(next);
    persist(next);
  };
  const go = i => {
    if (i < 0 || i >= questions.length) return;
    setCur(i);
    setVisited(v => {
      const n = new Set(v);
      n.add(i);
      return n;
    });
  };
  const toggleMark = () => setMarked(m => {
    const n = new Set(m);
    n.has(cur) ? n.delete(cur) : n.add(cur);
    return n;
  });
  const backToFullscreen = async () => {
    try {
      await document.documentElement.requestFullscreen();
      setFsLost(false);
    } catch (e) {}
  };
  const q = questions[cur];
  const answeredCount = answers.filter(a => a !== null).length;
  const curSection = sections.find(s => cur >= s.start && cur < s.start + s.count);
  const lowTime = remaining < 300;
  const faceLabel = {
    ok: ['Face detected', 'text-emerald-300', 'bg-emerald-400'],
    none: ['No face visible', 'text-amber-300', 'bg-amber-400'],
    multiple: ['More than one face', 'text-rose-300', 'bg-rose-400'],
    checking: ['Starting camera check', 'text-[--text-dim]', 'bg-white/40'],
    unavailable: ['Camera on (face check offline)', 'text-[--text-dim]', 'bg-white/40']
  }[faceState];
  const paletteClass = i => {
    const a = answers[i] !== null,
      m = marked.has(i),
      v = visited.has(i);
    if (m && a) return 'bg-amber-400/20 text-amber-200 border-amber-400/60 ring-1 ring-emerald-400/60';
    if (m) return 'bg-amber-400/15 text-amber-200 border-amber-400/60';
    if (a) return 'bg-emerald-400/15 text-emerald-200 border-emerald-400/50';
    if (v) return 'bg-rose-400/10 text-rose-200 border-rose-400/40';
    return 'bg-white/[0.03] text-[--text-faint] border-white/10';
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-[80] bg-[#070D1C] flex flex-col select-none",
    style: {
      userSelect: 'none'
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "h-16 shrink-0 border-b border-white/[0.07] px-4 md:px-6 flex items-center gap-4 bg-[#0A1126]"
  }, /*#__PURE__*/React.createElement(LogoMark, {
    size: 32
  }), /*#__PURE__*/React.createElement("div", {
    className: "min-w-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-display text-[15px] font-bold text-white truncate"
  }, attempt.company, " \xB7 Paper ", attempt.level, " ", /*#__PURE__*/React.createElement("span", {
    className: "text-[--text-faint] font-semibold"
  }, "(", attempt.levelName, ")")), /*#__PURE__*/React.createElement("div", {
    className: "text-[12px] text-[--text-faint]"
  }, "Attempt #", attempt.paperNo, " \xB7 ", answeredCount, "/", questions.length, " answered \xB7 ", saveState === 'saving' ? 'Saving…' : saveState === 'error' ? 'Not saved, retrying on next answer' : 'All answers saved')), /*#__PURE__*/React.createElement("div", {
    className: "ml-auto flex items-center gap-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: `hidden sm:flex items-center gap-2 text-[12.5px] font-semibold px-3 py-1.5 rounded-xl border ${violations ? 'bg-rose-500/10 border-rose-400/30 text-rose-300' : 'bg-white/[0.03] border-white/10 text-[--text-dim]'}`
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "shield-check",
    className: "w-4 h-4"
  }), "Warnings ", violations, "/", maxViolations), /*#__PURE__*/React.createElement("div", {
    className: `font-mono-num text-[18px] font-bold px-3.5 py-1.5 rounded-xl border ${lowTime ? 'bg-rose-500/10 border-rose-400/40 text-rose-300' : 'bg-white/[0.04] border-white/10 text-white'}`,
    "aria-live": "off"
  }, fmtClock(remaining)), /*#__PURE__*/React.createElement("div", {
    className: "relative w-[88px] h-[58px] rounded-lg overflow-hidden border border-white/15 bg-black"
  }, /*#__PURE__*/React.createElement("video", {
    ref: videoRef,
    muted: true,
    playsInline: true,
    className: "w-full h-full object-cover scale-x-[-1]"
  }), /*#__PURE__*/React.createElement("span", {
    className: `absolute bottom-1 left-1 w-2 h-2 rounded-full ${faceLabel[2]} pulse-dot`
  })))), /*#__PURE__*/React.createElement("div", {
    className: "shrink-0 border-b border-white/[0.07] px-4 md:px-6 flex gap-1 overflow-x-auto bg-[#0A1126]/60"
  }, sections.map(s => {
    const active = curSection && curSection.key === s.key;
    const done = answers.slice(s.start, s.start + s.count).filter(a => a !== null).length;
    return /*#__PURE__*/React.createElement("button", {
      key: s.key,
      onClick: () => go(s.start),
      className: `px-4 py-2.5 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors ${active ? 'border-emerald-400 text-white' : 'border-transparent text-[--text-faint] hover:text-[--text-dim]'}`
    }, s.label, " ", /*#__PURE__*/React.createElement("span", {
      className: "text-[--text-faint] font-mono-num"
    }, done, "/", s.count));
  }), /*#__PURE__*/React.createElement("div", {
    className: `ml-auto self-center text-[12px] font-semibold ${faceLabel[1]} whitespace-nowrap pl-4`
  }, faceLabel[0])), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 min-h-0 flex"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex-1 min-w-0 overflow-y-auto scrollbar-thin"
  }, /*#__PURE__*/React.createElement("div", {
    className: "max-w-3xl mx-auto px-5 md:px-8 py-8"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-3 mb-4"
  }, /*#__PURE__*/React.createElement("span", {
    className: "font-display text-[15px] font-bold text-white"
  }, "Question ", cur + 1), /*#__PURE__*/React.createElement("span", {
    className: "text-[13px] text-[--text-faint]"
  }, q.sectionLabel, " \xB7 ", q.topic), marked.has(cur) && /*#__PURE__*/React.createElement(Chip, {
    tone: "warning"
  }, "Marked for review")), /*#__PURE__*/React.createElement("div", {
    className: "font-display text-[20px] leading-relaxed font-semibold text-white mb-4 whitespace-pre-line"
  }, q.q), q.code && /*#__PURE__*/React.createElement("pre", {
    className: "mb-5 rounded-xl bg-[#050A16] border border-white/10 p-4 text-[13.5px] leading-relaxed text-[#C9D6F5] overflow-x-auto font-mono-num"
  }, q.code), /*#__PURE__*/React.createElement("div", {
    className: "space-y-2.5",
    role: "radiogroup",
    "aria-label": `Options for question ${cur + 1}`
  }, q.options.map((o, oi) => {
    const sel = answers[cur] === oi;
    return /*#__PURE__*/React.createElement("button", {
      key: oi,
      role: "radio",
      "aria-checked": sel,
      onClick: () => choose(oi),
      className: `w-full text-left flex items-center gap-3.5 px-4 py-3.5 rounded-2xl border transition-colors ${sel ? 'bg-emerald-400/10 border-emerald-400/60' : 'bg-white/[0.02] border-white/10 hover:bg-white/[0.05] hover:border-white/20'}`
    }, /*#__PURE__*/React.createElement("span", {
      className: `w-8 h-8 rounded-lg flex items-center justify-center text-[13px] font-bold shrink-0 ${sel ? 'bg-emerald-400 text-[#04261E]' : 'bg-white/[0.06] text-[--text-dim]'}`
    }, OPTION_LETTERS[oi]), /*#__PURE__*/React.createElement("span", {
      className: "text-[15px] text-white"
    }, o));
  })), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-center gap-2 mt-8"
  }, /*#__PURE__*/React.createElement(Btn, {
    variant: "subtle",
    onClick: () => go(cur - 1),
    disabled: cur === 0
  }, "Previous"), /*#__PURE__*/React.createElement(Btn, {
    variant: "ghost",
    onClick: toggleMark
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "bookmark",
    className: "w-4 h-4"
  }), marked.has(cur) ? 'Unmark' : 'Mark for review'), answers[cur] !== null && /*#__PURE__*/React.createElement(Btn, {
    variant: "subtle",
    onClick: clear
  }, "Clear answer"), /*#__PURE__*/React.createElement(Btn, {
    className: "ml-auto",
    onClick: () => cur === questions.length - 1 ? setConfirm(true) : go(cur + 1)
  }, cur === questions.length - 1 ? 'Finish' : 'Save and next')))), /*#__PURE__*/React.createElement("aside", {
    className: "hidden md:flex w-[300px] shrink-0 border-l border-white/[0.07] bg-[#0A1126]/60 flex-col"
  }, /*#__PURE__*/React.createElement("div", {
    className: "p-5 overflow-y-auto scrollbar-thin flex-1"
  }, sections.map(s => /*#__PURE__*/React.createElement("div", {
    key: s.key,
    className: "mb-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-[12.5px] font-semibold text-[--text-dim] mb-2"
  }, s.label), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-6 gap-1.5"
  }, Array.from({
    length: s.count
  }, (_, k) => s.start + k).map(i => /*#__PURE__*/React.createElement("button", {
    key: i,
    onClick: () => go(i),
    className: `h-9 rounded-lg border text-[12.5px] font-bold font-mono-num transition-colors ${paletteClass(i)} ${i === cur ? 'outline outline-2 outline-white/70' : ''}`
  }, i + 1))))), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 gap-2 text-[12px] text-[--text-faint] mt-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "w-3 h-3 rounded bg-emerald-400/40"
  }), "Answered"), /*#__PURE__*/React.createElement("span", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "w-3 h-3 rounded bg-amber-400/40"
  }), "For review"), /*#__PURE__*/React.createElement("span", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "w-3 h-3 rounded bg-rose-400/30"
  }), "Skipped"), /*#__PURE__*/React.createElement("span", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "w-3 h-3 rounded bg-white/10"
  }), "Not seen"))), /*#__PURE__*/React.createElement("div", {
    className: "p-5 border-t border-white/[0.07]"
  }, /*#__PURE__*/React.createElement(Btn, {
    onClick: () => setConfirm(true),
    className: "w-full py-3"
  }, "Submit paper")))), warning && !fsLost && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-[90] bg-black/70 flex items-center justify-center p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "modal-panel rounded-[20px] p-7 max-w-md w-full text-center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-14 h-14 mx-auto rounded-2xl bg-rose-500/15 text-rose-300 flex items-center justify-center mb-4"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "alert",
    className: "w-7 h-7"
  })), /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[22px] font-bold text-white"
  }, "Warning ", warning.count, " of ", maxViolations), /*#__PURE__*/React.createElement("p", {
    className: "text-[14.5px] text-[--text-dim] mt-2"
  }, warning.message, " This has been recorded. At ", maxViolations, " warnings the paper ends automatically and does not count toward unlocking."), /*#__PURE__*/React.createElement(Btn, {
    className: "w-full mt-6 py-3",
    onClick: () => setWarning(null)
  }, "I understand, continue"))), fsLost && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-[95] bg-[#070D1C] flex items-center justify-center p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-center max-w-md"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-14 h-14 mx-auto rounded-2xl bg-amber-400/15 text-amber-300 flex items-center justify-center mb-4"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "alert",
    className: "w-7 h-7"
  })), /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[24px] font-bold text-white"
  }, "You left fullscreen"), /*#__PURE__*/React.createElement("p", {
    className: "text-[14.5px] text-[--text-dim] mt-2"
  }, "This counts as a warning (", violations, " of ", maxViolations, "). The timer keeps running. Return to fullscreen to continue the paper."), /*#__PURE__*/React.createElement(Btn, {
    className: "mt-6 px-7 py-3",
    onClick: backToFullscreen
  }, "Return to fullscreen"))), confirm && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-[90] bg-black/70 flex items-center justify-center p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "modal-panel rounded-[20px] p-7 max-w-md w-full"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[22px] font-bold text-white"
  }, "Submit this paper?"), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-3 gap-3 my-5 text-center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "rounded-xl bg-emerald-400/10 border border-emerald-400/25 p-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-display text-[24px] font-bold text-emerald-300"
  }, answeredCount), /*#__PURE__*/React.createElement("div", {
    className: "text-[12px] text-[--text-faint]"
  }, "answered")), /*#__PURE__*/React.createElement("div", {
    className: "rounded-xl bg-white/[0.04] border border-white/10 p-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-display text-[24px] font-bold text-white"
  }, questions.length - answeredCount), /*#__PURE__*/React.createElement("div", {
    className: "text-[12px] text-[--text-faint]"
  }, "unanswered")), /*#__PURE__*/React.createElement("div", {
    className: "rounded-xl bg-amber-400/10 border border-amber-400/25 p-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-display text-[24px] font-bold text-amber-300"
  }, marked.size), /*#__PURE__*/React.createElement("div", {
    className: "text-[12px] text-[--text-faint]"
  }, "for review"))), /*#__PURE__*/React.createElement("p", {
    className: "text-[13.5px] text-[--text-dim]"
  }, "You need ", data.passMark || 85, "% to unlock the next paper. You cannot change answers after submitting."), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 mt-6"
  }, /*#__PURE__*/React.createElement(Btn, {
    variant: "ghost",
    className: "flex-1",
    onClick: () => setConfirm(false),
    disabled: submitting
  }, "Keep working"), /*#__PURE__*/React.createElement(Btn, {
    className: "flex-1",
    onClick: () => finish('submit'),
    disabled: submitting
  }, submitting ? 'Submitting…' : 'Submit now')))));
}

// Result + full review of one finished paper.
function CompanyTestResult({
  attemptId,
  reason,
  onBack,
  onStartLevel
}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [showReview, setShowReview] = useState(reason === 'review');
  useEffect(() => {
    api('/company-tests/attempts/' + attemptId).then(setData).catch(e => setError(e.message));
  }, [attemptId]);
  if (error) return /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  });
  if (!data) return /*#__PURE__*/React.createElement(Spinner, {
    label: "Marking your paper\u2026"
  });
  const a = data.attempt;
  const passMark = data.passMark || 85;
  const nextLevel = a.level + 1;
  const canNext = a.passed && nextLevel <= data.maxLevel && data.unlockedLevel >= nextLevel;
  const rows = data.review.filter(r => filter === 'all' ? true : filter === 'wrong' ? r.yourAnswer !== null && r.yourAnswer !== r.answer : filter === 'skipped' ? r.yourAnswer === null : r.yourAnswer === r.answer);
  const counts = {
    right: data.review.filter(r => r.yourAnswer === r.answer).length,
    wrong: data.review.filter(r => r.yourAnswer !== null && r.yourAnswer !== r.answer).length,
    skipped: data.review.filter(r => r.yourAnswer === null).length
  };
  const headline = a.status === 'terminated' ? 'Paper ended by the proctor' : a.passed ? canNext ? `Passed. Paper ${nextLevel} is unlocked.` : a.level === data.maxLevel ? `Passed the final paper. ${a.company} track complete.` : 'Passed.' : a.status === 'abandoned' ? 'Paper left unfinished' : `${passMark - (a.score || 0)} points short of ${passMark}%`;
  return /*#__PURE__*/React.createElement("div", {
    className: "page-enter"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onBack,
    className: "text-[13px] text-[--text-dim] hover:text-white mb-4 flex items-center gap-1.5"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "chevron-left",
    className: "w-4 h-4"
  }), "Back to ", a.company), /*#__PURE__*/React.createElement(PageHeader, {
    title: `${a.company} · Paper ${a.level} result`,
    subtitle: `${a.levelName} level · attempt #${a.paperNo} · ${new Date(a.submittedAt || a.startedAt).toLocaleString()}`
  }), /*#__PURE__*/React.createElement("div", {
    className: "grid lg:grid-cols-12 gap-5 mb-5"
  }, /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: `lg:col-span-5 p-7 ${a.passed ? 'border-emerald-400/30' : a.status === 'terminated' ? 'border-rose-400/30' : 'border-amber-400/25'}`
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative shrink-0"
  }, /*#__PURE__*/React.createElement(ScoreRing, {
    value: a.score || 0,
    size: 148,
    stroke: 12
  }), /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-0 flex flex-col items-center justify-center"
  }, /*#__PURE__*/React.createElement("span", {
    className: "font-display text-[40px] leading-none font-extrabold text-white font-mono-num"
  }, /*#__PURE__*/React.createElement(CountUp, {
    value: a.score || 0
  }), /*#__PURE__*/React.createElement("span", {
    className: "text-[20px] text-[--text-dim]"
  }, "%")), /*#__PURE__*/React.createElement("span", {
    className: "text-[12px] text-[--text-faint] mt-1"
  }, a.correct, "/", a.total, " correct"))), /*#__PURE__*/React.createElement("div", {
    className: "min-w-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "mb-2"
  }, attemptStatusChip(a)), /*#__PURE__*/React.createElement("div", {
    className: "font-display text-[19px] font-bold text-white leading-snug"
  }, headline), a.status === 'terminated' && /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint] mt-2"
  }, a.violations, " proctoring warnings were recorded. Terminated papers never unlock the next level."), a.violations > 0 && a.status !== 'terminated' && /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint] mt-2"
  }, a.violations, " proctoring warning", a.violations > 1 ? 's' : '', " recorded."))), /*#__PURE__*/React.createElement("div", {
    className: "mt-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative h-2.5 rounded-full bg-white/[0.06]"
  }, /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-y-0 left-0 rounded-full",
    style: {
      width: `${a.score || 0}%`,
      background: a.passed ? '#2DE2B5' : '#FFB547'
    }
  }), /*#__PURE__*/React.createElement("div", {
    className: "absolute -top-1.5 -bottom-1.5 w-[2px] bg-white",
    style: {
      left: `${passMark}%`
    },
    title: `Pass mark ${passMark}%`
  })), /*#__PURE__*/React.createElement("div", {
    className: "flex justify-between text-[11.5px] text-[--text-faint] mt-1.5"
  }, /*#__PURE__*/React.createElement("span", null, "0%"), /*#__PURE__*/React.createElement("span", {
    style: {
      marginLeft: `${passMark - 10}%`
    }
  }, "Pass ", passMark, "%"), /*#__PURE__*/React.createElement("span", null, "100%"))), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2 mt-6"
  }, canNext && /*#__PURE__*/React.createElement(Btn, {
    onClick: () => onStartLevel(nextLevel)
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "arrow-right",
    className: "w-4 h-4"
  }), "Start Paper ", nextLevel), /*#__PURE__*/React.createElement(Btn, {
    variant: canNext ? 'ghost' : 'primary',
    onClick: () => onStartLevel(a.level)
  }, "Take a new Paper ", a.level), /*#__PURE__*/React.createElement(Btn, {
    variant: "subtle",
    onClick: () => setShowReview(v => !v)
  }, showReview ? 'Hide answers' : 'Review answers'))), /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "lg:col-span-7"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white mb-4"
  }, "Section scores"), /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, a.sections.map(s => /*#__PURE__*/React.createElement("div", {
    key: s.key
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-between text-[14px] mb-1.5"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[--text-dim]"
  }, s.label), /*#__PURE__*/React.createElement("span", {
    className: "text-white font-semibold font-mono-num"
  }, s.correct, "/", s.total, " \xB7 ", s.pct, "%")), /*#__PURE__*/React.createElement(ProgressBar, {
    value: s.pct,
    tone: s.pct >= passMark ? 'success' : s.pct < 50 ? 'warning' : 'accent'
  })))), a.topics && a.topics.length > 0 && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "hairline my-5"
  }), /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] font-semibold text-amber-300 mb-2"
  }, "Topics to practise"), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-1.5"
  }, [...a.topics].sort((x, y) => x.pct - y.pct).filter(t => t.pct < 100).slice(0, 8).map(t => /*#__PURE__*/React.createElement("span", {
    key: t.topic,
    className: "tok tok-gap !text-[12px] !py-1"
  }, t.topic, " \xB7 ", t.pct, "%")), a.topics.every(t => t.pct === 100) && /*#__PURE__*/React.createElement("span", {
    className: "text-[13px] text-emerald-300"
  }, "Every topic answered correctly."))))), showReview && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-white/[0.03] border border-white/[0.07] w-fit mb-4"
  }, [['all', `All (${data.review.length})`], ['wrong', `Wrong (${counts.wrong})`], ['skipped', `Skipped (${counts.skipped})`], ['right', `Correct (${counts.right})`]].map(([k, l]) => /*#__PURE__*/React.createElement("button", {
    key: k,
    onClick: () => setFilter(k),
    className: `px-3.5 py-1.5 rounded-lg text-[13px] font-semibold transition-colors ${filter === k ? 'bg-white/[0.09] text-white' : 'text-[--text-faint] hover:text-[--text-dim]'}`
  }, l))), /*#__PURE__*/React.createElement("div", {
    className: "space-y-3"
  }, rows.map(r => {
    const ok = r.yourAnswer === r.answer;
    return /*#__PURE__*/React.createElement("div", {
      key: r.i,
      className: `glass rounded-[18px] p-5 ${ok ? '' : r.yourAnswer === null ? 'border-white/10' : 'border-rose-400/25'}`
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-3 mb-2"
    }, /*#__PURE__*/React.createElement("span", {
      className: `w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${ok ? 'bg-emerald-400/15 text-emerald-300' : r.yourAnswer === null ? 'bg-white/[0.06] text-[--text-faint]' : 'bg-rose-400/15 text-rose-300'}`
    }, /*#__PURE__*/React.createElement(Icon, {
      name: ok ? 'check' : r.yourAnswer === null ? 'help-circle' : 'x',
      className: "w-4 h-4"
    })), /*#__PURE__*/React.createElement("span", {
      className: "text-[13px] font-semibold text-white"
    }, "Q", r.i + 1), /*#__PURE__*/React.createElement("span", {
      className: "text-[12.5px] text-[--text-faint]"
    }, r.sectionLabel, " \xB7 ", r.topic)), /*#__PURE__*/React.createElement("div", {
      className: "text-[15px] text-white leading-relaxed whitespace-pre-line"
    }, r.q), r.code && /*#__PURE__*/React.createElement("pre", {
      className: "mt-3 rounded-xl bg-[#050A16] border border-white/10 p-3.5 text-[13px] text-[#C9D6F5] overflow-x-auto font-mono-num"
    }, r.code), /*#__PURE__*/React.createElement("div", {
      className: "grid sm:grid-cols-2 gap-2 mt-3"
    }, r.options.map((o, oi) => /*#__PURE__*/React.createElement("div", {
      key: oi,
      className: `flex items-center gap-2.5 rounded-xl px-3 py-2 text-[14px] border ${oi === r.answer ? 'bg-emerald-400/10 border-emerald-400/40 text-white' : oi === r.yourAnswer ? 'bg-rose-400/10 border-rose-400/40 text-white' : 'border-white/[0.06] text-[--text-dim]'}`
    }, /*#__PURE__*/React.createElement("span", {
      className: "font-bold text-[12px] w-5"
    }, OPTION_LETTERS[oi]), o, oi === r.answer && /*#__PURE__*/React.createElement("span", {
      className: "ml-auto text-[11.5px] font-semibold text-emerald-300"
    }, "Correct"), oi === r.yourAnswer && oi !== r.answer && /*#__PURE__*/React.createElement("span", {
      className: "ml-auto text-[11.5px] font-semibold text-rose-300"
    }, "Your answer")))), r.explanation && /*#__PURE__*/React.createElement("div", {
      className: "mt-3 text-[13.5px] text-[--text-dim] leading-relaxed flex gap-2"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "sparkles",
      className: "w-4 h-4 text-amber-300 shrink-0 mt-0.5"
    }), r.explanation));
  }), rows.length === 0 && /*#__PURE__*/React.createElement("div", {
    className: "text-[14px] text-[--text-faint] py-6 text-center"
  }, "No questions in this filter."))));
}

// A steady, distinct tint per company for its initial tile (not brand colours).
const COMPANY_TINTS = [[45, 226, 181], [255, 181, 71], [127, 200, 255], [255, 128, 112], [176, 160, 255], [120, 230, 140]];
function companyTint(name) {
  let h = 0;
  for (const ch of String(name)) h = h * 31 + ch.charCodeAt(0) >>> 0;
  const [r, g, b] = COMPANY_TINTS[h % COMPANY_TINTS.length];
  return {
    background: `rgba(${r},${g},${b},0.13)`,
    color: `rgb(${Math.min(255, r + 30)},${Math.min(255, g + 20)},${Math.min(255, b + 20)})`,
    borderColor: `rgba(${r},${g},${b},0.28)`
  };
}
function CompaniesPage({
  initialCompany,
  onConsumeInitialCompany
}) {
  const [list, setList] = useState(null);
  const [selName, setSelName] = useState(null);
  const [detail, setDetail] = useState(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [view, setView] = useState({
    mode: 'company'
  }); // company | rules | starting | running | result
  const [agree, setAgree] = useState(false);
  const [runner, setRunner] = useState(null);
  const mediaRef = useRef(null);
  const loadList = () => api('/company-tests').then(d => {
    setList(d);
    setSelName(prev => prev || (initialCompany && d.companies.some(c => c.name === initialCompany) ? initialCompany : d.companies[0]?.name));
    if (onConsumeInitialCompany) onConsumeInitialCompany();
  }).catch(e => setError(e.message));
  const loadDetail = name => api('/company-tests/' + encodeURIComponent(name)).then(setDetail).catch(e => setError(e.message));
  useEffect(() => {
    loadList();
  }, []);
  useEffect(() => {
    if (selName) {
      setDetail(null);
      loadDetail(selName);
    }
  }, [selName]);
  const releaseMedia = () => {
    const m = mediaRef.current;
    if (m && m.stream) m.stream.getTracks().forEach(t => t.stop());
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    mediaRef.current = null;
  };

  // Fullscreen + camera first, then the server builds the paper.
  const begin = async (level, resumeId) => {
    setError('');
    setView({
      mode: 'starting',
      level
    });
    try {
      await document.documentElement.requestFullscreen();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true
      });
      let model = null;
      try {
        model = await Promise.race([loadFaceModel(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 20000))]);
      } catch (e) {
        model = null;
      }
      mediaRef.current = {
        stream,
        model
      };
      const d = resumeId ? await api('/company-tests/attempts/' + resumeId) : await api('/company-tests/' + encodeURIComponent(selName) + '/start', {
        method: 'POST',
        body: {
          level
        }
      });
      if (resumeId && !d.running) {
        releaseMedia();
        setView({
          mode: 'result',
          attemptId: resumeId
        });
        return;
      }
      setRunner({
        ...d,
        passMark: d.passMark || 85
      });
      setView({
        mode: 'running'
      });
    } catch (e) {
      releaseMedia();
      setView({
        mode: 'company'
      });
      setError(e.name === 'NotAllowedError' ? 'Camera or fullscreen permission was blocked. Allow camera access in your browser (the camera icon in the address bar) and try again.' : 'Could not start the paper: ' + e.message);
    }
  };
  const onFinished = (attemptId, reason) => {
    releaseMedia();
    setRunner(null);
    setView({
      mode: 'result',
      attemptId,
      reason
    });
    loadList();
    if (selName) loadDetail(selName);
  };
  if (error && !list) return /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  });
  if (!list) return /*#__PURE__*/React.createElement(Spinner, {
    label: "Loading companies\u2026"
  });
  if (view.mode === 'running' && runner) return /*#__PURE__*/React.createElement(CompanyTestRunner, {
    data: runner,
    media: mediaRef.current || {},
    onFinished: onFinished
  });
  if (view.mode === 'starting') return /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-[80] bg-[#070D1C] flex items-center justify-center"
  }, /*#__PURE__*/React.createElement(Spinner, {
    label: `Setting up proctoring and writing a fresh Paper ${view.level}…`
  }));
  if (view.mode === 'result') return /*#__PURE__*/React.createElement(CompanyTestResult, {
    key: view.attemptId + view.reason,
    attemptId: view.attemptId,
    reason: view.reason,
    onBack: () => setView({
      mode: 'company'
    }),
    onStartLevel: lvl => {
      setAgree(false);
      setView({
        mode: 'rules',
        level: lvl
      });
    }
  });
  const companies = list.companies.filter(c => c.name.toLowerCase().includes(query.trim().toLowerCase()));
  const d = detail;
  return /*#__PURE__*/React.createElement("div", {
    className: "page-enter"
  }, /*#__PURE__*/React.createElement(PageHeader, {
    title: "Company-wise preparation",
    subtitle: `Proctored mock papers for ${list.companies.length} recruiters, including startups. Score ${list.passMark}% or more on a paper to unlock the next one. Every attempt is a freshly written paper.`
  }), /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  }), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 lg:grid-cols-12 gap-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "lg:col-span-4 xl:col-span-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative mb-3"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "search",
    className: "w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[--text-faint]"
  }), /*#__PURE__*/React.createElement("input", {
    value: query,
    onChange: e => setQuery(e.target.value),
    placeholder: "Find a company",
    className: "w-full bg-white/[0.04] border border-white/10 rounded-xl pl-10 pr-3 py-2.5 text-sm text-white"
  })), /*#__PURE__*/React.createElement("div", {
    className: "space-y-1.5 lg:max-h-[calc(100vh-260px)] overflow-y-auto scrollbar-thin pr-1"
  }, companies.map((c, ci) => {
    const active = selName === c.name;
    const firstStartup = c.type === 'Startup' && (ci === 0 || companies[ci - 1].type !== 'Startup');
    return /*#__PURE__*/React.createElement(React.Fragment, {
      key: c.name
    }, firstStartup && /*#__PURE__*/React.createElement("div", {
      className: "px-1 pt-3 pb-1 text-[12px] font-semibold text-[--text-faint]"
    }, "Startups"), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        setSelName(c.name);
        setView({
          mode: 'company'
        });
      },
      className: `w-full flex items-center gap-3 px-3.5 py-3 rounded-[14px] text-left border transition-colors ${active ? 'bg-emerald-400/[0.08] border-emerald-400/40' : 'bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.05]'}`
    }, /*#__PURE__*/React.createElement("span", {
      className: `w-9 h-9 rounded-xl flex items-center justify-center text-[14px] font-bold shrink-0 ${active ? 'bg-emerald-400 text-[#04261E]' : ''}`,
      style: active ? undefined : companyTint(c.name)
    }, c.name[0]), /*#__PURE__*/React.createElement("span", {
      className: "flex-1 min-w-0"
    }, /*#__PURE__*/React.createElement("span", {
      className: "block text-[14px] font-semibold text-white truncate"
    }, c.name), /*#__PURE__*/React.createElement("span", {
      className: "block text-[12px] text-[--text-faint] truncate"
    }, c.passedLevels, "/", list.maxLevel, " papers passed", c.bestScore != null ? ` · best ${c.bestScore}%` : '')), /*#__PURE__*/React.createElement("span", {
      className: "flex gap-0.5"
    }, Array.from({
      length: list.maxLevel
    }, (_, i) => /*#__PURE__*/React.createElement("span", {
      key: i,
      className: `w-1.5 h-4 rounded-full ${i < c.passedLevels ? 'bg-emerald-400' : i < c.unlockedLevel ? 'bg-amber-400/60' : 'bg-white/10'}`
    })))));
  }))), /*#__PURE__*/React.createElement("div", {
    className: "lg:col-span-8 xl:col-span-9 space-y-5"
  }, !d ? /*#__PURE__*/React.createElement(Card, {
    hover: false
  }, /*#__PURE__*/React.createElement(Spinner, null)) : /*#__PURE__*/React.createElement(React.Fragment, null, d.active && /*#__PURE__*/React.createElement("div", {
    className: "rounded-[16px] border border-amber-400/35 bg-amber-400/[0.07] px-5 py-4 flex flex-wrap items-center gap-3"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "alert",
    className: "w-5 h-5 text-amber-300"
  }), /*#__PURE__*/React.createElement("div", {
    className: "text-[14px] text-white flex-1"
  }, "You have an unfinished Paper ", d.active.level, " for ", d.company.name, ". The timer kept running while you were away."), /*#__PURE__*/React.createElement(Btn, {
    onClick: () => begin(d.active.level, d.active.id)
  }, "Resume paper")), /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "p-7"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-start gap-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-14 h-14 rounded-2xl border flex items-center justify-center font-display text-[24px] font-bold shrink-0",
    style: companyTint(d.company.name)
  }, d.company.name[0]), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 min-w-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-center gap-2"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "font-display text-[26px] font-bold text-white leading-tight"
  }, d.company.name), d.company.type === 'Startup' && /*#__PURE__*/React.createElement(Chip, {
    tone: "warning"
  }, "Startup")), d.company.fullName && d.company.fullName !== d.company.name && /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] text-[--text-faint] mt-0.5"
  }, d.company.fullName), d.company.about && /*#__PURE__*/React.createElement("p", {
    className: "text-[14px] text-[--text-dim] mt-2 max-w-xl"
  }, d.company.about), /*#__PURE__*/React.createElement("div", {
    className: "text-[14px] text-[--text-dim] mt-1"
  }, d.pattern.pattern, " test \xB7 ", d.pattern.totalQuestions, " questions \xB7 ", d.pattern.minutes, " minutes")), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-6"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-[12px] text-[--text-faint]"
  }, "Your skill match"), /*#__PURE__*/React.createElement("div", {
    className: "font-display text-[22px] font-bold text-emerald-300 font-mono-num"
  }, d.company.match, "%")), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-[12px] text-[--text-faint]"
  }, "Typical package"), /*#__PURE__*/React.createElement("div", {
    className: `font-display font-bold ${/\d/.test(d.company.salary) ? 'text-[22px] text-white' : 'text-[16px] text-[--text-dim] mt-1.5'}`
  }, d.company.salary)))), /*#__PURE__*/React.createElement("div", {
    className: "hairline my-5"
  }), /*#__PURE__*/React.createElement("div", {
    className: "grid md:grid-cols-2 gap-6"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] font-semibold text-[--text-dim] mb-3"
  }, "Hiring process"), /*#__PURE__*/React.createElement("ol", {
    className: "flex flex-wrap items-center gap-1.5"
  }, d.company.process.map((p, i) => /*#__PURE__*/React.createElement(React.Fragment, {
    key: p
  }, /*#__PURE__*/React.createElement("li", {
    className: "text-[13px] font-semibold px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/[0.08] text-white"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[--text-faint] mr-1.5"
  }, i + 1), p), i < d.company.process.length - 1 && /*#__PURE__*/React.createElement(Icon, {
    name: "arrow-right",
    className: "w-3.5 h-3.5 text-[--text-faint]"
  })))), d.company.processNote && /*#__PURE__*/React.createElement("div", {
    className: "text-[12.5px] text-[--text-faint] mt-2.5"
  }, d.company.processNote)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] font-semibold text-[--text-dim] mb-3"
  }, "Mock test sections"), /*#__PURE__*/React.createElement("div", {
    className: "space-y-1.5"
  }, d.pattern.sections.map(s => /*#__PURE__*/React.createElement("div", {
    key: s.key,
    className: "flex items-center justify-between text-[14px]"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-white"
  }, s.label), /*#__PURE__*/React.createElement("span", {
    className: "text-[--text-faint] font-mono-num"
  }, s.count, " Q"))))))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "flex items-end justify-between gap-3 mb-3"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[20px] font-bold text-white"
  }, "Papers"), /*#__PURE__*/React.createElement("span", {
    className: "text-[13px] text-[--text-faint]"
  }, "Pass mark ", d.passMark, "% \xB7 a new paper is written every attempt")), /*#__PURE__*/React.createElement("div", {
    className: "grid sm:grid-cols-2 xl:grid-cols-5 gap-3"
  }, d.levels.map(l => {
    const locked = l.status === 'locked',
      passed = l.status === 'passed';
    return /*#__PURE__*/React.createElement("div", {
      key: l.level,
      className: `rounded-[18px] p-4 border flex flex-col ${passed ? 'bg-emerald-400/[0.06] border-emerald-400/35' : locked ? 'bg-white/[0.015] border-white/[0.06] opacity-70' : 'bg-amber-400/[0.05] border-amber-400/35'}`
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between mb-2"
    }, /*#__PURE__*/React.createElement("span", {
      className: "font-display text-[15px] font-bold text-white"
    }, "Paper ", l.level), /*#__PURE__*/React.createElement("span", {
      className: `w-7 h-7 rounded-full flex items-center justify-center ${passed ? 'bg-emerald-400 text-[#04261E]' : locked ? 'bg-white/[0.06] text-[--text-faint]' : 'bg-amber-400/20 text-amber-300'}`
    }, passed ? /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      className: "w-4 h-4"
    }) : locked ? /*#__PURE__*/React.createElement("svg", {
      viewBox: "0 0 24 24",
      className: "w-3.5 h-3.5",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2.2"
    }, /*#__PURE__*/React.createElement("rect", {
      x: "5",
      y: "11",
      width: "14",
      height: "10",
      rx: "2"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M8 11V7a4 4 0 0 1 8 0v4"
    })) : /*#__PURE__*/React.createElement(Icon, {
      name: "arrow-right",
      className: "w-3.5 h-3.5"
    }))), /*#__PURE__*/React.createElement("div", {
      className: "text-[12.5px] text-[--text-dim]"
    }, l.name), /*#__PURE__*/React.createElement("div", {
      className: "text-[12px] text-[--text-faint] mt-0.5"
    }, l.questions, " Q \xB7 ", l.minutes, " min"), /*#__PURE__*/React.createElement("div", {
      className: "text-[12.5px] mt-3 mb-3 min-h-[18px]"
    }, l.best != null ? /*#__PURE__*/React.createElement("span", {
      className: l.best >= d.passMark ? 'text-emerald-300 font-semibold' : 'text-amber-300 font-semibold'
    }, "Best ", l.best, "%") : locked ? /*#__PURE__*/React.createElement("span", {
      className: "text-[--text-faint]"
    }, "Needs ", d.passMark, "% on Paper ", l.level - 1) : /*#__PURE__*/React.createElement("span", {
      className: "text-[--text-faint]"
    }, l.attempts ? 'No scored paper yet' : 'Not attempted'), l.attempts > 0 && /*#__PURE__*/React.createElement("span", {
      className: "text-[--text-faint]"
    }, " \xB7 ", l.attempts, " tr", l.attempts > 1 ? 'ies' : 'y')), /*#__PURE__*/React.createElement(Btn, {
      variant: passed ? 'ghost' : 'primary',
      disabled: locked,
      className: "mt-auto !py-2 text-[13px]",
      onClick: () => {
        setAgree(false);
        setView({
          mode: 'rules',
          level: l.level
        });
      }
    }, locked ? 'Locked' : l.attempts ? 'New paper' : 'Start'));
  }))), /*#__PURE__*/React.createElement("div", {
    className: "grid lg:grid-cols-12 gap-5"
  }, /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "lg:col-span-8"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white mb-1"
  }, "Previous papers"), /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint] mb-4"
  }, "Open any paper to see every question, your answer, the correct answer and why."), d.attempts.length === 0 ? /*#__PURE__*/React.createElement("div", {
    className: "text-[14px] text-[--text-faint] py-6 text-center"
  }, "No papers yet. Start with Paper 1.") : /*#__PURE__*/React.createElement("div", {
    className: "divide-y divide-white/[0.06]"
  }, d.attempts.map(a => /*#__PURE__*/React.createElement("div", {
    key: a.id,
    className: "grid grid-cols-[80px_64px_1fr_auto] sm:grid-cols-[88px_70px_1fr_110px_auto] items-center gap-3 py-3"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-[14px] font-semibold text-white"
  }, "Paper ", a.level), /*#__PURE__*/React.createElement("div", {
    className: "text-[12px] text-[--text-faint]"
  }, "attempt #", a.paperNo)), /*#__PURE__*/React.createElement("div", {
    className: `font-display text-[20px] font-bold font-mono-num ${a.passed ? 'text-emerald-300' : 'text-white'}`
  }, a.score ?? 0, "%"), /*#__PURE__*/React.createElement("div", {
    className: "min-w-0"
  }, attemptStatusChip(a)), /*#__PURE__*/React.createElement("div", {
    className: "hidden sm:block text-[12.5px] text-[--text-faint] leading-tight"
  }, new Date(a.submittedAt || a.startedAt).toLocaleDateString(), /*#__PURE__*/React.createElement("br", null), new Date(a.submittedAt || a.startedAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit'
  })), /*#__PURE__*/React.createElement(Btn, {
    variant: "subtle",
    className: "!py-1.5 !px-3 text-[12.5px]",
    onClick: () => setView({
      mode: 'result',
      attemptId: a.id,
      reason: 'review'
    })
  }, "Review"))))), /*#__PURE__*/React.createElement("div", {
    className: "lg:col-span-4 space-y-5"
  }, /*#__PURE__*/React.createElement(Card, {
    hover: false
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white mb-1"
  }, "Topic accuracy"), /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint] mb-3"
  }, "Weakest first, across all your ", d.company.name, " papers."), d.topics.length === 0 ? /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] text-[--text-faint]"
  }, "Finish a paper to see this.") : /*#__PURE__*/React.createElement("div", {
    className: "space-y-3"
  }, d.topics.slice(0, 6).map(t => /*#__PURE__*/React.createElement("div", {
    key: t.topic
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-between text-[13px] mb-1"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[--text-dim]"
  }, t.topic), /*#__PURE__*/React.createElement("span", {
    className: "text-white font-semibold font-mono-num"
  }, t.pct, "%")), /*#__PURE__*/React.createElement(ProgressBar, {
    value: t.pct,
    tone: t.pct < 60 ? 'warning' : 'accent'
  }))))), /*#__PURE__*/React.createElement(Card, {
    hover: false
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[15px] font-semibold text-white mb-3"
  }, "How papers are proctored"), /*#__PURE__*/React.createElement("ul", {
    className: "space-y-2 text-[13px] text-[--text-dim]"
  }, ['Fullscreen for the whole paper', 'Camera on with face detection', 'Tab switches and other windows are flagged', 'Copy, paste and right-click are blocked', '3 warnings end the paper'].map(t => /*#__PURE__*/React.createElement("li", {
    key: t,
    className: "flex gap-2"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "shield-check",
    className: "w-4 h-4 text-emerald-400 shrink-0 mt-0.5"
  }), t))))))))), view.mode === 'rules' && d && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-[60] bg-black/75 flex items-center justify-center p-4",
    onClick: () => setView({
      mode: 'company'
    })
  }, /*#__PURE__*/React.createElement("div", {
    className: "modal-panel rounded-[22px] p-7 max-w-lg w-full",
    onClick: e => e.stopPropagation()
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] font-semibold text-indigo-300 mb-1"
  }, d.company.name, " \xB7 Paper ", view.level), /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[24px] font-bold text-white"
  }, "Before you start"), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-3 gap-3 my-5 text-center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "rounded-xl bg-white/[0.04] border border-white/10 p-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-display text-[22px] font-bold text-white"
  }, d.pattern.totalQuestions), /*#__PURE__*/React.createElement("div", {
    className: "text-[12px] text-[--text-faint]"
  }, "questions")), /*#__PURE__*/React.createElement("div", {
    className: "rounded-xl bg-white/[0.04] border border-white/10 p-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-display text-[22px] font-bold text-white"
  }, (d.levels.find(l => l.level === view.level) || {}).minutes), /*#__PURE__*/React.createElement("div", {
    className: "text-[12px] text-[--text-faint]"
  }, "minutes")), /*#__PURE__*/React.createElement("div", {
    className: "rounded-xl bg-white/[0.04] border border-white/10 p-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-display text-[22px] font-bold text-emerald-300"
  }, d.passMark, "%"), /*#__PURE__*/React.createElement("div", {
    className: "text-[12px] text-[--text-faint]"
  }, "to unlock next"))), /*#__PURE__*/React.createElement("ul", {
    className: "space-y-2.5 text-[14px] text-[--text-dim] mb-5"
  }, /*#__PURE__*/React.createElement("li", {
    className: "flex gap-2.5"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "shield-check",
    className: "w-4 h-4 text-emerald-400 shrink-0 mt-0.5"
  }), "The paper opens in fullscreen and your camera stays on. Allow camera access when the browser asks."), /*#__PURE__*/React.createElement("li", {
    className: "flex gap-2.5"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "alert",
    className: "w-4 h-4 text-amber-300 shrink-0 mt-0.5"
  }), "Leaving fullscreen, switching tabs, opening another window, hiding your face or another person appearing each count as a warning. 3 warnings end the paper."), /*#__PURE__*/React.createElement("li", {
    className: "flex gap-2.5"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    className: "w-4 h-4 text-emerald-400 shrink-0 mt-0.5"
  }), "Answers save automatically. When the timer reaches zero the paper is submitted for you.")), /*#__PURE__*/React.createElement("label", {
    className: "flex items-center gap-3 text-[14px] text-white mb-6 cursor-pointer"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: agree,
    onChange: e => setAgree(e.target.checked),
    className: "w-4 h-4 accent-emerald-400"
  }), "I will take this paper on my own without outside help."), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, /*#__PURE__*/React.createElement(Btn, {
    variant: "ghost",
    className: "flex-1",
    onClick: () => setView({
      mode: 'company'
    })
  }, "Cancel"), /*#__PURE__*/React.createElement(Btn, {
    className: "flex-1",
    disabled: !agree,
    onClick: () => begin(view.level)
  }, "Start in fullscreen")))));
}

// Small pill-style link buttons that open a real, live, pre-filled search
// on the actual job portal in a new tab — not a fake "Apply" action.
function JobSiteLinks({
  links
}) {
  if (!links) return null;
  const sites = [{
    key: 'naukri',
    label: 'Naukri',
    url: links.naukri
  }, {
    key: 'linkedin',
    label: 'LinkedIn',
    url: links.linkedin
  }, {
    key: 'indeed',
    label: 'Indeed',
    url: links.indeed
  }];
  return /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-1.5"
  }, sites.map(s => /*#__PURE__*/React.createElement("a", {
    key: s.key,
    href: s.url,
    target: "_blank",
    rel: "noopener noreferrer",
    className: "text-[12.5px] font-semibold px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.07] hover:bg-white/[0.09] text-[--text-dim] hover:text-white transition-colors inline-flex items-center gap-1"
  }, s.label, /*#__PURE__*/React.createElement(Icon, {
    name: "arrow-right",
    className: "w-3 h-3 -rotate-45"
  }))));
}
function JobsPage({
  initialJobId,
  onConsumeInitialJobId
}) {
  const [jobs, setJobs] = useState(null);
  const [userSkills, setUserSkills] = useState([]);
  const [error, setError] = useState('');
  const [applyingId, setApplyingId] = useState(null);
  const [tracked, setTracked] = useState({});
  const [highlightId, setHighlightId] = useState(null);
  const [filter, setFilter] = useState('all');
  const [what, setWhat] = useState('');
  const [where, setWhere] = useState('');
  const [live, setLive] = useState(null);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveSearched, setLiveSearched] = useState(false);
  const load = () => api('/jobs').then(d => setJobs(d.jobs)).catch(e => setError(e.message));
  useEffect(() => {
    load();
    api('/skills/gap').then(d => setUserSkills(d.userSkills || [])).catch(() => {});
    api('/applications').then(d => {
      const t = {};
      (d.applications || []).forEach(a => {
        t[a.company + '|' + a.role] = true;
      });
      setTracked(t);
    }).catch(() => {});
  }, []);
  useEffect(() => {
    if (initialJobId && jobs) {
      setHighlightId(initialJobId);
      const el = document.getElementById('job-' + initialJobId);
      if (el) el.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
      if (onConsumeInitialJobId) onConsumeInitialJobId();
      const t = setTimeout(() => setHighlightId(null), 2500);
      return () => clearTimeout(t);
    }
  }, [jobs, initialJobId]);
  const apply = async job => {
    setApplyingId(job.id);
    setError('');
    try {
      await api('/applications', {
        method: 'POST',
        body: {
          jobId: job.id
        }
      });
      setTracked(t => ({
        ...t,
        [job.company + '|' + job.role]: true
      }));
    } catch (e) {
      setError(e.message);
    } finally {
      setApplyingId(null);
    }
  };
  const searchLive = async e => {
    if (e) e.preventDefault();
    setLiveLoading(true);
    setLiveSearched(true);
    try {
      const qs = new URLSearchParams({
        what,
        where
      }).toString();
      const d = await api('/jobs/live?' + qs);
      setLive(d);
    } catch (e) {
      setLive({
        enabled: true,
        error: e.message,
        results: []
      });
    } finally {
      setLiveLoading(false);
    }
  };
  useEffect(() => {
    api('/jobs/live').then(d => setLive(d)).catch(() => {});
  }, []);
  if (error && !jobs) return /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  });
  if (!jobs) return /*#__PURE__*/React.createElement(Spinner, {
    label: "Ranking roles by your skills\u2026"
  });
  const has = new Set(userSkills.map(s => s.toLowerCase()));
  const shown = filter === 'strong' ? jobs.filter(j => j.match >= 60) : jobs;
  const strongCount = jobs.filter(j => j.match >= 60).length;
  const best = jobs[0];
  return /*#__PURE__*/React.createElement("div", {
    className: "page-enter"
  }, /*#__PURE__*/React.createElement(PageHeader, {
    title: "Job matches",
    subtitle: "Every role is ranked by how many of its required skills you have already proven. The links open live searches on real job sites."
  }), /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-center justify-between gap-3 mb-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex gap-1.5 p-1 rounded-xl bg-white/[0.03] border border-white/[0.07]",
    role: "tablist"
  }, [['all', `All roles (${jobs.length})`], ['strong', `Strong match (${strongCount})`]].map(([k, l]) => /*#__PURE__*/React.createElement("button", {
    key: k,
    role: "tab",
    "aria-selected": filter === k,
    onClick: () => setFilter(k),
    className: `px-3.5 py-1.5 rounded-lg text-[13px] font-semibold transition-colors ${filter === k ? 'bg-white/[0.09] text-white' : 'text-[--text-faint] hover:text-[--text-dim]'}`
  }, l))), best && /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] text-[--text-faint]"
  }, "Best fit right now: ", /*#__PURE__*/React.createElement("span", {
    className: "text-white font-semibold"
  }, best.role), " at ", best.company)), shown.length === 0 && /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "text-center py-10 mb-8"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-white font-semibold"
  }, "No strong matches yet"), /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] text-[--text-faint] mt-1"
  }, "Verify a few missing skills and roles will move up here.")), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 lg:grid-cols-2 gap-4 mb-12"
  }, shown.map(j => {
    const req = j.requiredSkills || [];
    const isTracked = !!tracked[j.company + '|' + j.role];
    return /*#__PURE__*/React.createElement("div", {
      key: j.id,
      id: 'job-' + j.id,
      className: `glass glass-hover rounded-[20px] p-5 flex flex-col ${highlightId === j.id ? 'ring-2 ring-emerald-400' : ''}`
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-start gap-3.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-11 h-11 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center font-display font-bold text-white shrink-0"
    }, j.company[0]), /*#__PURE__*/React.createElement("div", {
      className: "flex-1 min-w-0"
    }, /*#__PURE__*/React.createElement("div", {
      className: "font-display text-[17px] font-semibold text-white truncate"
    }, j.role), /*#__PURE__*/React.createElement("div", {
      className: "text-[13px] text-[--text-dim] flex items-center gap-1.5"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "building",
      className: "w-3.5 h-3.5"
    }), j.company, /*#__PURE__*/React.createElement("span", {
      className: "text-white/20"
    }, "|"), /*#__PURE__*/React.createElement(Icon, {
      name: "pin",
      className: "w-3.5 h-3.5"
    }), j.location)), /*#__PURE__*/React.createElement("div", {
      className: "text-right shrink-0"
    }, /*#__PURE__*/React.createElement("div", {
      className: `font-display text-[26px] leading-none font-extrabold font-mono-num ${j.match >= 60 ? 'text-emerald-300' : j.match >= 35 ? 'text-white' : 'text-amber-300'}`
    }, j.match, "%"), /*#__PURE__*/React.createElement("div", {
      className: "text-[11.5px] text-[--text-faint] mt-1"
    }, "match"))), req.length > 0 && /*#__PURE__*/React.createElement("div", {
      className: "flex flex-wrap gap-1.5 mt-4"
    }, req.map(s => has.has(s.toLowerCase()) ? /*#__PURE__*/React.createElement("span", {
      key: s,
      className: "tok tok-have !text-[12px] !py-1"
    }, /*#__PURE__*/React.createElement("span", {
      className: "tok-dot"
    }), s) : /*#__PURE__*/React.createElement("span", {
      key: s,
      className: "tok tok-gap !text-[12px] !py-1"
    }, s))), /*#__PURE__*/React.createElement("div", {
      className: "hairline my-4"
    }), /*#__PURE__*/React.createElement("div", {
      className: "flex flex-wrap items-center justify-between gap-3 mt-auto"
    }, /*#__PURE__*/React.createElement(JobSiteLinks, {
      links: j.links
    }), /*#__PURE__*/React.createElement(Btn, {
      variant: isTracked ? 'subtle' : 'ghost',
      className: "!py-1.5 !px-3 text-[12.5px]",
      disabled: applyingId === j.id || isTracked,
      onClick: () => apply(j)
    }, /*#__PURE__*/React.createElement(Icon, {
      name: isTracked ? 'check' : 'bookmark',
      className: "w-3.5 h-3.5"
    }), applyingId === j.id ? 'Adding…' : isTracked ? 'In your tracker' : 'Track')));
  })), /*#__PURE__*/React.createElement("div", {
    className: "mb-5"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "font-display text-[24px] font-bold text-white"
  }, "Live listings"), /*#__PURE__*/React.createElement("p", {
    className: "text-[14px] text-[--text-dim] mt-1"
  }, "Current postings from Adzuna, with links straight to the original ad.")), /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "mb-6"
  }, /*#__PURE__*/React.createElement("form", {
    onSubmit: searchLive,
    className: "flex flex-col sm:flex-row gap-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative flex-1"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "search",
    className: "w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[--text-faint]"
  }), /*#__PURE__*/React.createElement("input", {
    value: what,
    onChange: e => setWhat(e.target.value),
    placeholder: "Role or keyword, e.g. Python developer",
    className: "w-full bg-[#0B1328] border border-white/10 rounded-xl pl-10 pr-3 py-2.5 text-sm text-white"
  })), /*#__PURE__*/React.createElement("div", {
    className: "relative flex-1"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "pin",
    className: "w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[--text-faint]"
  }), /*#__PURE__*/React.createElement("input", {
    value: where,
    onChange: e => setWhere(e.target.value),
    placeholder: "City, e.g. Hyderabad",
    className: "w-full bg-[#0B1328] border border-white/10 rounded-xl pl-10 pr-3 py-2.5 text-sm text-white"
  })), /*#__PURE__*/React.createElement(Btn, {
    type: "submit",
    disabled: liveLoading || live && live.enabled === false
  }, liveLoading ? 'Searching…' : 'Search jobs')), live && live.enabled === false && /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-[--text-dim] bg-white/[0.04] rounded-xl p-4 mt-4"
  }, "Live listings need a free Adzuna key from", ' ', /*#__PURE__*/React.createElement("a", {
    href: "https://developer.adzuna.com/signup",
    target: "_blank",
    rel: "noopener noreferrer",
    className: "text-indigo-300 underline"
  }, "developer.adzuna.com"), ". Add ", /*#__PURE__*/React.createElement("code", {
    className: "text-xs bg-white/10 px-1.5 py-0.5 rounded"
  }, "ADZUNA_APP_ID"), " and ", /*#__PURE__*/React.createElement("code", {
    className: "text-xs bg-white/10 px-1.5 py-0.5 rounded"
  }, "ADZUNA_APP_KEY"), " to ", /*#__PURE__*/React.createElement("code", {
    className: "text-xs bg-white/10 px-1.5 py-0.5 rounded"
  }, ".env"), ". The Naukri, LinkedIn and Indeed buttons above work without it."), live && live.enabled && live.error && /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-amber-300 bg-amber-400/10 rounded-xl p-4 mt-4"
  }, live.error), live && live.enabled && !live.error && liveSearched && live.results && live.results.length === 0 && !liveLoading && /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-[--text-dim] mt-4"
  }, "No listings for that search. Try a broader role or leave the city empty.")), live && live.enabled && live.results && live.results.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 md:grid-cols-2 gap-4"
  }, live.results.map(r => /*#__PURE__*/React.createElement("div", {
    key: r.id,
    className: "glass glass-hover rounded-[18px] p-5 flex flex-col"
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-display text-[16px] font-semibold text-white mb-1"
  }, r.title), /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] text-[--text-dim] mb-2"
  }, r.company, r.location ? ' · ' + r.location : ''), (r.salaryMin || r.salaryMax) && /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] text-emerald-300 font-semibold mb-2"
  }, "\u20B9", Math.round(r.salaryMin || 0).toLocaleString('en-IN'), " \u2013 \u20B9", Math.round(r.salaryMax || 0).toLocaleString('en-IN'), r.salaryIsPredicted ? ' (estimated)' : ''), r.description && /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint] mb-4 line-clamp-3"
  }, r.description), /*#__PURE__*/React.createElement("a", {
    href: r.redirectUrl,
    target: "_blank",
    rel: "noopener noreferrer",
    className: "mt-auto self-start"
  }, /*#__PURE__*/React.createElement(Btn, {
    className: "!py-2 !px-3.5 text-[13px]"
  }, "View posting"))))));
}
function TrackerPage() {
  const [apps, setApps] = useState(null);
  const [error, setError] = useState('');
  const cols = ['Applied', 'Interview Scheduled', 'Rejected', 'Selected'];
  const colColor = {
    Applied: 'accent',
    'Interview Scheduled': 'warning',
    Rejected: 'danger',
    Selected: 'success'
  };
  const load = () => api('/applications').then(d => setApps(d.applications)).catch(e => setError(e.message));
  useEffect(() => {
    load();
  }, []);
  const setStatus = async (id, status) => {
    try {
      await api(`/applications/${id}/status`, {
        method: 'PATCH',
        body: {
          status
        }
      });
      load();
    } catch (e) {
      setError(e.message);
    }
  };
  if (error) return /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  });
  if (!apps) return /*#__PURE__*/React.createElement(Spinner, null);
  return /*#__PURE__*/React.createElement("div", {
    className: "page-enter"
  }, /*#__PURE__*/React.createElement(PageHeader, {
    title: "Job Tracker",
    subtitle: "Real applications, persisted to your account. Click a card to advance its status."
  }), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 md:grid-cols-4 gap-4"
  }, cols.map((col, colIdx) => /*#__PURE__*/React.createElement("div", {
    key: col
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 mb-3"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-sm font-semibold text-white"
  }, col), /*#__PURE__*/React.createElement(Chip, {
    tone: colColor[col]
  }, apps.filter(a => a.status === col).length)), /*#__PURE__*/React.createElement("div", {
    className: "space-y-2.5 min-h-[80px]"
  }, apps.filter(a => a.status === col).map(a => /*#__PURE__*/React.createElement(Card, {
    key: a.id,
    className: "!p-3.5 cursor-pointer",
    onClick: () => {
      const next = cols[(colIdx + 1) % cols.length];
      setStatus(a.id, next);
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-sm font-medium text-white"
  }, a.role), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-[--text-dim]"
  }, a.company))), apps.filter(a => a.status === col).length === 0 && /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-[--text-faint] italic px-1"
  }, "No applications"))))));
}

// Renders mentor replies: keeps line breaks, turns **bold** into <strong>
// and "- " / "1. " lines into list rows. No HTML is ever injected.
function MentorText({
  text
}) {
  const lines = String(text || '').split('\n');
  const inline = (t, k) => t.split(/(\*\*[^*]+\*\*)/g).map((part, i) => /^\*\*[^*]+\*\*$/.test(part) ? /*#__PURE__*/React.createElement("strong", {
    key: k + '-' + i,
    className: "text-white font-semibold"
  }, part.slice(2, -2)) : /*#__PURE__*/React.createElement(React.Fragment, {
    key: k + '-' + i
  }, part));
  return /*#__PURE__*/React.createElement("div", {
    className: "space-y-1.5"
  }, lines.map((ln, i) => {
    const m = ln.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (m) return /*#__PURE__*/React.createElement("div", {
      key: i,
      className: "flex gap-2"
    }, /*#__PURE__*/React.createElement("span", {
      className: "mt-2 w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
    }), /*#__PURE__*/React.createElement("span", null, inline(m[1], i)));
    if (!ln.trim()) return /*#__PURE__*/React.createElement("div", {
      key: i,
      className: "h-1"
    });
    return /*#__PURE__*/React.createElement("div", {
      key: i
    }, inline(ln, i));
  }));
}
function MentorPage() {
  const [messages, setMessages] = useState([{
    role: 'ai',
    text: "Hi! I'm your career mentor. I can see your target role and your skill gap, so ask me what to learn next, which companies fit you, or how to answer an HR question."
  }]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [gap, setGap] = useState(null);
  const endRef = useRef(null);
  const inputRef = useRef(null);
  useEffect(() => {
    api('/mentor/history').then(d => {
      if (d.messages.length) setMessages(d.messages);
    }).catch(() => {});
    api('/skills/gap').then(setGap).catch(() => {});
  }, []);
  useEffect(() => {
    if (typeof endRef.current?.scrollIntoView === 'function') endRef.current.scrollIntoView({
      behavior: 'smooth',
      block: 'end'
    });
  }, [messages, sending]);
  const send = async text => {
    const q = text ?? input;
    if (!q.trim() || sending) return;
    setMessages(m => [...m, {
      role: 'user',
      text: q
    }]);
    setInput('');
    setSending(true);
    try {
      const d = await api('/mentor/chat', {
        method: 'POST',
        body: {
          message: q
        }
      });
      setMessages(m => [...m, {
        role: 'ai',
        text: d.reply
      }]);
    } catch (e) {
      setMessages(m => [...m, {
        role: 'ai',
        text: 'I could not reach the mentor service (' + e.message + '). Check your internet connection and send the message again.'
      }]);
    } finally {
      setSending(false);
      inputRef.current && inputRef.current.focus();
    }
  };
  const firstGap = gap && gap.missing && gap.missing[0];
  const suggestions = [firstGap ? `How do I learn ${firstGap} in 4 weeks?` : 'Which skill should I learn first?', 'Which companies suit my profile?', 'How do I answer "Tell me about yourself"?', 'Which certification is worth it for me?'];
  return /*#__PURE__*/React.createElement("div", {
    className: "page-enter"
  }, /*#__PURE__*/React.createElement(PageHeader, {
    title: "Career mentor",
    subtitle: "A chat that knows your target role, your proven skills and your gaps, so the advice is about you."
  }), /*#__PURE__*/React.createElement("div", {
    className: "grid lg:grid-cols-12 gap-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "lg:col-span-8 glass rounded-[20px] flex flex-col h-[calc(100vh-250px)] min-h-[480px]"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex-1 overflow-y-auto scrollbar-thin p-5 md:p-6 space-y-5"
  }, messages.map((m, i) => m.role === 'user' ? /*#__PURE__*/React.createElement("div", {
    key: i,
    className: "flex justify-end"
  }, /*#__PURE__*/React.createElement("div", {
    className: "max-w-[80%] rounded-2xl rounded-br-md px-4 py-2.5 text-[14.5px] leading-relaxed bg-emerald-400 text-[#04261E] font-medium whitespace-pre-line"
  }, m.text)) : /*#__PURE__*/React.createElement("div", {
    key: i,
    className: "flex gap-3"
  }, /*#__PURE__*/React.createElement(LogoMark, {
    size: 32
  }), /*#__PURE__*/React.createElement("div", {
    className: "max-w-[85%] rounded-2xl rounded-tl-md px-4 py-3 text-[14.5px] leading-relaxed bg-white/[0.04] border border-white/[0.07] text-[--text-dim]"
  }, /*#__PURE__*/React.createElement(MentorText, {
    text: m.text
  })))), sending && /*#__PURE__*/React.createElement("div", {
    className: "flex gap-3"
  }, /*#__PURE__*/React.createElement(LogoMark, {
    size: 32
  }), /*#__PURE__*/React.createElement("div", {
    className: "rounded-2xl rounded-tl-md px-4 py-3.5 bg-white/[0.04] border border-white/[0.07] flex gap-1.5 items-center",
    "aria-label": "Mentor is typing"
  }, [0, 1, 2].map(i => /*#__PURE__*/React.createElement("span", {
    key: i,
    className: "w-2 h-2 rounded-full bg-[--text-faint] typing-dot",
    style: {
      animationDelay: `${i * 0.15}s`
    }
  })))), /*#__PURE__*/React.createElement("div", {
    ref: endRef
  })), /*#__PURE__*/React.createElement("div", {
    className: "border-t border-white/[0.07] p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2 mb-3"
  }, suggestions.map(s => /*#__PURE__*/React.createElement("button", {
    key: s,
    onClick: () => send(s),
    disabled: sending,
    className: "text-[12.5px] px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] hover:bg-white/[0.08] hover:text-white text-[--text-dim] transition-colors disabled:opacity-50"
  }, s))), /*#__PURE__*/React.createElement("form", {
    onSubmit: e => {
      e.preventDefault();
      send();
    },
    className: "flex gap-2"
  }, /*#__PURE__*/React.createElement("input", {
    ref: inputRef,
    value: input,
    onChange: e => setInput(e.target.value),
    placeholder: "Ask your mentor anything\u2026",
    className: "flex-1 bg-[#0B1328] border border-white/10 rounded-xl px-4 py-3 text-[15px] text-white"
  }), /*#__PURE__*/React.createElement(Btn, {
    type: "submit",
    disabled: sending || !input.trim(),
    className: "px-5"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "send",
    className: "w-4 h-4"
  }), "Send")))), /*#__PURE__*/React.createElement("div", {
    className: "lg:col-span-4 space-y-5"
  }, /*#__PURE__*/React.createElement(Card, {
    hover: false
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white mb-1"
  }, "What your mentor sees"), /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint] mb-4"
  }, "Your answers are grounded in this."), !gap ? /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] text-[--text-faint]"
  }, "Loading\u2026") : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between text-[14px] mb-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[--text-dim]"
  }, "Target role"), /*#__PURE__*/React.createElement("span", {
    className: "text-white font-semibold"
  }, gap.career.title)), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between text-[14px] mb-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[--text-dim]"
  }, "Skill match"), /*#__PURE__*/React.createElement("span", {
    className: "text-white font-semibold font-mono-num"
  }, gap.matchPct, "%")), /*#__PURE__*/React.createElement(ProgressBar, {
    value: gap.matchPct
  }), /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] font-semibold text-amber-300 mt-5 mb-2"
  }, "Gaps to discuss"), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-1.5"
  }, gap.missing.length ? gap.missing.map(s => /*#__PURE__*/React.createElement("button", {
    key: s,
    onClick: () => send(`What is the fastest way for me to learn ${s}?`),
    className: "tok tok-gap !text-[12px] !py-1 hover:bg-amber-400/10"
  }, s)) : /*#__PURE__*/React.createElement("span", {
    className: "text-[13px] text-emerald-300"
  }, "No gaps left for this role.")))), /*#__PURE__*/React.createElement(Card, {
    hover: false
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[15px] font-semibold text-white mb-3"
  }, "Good questions to ask"), /*#__PURE__*/React.createElement("ul", {
    className: "space-y-2 text-[13.5px] text-[--text-dim]"
  }, ['Plan my next 30 days', 'Review my project idea', 'Mock HR round, one question at a time', 'What salary should I expect?'].map(q => /*#__PURE__*/React.createElement("li", {
    key: q
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => send(q),
    disabled: sending,
    className: "text-left hover:text-white transition-colors flex items-center gap-2"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "arrow-right",
    className: "w-3.5 h-3.5 text-emerald-400"
  }), q))))))));
}
function CareerOutlookPage() {
  const [career, setCareer] = useState(null);
  const [salary, setSalary] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    Promise.all([api('/predictions/career'), api('/predictions/salary')]).then(([c, s]) => {
      setCareer(c.prediction);
      setSalary(s.prediction);
    }).catch(e => setError(e.message));
  }, []);
  if (error) return /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  });
  if (!career || !salary) return /*#__PURE__*/React.createElement(Spinner, null);
  const pct = v => Math.max(0, Math.min(100, Math.round((v - salary.marketRange.min) / (salary.marketRange.max - salary.marketRange.min || 1) * 100)));
  return /*#__PURE__*/React.createElement("div", {
    className: "page-enter"
  }, /*#__PURE__*/React.createElement(PageHeader, {
    eyebrow: "Career Outlook",
    title: "Career & Salary Prediction",
    subtitle: "Grounded in your real skill match \u2014 not a generic estimate."
  }), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 md:grid-cols-2 gap-5 mb-5"
  }, /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-3"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display font-semibold text-white"
  }, "\uD83D\uDD2E Career Trajectory"), /*#__PURE__*/React.createElement(Chip, {
    tone: career.source === 'ai' ? 'accent' : 'neutral'
  }, career.source === 'ai' ? '✨ AI' : 'Rule-based')), /*#__PURE__*/React.createElement("div", {
    className: "text-2xl font-bold text-white mb-1"
  }, career.readiness), /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-[--text-dim] mb-4"
  }, "Estimated timeline: ", career.timeline), /*#__PURE__*/React.createElement(ProgressBar, {
    value: career.matchPct
  }), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-[--text-faint] mt-1 mb-4"
  }, career.matchPct, "% skill match to ", career.careerTitle), career.narrative && /*#__PURE__*/React.createElement("div", {
    className: "bg-white/5 rounded-xl p-3 text-sm text-[--text-dim]"
  }, "\uD83D\uDCAC ", career.narrative)), /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-3"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display font-semibold text-white"
  }, "\uD83D\uDCB0 Salary Prediction"), /*#__PURE__*/React.createElement(Chip, {
    tone: salary.source === 'ai' ? 'accent' : 'neutral'
  }, salary.source === 'ai' ? '✨ AI' : 'Rule-based')), /*#__PURE__*/React.createElement("div", {
    className: "text-2xl font-bold text-white mb-1"
  }, "\u20B9", salary.personalRange.min, "\u2013", salary.personalRange.max, " LPA"), /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-[--text-dim] mb-4"
  }, "Market range for ", salary.careerTitle, ": \u20B9", salary.marketRange.min, "\u2013", salary.marketRange.max, " LPA"), /*#__PURE__*/React.createElement("div", {
    className: "relative h-2 rounded-full bg-white/5 mb-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "absolute h-2 rounded-full grad-bg",
    style: {
      left: `${pct(salary.personalRange.min)}%`,
      right: `${100 - pct(salary.personalRange.max)}%`
    }
  })), salary.narrative && /*#__PURE__*/React.createElement("div", {
    className: "bg-white/5 rounded-xl p-3 text-sm text-[--text-dim] mb-3"
  }, "\uD83D\uDCAC ", salary.narrative), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-[--text-faint] mb-1"
  }, "Top-paying relevant companies"), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2"
  }, salary.topPayingCompanies.map(c => /*#__PURE__*/React.createElement(Chip, {
    key: c,
    tone: "accent"
  }, c))))), /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("h3", {
    className: "font-display font-semibold text-white mb-4"
  }, "Trajectory Stages"), /*#__PURE__*/React.createElement("div", {
    className: "space-y-3"
  }, career.stages.map((s, i) => /*#__PURE__*/React.createElement("div", {
    key: s.stage,
    className: "flex gap-3"
  }, /*#__PURE__*/React.createElement("span", {
    className: "w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold shrink-0"
  }, i + 1), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-sm font-semibold text-white"
  }, s.stage, " ", /*#__PURE__*/React.createElement("span", {
    className: "text-[--text-faint] font-normal"
  }, "\xB7 ", s.years)), /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-[--text-dim]"
  }, s.focus)))))));
}
function CoverLetterPage() {
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const generate = async () => {
    if (!company.trim()) {
      setError('Target company is required');
      return;
    }
    setLoading(true);
    setError('');
    setCopied(false);
    try {
      setResult(await api('/documents/cover-letter', {
        method: 'POST',
        body: {
          company,
          role
        }
      }));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  const copy = () => {
    navigator.clipboard.writeText(result.letter);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "page-enter"
  }, /*#__PURE__*/React.createElement(PageHeader, {
    eyebrow: "AI Resume Writing",
    title: "Cover Letter Generator",
    subtitle: "Grounded in your real profile skills and target career."
  }), /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  }), /*#__PURE__*/React.createElement(Card, {
    className: "max-w-2xl mb-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 md:grid-cols-2 gap-3 mb-4"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs text-[--text-faint] block mb-1"
  }, "Target Company *"), /*#__PURE__*/React.createElement("input", {
    value: company,
    onChange: e => setCompany(e.target.value),
    placeholder: "e.g. Google",
    className: "w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs text-[--text-faint] block mb-1"
  }, "Target Role"), /*#__PURE__*/React.createElement("input", {
    value: role,
    onChange: e => setRole(e.target.value),
    placeholder: "e.g. Data Analyst",
    className: "w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white"
  }))), /*#__PURE__*/React.createElement(Btn, {
    onClick: generate,
    disabled: loading
  }, loading ? 'Writing…' : '✨ Generate Cover Letter')), result && /*#__PURE__*/React.createElement(Card, {
    className: "max-w-2xl"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-4"
  }, /*#__PURE__*/React.createElement(Chip, {
    tone: result.source === 'ai' ? 'accent' : 'neutral'
  }, result.source === 'ai' ? '✨ AI' : 'Rule-based'), /*#__PURE__*/React.createElement(Btn, {
    variant: "ghost",
    onClick: copy
  }, copied ? 'Copied ✓' : 'Copy')), /*#__PURE__*/React.createElement("div", {
    className: "whitespace-pre-wrap text-sm text-[--text-dim] leading-relaxed"
  }, result.letter)));
}
function EmailGeneratorPage() {
  const [types, setTypes] = useState({});
  const [type, setType] = useState('networking-intro');
  const [recipientName, setRecipientName] = useState('');
  const [company, setCompany] = useState('');
  const [context, setContext] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    api('/documents/email-types').then(d => setTypes(d.types)).catch(() => {});
  }, []);
  const generate = async () => {
    setLoading(true);
    setError('');
    setCopied(false);
    try {
      setResult(await api('/documents/email', {
        method: 'POST',
        body: {
          type,
          recipientName,
          company,
          context
        }
      }));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  const copy = () => {
    navigator.clipboard.writeText(`Subject: ${result.subject}\n\n${result.body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "page-enter"
  }, /*#__PURE__*/React.createElement(PageHeader, {
    eyebrow: "AI Writing",
    title: "Email Generator",
    subtitle: "Networking intros, follow-ups, thank-yous, and cold outreach \u2014 genuinely drafted, not fill-in-the-blank."
  }), /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  }), /*#__PURE__*/React.createElement(Card, {
    className: "max-w-2xl mb-5"
  }, /*#__PURE__*/React.createElement("label", {
    className: "text-xs text-[--text-faint] block mb-1"
  }, "Email Type"), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2 mb-4"
  }, Object.entries(types).map(([id, label]) => /*#__PURE__*/React.createElement("button", {
    key: id,
    onClick: () => setType(id),
    className: `px-3 py-2 rounded-xl text-xs font-medium ${type === id ? 'grad-bg text-white' : 'bg-white/5 text-[--text-dim] hover:bg-white/10'}`
  }, label))), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 md:grid-cols-2 gap-3 mb-3"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs text-[--text-faint] block mb-1"
  }, "Recipient Name"), /*#__PURE__*/React.createElement("input", {
    value: recipientName,
    onChange: e => setRecipientName(e.target.value),
    placeholder: "e.g. Priya",
    className: "w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs text-[--text-faint] block mb-1"
  }, "Company"), /*#__PURE__*/React.createElement("input", {
    value: company,
    onChange: e => setCompany(e.target.value),
    placeholder: "e.g. Google",
    className: "w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white"
  }))), /*#__PURE__*/React.createElement("label", {
    className: "text-xs text-[--text-faint] block mb-1"
  }, "Extra context (optional)"), /*#__PURE__*/React.createElement("textarea", {
    value: context,
    onChange: e => setContext(e.target.value),
    rows: 2,
    placeholder: "e.g. her talk on data pipelines, our interview last week\u2026",
    className: "w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white mb-4"
  }), /*#__PURE__*/React.createElement(Btn, {
    onClick: generate,
    disabled: loading
  }, loading ? 'Writing…' : '✨ Generate Email')), result && /*#__PURE__*/React.createElement(Card, {
    className: "max-w-2xl"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-4"
  }, /*#__PURE__*/React.createElement(Chip, {
    tone: result.source === 'ai' ? 'accent' : 'neutral'
  }, result.source === 'ai' ? '✨ AI' : 'Rule-based'), /*#__PURE__*/React.createElement(Btn, {
    variant: "ghost",
    onClick: copy
  }, copied ? 'Copied ✓' : 'Copy')), /*#__PURE__*/React.createElement("div", {
    className: "text-white font-semibold mb-3"
  }, "Subject: ", result.subject), /*#__PURE__*/React.createElement("div", {
    className: "whitespace-pre-wrap text-sm text-[--text-dim] leading-relaxed"
  }, result.body)));
}
function NetworkingPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/networking/suggestions').then(d => setData(d.suggestions)).catch(e => setError(e.message));
  }, []);
  if (error) return /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  });
  if (!data) return /*#__PURE__*/React.createElement(Spinner, null);
  return /*#__PURE__*/React.createElement("div", {
    className: "page-enter"
  }, /*#__PURE__*/React.createElement(PageHeader, {
    eyebrow: "AI Networking",
    title: "Networking Suggestions",
    subtitle: `Grounded in your real skill match toward ${data.careerTitle}.`
  }), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 md:grid-cols-2 gap-5 mb-5"
  }, /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("h3", {
    className: "font-display font-semibold text-white mb-4"
  }, "Top-Matching Companies to Target"), /*#__PURE__*/React.createElement("div", {
    className: "space-y-2.5"
  }, data.topCompanies.map(c => /*#__PURE__*/React.createElement("div", {
    key: c.name,
    className: "flex items-center justify-between text-sm"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-white"
  }, c.name), /*#__PURE__*/React.createElement(Chip, {
    tone: "accent"
  }, c.match, "% match"))))), /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("h3", {
    className: "font-display font-semibold text-white mb-4"
  }, "LinkedIn Search Strings"), /*#__PURE__*/React.createElement("div", {
    className: "space-y-2"
  }, data.linkedinSearchStrings.map(s => /*#__PURE__*/React.createElement("div", {
    key: s,
    className: "bg-white/5 rounded-xl p-2.5 text-xs text-[--text-dim] font-mono break-all"
  }, s))))), /*#__PURE__*/React.createElement(Card, {
    className: "mb-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-4"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display font-semibold text-white"
  }, "Tips"), /*#__PURE__*/React.createElement(Chip, {
    tone: data.source === 'ai' ? 'accent' : 'neutral'
  }, data.source === 'ai' ? '✨ AI' : 'Rule-based')), /*#__PURE__*/React.createElement("ul", {
    className: "space-y-2.5 text-sm text-[--text-dim]"
  }, data.tips.map((t, i) => /*#__PURE__*/React.createElement("li", {
    key: i,
    className: "flex gap-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-indigo-300"
  }, "\u2192"), t)))), /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("h3", {
    className: "font-display font-semibold text-white mb-4"
  }, "Where to Network"), /*#__PURE__*/React.createElement("div", {
    className: "space-y-3"
  }, data.communities.map(c => /*#__PURE__*/React.createElement("div", {
    key: c.name,
    className: "flex items-start gap-3"
  }, /*#__PURE__*/React.createElement(Chip, null, c.type), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-sm font-medium text-white"
  }, c.name), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-[--text-dim]"
  }, c.note)))))));
}
function AnalysisResultCard({
  result
}) {
  if (!result) return null;
  return /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-2xl font-bold text-white"
  }, result.score, /*#__PURE__*/React.createElement("span", {
    className: "text-sm text-[--text-dim]"
  }, "/100")), /*#__PURE__*/React.createElement(Chip, {
    tone: result.source === 'ai' ? 'accent' : 'neutral'
  }, result.source === 'ai' ? '✨ AI' : 'Rule-based')), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 md:grid-cols-2 gap-5"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-white font-semibold mb-3"
  }, "Checks"), /*#__PURE__*/React.createElement("div", {
    className: "space-y-2"
  }, Object.entries(result.checks).map(([label, ok]) => /*#__PURE__*/React.createElement("div", {
    key: label,
    className: "flex items-center justify-between text-sm"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[--text-dim]"
  }, label), /*#__PURE__*/React.createElement("span", null, ok ? '✅' : '⚠️'))))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-white font-semibold mb-3"
  }, "Suggestions"), /*#__PURE__*/React.createElement("ul", {
    className: "space-y-2 text-sm text-[--text-dim]"
  }, result.suggestions.map((s, i) => /*#__PURE__*/React.createElement("li", {
    key: i,
    className: "flex gap-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-indigo-300"
  }, "\u2192"), s))))));
}
function ProfileAnalysisPage() {
  const [tab, setTab] = useState('linkedin');
  const [liText, setLiText] = useState('');
  const [liResult, setLiResult] = useState(null);
  const [ghUsername, setGhUsername] = useState('');
  const [ghStats, setGhStats] = useState(null);
  const [ghResult, setGhResult] = useState(null);
  const [pfUrl, setPfUrl] = useState('');
  const [pfPage, setPfPage] = useState(null);
  const [pfResult, setPfResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const analyzeLinkedInText = async () => {
    if (liText.trim().length < 20) {
      setError('Paste at least a few sentences from your LinkedIn profile.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const d = await api('/external/linkedin', {
        method: 'POST',
        body: {
          text: liText
        }
      });
      setLiResult(d.analysis);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  const analyzeGithubUser = async () => {
    if (!ghUsername.trim()) {
      setError('Enter a GitHub username.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const d = await api('/external/github', {
        method: 'POST',
        body: {
          username: ghUsername
        }
      });
      setGhStats(d.stats);
      setGhResult(d.analysis);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  const analyzePortfolioUrl = async () => {
    if (!pfUrl.trim()) {
      setError('Enter a portfolio URL.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const d = await api('/external/portfolio', {
        method: 'POST',
        body: {
          url: pfUrl
        }
      });
      setPfPage(d.page);
      setPfResult(d.analysis);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  const tabs = [['linkedin', 'LinkedIn'], ['github', 'GitHub'], ['portfolio', 'Portfolio']];
  return /*#__PURE__*/React.createElement("div", {
    className: "page-enter"
  }, /*#__PURE__*/React.createElement(PageHeader, {
    eyebrow: "Profile Analysis",
    title: "LinkedIn, GitHub & Portfolio Analysis",
    subtitle: "Real analysis of what you paste or link \u2014 not a mock preview."
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 mb-5"
  }, tabs.map(([id, label]) => /*#__PURE__*/React.createElement("button", {
    key: id,
    onClick: () => {
      setTab(id);
      setError('');
    },
    className: `px-4 py-2 rounded-xl text-sm font-medium ${tab === id ? 'grad-bg text-white' : 'bg-white/5 text-[--text-dim] hover:bg-white/10'}`
  }, label))), /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  }), tab === 'linkedin' && /*#__PURE__*/React.createElement("div", {
    className: "space-y-5"
  }, /*#__PURE__*/React.createElement(Card, {
    className: "max-w-2xl"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-[--text-faint] mb-2"
  }, "LinkedIn blocks automated scraping, so paste your headline/About/experience text below."), /*#__PURE__*/React.createElement("textarea", {
    value: liText,
    onChange: e => setLiText(e.target.value),
    rows: 6,
    placeholder: "Paste your LinkedIn headline, About section, and a few experience bullets\u2026",
    className: "w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white mb-4"
  }), /*#__PURE__*/React.createElement(Btn, {
    onClick: analyzeLinkedInText,
    disabled: loading
  }, loading ? 'Analyzing…' : 'Analyze Profile')), /*#__PURE__*/React.createElement(AnalysisResultCard, {
    result: liResult
  })), tab === 'github' && /*#__PURE__*/React.createElement("div", {
    className: "space-y-5"
  }, /*#__PURE__*/React.createElement(Card, {
    className: "max-w-2xl"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex gap-3"
  }, /*#__PURE__*/React.createElement("input", {
    value: ghUsername,
    onChange: e => setGhUsername(e.target.value),
    placeholder: "GitHub username, e.g. torvalds",
    className: "flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white"
  }), /*#__PURE__*/React.createElement(Btn, {
    onClick: analyzeGithubUser,
    disabled: loading
  }, loading ? 'Fetching…' : 'Analyze'))), ghStats && /*#__PURE__*/React.createElement(Card, {
    className: "flex items-center gap-4"
  }, ghStats.avatarUrl && /*#__PURE__*/React.createElement("img", {
    src: ghStats.avatarUrl,
    className: "w-14 h-14 rounded-full"
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-white font-semibold"
  }, ghStats.name || ghStats.username, " ", /*#__PURE__*/React.createElement("span", {
    className: "text-[--text-faint] font-normal"
  }, "@", ghStats.username)), /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-[--text-dim]"
  }, ghStats.bio || 'No bio'), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-4 mt-2 text-xs text-[--text-faint]"
  }, /*#__PURE__*/React.createElement("span", null, ghStats.publicRepos, " repos"), /*#__PURE__*/React.createElement("span", null, ghStats.followers, " followers"), /*#__PURE__*/React.createElement("span", null, ghStats.totalStars, " stars"), /*#__PURE__*/React.createElement("span", null, ghStats.topLanguages.slice(0, 3).join(', ') || 'no languages detected')))), /*#__PURE__*/React.createElement(AnalysisResultCard, {
    result: ghResult
  })), tab === 'portfolio' && /*#__PURE__*/React.createElement("div", {
    className: "space-y-5"
  }, /*#__PURE__*/React.createElement(Card, {
    className: "max-w-2xl"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex gap-3"
  }, /*#__PURE__*/React.createElement("input", {
    value: pfUrl,
    onChange: e => setPfUrl(e.target.value),
    placeholder: "yoursite.dev",
    className: "flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white"
  }), /*#__PURE__*/React.createElement(Btn, {
    onClick: analyzePortfolioUrl,
    disabled: loading
  }, loading ? 'Fetching…' : 'Analyze'))), pfPage && /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("div", {
    className: "text-white font-semibold"
  }, pfPage.title || pfPage.url), /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-[--text-dim]"
  }, pfPage.description || 'No meta description found')), /*#__PURE__*/React.createElement(AnalysisResultCard, {
    result: pfResult
  })));
}

/* ============================ APP ============================ */

const APP_PAGE_IDS = ['dashboard', 'resume', 'skillgap', 'roadmap', 'resources', 'projects', 'coding', 'builder', 'interview', 'prep', 'companies', 'jobs', 'tracker', 'mentor', 'career-outlook', 'coverletter', 'emailgen', 'networking', 'profileanalysis'];

// Reads the current page id out of the URL hash (e.g. "#builder" -> "builder")
// so a hard refresh lands back on the same page instead of always resetting
// to the Dashboard. Falls back to 'dashboard' for an empty/unknown hash.
/* ============================ FACULTY PORTAL ============================ */

const VIOLATION_LABELS = {
  'tab-switch': 'Switched tabs',
  'focus-lost': 'Opened another window',
  'fullscreen-exit': 'Left fullscreen',
  'no-face': 'Face not visible',
  'multiple-faces': 'Another person seen'
};
const timeAgo = iso => {
  if (!iso) return 'Never';
  const d = Math.floor((Date.now() - Date.parse(iso)) / 86400000);
  return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : d < 30 ? `${d} days ago` : new Date(iso).toLocaleDateString();
};
const FLAG_TONE = {
  'No resume': 'warning',
  'No company test': 'warning',
  'Not applying': 'warning',
  'Inactive 14+ days': 'danger',
  'Proctor ended a paper': 'danger'
};
const APP_TONE = {
  'Applied': 'neutral',
  'Interview Scheduled': 'accent',
  'Rejected': 'danger',
  'Selected': 'success'
};
function CopyCode({
  code,
  label
}) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    try {
      navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch (e) {}
  };
  return /*#__PURE__*/React.createElement("button", {
    onClick: copy,
    title: `Copy ${label}`,
    className: "inline-flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-400/[0.07] pl-3 pr-2 py-1.5 hover:bg-emerald-400/[0.12] transition-colors"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[12px] text-[--text-dim]"
  }, label), /*#__PURE__*/React.createElement("span", {
    className: "font-mono-num text-[14px] font-bold text-emerald-300 tracking-wide"
  }, code), /*#__PURE__*/React.createElement("span", {
    className: "text-[11.5px] font-semibold px-1.5 py-0.5 rounded-md bg-white/[0.06] text-[--text-dim]"
  }, copied ? 'Copied' : 'Copy'));
}
function StatTile({
  label,
  value,
  suffix,
  sub,
  tone
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "glass rounded-[18px] p-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] text-[--text-dim]"
  }, label), /*#__PURE__*/React.createElement("div", {
    className: `font-display text-[34px] leading-none font-extrabold mt-2 font-mono-num ${tone === 'mint' ? 'text-emerald-300' : tone === 'saffron' ? 'text-amber-300' : 'text-white'}`
  }, /*#__PURE__*/React.createElement(CountUp, {
    value: value
  }), suffix && /*#__PURE__*/React.createElement("span", {
    className: "text-[18px] text-[--text-dim]"
  }, suffix)), sub && /*#__PURE__*/React.createElement("div", {
    className: "text-[12.5px] text-[--text-faint] mt-2"
  }, sub));
}
function FacultyOverview({
  data,
  openStudent,
  goStudents
}) {
  const t = data.totals;
  const joined = Math.max(1, t.students);
  const maxBucket = Math.max(1, ...data.buckets.map(b => b.count));
  if (t.students === 0) return /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "text-center py-14 px-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-14 h-14 rounded-2xl bg-emerald-400/10 border border-emerald-400/30 text-emerald-300 flex items-center justify-center mx-auto mb-4"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "users",
    className: "w-7 h-7"
  })), /*#__PURE__*/React.createElement("h2", {
    className: "font-display text-[22px] font-bold text-white"
  }, "No students have joined yet"), /*#__PURE__*/React.createElement("p", {
    className: "text-[14px] text-[--text-dim] mt-2 max-w-md mx-auto"
  }, "Share this code with your students (in class, on WhatsApp, or on the notice board). They enter it from their dashboard or profile in SkillGap AI, and their progress shows up here straight away."), /*#__PURE__*/React.createElement("div", {
    className: "mt-6 flex justify-center"
  }, /*#__PURE__*/React.createElement(CopyCode, {
    code: data.college.studentCode,
    label: "Student code"
  })));
  return /*#__PURE__*/React.createElement("div", {
    className: "space-y-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 lg:grid-cols-4 gap-4"
  }, /*#__PURE__*/React.createElement(StatTile, {
    label: "Students joined",
    value: t.students,
    sub: `${t.activeWeek} active in the last 7 days`
  }), /*#__PURE__*/React.createElement(StatTile, {
    label: "Average readiness",
    value: t.avgReadiness,
    suffix: "%",
    tone: "mint",
    sub: "Resume, skills, interview, projects"
  }), /*#__PURE__*/React.createElement(StatTile, {
    label: "Company test papers",
    value: t.testsTaken,
    sub: `${t.proctorEnded} ended by the proctor`
  }), /*#__PURE__*/React.createElement(StatTile, {
    label: "Students selected",
    value: data.funnel.find(f => f.key === 'selected').count,
    tone: "mint",
    sub: `${t.applications} applications tracked`
  })), /*#__PURE__*/React.createElement("div", {
    className: "grid lg:grid-cols-12 gap-5"
  }, /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "lg:col-span-7"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white"
  }, "Placement funnel"), /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint] mb-5"
  }, "How far your students have got, as a share of everyone who joined."), /*#__PURE__*/React.createElement("div", {
    className: "space-y-3"
  }, data.funnel.map((f, i) => {
    const p = Math.round(f.count / joined * 100);
    return /*#__PURE__*/React.createElement("div", {
      key: f.key,
      className: "grid grid-cols-[170px_1fr_70px] items-center gap-3"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[13.5px] text-[--text-dim] truncate"
    }, f.label), /*#__PURE__*/React.createElement("div", {
      className: "h-7 rounded-lg bg-white/[0.04] overflow-hidden"
    }, /*#__PURE__*/React.createElement("div", {
      className: "h-full rounded-lg transition-all duration-700",
      style: {
        width: `${Math.max(p, 2)}%`,
        background: i === data.funnel.length - 1 ? '#2DE2B5' : `rgba(45,226,181,${0.85 - i * 0.09})`
      }
    })), /*#__PURE__*/React.createElement("span", {
      className: "text-right text-[13.5px] font-semibold text-white font-mono-num"
    }, f.count, " ", /*#__PURE__*/React.createElement("span", {
      className: "text-[--text-faint] font-normal"
    }, p, "%")));
  }))), /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "lg:col-span-5 flex flex-col"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white"
  }, "Readiness spread"), /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint] mb-4"
  }, "Number of students in each readiness band."), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 flex items-end gap-3 min-h-[180px] pt-4"
  }, data.buckets.map((b, i) => /*#__PURE__*/React.createElement("div", {
    key: b.label,
    className: "flex-1 flex flex-col items-center gap-2 h-full justify-end"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[14px] font-bold text-white font-mono-num"
  }, b.count), /*#__PURE__*/React.createElement("div", {
    className: "w-full rounded-t-lg transition-all duration-700",
    style: {
      height: `${Math.max(4, b.count / maxBucket * 100)}%`,
      background: i < 2 ? 'rgba(255,181,71,0.75)' : i === 2 ? 'rgba(45,226,181,0.6)' : '#2DE2B5'
    }
  }), /*#__PURE__*/React.createElement("span", {
    className: "text-[12px] text-[--text-faint]"
  }, b.label)))))), /*#__PURE__*/React.createElement("div", {
    className: "grid lg:grid-cols-12 gap-5"
  }, /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "lg:col-span-7"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-start justify-between gap-3 mb-4"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white"
  }, "Needs your attention"), /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint]"
  }, "Students who are not preparing or were flagged by the proctor.")), /*#__PURE__*/React.createElement(Btn, {
    variant: "subtle",
    className: "!py-1.5 !px-3 text-[12.5px] shrink-0",
    onClick: () => goStudents('attention')
  }, "See all")), data.attention.length === 0 ? /*#__PURE__*/React.createElement("div", {
    className: "text-[14px] text-emerald-300 py-6"
  }, "Every student is on track.") : /*#__PURE__*/React.createElement("div", {
    className: "divide-y divide-white/[0.06]"
  }, data.attention.map(s => /*#__PURE__*/React.createElement("button", {
    key: s.id,
    onClick: () => openStudent(s.id),
    className: "w-full text-left py-3 flex items-center gap-3 hover:bg-white/[0.02] rounded-lg px-1 transition-colors"
  }, /*#__PURE__*/React.createElement("span", {
    className: "w-9 h-9 rounded-full bg-white/[0.06] flex items-center justify-center text-[13px] font-bold text-white shrink-0"
  }, s.name[0]), /*#__PURE__*/React.createElement("span", {
    className: "min-w-0 w-40 shrink-0"
  }, /*#__PURE__*/React.createElement("span", {
    className: "block text-[14px] font-semibold text-white truncate"
  }, s.name), /*#__PURE__*/React.createElement("span", {
    className: "block text-[12px] text-[--text-faint]"
  }, s.department || 'No department', " \xB7 ", s.readiness, "% ready")), /*#__PURE__*/React.createElement("span", {
    className: "flex flex-wrap gap-1.5 flex-1"
  }, s.flags.map(f => /*#__PURE__*/React.createElement(Chip, {
    key: f,
    tone: FLAG_TONE[f]
  }, f))))))), /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "lg:col-span-5"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white"
  }, "Most ready"), /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint] mb-4"
  }, "Good candidates to put forward first."), /*#__PURE__*/React.createElement("div", {
    className: "space-y-2.5"
  }, data.top.map((s, i) => /*#__PURE__*/React.createElement("button", {
    key: s.id,
    onClick: () => openStudent(s.id),
    className: "w-full flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/[0.03] text-left"
  }, /*#__PURE__*/React.createElement("span", {
    className: "w-6 text-[13px] font-bold text-[--text-faint] font-mono-num"
  }, i + 1), /*#__PURE__*/React.createElement("span", {
    className: "flex-1 min-w-0"
  }, /*#__PURE__*/React.createElement("span", {
    className: "block text-[14px] font-semibold text-white truncate"
  }, s.name), /*#__PURE__*/React.createElement("span", {
    className: "block text-[12px] text-[--text-faint]"
  }, s.department, " \xB7 ", s.passed, " paper", s.passed === 1 ? '' : 's', " passed")), /*#__PURE__*/React.createElement("span", {
    className: "font-display text-[18px] font-bold text-emerald-300 font-mono-num"
  }, s.readiness, "%")))))));
}
function FacultyCompanyTests({
  data,
  openStudent
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "space-y-5"
  }, /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "!p-0 overflow-hidden"
  }, /*#__PURE__*/React.createElement("div", {
    className: "p-6 pb-4"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white"
  }, "Company mock tests"), /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint]"
  }, "Proctored papers your students have taken. Pass mark is ", data.passMark, "%; each passed paper unlocks the next.")), data.companies.length === 0 ? /*#__PURE__*/React.createElement("div", {
    className: "px-6 pb-8 text-[14px] text-[--text-faint]"
  }, "No company tests taken yet.") : /*#__PURE__*/React.createElement("div", {
    className: "overflow-x-auto"
  }, /*#__PURE__*/React.createElement("table", {
    className: "w-full text-[14px]"
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", {
    className: "text-left text-[12.5px] text-[--text-faint] border-y border-white/[0.06]"
  }, /*#__PURE__*/React.createElement("th", {
    className: "px-6 py-3 font-semibold"
  }, "Company"), /*#__PURE__*/React.createElement("th", {
    className: "px-3 py-3 font-semibold"
  }, "Students"), /*#__PURE__*/React.createElement("th", {
    className: "px-3 py-3 font-semibold"
  }, "Papers"), /*#__PURE__*/React.createElement("th", {
    className: "px-3 py-3 font-semibold"
  }, "Avg score"), /*#__PURE__*/React.createElement("th", {
    className: "px-3 py-3 font-semibold"
  }, "Pass rate"), /*#__PURE__*/React.createElement("th", {
    className: "px-3 py-3 font-semibold"
  }, "Students past each paper"), /*#__PURE__*/React.createElement("th", {
    className: "px-6 py-3 font-semibold text-right"
  }, "Ended by proctor"))), /*#__PURE__*/React.createElement("tbody", null, data.companies.map(c => /*#__PURE__*/React.createElement("tr", {
    key: c.company,
    className: "border-b border-white/[0.04] hover:bg-white/[0.02]"
  }, /*#__PURE__*/React.createElement("td", {
    className: "px-6 py-3"
  }, /*#__PURE__*/React.createElement("span", {
    className: "flex items-center gap-3"
  }, /*#__PURE__*/React.createElement("span", {
    className: "w-8 h-8 rounded-lg bg-white/[0.06] flex items-center justify-center font-bold text-white text-[13px]"
  }, c.company[0]), /*#__PURE__*/React.createElement("span", {
    className: "font-semibold text-white"
  }, c.company))), /*#__PURE__*/React.createElement("td", {
    className: "px-3 py-3 text-white font-mono-num"
  }, c.students), /*#__PURE__*/React.createElement("td", {
    className: "px-3 py-3 text-[--text-dim] font-mono-num"
  }, c.papers), /*#__PURE__*/React.createElement("td", {
    className: "px-3 py-3 text-white font-mono-num"
  }, c.avgScore, "%"), /*#__PURE__*/React.createElement("td", {
    className: "px-3 py-3"
  }, /*#__PURE__*/React.createElement("span", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "w-16 h-1.5 rounded-full bg-white/[0.06] overflow-hidden"
  }, /*#__PURE__*/React.createElement("span", {
    className: "block h-full rounded-full",
    style: {
      width: `${c.passRate}%`,
      background: c.passRate < 25 ? '#FFB547' : '#2DE2B5'
    }
  })), /*#__PURE__*/React.createElement("span", {
    className: "font-mono-num text-white"
  }, c.passRate, "%"))), /*#__PURE__*/React.createElement("td", {
    className: "px-3 py-3"
  }, /*#__PURE__*/React.createElement("span", {
    className: "flex items-end gap-1 h-6"
  }, c.passedByLevel.map((n, i) => /*#__PURE__*/React.createElement("span", {
    key: i,
    title: `Paper ${i + 1}: ${n} student${n === 1 ? '' : 's'} passed`,
    className: "w-5 rounded-sm flex items-end justify-center text-[10px] font-bold",
    style: {
      height: `${n ? Math.max(30, n / Math.max(1, c.students) * 100) : 18}%`,
      background: n ? 'rgba(45,226,181,0.7)' : 'rgba(150,172,225,0.12)',
      color: n ? '#04261E' : 'transparent'
    }
  }, n || '')))), /*#__PURE__*/React.createElement("td", {
    className: `px-6 py-3 text-right font-mono-num ${c.terminated ? 'text-rose-300 font-semibold' : 'text-[--text-faint]'}`
  }, c.terminated))))))), /*#__PURE__*/React.createElement(Card, {
    hover: false
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white"
  }, "Papers ended by the proctor"), /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint] mb-4"
  }, "Three warnings end a paper. Worth a conversation before a real drive."), data.recentTerminated.length === 0 ? /*#__PURE__*/React.createElement("div", {
    className: "text-[14px] text-[--text-faint]"
  }, "None so far.") : /*#__PURE__*/React.createElement("div", {
    className: "divide-y divide-white/[0.06]"
  }, data.recentTerminated.map((r, i) => /*#__PURE__*/React.createElement("button", {
    key: i,
    onClick: () => openStudent(r.studentId),
    className: "w-full text-left py-3 flex flex-wrap items-center gap-x-4 gap-y-2 hover:bg-white/[0.02] rounded-lg px-1"
  }, /*#__PURE__*/React.createElement("span", {
    className: "w-44 min-w-0"
  }, /*#__PURE__*/React.createElement("span", {
    className: "block text-[14px] font-semibold text-white truncate"
  }, r.name), /*#__PURE__*/React.createElement("span", {
    className: "block text-[12px] text-[--text-faint]"
  }, r.company, " \xB7 Paper ", r.level)), /*#__PURE__*/React.createElement("span", {
    className: "flex flex-wrap gap-1.5 flex-1"
  }, r.reasons.map(x => /*#__PURE__*/React.createElement(Chip, {
    key: x,
    tone: "danger"
  }, VIOLATION_LABELS[x] || x))), /*#__PURE__*/React.createElement("span", {
    className: "text-[12.5px] text-[--text-faint]"
  }, timeAgo(r.at)))))));
}
function FacultySkills({
  data
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "grid lg:grid-cols-12 gap-5"
  }, /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "lg:col-span-7"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white"
  }, "Skills the class is missing"), /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint] mb-5"
  }, "Share of students whose target role needs the skill and who have not proven it yet. Good topics for workshops."), data.skillGaps.length === 0 ? /*#__PURE__*/React.createElement("div", {
    className: "text-[14px] text-[--text-faint]"
  }, "No gaps yet.") : /*#__PURE__*/React.createElement("div", {
    className: "space-y-3.5"
  }, data.skillGaps.map((g, i) => /*#__PURE__*/React.createElement("div", {
    key: g.skill
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between text-[14px] mb-1.5"
  }, /*#__PURE__*/React.createElement("span", {
    className: "flex items-center gap-2 text-white font-semibold"
  }, i < 3 && /*#__PURE__*/React.createElement(Chip, {
    tone: "warning"
  }, "Workshop"), g.skill), /*#__PURE__*/React.createElement("span", {
    className: "text-[--text-dim] font-mono-num"
  }, g.count, " students \xB7 ", g.pct, "%")), /*#__PURE__*/React.createElement("div", {
    className: "h-2.5 rounded-full bg-white/[0.05] overflow-hidden"
  }, /*#__PURE__*/React.createElement("div", {
    className: "h-full rounded-full",
    style: {
      width: `${g.pct}%`,
      background: 'repeating-linear-gradient(135deg, rgba(255,181,71,0.8) 0 6px, rgba(255,181,71,0.45) 6px 12px)'
    }
  })))))), /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "lg:col-span-5"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[17px] font-semibold text-white"
  }, "Target roles"), /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint] mb-5"
  }, "What your students are aiming for."), /*#__PURE__*/React.createElement("div", {
    className: "space-y-3"
  }, data.careers.map(c => {
    const p = Math.round(c.count / Math.max(1, data.totals.students) * 100);
    return /*#__PURE__*/React.createElement("div", {
      key: c.career
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex justify-between text-[14px] mb-1.5"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-white"
    }, c.career), /*#__PURE__*/React.createElement("span", {
      className: "text-[--text-dim] font-mono-num"
    }, c.count)), /*#__PURE__*/React.createElement(ProgressBar, {
      value: p
    }));
  }))));
}
const STUDENT_FILTERS = [['all', 'All'], ['attention', 'Needs attention'], ['No company test', 'No company test'], ['Not applying', 'Not applying'], ['Inactive 14+ days', 'Inactive'], ['Proctor ended a paper', 'Proctor flagged'], ['selected', 'Selected']];
function FacultyStudents({
  meta,
  openStudent,
  initialFilter
}) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [dept, setDept] = useState('');
  const [year, setYear] = useState('');
  const [filter, setFilter] = useState(initialFilter || 'all');
  const [sort, setSort] = useState({
    key: 'readiness',
    dir: -1
  });
  useEffect(() => {
    api('/faculty/students').then(d => setRows(d.students)).catch(e => setError(e.message));
  }, []);
  useEffect(() => {
    if (initialFilter) setFilter(initialFilter);
  }, [initialFilter]);
  if (error) return /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  });
  if (!rows) return /*#__PURE__*/React.createElement(Spinner, {
    label: "Loading students\u2026"
  });
  const term = q.trim().toLowerCase();
  const list = rows.filter(s => (!term || s.name.toLowerCase().includes(term) || (s.rollNumber || '').toLowerCase().includes(term) || s.email.toLowerCase().includes(term)) && (!dept || s.department === dept) && (!year || s.year === year) && (filter === 'all' ? true : filter === 'attention' ? s.flags.length > 0 : filter === 'selected' ? s.applications.selected > 0 : s.flags.includes(filter)));
  const val = {
    name: s => s.name.toLowerCase(),
    readiness: s => s.readiness,
    tests: s => s.tests.passed * 1000 + s.tests.taken,
    best: s => s.tests.best ?? -1,
    apps: s => s.applications.selected * 1000 + s.applications.total,
    active: s => s.inactiveDays == null ? 99999 : s.inactiveDays
  };
  list.sort((a, b) => {
    const x = val[sort.key](a),
      y = val[sort.key](b);
    return (x > y ? 1 : x < y ? -1 : 0) * sort.dir;
  });
  const Th = ({
    k,
    children,
    className = ''
  }) => /*#__PURE__*/React.createElement("th", {
    className: `px-3 py-3 font-semibold ${className}`
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setSort(s => ({
      key: k,
      dir: s.key === k ? -s.dir : k === 'name' || k === 'active' ? 1 : -1
    })),
    className: `inline-flex items-center gap-1 hover:text-white ${sort.key === k ? 'text-white' : ''}`
  }, children, sort.key === k && /*#__PURE__*/React.createElement("span", {
    className: "text-[10px]"
  }, sort.dir > 0 ? '▲' : '▼')));
  const sel = "bg-[#0B1328] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white";
  return /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative flex-1 min-w-[220px]"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "search",
    className: "w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[--text-faint]"
  }), /*#__PURE__*/React.createElement("input", {
    value: q,
    onChange: e => setQ(e.target.value),
    placeholder: "Search by name, roll number or email",
    className: "w-full bg-[#0B1328] border border-white/10 rounded-xl pl-10 pr-3 py-2.5 text-sm text-white"
  })), /*#__PURE__*/React.createElement("select", {
    value: dept,
    onChange: e => setDept(e.target.value),
    className: sel
  }, /*#__PURE__*/React.createElement("option", {
    value: ""
  }, "All departments"), meta.departments.map(d => /*#__PURE__*/React.createElement("option", {
    key: d
  }, d))), /*#__PURE__*/React.createElement("select", {
    value: year,
    onChange: e => setYear(e.target.value),
    className: sel
  }, /*#__PURE__*/React.createElement("option", {
    value: ""
  }, "All batches"), meta.years.map(y => /*#__PURE__*/React.createElement("option", {
    key: y,
    value: y
  }, "Batch ", y)))), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-1.5"
  }, STUDENT_FILTERS.map(([k, l]) => {
    const n = k === 'all' ? rows.length : k === 'attention' ? rows.filter(s => s.flags.length).length : k === 'selected' ? rows.filter(s => s.applications.selected > 0).length : rows.filter(s => s.flags.includes(k)).length;
    return /*#__PURE__*/React.createElement("button", {
      key: k,
      onClick: () => setFilter(k),
      className: `px-3 py-1.5 rounded-lg text-[13px] font-semibold border transition-colors ${filter === k ? 'bg-emerald-400/10 border-emerald-400/40 text-emerald-300' : 'bg-white/[0.02] border-white/[0.08] text-[--text-dim] hover:text-white'}`
    }, l, " ", /*#__PURE__*/React.createElement("span", {
      className: "font-mono-num opacity-70"
    }, n));
  })), /*#__PURE__*/React.createElement(Card, {
    hover: false,
    className: "!p-0 overflow-hidden"
  }, /*#__PURE__*/React.createElement("div", {
    className: "overflow-x-auto"
  }, /*#__PURE__*/React.createElement("table", {
    className: "w-full text-[14px]"
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", {
    className: "text-left text-[12.5px] text-[--text-faint] border-b border-white/[0.06]"
  }, /*#__PURE__*/React.createElement(Th, {
    k: "name",
    className: "pl-6"
  }, "Student"), /*#__PURE__*/React.createElement(Th, {
    k: "readiness"
  }, "Readiness"), /*#__PURE__*/React.createElement(Th, {
    k: "tests"
  }, "Company tests"), /*#__PURE__*/React.createElement(Th, {
    k: "best"
  }, "Best paper"), /*#__PURE__*/React.createElement(Th, {
    k: "apps"
  }, "Applications"), /*#__PURE__*/React.createElement(Th, {
    k: "active"
  }, "Last active"), /*#__PURE__*/React.createElement("th", {
    className: "px-3 py-3 pr-6 font-semibold"
  }, "Flags"))), /*#__PURE__*/React.createElement("tbody", null, list.map(s => /*#__PURE__*/React.createElement("tr", {
    key: s.id,
    onClick: () => openStudent(s.id),
    className: "border-b border-white/[0.04] hover:bg-white/[0.03] cursor-pointer"
  }, /*#__PURE__*/React.createElement("td", {
    className: "pl-6 pr-3 py-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-semibold text-white"
  }, s.name), /*#__PURE__*/React.createElement("div", {
    className: "text-[12px] text-[--text-faint]"
  }, [s.rollNumber, s.department, s.year && 'Batch ' + s.year].filter(Boolean).join(' · '))), /*#__PURE__*/React.createElement("td", {
    className: "px-3 py-3 w-40"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-20 h-1.5 rounded-full bg-white/[0.06] overflow-hidden"
  }, /*#__PURE__*/React.createElement("div", {
    className: "h-full rounded-full",
    style: {
      width: `${s.readiness}%`,
      background: s.readiness < 35 ? '#FFB547' : '#2DE2B5'
    }
  })), /*#__PURE__*/React.createElement("span", {
    className: "font-mono-num text-white font-semibold"
  }, s.readiness, "%"))), /*#__PURE__*/React.createElement("td", {
    className: "px-3 py-3 text-[--text-dim]"
  }, s.tests.taken ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", {
    className: "text-white font-semibold"
  }, s.tests.passed), " passed of ", s.tests.taken) : /*#__PURE__*/React.createElement("span", {
    className: "text-[--text-faint]"
  }, "None")), /*#__PURE__*/React.createElement("td", {
    className: "px-3 py-3 font-mono-num"
  }, s.tests.best != null ? /*#__PURE__*/React.createElement("span", {
    className: s.tests.best >= 85 ? 'text-emerald-300 font-semibold' : 'text-white'
  }, s.tests.best, "%") : /*#__PURE__*/React.createElement("span", {
    className: "text-[--text-faint]"
  }, "\u2013")), /*#__PURE__*/React.createElement("td", {
    className: "px-3 py-3"
  }, s.applications.total ? /*#__PURE__*/React.createElement("span", {
    className: "text-[--text-dim]"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-white font-semibold"
  }, s.applications.total), s.applications.interviewing ? ` · ${s.applications.interviewing} interview${s.applications.interviewing > 1 ? 's' : ''}` : '', s.applications.selected ? /*#__PURE__*/React.createElement("span", {
    className: "text-emerald-300 font-semibold"
  }, " \xB7 ", s.applications.selected, " selected") : '') : /*#__PURE__*/React.createElement("span", {
    className: "text-[--text-faint]"
  }, "None")), /*#__PURE__*/React.createElement("td", {
    className: `px-3 py-3 text-[13px] ${s.inactiveDays == null || s.inactiveDays > 14 ? 'text-rose-300' : 'text-[--text-dim]'}`
  }, timeAgo(s.lastActive)), /*#__PURE__*/React.createElement("td", {
    className: "px-3 py-3 pr-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-1"
  }, s.flags.slice(0, 2).map(f => /*#__PURE__*/React.createElement(Chip, {
    key: f,
    tone: FLAG_TONE[f]
  }, f)), s.flags.length > 2 && /*#__PURE__*/React.createElement(Chip, null, "+", s.flags.length - 2))))), list.length === 0 && /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", {
    colSpan: "7",
    className: "px-6 py-10 text-center text-[--text-faint]"
  }, "No students match these filters."))))), /*#__PURE__*/React.createElement("div", {
    className: "px-6 py-3 text-[12.5px] text-[--text-faint] border-t border-white/[0.06]"
  }, "Showing ", list.length, " of ", rows.length, " students. Click a row for the full profile.")));
}
function StudentDrawer({
  id,
  onClose
}) {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    setD(null);
    setError('');
    api('/faculty/students/' + id).then(setD).catch(e => setError(e.message));
  }, [id]);
  useEffect(() => {
    const k = e => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  const statusChip = t => t.status === 'terminated' ? /*#__PURE__*/React.createElement(Chip, {
    tone: "danger"
  }, "Ended by proctor") : t.status === 'expired' ? /*#__PURE__*/React.createElement(Chip, {
    tone: "warning"
  }, "Time ran out") : (t.score ?? 0) >= (d ? d.passMark : 85) ? /*#__PURE__*/React.createElement(Chip, {
    tone: "success"
  }, "Passed") : /*#__PURE__*/React.createElement(Chip, null, "Below pass mark");
  return /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-[70] flex justify-end bg-black/60",
    onClick: onClose
  }, /*#__PURE__*/React.createElement("aside", {
    onClick: e => e.stopPropagation(),
    className: "w-full max-w-[640px] h-full overflow-y-auto scrollbar-thin bg-[#0B1328] border-l border-white/10 shadow-2xl drawer-in",
    role: "dialog",
    "aria-label": "Student profile"
  }, /*#__PURE__*/React.createElement("div", {
    className: "sticky top-0 z-10 bg-[#0B1328]/95 backdrop-blur border-b border-white/[0.06] px-6 h-14 flex items-center justify-between"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[13px] text-[--text-faint]"
  }, "Student profile"), /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    className: "w-8 h-8 rounded-lg hover:bg-white/[0.06] flex items-center justify-center text-[--text-dim]",
    title: "Close"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "x",
    className: "w-4 h-4"
  }))), error && /*#__PURE__*/React.createElement("div", {
    className: "p-6"
  }, /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  })), !d && !error && /*#__PURE__*/React.createElement(Spinner, null), d && (() => {
    const s = d.student;
    return /*#__PURE__*/React.createElement("div", {
      className: "p-6 space-y-6"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-start gap-4"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-14 h-14 rounded-full grad-bg flex items-center justify-center text-xl font-bold shrink-0"
    }, s.name[0]), /*#__PURE__*/React.createElement("div", {
      className: "min-w-0 flex-1"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "font-display text-[22px] font-bold text-white leading-tight"
    }, s.name), /*#__PURE__*/React.createElement("div", {
      className: "text-[13px] text-[--text-dim] mt-1"
    }, [s.rollNumber, s.department, s.year && 'Batch ' + s.year, s.cgpa && 'CGPA ' + s.cgpa].filter(Boolean).join(' · ')), /*#__PURE__*/React.createElement("div", {
      className: "text-[13px] text-[--text-faint] mt-0.5"
    }, s.email, " \xB7 last active ", timeAgo(s.lastActive).toLowerCase()))), s.flags.length > 0 && /*#__PURE__*/React.createElement("div", {
      className: "flex flex-wrap gap-1.5"
    }, s.flags.map(f => /*#__PURE__*/React.createElement(Chip, {
      key: f,
      tone: FLAG_TONE[f]
    }, f))), /*#__PURE__*/React.createElement("div", {
      className: "glass rounded-[18px] p-5 flex items-center gap-6"
    }, /*#__PURE__*/React.createElement("div", {
      className: "relative shrink-0"
    }, /*#__PURE__*/React.createElement(ScoreRing, {
      value: s.readiness,
      size: 110,
      stroke: 10
    }), /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-0 flex flex-col items-center justify-center"
    }, /*#__PURE__*/React.createElement("span", {
      className: "font-display text-[28px] font-extrabold text-white font-mono-num"
    }, s.readiness, "%"), /*#__PURE__*/React.createElement("span", {
      className: "text-[11px] text-[--text-faint]"
    }, "ready"))), /*#__PURE__*/React.createElement("div", {
      className: "flex-1 space-y-2"
    }, [['Resume', s.stats.resume], ['Skill match', s.stats.skills], ['Interview', s.stats.interview], ['Projects', s.stats.projects], ['Coding', s.stats.coding]].map(([l, v]) => /*#__PURE__*/React.createElement("div", {
      key: l,
      className: "grid grid-cols-[84px_1fr_40px] items-center gap-2 text-[13px]"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[--text-dim]"
    }, l), /*#__PURE__*/React.createElement(ProgressBar, {
      value: v,
      tone: v < 35 ? 'warning' : 'accent'
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-right text-white font-mono-num"
    }, v, "%"))))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
      className: "font-display text-[15px] font-semibold text-white mb-1"
    }, "Skills for ", s.career), /*#__PURE__*/React.createElement("div", {
      className: "flex flex-wrap gap-1.5 mt-3"
    }, s.have.map(x => /*#__PURE__*/React.createElement("span", {
      key: x,
      className: "tok tok-have !text-[12px] !py-1"
    }, /*#__PURE__*/React.createElement("span", {
      className: "tok-dot"
    }), x)), s.missing.map(x => /*#__PURE__*/React.createElement("span", {
      key: x,
      className: "tok tok-gap !text-[12px] !py-1"
    }, x))), d.verified.length > 0 && /*#__PURE__*/React.createElement("div", {
      className: "text-[12.5px] text-[--text-faint] mt-3"
    }, "Verified in app: ", d.verified.map(v => v.skill).join(', '))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
      className: "font-display text-[15px] font-semibold text-white mb-3"
    }, "Company mock tests"), d.tests.length === 0 ? /*#__PURE__*/React.createElement("div", {
      className: "text-[13.5px] text-[--text-faint]"
    }, "Has not taken any company test yet.") : /*#__PURE__*/React.createElement("div", {
      className: "rounded-[14px] border border-white/[0.07] divide-y divide-white/[0.05]"
    }, d.tests.map(t => /*#__PURE__*/React.createElement("div", {
      key: t.id,
      className: "flex items-center gap-3 px-4 py-2.5 text-[13.5px]"
    }, /*#__PURE__*/React.createElement("span", {
      className: "w-28 text-white font-semibold truncate"
    }, t.company), /*#__PURE__*/React.createElement("span", {
      className: "w-24 text-[--text-dim]"
    }, "Paper ", t.level, " \xB7 #", t.paper_no), /*#__PURE__*/React.createElement("span", {
      className: `w-12 font-mono-num font-semibold ${(t.score ?? 0) >= d.passMark && t.status !== 'terminated' ? 'text-emerald-300' : 'text-white'}`
    }, t.score ?? 0, "%"), /*#__PURE__*/React.createElement("span", {
      className: "flex-1"
    }, statusChip(t)), /*#__PURE__*/React.createElement("span", {
      className: "text-[12px] text-[--text-faint]"
    }, timeAgo(t.submitted_at || t.started_at)))))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
      className: "font-display text-[15px] font-semibold text-white mb-3"
    }, "Job applications"), d.applications.length === 0 ? /*#__PURE__*/React.createElement("div", {
      className: "text-[13.5px] text-[--text-faint]"
    }, "Has not tracked any applications yet.") : /*#__PURE__*/React.createElement("div", {
      className: "space-y-2"
    }, d.applications.map((a, i) => /*#__PURE__*/React.createElement("div", {
      key: i,
      className: "flex items-center gap-3 text-[13.5px]"
    }, /*#__PURE__*/React.createElement("span", {
      className: "w-8 h-8 rounded-lg bg-white/[0.05] flex items-center justify-center font-bold text-white shrink-0"
    }, a.company[0]), /*#__PURE__*/React.createElement("span", {
      className: "flex-1 min-w-0"
    }, /*#__PURE__*/React.createElement("span", {
      className: "block text-white truncate"
    }, a.role), /*#__PURE__*/React.createElement("span", {
      className: "block text-[12px] text-[--text-faint]"
    }, a.company, " \xB7 ", timeAgo(String(a.applied_at).replace(' ', 'T') + 'Z'))), /*#__PURE__*/React.createElement(Chip, {
      tone: APP_TONE[a.status]
    }, a.status))))), /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-2 gap-3 text-[13.5px]"
    }, /*#__PURE__*/React.createElement("div", {
      className: "rounded-[14px] bg-white/[0.03] border border-white/[0.07] p-4"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-[--text-faint] text-[12.5px]"
    }, "Mock interviews"), /*#__PURE__*/React.createElement("div", {
      className: "text-white font-semibold mt-1"
    }, d.interviews.n ? `${d.interviews.n} answers · avg ${d.interviews.avg}` : 'None yet')), /*#__PURE__*/React.createElement("div", {
      className: "rounded-[14px] bg-white/[0.03] border border-white/[0.07] p-4"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-[--text-faint] text-[12.5px]"
    }, "Resume"), /*#__PURE__*/React.createElement("div", {
      className: "text-white font-semibold mt-1"
    }, d.resume ? `${d.resume.score}/100` : 'Not uploaded'))));
  })()));
}
const FACULTY_TABS = [['overview', 'Overview', 'home'], ['students', 'Students', 'users'], ['tests', 'Company tests', 'building'], ['skills', 'Skill gaps', 'target']];
function FacultyPortal({
  user,
  onLogout
}) {
  const [tab, setTab] = useState('overview');
  const [me, setMe] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [drawer, setDrawer] = useState(null);
  const [studentFilter, setStudentFilter] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [codesOpen, setCodesOpen] = useState(false);
  const load = () => Promise.all([api('/faculty/me'), api('/faculty/overview')]).then(([m, o]) => {
    setMe(m);
    setData(o);
  }).catch(e => setError(e.message));
  useEffect(() => {
    load();
  }, []);
  const exportCsv = async () => {
    setExporting(true);
    try {
      await downloadFile('/faculty/export', {}, `${(me?.college.name || 'college').replace(/[^A-Za-z0-9]+/g, '_')}_placement_report.csv`);
    } catch (e) {
      setError(e.message);
    } finally {
      setExporting(false);
    }
  };
  const rotate = async () => {
    try {
      const r = await api('/faculty/codes/rotate', {
        method: 'POST'
      });
      setMe(m => ({
        ...m,
        college: {
          ...m.college,
          studentCode: r.studentCode
        }
      }));
    } catch (e) {
      setError(e.message);
    }
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "min-h-screen"
  }, /*#__PURE__*/React.createElement("header", {
    className: "sticky top-0 z-30 bg-[#070D1C]/95 border-b border-white/[0.06]"
  }, /*#__PURE__*/React.createElement("div", {
    className: "max-w-[1280px] mx-auto px-4 md:px-8 h-16 flex items-center gap-4"
  }, /*#__PURE__*/React.createElement(Wordmark, {
    size: 32
  }), /*#__PURE__*/React.createElement("span", {
    className: "hidden md:inline-block text-[12px] font-semibold px-2 py-1 rounded-md bg-amber-400/10 text-amber-300 border border-amber-400/25"
  }, "Faculty"), /*#__PURE__*/React.createElement("div", {
    className: "hidden lg:block text-[14px] text-[--text-dim] truncate"
  }, me ? me.college.name : ''), /*#__PURE__*/React.createElement("div", {
    className: "ml-auto flex items-center gap-2"
  }, me && /*#__PURE__*/React.createElement("span", {
    className: "hidden md:inline-flex"
  }, /*#__PURE__*/React.createElement(CopyCode, {
    code: me.college.studentCode,
    label: "Student code"
  })), /*#__PURE__*/React.createElement(Btn, {
    variant: "ghost",
    className: "!py-2",
    onClick: () => setCodesOpen(true),
    title: "Codes and colleagues"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "users",
    className: "w-4 h-4"
  }), /*#__PURE__*/React.createElement("span", {
    className: "hidden sm:inline"
  }, "Team")), /*#__PURE__*/React.createElement(Btn, {
    variant: "ghost",
    className: "!py-2",
    onClick: exportCsv,
    disabled: exporting || !data
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "file-text",
    className: "w-4 h-4"
  }), /*#__PURE__*/React.createElement("span", {
    className: "hidden sm:inline"
  }, exporting ? 'Preparing…' : 'Export CSV')), /*#__PURE__*/React.createElement("button", {
    onClick: onLogout,
    title: "Log out",
    className: "w-9 h-9 rounded-xl bg-white/[0.04] border border-white/[0.06] hover:text-rose-300 text-[--text-dim] flex items-center justify-center"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "log-out",
    className: "w-4 h-4"
  })))), /*#__PURE__*/React.createElement("nav", {
    className: "max-w-[1280px] mx-auto px-4 md:px-8 flex gap-1 overflow-x-auto",
    "aria-label": "Faculty sections"
  }, FACULTY_TABS.map(([k, l, ic]) => /*#__PURE__*/React.createElement("button", {
    key: k,
    onClick: () => {
      setTab(k);
      if (k !== 'students') setStudentFilter(null);
    },
    "aria-current": tab === k ? 'page' : undefined,
    className: `flex items-center gap-2 px-3.5 py-3 text-[14px] font-semibold border-b-2 transition-colors whitespace-nowrap ${tab === k ? 'border-emerald-400 text-white' : 'border-transparent text-[--text-faint] hover:text-[--text-dim]'}`
  }, /*#__PURE__*/React.createElement(Icon, {
    name: ic,
    className: "w-4 h-4"
  }), l)))), /*#__PURE__*/React.createElement("main", {
    className: "max-w-[1280px] mx-auto px-4 md:px-8 py-8 page-enter",
    key: tab
  }, /*#__PURE__*/React.createElement(PageHeader, {
    title: tab === 'overview' ? `Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, ${(user.name || '').replace(/^(Dr|Prof|Mr|Ms|Mrs)\.?\s+/i, '').split(' ')[0] || 'there'}` : FACULTY_TABS.find(t => t[0] === tab)[1],
    subtitle: tab === 'overview' ? 'Where your students stand on placement preparation, from their real activity in SkillGap AI.' : tab === 'students' ? 'Everyone who joined with your student code. Sort, filter, and click a student for detail.' : tab === 'tests' ? 'Results from proctored company mock tests.' : 'Where to focus training sessions.'
  }), /*#__PURE__*/React.createElement(ErrorBanner, {
    message: error
  }), !data ? /*#__PURE__*/React.createElement(Spinner, {
    label: "Gathering your students' progress\u2026"
  }) : /*#__PURE__*/React.createElement(React.Fragment, null, tab === 'overview' && /*#__PURE__*/React.createElement(FacultyOverview, {
    data: data,
    openStudent: setDrawer,
    goStudents: f => {
      setStudentFilter(f);
      setTab('students');
    }
  }), tab === 'students' && /*#__PURE__*/React.createElement(FacultyStudents, {
    meta: data,
    openStudent: setDrawer,
    initialFilter: studentFilter
  }), tab === 'tests' && /*#__PURE__*/React.createElement(FacultyCompanyTests, {
    data: data,
    openStudent: setDrawer
  }), tab === 'skills' && /*#__PURE__*/React.createElement(FacultySkills, {
    data: data
  })), /*#__PURE__*/React.createElement("p", {
    className: "text-[12.5px] text-[--text-faint] mt-10 max-w-2xl"
  }, "Students appear here only after they enter your student code themselves, and they can leave at any time from their profile. You see only students of ", me ? me.college.name : 'your college', ".")), drawer && /*#__PURE__*/React.createElement(StudentDrawer, {
    id: drawer,
    onClose: () => setDrawer(null)
  }), codesOpen && me && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-[70] bg-black/70 flex items-center justify-center p-4",
    onClick: () => setCodesOpen(false)
  }, /*#__PURE__*/React.createElement("div", {
    className: "modal-panel rounded-[22px] p-7 max-w-lg w-full",
    onClick: e => e.stopPropagation()
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-start justify-between mb-5"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-display text-[22px] font-bold text-white"
  }, "Codes and colleagues"), /*#__PURE__*/React.createElement("button", {
    onClick: () => setCodesOpen(false),
    className: "text-[--text-dim] hover:text-white"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "x",
    className: "w-4 h-4"
  }))), /*#__PURE__*/React.createElement("div", {
    className: "space-y-5"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-[14px] font-semibold text-white mb-1"
  }, "Student code"), /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint] mb-2.5"
  }, "Students enter this from their profile to share their progress with you."), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-center gap-2"
  }, /*#__PURE__*/React.createElement(CopyCode, {
    code: me.college.studentCode,
    label: "Students"
  }), /*#__PURE__*/React.createElement(Btn, {
    variant: "subtle",
    className: "!py-1.5 !px-3 text-[12.5px]",
    onClick: rotate
  }, "Make a new code")), /*#__PURE__*/React.createElement("p", {
    className: "text-[12px] text-[--text-faint] mt-2"
  }, "A new code stops new joins with the old one. Students who already joined stay.")), /*#__PURE__*/React.createElement("div", {
    className: "hairline"
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-[14px] font-semibold text-white mb-1"
  }, "Faculty code"), /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] text-[--text-faint] mb-2.5"
  }, "Colleagues use this when they create a faculty account, to see the same students. Share it only with staff."), /*#__PURE__*/React.createElement(CopyCode, {
    code: me.college.facultyCode,
    label: "Faculty"
  })), /*#__PURE__*/React.createElement("div", {
    className: "hairline"
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-[14px] font-semibold text-white mb-2"
  }, "Faculty with access (", me.faculty.length, ")"), /*#__PURE__*/React.createElement("div", {
    className: "space-y-2"
  }, me.faculty.map(f => /*#__PURE__*/React.createElement("div", {
    key: f.email,
    className: "flex items-center gap-3 text-[13.5px]"
  }, /*#__PURE__*/React.createElement("span", {
    className: "w-8 h-8 rounded-full bg-white/[0.06] flex items-center justify-center font-bold text-white"
  }, f.name[0]), /*#__PURE__*/React.createElement("span", {
    className: "flex-1 min-w-0"
  }, /*#__PURE__*/React.createElement("span", {
    className: "block text-white truncate"
  }, f.name), /*#__PURE__*/React.createElement("span", {
    className: "block text-[12px] text-[--text-faint] truncate"
  }, f.email, f.department ? ' · ' + f.department : ''))))))))));
}

/* Student side: opt in to sharing progress with the college. */
function CollegeConnect({
  compact
}) {
  const [college, setCollege] = useState(undefined);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/college').then(d => setCollege(d.college)).catch(() => setCollege(null));
  }, []);
  const join = async e => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const d = await api('/college/join', {
        method: 'POST',
        body: {
          code
        }
      });
      setCollege(d.college);
      setCode('');
      pingNotifications();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const leave = async () => {
    setBusy(true);
    try {
      await api('/college/leave', {
        method: 'POST'
      });
      setCollege(null);
    } finally {
      setBusy(false);
    }
  };
  if (college === undefined) return null;
  if (college) return compact ? null : /*#__PURE__*/React.createElement("div", {
    className: "rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.05] p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-start gap-3"
  }, /*#__PURE__*/React.createElement("span", {
    className: "w-8 h-8 rounded-lg bg-emerald-400/15 text-emerald-300 flex items-center justify-center shrink-0"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "building",
    className: "w-4 h-4"
  })), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 min-w-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-[14px] font-semibold text-white"
  }, "Shared with ", college.name), /*#__PURE__*/React.createElement("div", {
    className: "text-[12.5px] text-[--text-dim] mt-0.5"
  }, "Your placement cell can see your readiness, company test results and applications."))), /*#__PURE__*/React.createElement("button", {
    onClick: leave,
    disabled: busy,
    className: "text-[12.5px] text-[--text-faint] hover:text-rose-300 mt-3"
  }, "Stop sharing"));
  return /*#__PURE__*/React.createElement("div", {
    className: compact ? 'rounded-[18px] border border-amber-400/30 bg-amber-400/[0.05] p-5 mb-5' : 'rounded-2xl border border-white/10 bg-white/[0.03] p-4'
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-center gap-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex-1 min-w-[220px]"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-[15px] font-semibold text-white flex items-center gap-2"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "building",
    className: "w-4 h-4 text-amber-300"
  }), "Connect to your placement cell"), /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] text-[--text-dim] mt-1"
  }, "Enter the code from your college so faculty can see your progress and help you prepare. You can stop sharing any time.")), /*#__PURE__*/React.createElement("form", {
    onSubmit: join,
    className: "flex gap-2"
  }, /*#__PURE__*/React.createElement("input", {
    value: code,
    onChange: e => setCode(e.target.value.toUpperCase()),
    placeholder: "e.g. MBU-7K2QX",
    className: "w-40 bg-[#0B1328] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white font-mono-num uppercase",
    "aria-label": "College code"
  }), /*#__PURE__*/React.createElement(Btn, {
    type: "submit",
    disabled: busy || !code.trim()
  }, busy ? 'Joining…' : 'Join'))), error && /*#__PURE__*/React.createElement("div", {
    className: "text-[13px] text-rose-300 mt-3"
  }, error));
}
function pageFromHash() {
  const id = (window.location.hash || '').replace(/^#/, '');
  return APP_PAGE_IDS.includes(id) ? id : 'dashboard';
}
function AppShell({
  user,
  onLogout
}) {
  const [page, setPageState] = useState(pageFromHash);
  const [collapsed, setCollapsed] = useState(false);
  const [career, setCareer] = useState(null);
  const [jumpToSkill, setJumpToSkill] = useState(null);
  const [jumpToCompany, setJumpToCompany] = useState(null);
  const [jumpToJobId, setJumpToJobId] = useState(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => {
    const onKey = e => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setPaletteOpen(o => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  // Keeps the URL hash in sync with the active page (so refresh/back/forward
  // all behave correctly), without adding a router dependency.
  const setPage = id => {
    setPageState(id);
    if (window.location.hash.replace(/^#/, '') !== id) window.location.hash = id;
  };
  useEffect(() => {
    const onHashChange = () => setPageState(pageFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  useEffect(() => {
    api('/skills/gap').then(d => setCareer(d.career)).catch(() => {});
  }, [page]);
  const exploreSkill = skill => {
    setJumpToSkill(skill);
    setPage('resources');
  };

  // Handles a click on any Topbar search result — jumps to the right page
  // and pre-selects/highlights the matching real record.
  const handleSearchSelect = result => {
    if (result.type === 'skill') {
      setJumpToSkill(result.name);
      setPage('resources');
    } else if (result.type === 'company') {
      setJumpToCompany(result.name);
      setPage('companies');
    } else if (result.type === 'job') {
      setJumpToJobId(result.id);
      setPage('jobs');
    }
  };
  const pages = {
    dashboard: /*#__PURE__*/React.createElement(Dashboard, {
      setPage: setPage,
      user: user,
      onExploreSkill: exploreSkill
    }),
    resume: /*#__PURE__*/React.createElement(ResumePage, null),
    skillgap: /*#__PURE__*/React.createElement(SkillGapPage, {
      onExploreSkill: exploreSkill
    }),
    roadmap: /*#__PURE__*/React.createElement(RoadmapPage, null),
    resources: /*#__PURE__*/React.createElement(ResourcesPage, {
      initialSkill: jumpToSkill,
      onConsumeInitialSkill: () => setJumpToSkill(null)
    }),
    projects: /*#__PURE__*/React.createElement(ProjectsPage, null),
    coding: /*#__PURE__*/React.createElement(CodingPage, null),
    builder: /*#__PURE__*/React.createElement(BuilderPage, null),
    interview: /*#__PURE__*/React.createElement(InterviewPage, null),
    prep: /*#__PURE__*/React.createElement(PrepPage, null),
    companies: /*#__PURE__*/React.createElement(CompaniesPage, {
      initialCompany: jumpToCompany,
      onConsumeInitialCompany: () => setJumpToCompany(null)
    }),
    jobs: /*#__PURE__*/React.createElement(JobsPage, {
      initialJobId: jumpToJobId,
      onConsumeInitialJobId: () => setJumpToJobId(null)
    }),
    tracker: /*#__PURE__*/React.createElement(TrackerPage, null),
    mentor: /*#__PURE__*/React.createElement(MentorPage, null),
    'career-outlook': /*#__PURE__*/React.createElement(CareerOutlookPage, null),
    coverletter: /*#__PURE__*/React.createElement(CoverLetterPage, null),
    emailgen: /*#__PURE__*/React.createElement(EmailGeneratorPage, null),
    networking: /*#__PURE__*/React.createElement(NetworkingPage, null),
    profileanalysis: /*#__PURE__*/React.createElement(ProfileAnalysisPage, null)
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "flex"
  }, /*#__PURE__*/React.createElement(Sidebar, {
    page: page,
    setPage: setPage,
    collapsed: collapsed,
    setCollapsed: setCollapsed,
    onLogout: onLogout,
    mobileOpen: mobileOpen,
    setMobileOpen: setMobileOpen
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 min-w-0"
  }, /*#__PURE__*/React.createElement(Topbar, {
    user: user,
    career: career,
    page: page,
    onOpenPalette: () => setPaletteOpen(true),
    onMenu: () => setMobileOpen(true),
    onNavigate: setPage
  }), /*#__PURE__*/React.createElement("main", {
    key: page,
    className: "app-main px-4 py-7 md:px-8 md:py-9 max-w-[1200px] mx-auto"
  }, pages[page])), /*#__PURE__*/React.createElement(CommandPalette, {
    open: paletteOpen,
    onClose: () => setPaletteOpen(false),
    onNavigate: setPage,
    onSearchSelect: handleSearchSelect
  }));
}

// Purely decorative, purely client-side: a trail of small star-shaped
// particles follows the cursor everywhere, and a bigger burst fires wherever
// the user clicks a sidebar nav item (see Sidebar below, which dispatches a
// 'star-burst' CustomEvent at the click position). Rendered once at the true
// React root (see ReactDOM.createRoot(...).render(...) below) so it sits
// above every page/modal and never gets clipped by any component's own
// stacking context.
function CursorSparkles() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const colors = ['#2DE2B5', '#7FF2D2', '#FFB547', '#FFCB7A'];
    let particles = [];
    let raf = null;
    let lastSpawn = 0;
    let reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    function spawnStar(x, y, opts = {}) {
      const angle = opts.angle != null ? opts.angle : Math.random() * Math.PI * 2;
      const speed = opts.speed != null ? opts.speed : Math.random() * 0.3;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.12,
        size: opts.size || Math.random() * 2 + 1.5,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.15,
        life: 0,
        maxLife: opts.maxLife || 500 + Math.random() * 350,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }
    function drawStar(x, y, size, rotation, opacity, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.globalAlpha = Math.max(0, opacity);
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(size * 0.18, size * 0.18, size, 0);
        ctx.quadraticCurveTo(size * 0.18, -size * 0.18, 0, 0);
      }
      ctx.fill();
      ctx.restore();
    }
    let lastX = null,
      lastY = null;
    function onMove(e) {
      lastX = e.clientX;
      lastY = e.clientY;
      // Trail removed in the redesign: bursts only fire on clicks.
    }
    window.addEventListener('mousemove', onMove);
    function burstAt(x, y) {
      const count = reduceMotion ? 0 : 8;
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + Math.random() * 0.3;
        spawnStar(x, y, {
          angle,
          speed: Math.random() * 1.6 + 0.7,
          size: Math.random() * 2.5 + 2.5,
          maxLife: 550 + Math.random() * 250
        });
      }
      wake();
    }

    // Any click anywhere in the app bursts — not just sidebar nav clicks.
    function onClick(e) {
      burstAt(e.clientX, e.clientY);
    }
    window.addEventListener('click', onClick);

    // Kept for anything that wants to trigger a burst programmatically
    // without a real click event (e.g. a future non-click interaction).
    function onBurst(e) {
      const {
        x,
        y
      } = e.detail || {};
      if (x == null) return;
      burstAt(x, y);
    }
    window.addEventListener('star-burst', onBurst);

    // The loop only runs while stars are on screen, so an idle page costs nothing.
    function wake() {
      if (!raf) raf = requestAnimationFrame(tick);
    }
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (particles.length) {
        particles = particles.filter(p => p.life < p.maxLife);
        for (const p of particles) {
          p.life += 16;
          p.x += p.vx;
          p.y += p.vy;
          p.rotation += p.rotSpeed;
          const t = p.life / p.maxLife;
          drawStar(p.x, p.y, p.size * (1 - t * 0.4), p.rotation, 1 - t, p.color);
        }
      }
      raf = particles.length ? requestAnimationFrame(tick) : null;
    }
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('click', onClick);
      window.removeEventListener('star-burst', onBurst);
    };
  }, []);
  return /*#__PURE__*/React.createElement("canvas", {
    ref: canvasRef,
    className: "fixed inset-0 pointer-events-none z-[9999]"
  });
}
function App() {
  // stage: 'boot' | 'landing' | 'auth' | 'assessment' | 'profile' | 'career' | 'resume-intro' | 'app'
  const [stage, setStage] = useState('boot');
  const [user, setUser] = useState(null);
  const [notice, setNotice] = useState('');
  const [authMode, setAuthMode] = useState('login');
  const resolveStage = async () => {
    if (!getToken()) {
      setStage('landing');
      return;
    }
    try {
      const me = await api('/auth/me');
      setUser(me.user);
      if (me.user.role === 'faculty') {
        setStage('faculty');
        return;
      }
      // The proctored placement assessment gates everything else — it must
      // be completed (or invalidated and retaken) before profile/career
      // setup or the rest of the app.
      if (!me.user.assessmentCompleted) {
        setStage('assessment');
        return;
      }
      const p = await api('/profile');
      if (!p.profile) {
        setStage('profile');
        return;
      }
      if (!p.profile.career_id) {
        setStage('career');
        return;
      }
      setStage('app');
    } catch (e) {
      setToken(null);
      setStage('landing');
    }
  };
  useEffect(() => {
    resolveStage();
  }, []);
  const handleAuthed = u => {
    setNotice('');
    setUser(u);
    resolveStage();
  };
  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setStage('landing');
  };
  const handleInvalidated = reason => {
    setUser(null);
    setNotice(reason);
    setStage('landing');
  };
  if (stage === 'boot') return /*#__PURE__*/React.createElement("div", {
    className: "min-h-screen flex items-center justify-center"
  }, /*#__PURE__*/React.createElement(Spinner, null));
  if (stage === 'landing') return /*#__PURE__*/React.createElement(Landing, {
    onStart: () => {
      setNotice('');
      setAuthMode('register');
      setStage('auth');
      window.scrollTo(0, 0);
    },
    onLogin: () => {
      setNotice('');
      setAuthMode('login');
      setStage('auth');
      window.scrollTo(0, 0);
    },
    onFaculty: () => {
      setNotice('');
      setAuthMode('faculty');
      setStage('auth');
      window.scrollTo(0, 0);
    },
    notice: notice
  });
  if (stage === 'auth') return /*#__PURE__*/React.createElement(AuthScreen, {
    key: authMode,
    initialMode: authMode,
    onAuthed: handleAuthed,
    onBack: () => setStage('landing')
  });
  if (stage === 'faculty') return /*#__PURE__*/React.createElement(FacultyPortal, {
    user: user,
    onLogout: handleLogout
  });
  if (stage === 'assessment') return /*#__PURE__*/React.createElement(OnboardingAssessment, {
    onNext: resolveStage,
    onInvalidated: handleInvalidated
  });
  if (stage === 'profile') return /*#__PURE__*/React.createElement(OnboardingProfile, {
    onNext: resolveStage
  });
  if (stage === 'career') return /*#__PURE__*/React.createElement(OnboardingCareer, {
    onNext: () => setStage('resume-intro')
  });
  if (stage === 'resume-intro') return /*#__PURE__*/React.createElement("div", {
    className: "min-h-screen flex items-center justify-center px-6 page-enter"
  }, /*#__PURE__*/React.createElement(Card, {
    className: "max-w-lg text-center p-10",
    hover: false
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-4xl mb-4"
  }, "\uD83C\uDF89"), /*#__PURE__*/React.createElement("h2", {
    className: "font-display text-2xl font-bold text-white mb-2"
  }, "You're all set, ", user?.name?.split(' ')[0], "!"), /*#__PURE__*/React.createElement("p", {
    className: "text-[--text-dim] text-sm mb-6"
  }, "Your account is saved. Next, upload your resume so we can compute a real skill gap and roadmap."), /*#__PURE__*/React.createElement(Btn, {
    onClick: () => setStage('app'),
    className: "w-full py-3"
  }, "Enter Dashboard \u2192")));
  return /*#__PURE__*/React.createElement(AppShell, {
    user: user,
    onLogout: handleLogout
  });
}
ReactDOM.createRoot(document.getElementById('root')).render(/*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(App, null), /*#__PURE__*/React.createElement(CursorSparkles, null)));