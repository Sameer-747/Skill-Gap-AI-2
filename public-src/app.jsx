const { useState, useEffect, useRef, useMemo, createContext, useContext } = React;

/* ============================ API CLIENT ============================ */

// Fired right after any action that we know creates a real server-side
// notification (interview completed, skill verified, project reviewed,
// resume analyzed) — Topbar listens for this so the bell badge updates the
// instant it happens, instead of waiting for its background poll or for the
// student to manually open the dropdown.
function pingNotifications(){ window.dispatchEvent(new Event('skillgap:notify')); }

function getToken(){ return localStorage.getItem('skillgap_token'); }
function setToken(t){ if(t) localStorage.setItem('skillgap_token', t); else localStorage.removeItem('skillgap_token'); }

async function api(path, opts={}){
  const headers = Object.assign({}, opts.headers);
  let body = opts.body;
  if(body && !(body instanceof FormData)){
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  const token = getToken();
  if(token) headers['Authorization'] = 'Bearer ' + token;
  const res = await fetch('/api' + path, { ...opts, headers, body });
  let data = null;
  try { data = await res.json(); } catch(e) { /* no body */ }
  if(!res.ok){
    const err = new Error((data && data.error) || ('Request failed: ' + res.status));
    err.status = res.status;
    throw err;
  }
  return data;
}

// Posts a JSON body and triggers a real browser download of the binary
// response (PDF/DOCX) — separate from api() since that always expects JSON back.
async function downloadFile(path, body, filename){
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if(token) headers['Authorization'] = 'Bearer ' + token;
  const res = await fetch('/api' + path, { method:'POST', headers, body: JSON.stringify(body) });
  if(!res.ok){
    let msg = 'Download failed: ' + res.status;
    try { const d = await res.json(); if(d && d.error) msg = d.error; } catch(e){}
    throw new Error(msg);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

/* ============================ SHARED UI ============================ */

function Btn({ children, onClick, variant='primary', className='', type='button', disabled }){
  const base = "px-5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
  const styles = {
    primary: "grad-bg text-white hover:brightness-110 hover:-translate-y-0.5 shadow-lg shadow-indigo-900/30",
    ghost: "glass glass-hover text-[--text]",
    subtle: "bg-white/5 hover:bg-white/10 text-[--text-dim] hover:text-white",
    danger: "bg-rose-500/10 hover:bg-rose-500/20 text-rose-300",
  };
  return <button type={type} disabled={disabled} onClick={onClick} className={`${base} ${styles[variant]} ${className}`}>{children}</button>;
}

function Card({ children, className='', hover=true, onClick, id }){
  return <div id={id} onClick={onClick} className={`glass ${hover ? 'glass-hover' : ''} rounded-2xl p-6 ${className}`}>{children}</div>;
}

function Chip({ children, tone='neutral' }){
  const tones = {
    neutral: "bg-white/5 text-[--text-dim] border-white/10",
    success: "bg-emerald-400/10 text-emerald-300 border-emerald-400/20",
    danger: "bg-rose-400/10 text-rose-300 border-rose-400/20",
    accent: "bg-indigo-400/10 text-indigo-300 border-indigo-400/20",
  };
  return <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${tones[tone]}`}>{children}</span>;
}

function ProgressBar({ value, tone='accent' }){
  const colors = { accent:'linear-gradient(90deg,#6D6DF5,#B366F5)', success:'#34D399', warning:'#FBBF24' };
  return (
    <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
      <div className="h-full rounded-full transition-all duration-700" style={{ width:`${value}%`, background:colors[tone] }}></div>
    </div>
  );
}

function PageHeader({ eyebrow, title, subtitle }){
  return (
    <div className="mb-8">
      {eyebrow && <div className="text-xs font-semibold tracking-widest uppercase text-indigo-300/70 mb-2">{eyebrow}</div>}
      <h1 className="font-display text-3xl font-bold text-white mb-1">{title}</h1>
      {subtitle && <p className="text-[--text-dim] text-sm">{subtitle}</p>}
    </div>
  );
}

function ScoreRing({ value, size=120 }){
  const r = (size-14)/2, c = 2*Math.PI*r;
  const pct = Math.max(0, Math.min(100, value||0))/100;
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size/2} cy={size/2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth="10" fill="none" />
      <circle cx={size/2} cy={size/2} r={r} stroke="url(#grad)" strokeWidth="10" fill="none"
        strokeDasharray={c} strokeDashoffset={c - pct*c} strokeLinecap="round" style={{ transition:'stroke-dashoffset 1s ease' }} />
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6D6DF5" /><stop offset="100%" stopColor="#B366F5" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function GoogleIcon({ size=18, className='' }){
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className}>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 8 3l6-6C34.9 5.1 29.7 3 24 3 12.4 3 3 12.4 3 24s9.4 21 21 21 21-9.4 21-21c0-1.4-.1-2.8-.4-4.5z"/>
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.4 18.9 12 24 12c3.1 0 5.8 1.1 8 3l6-6C34.9 5.1 29.7 3 24 3 16.1 3 9.2 7.4 6.3 14.7z"/>
      <path fill="#4CAF50" d="M24 45c5.6 0 10.7-2.1 14.5-5.6l-6.7-5.7C29.6 35.6 26.9 36.5 24 36.5c-5.2 0-9.6-3.3-11.3-8l-6.6 5.1C9.1 40.5 16 45 24 45z"/>
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.2 4.2-4.1 5.6l6.7 5.7C41.6 36 45 30.6 45 24c0-1.4-.1-2.8-.4-3.5z"/>
    </svg>
  );
}

function Spinner({ label }){
  return (
    <div className="text-center py-16">
      <div className="relative w-11 h-11 mx-auto mb-4">
        <div className="loader-ring absolute inset-0"></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <Icon name="sparkles" className="w-4 h-4 text-indigo-300 pulse-dot" />
        </div>
      </div>
      {label && <div className="text-[--text-dim] text-sm">{label}</div>}
    </div>
  );
}

function ErrorBanner({ message }){
  if(!message) return null;
  return <div className="mb-4 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm">{message}</div>;
}

/* ============================ LANDING ============================ */

function Landing({ onStart, notice }){
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 page-enter">
      {notice && <div className="max-w-xl w-full mb-6 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-sm text-center">{notice}</div>}
      <div className="glass rounded-full px-4 py-1.5 text-xs font-medium text-indigo-300 mb-6 flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 pulse-dot"></span> AI-Powered Career Platform
      </div>
      <h1 className="font-display text-5xl md:text-6xl font-extrabold text-center max-w-3xl leading-tight text-white">
        Close the gap between <span className="grad-text">where you are</span> and your dream job
      </h1>
      <p className="text-[--text-dim] text-lg mt-6 max-w-xl text-center">
        Upload your resume, get a real skill-gap analysis, a personalized roadmap, and track real job applications — all backed by a real account.
      </p>
      <div className="flex gap-4 mt-10">
        <Btn onClick={onStart} className="px-8 py-3.5 text-base">Get Started Free →</Btn>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-16 max-w-4xl w-full">
        {[['📄','Resume Analysis'],['🧬','Skill Gap Mapping'],['🗺️','Learning Roadmap'],['💼','Job Matching']].map(([icon,label])=>(
          <Card key={label} className="text-center py-6">
            <div className="text-3xl mb-2">{icon}</div>
            <div className="text-sm font-medium text-[--text-dim]">{label}</div>
          </Card>
        ))}
      </div>
    </div>
  );
}

/* ============================ REAL GOOGLE SIGN-IN ============================ */

// Polls for the Google Identity Services script (loaded via <script async
// defer> in index.html) since it may not be ready the instant this component
// mounts — real network load, not something we can fake being done with.
function waitForGoogleId(cb, triesLeft = 25){
  if(window.google && window.google.accounts && window.google.accounts.id){ cb(window.google); return; }
  if(triesLeft <= 0) return;
  setTimeout(()=> waitForGoogleId(cb, triesLeft - 1), 200);
}

function GoogleSignInButton({ onSignedIn, onError }){
  const btnRef = useRef(null);
  const [config, setConfig] = useState(null); // null = loading, else {enabled, clientId}
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api('/auth/google/config').then(cfg => { if(!cancelled) setConfig(cfg); }).catch(()=>{ if(!cancelled) setConfig({ enabled:false }); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if(!config || !config.enabled || rendered) return;
    waitForGoogleId((google) => {
      if(!btnRef.current) return;
      google.accounts.id.initialize({
        client_id: config.clientId,
        callback: async (response) => {
          try {
            // Real verification happens server-side against Google's own
            // public keys (routes/auth.js POST /google) — this credential is
            // just handed straight through, never trusted or decoded here.
            const data = await api('/auth/google', { method:'POST', body:{ credential: response.credential } });
            setToken(data.token);
            onSignedIn(data.user);
          } catch(e){ onError(e.message); }
        },
      });
      google.accounts.id.renderButton(btnRef.current, { theme:'filled_black', size:'large', shape:'pill', width: 336, text:'continue_with', logo_alignment:'left' });
      setRendered(true);
    });
  }, [config, rendered]);

  if(config && !config.enabled){
    return <div className="text-xs text-[--text-faint] text-center py-3 px-4 rounded-xl bg-white/5 border border-white/10">Google Sign-In isn't configured on this server (missing GOOGLE_CLIENT_ID).</div>;
  }
  return (
    <div className="flex justify-center min-h-[44px] transition-transform hover:scale-[1.02]">
      <div ref={btnRef} className="rounded-full overflow-hidden shadow-lg shadow-black/30 ring-1 ring-white/10" />
    </div>
  );
}

/* ============================ AUTH ============================ */

function AuthScreen({ onAuthed }){
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name:'', email:'', password:'', confirm:'' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm(f=>({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if(mode==='register' && form.password !== form.confirm){ setError('Passwords do not match'); return; }
    setLoading(true);
    try {
      const path = mode==='login' ? '/auth/login' : '/auth/register';
      const body = mode==='login' ? { email:form.email, password:form.password } : { name:form.name, email:form.email, password:form.password };
      const data = await api(path, { method:'POST', body });
      setToken(data.token);
      onAuthed(data.user);
    } catch(err){
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 page-enter">
      <Card className="w-full max-w-md p-8" hover={false}>
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-2xl grad-bg mx-auto mb-4 flex items-center justify-center text-xl font-bold glow-sm">S</div>
          <h2 className="font-display text-2xl font-bold text-white">{mode==='login' ? 'Welcome back' : 'Create your account'}</h2>
          <p className="text-[--text-dim] text-sm mt-1">{mode==='login' ? 'Log in to continue your journey' : 'Start closing your skill gaps today'}</p>
        </div>
        <ErrorBanner message={error} />
        <form onSubmit={submit} className="space-y-4">
          {mode==='register' && (
            <label className="block">
              <span className="text-xs font-medium text-[--text-dim] mb-1.5 block">Full Name</span>
              <input required value={form.name} onChange={set('name')} placeholder="Sameer Shaik" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:border-indigo-400/50" />
            </label>
          )}
          <label className="block">
            <span className="text-xs font-medium text-[--text-dim] mb-1.5 block">Email</span>
            <input required type="email" value={form.email} onChange={set('email')} placeholder="you@college.edu" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:border-indigo-400/50" />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[--text-dim] mb-1.5 block">Password</span>
            <input required type="password" value={form.password} onChange={set('password')} placeholder="At least 6 characters" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:border-indigo-400/50" />
          </label>
          {mode==='register' && (
            <label className="block">
              <span className="text-xs font-medium text-[--text-dim] mb-1.5 block">Confirm Password</span>
              <input required type="password" value={form.confirm} onChange={set('confirm')} placeholder="••••••••" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:border-indigo-400/50" />
            </label>
          )}
          <Btn type="submit" disabled={loading} className="w-full py-3">{loading ? 'Please wait…' : (mode==='login' ? 'Log In' : 'Register')}</Btn>
        </form>
        <div className="flex items-center gap-3 my-5"><div className="h-px bg-white/10 flex-1"></div><span className="text-xs text-[--text-faint]">or</span><div className="h-px bg-white/10 flex-1"></div></div>
        <GoogleSignInButton onSignedIn={onAuthed} onError={setError} />
        <p className="text-center text-sm text-[--text-dim] mt-6">
          {mode==='login' ? "Don't have an account? " : "Already have an account? "}
          <button className="text-indigo-300 font-medium hover:underline" onClick={()=>{setMode(mode==='login'?'register':'login'); setError('');}}>
            {mode==='login' ? 'Register' : 'Log In'}
          </button>
        </p>
      </Card>
    </div>
  );
}

/* ============================ ONBOARDING ============================ */

// Defined at module scope (not inside OnboardingProfile) so its identity stays
// stable across renders — otherwise React remounts the <input> on every
// keystroke and the field loses focus after a single character.
function ProfileField({ label, k, value, onChange, placeholder, required }){
  return (
    <label className="block">
      <span className="text-xs font-medium text-[--text-dim] mb-1.5 block">{label}</span>
      <input required={required} value={value} onChange={onChange} placeholder={placeholder}
        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:border-indigo-400/50" />
    </label>
  );
}

function OnboardingProfile({ onNext }){
  const [form, setForm] = useState({ rollNumber:'', college:'', department:'', graduationYear:'', cgpa:'', preferredLocation:'', currentSkills:'' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setForm(f=>({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      await api('/profile', { method:'PUT', body: {
        rollNumber: form.rollNumber, college: form.college, department: form.department,
        graduationYear: form.graduationYear, cgpa: form.cgpa, preferredLocation: form.preferredLocation,
        currentSkills: form.currentSkills.split(',').map(s=>s.trim()).filter(Boolean),
      }});
      onNext();
    } catch(err){ setError(err.message); } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 page-enter">
      <Card className="w-full max-w-2xl p-8" hover={false}>
        <PageHeader eyebrow="Step 1 of 2" title="Complete your profile" subtitle="Saved to your real account — this drives your skill gap and job matches." />
        <ErrorBanner message={error} />
        <form onSubmit={submit} className="grid grid-cols-2 gap-4">
          <ProfileField label="Roll Number" value={form.rollNumber} onChange={set('rollNumber')} placeholder="21A91A0501" />
          <ProfileField label="College" value={form.college} onChange={set('college')} placeholder="XYZ Institute of Technology" />
          <ProfileField label="Department / Branch" value={form.department} onChange={set('department')} placeholder="Computer Science" />
          <ProfileField label="Graduation Year" value={form.graduationYear} onChange={set('graduationYear')} placeholder="2026" />
          <ProfileField label="CGPA" value={form.cgpa} onChange={set('cgpa')} placeholder="8.4" />
          <ProfileField label="Preferred Location" value={form.preferredLocation} onChange={set('preferredLocation')} placeholder="Hyderabad" />
          <div className="col-span-2">
            <span className="text-xs font-medium text-[--text-dim] mb-1.5 block">Current Skills (comma-separated)</span>
            <input value={form.currentSkills} onChange={set('currentSkills')} placeholder="Python, SQL, Machine Learning"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:border-indigo-400/50" />
          </div>
          <div className="col-span-2"><Btn type="submit" disabled={loading} className="w-full py-3 mt-2">{loading ? 'Saving…' : 'Continue →'}</Btn></div>
        </form>
      </Card>
    </div>
  );
}

function OnboardingCareer({ onNext }){
  const [careers, setCareers] = useState([]);
  const [sel, setSel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(()=>{ api('/profile/careers').then(d=>{ setCareers(d.careers); setLoading(false); }).catch(e=>{ setError(e.message); setLoading(false); }); }, []);

  const confirm = async () => {
    setSaving(true); setError('');
    try {
      await api('/profile/career', { method:'PUT', body:{ careerId: sel } });
      onNext();
    } catch(e){ setError(e.message); } finally { setSaving(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 page-enter">
      <div className="w-full max-w-3xl">
        <PageHeader eyebrow="Step 2 of 2" title="Select your dream career" subtitle="Your roadmap, resources, and job matches will be computed from this in real time." />
        <ErrorBanner message={error} />
        {loading ? <Spinner /> : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
            {careers.map(c=>(
              <button key={c.id} onClick={()=>setSel(c.id)}
                className={`glass glass-hover rounded-2xl p-5 text-left transition-all ${sel===c.id ? 'ring-2 ring-indigo-400/60 bg-white/[0.08]' : ''}`}>
                <div className="text-2xl mb-2">{c.icon}</div>
                <div className="font-semibold text-white text-sm">{c.title}</div>
                <div className="text-xs text-[--text-dim] mt-1">{c.desc}</div>
              </button>
            ))}
          </div>
        )}
        <Btn disabled={!sel || saving} onClick={confirm} className="w-full py-3">{saving ? 'Saving…' : 'Continue to Resume Upload →'}</Btn>
      </div>
    </div>
  );
}

/* ============================ PROCTORED PLACEMENT ASSESSMENT ============================ */

// Real TensorFlow.js + BlazeFace face-presence detection, loaded lazily only
// once the student actually starts the assessment (tf.min.js alone is
// ~1.5MB) — same lazy vendor-script pattern as loadSqlJs() above. The model
// graph/weights are fetched live from TF-Hub the first time this runs, so it
// needs real internet access on the student's machine.
let faceModelPromise = null;
function loadFaceModel(){
  if(faceModelPromise) return faceModelPromise;
  const loadScript = (src) => new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('Failed to load ' + src));
    document.body.appendChild(s);
  });
  faceModelPromise = (async () => {
    if(!window.tf) await loadScript('/vendor/tf.min.js');
    if(!window.blazeface) await loadScript('/vendor/blazeface.min.umd.js');
    return window.blazeface.load();
  })();
  return faceModelPromise;
}

const ASSESSMENT_LANGUAGES = ['Python', 'Java', 'C', 'C++', 'C#'];

// One language's real quiz-or-self-declare flow, same shape as
// SkillQuizModal but rendered inline inside the proctored assessment page
// rather than as a modal.
function AssessmentQuiz({ language, onDone }){
  const [state, setState] = useState('loading'); // loading | quiz | self-declared | grading | result | error
  const [questions, setQuestions] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/assessment/'+encodeURIComponent(language)+'/quiz', { method:'POST' })
      .then(d => {
        if(d.mode==='self-declared'){ setState('self-declared'); return; }
        setQuestions(d.questions); setState('quiz');
      })
      .catch(e => { setError(e.message); setState('error'); });
  }, [language]);

  const submitQuiz = async () => {
    setState('grading'); setError('');
    try {
      const answersArr = questions.map((_,i)=> answers[i] ?? -1);
      const d = await api('/assessment/'+encodeURIComponent(language)+'/quiz/submit', { method:'POST', body:{ answers: answersArr } });
      setResult(d);
      setState('result');
    } catch(e){ setError(e.message); setState('error'); }
  };

  const submitSelfDeclare = async (level) => {
    setState('grading'); setError('');
    try {
      const d = await api('/assessment/'+encodeURIComponent(language)+'/self-declare', { method:'POST', body:{ level } });
      setResult({ level: d.level, source:'self-declared' });
      setState('result');
    } catch(e){ setError(e.message); setState('error'); }
  };

  return (
    <Card hover={false} className="p-6">
      <h3 className="font-display font-semibold text-white mb-1">{language}</h3>
      <ErrorBanner message={error} />

      {state==='loading' && <Spinner label={'Generating a real ' + language + ' quiz…'} />}

      {state==='quiz' && questions && (
        <div className="space-y-5">
          <div className="text-sm text-[--text-dim]">Answer honestly — this sets your real starting knowledge level for {language}.</div>
          {questions.map((q,i)=>(
            <div key={i}>
              <div className="text-sm text-white font-medium mb-2">{i+1}. {q.question}</div>
              <div className="space-y-1.5">
                {q.options.map((opt,oi)=>(
                  <label key={oi} className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm cursor-pointer ${answers[i]===oi?'bg-indigo-400/20 text-white':'bg-white/5 text-[--text-dim] hover:bg-white/10'}`}>
                    <input type="radio" name={`aq${i}`} className="accent-indigo-400" checked={answers[i]===oi} onChange={()=>setAnswers(prev=>({...prev,[i]:oi}))} />
                    {opt}
                  </label>
                ))}
              </div>
            </div>
          ))}
          <Btn onClick={submitQuiz} disabled={Object.keys(answers).length < questions.length} className="w-full">Submit {language} Quiz</Btn>
        </div>
      )}

      {state==='self-declared' && (
        <div className="space-y-4">
          <div className="text-sm text-[--text-dim] bg-white/5 rounded-xl p-3">AI is off right now, so there's no auto-generated quiz — honestly self-report your level in {language}:</div>
          <div className="flex gap-2">
            {['Beginner','Intermediate','Advanced'].map(l => (
              <Btn key={l} variant="subtle" className="flex-1" onClick={()=>submitSelfDeclare(l)}>{l}</Btn>
            ))}
          </div>
        </div>
      )}

      {state==='grading' && <Spinner />}

      {state==='result' && result && (
        <div className="text-center py-4">
          <div className="text-3xl mb-2">✅</div>
          <div className="text-white font-semibold mb-1">
            {result.level}{typeof result.score === 'number' ? ` (${result.score}%)` : ' — self-declared'}
          </div>
          <Btn className="mt-4" onClick={()=>onDone(result)}>Continue →</Btn>
        </div>
      )}
    </Card>
  );
}

// The mandatory, proctored onboarding gate: fullscreen + camera required,
// real per-language quizzes, and a hard invalidate-and-logout if the student
// leaves fullscreen, switches tabs/apps, or the camera can't see a face for
// too long. Browsers can only *detect* these things, not physically prevent
// them — that limitation is disclosed to the student up front.
function OnboardingAssessment({ onNext, onInvalidated }){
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

  const toggleLang = (l) => setSelected(prev => prev.includes(l) ? prev.filter(x=>x!==l) : [...prev, l]);

  const cleanupMedia = () => {
    if(streamRef.current){ streamRef.current.getTracks().forEach(t=>t.stop()); streamRef.current = null; }
    if(document.fullscreenElement){ document.exitFullscreen().catch(()=>{}); }
  };

  const invalidate = async (reason) => {
    if(invalidatedRef.current) return;
    invalidatedRef.current = true;
    cleanupMedia();
    try { await api('/assessment/invalidate', { method:'POST' }); } catch(e){ /* best effort */ }
    setToken(null);
    onInvalidated(reason);
  };

  // Violation detection — only armed once the proctored window is actually
  // live (fullscreen + camera granted), never during the intro screen.
  useEffect(() => {
    const active = phase==='face-check' || phase==='quiz' || phase==='between';
    if(!active) return;

    const onVisibility = () => {
      if(document.hidden) invalidate("You switched tabs or minimized the window during the proctored assessment, so this attempt was discarded and you've been signed out. Log back in to try again.");
    };
    const onBlur = () => {
      invalidate("The assessment window lost focus during the test, so this attempt was discarded and you've been signed out. Log back in to try again.");
    };
    const onFullscreenChange = () => {
      if(!document.fullscreenElement) invalidate("You exited fullscreen during the proctored assessment, so this attempt was discarded and you've been signed out. Log back in to try again.");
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
    const active = phase==='face-check' || phase==='quiz' || phase==='between';
    if(!active || !modelRef.current || !videoRef.current) return;
    let stopped = false;
    const tick = async () => {
      if(stopped) return;
      try {
        const preds = await modelRef.current.estimateFaces(videoRef.current, false);
        const hasFace = preds && preds.length > 0;
        setFaceOk(hasFace);
        noFaceStreakRef.current = hasFace ? 0 : noFaceStreakRef.current + 1;
        if(noFaceStreakRef.current >= 6){ // ~9s of no face visible
          invalidate("No face was visible to the camera for too long during the proctored assessment, so this attempt was discarded and you've been signed out. Log back in to try again, and make sure your face stays in view.");
          return;
        }
      } catch(e) { /* transient inference hiccup — ignore this tick */ }
      if(!stopped) setTimeout(tick, 1500);
    };
    tick();
    return () => { stopped = true; };
  }, [phase]);

  useEffect(() => {
    if(phase==='quiz' && !current && queue.length>0) setCurrent(queue[0]);
  }, [phase, queue, current]);

  const start = async () => {
    if(selected.length===0){ setError('Pick at least one language to be assessed on.'); return; }
    setError(''); setPhase('starting');
    try {
      await document.documentElement.requestFullscreen();
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      if(videoRef.current){ videoRef.current.srcObject = stream; await videoRef.current.play(); }
      modelRef.current = await loadFaceModel();
      setQueue(selected);
      setPhase('face-check');
      setTimeout(() => setPhase('quiz'), 1500);
    } catch(e){
      cleanupMedia();
      setError('Could not start the proctored assessment: ' + e.message + '. Camera access and fullscreen are both required to continue.');
      setPhase('intro');
    }
  };

  const onLanguageDone = () => {
    const rest = queue.slice(1);
    setQueue(rest);
    setCurrent(null);
    if(rest.length===0) finish(); else setPhase('quiz');
  };

  const finish = async () => {
    setPhase('between');
    try { await api('/assessment/complete', { method:'POST' }); } catch(e){ /* status endpoint will just show incomplete */ }
    cleanupMedia();
    setPhase('done');
    setTimeout(onNext, 1000);
  };

  // The <video> element stays mounted at this exact same tree position for
  // every phase (just hidden/shown + repositioned via CSS) so the camera
  // stream stays attached across phase transitions — if it were in a
  // different JSX position per phase, React would remount a fresh <video>
  // node each time and drop the live stream.
  const live = phase==='face-check' || phase==='quiz' || phase==='between';

  return (
    <div className="min-h-screen page-enter">
      <video ref={videoRef} muted playsInline
        className={live ? 'fixed top-4 right-4 w-14 h-10 rounded-md object-cover bg-black z-50 border border-white/20' : 'hidden'} />

      {phase==='intro' && (
        <div className="min-h-screen flex items-center justify-center px-6">
          <Card className="w-full max-w-2xl p-8" hover={false}>
            <PageHeader eyebrow="Before you begin" title="Proctored language placement test"
              subtitle="A short, real quiz to find out which languages you actually know and how well — this happens once, before you can use the rest of the app." />
            <ErrorBanner message={error} />
            <div className="bg-white/5 rounded-xl p-4 text-sm text-[--text-dim] mb-5 space-y-2">
              <div>This test runs in fullscreen with your camera on for a basic face-presence check. If you exit fullscreen, switch tabs or apps, or the camera can't see a face for too long, the attempt is discarded and you'll be signed out — no result is recorded.</div>
              <div className="text-xs">Note: your browser can only detect these things, not physically stop them — please don't leave this tab once you start.</div>
            </div>
            <div className="mb-6">
              <span className="text-xs font-medium text-[--text-dim] mb-2 block">Which languages do you want to be assessed on?</span>
              <div className="flex flex-wrap gap-2">
                {ASSESSMENT_LANGUAGES.map(l => (
                  <button key={l} onClick={()=>toggleLang(l)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all ${selected.includes(l) ? 'grad-bg text-white border-transparent' : 'bg-white/5 text-[--text-dim] border-white/10 hover:bg-white/10'}`}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <Btn onClick={start} className="w-full py-3">Enable Camera &amp; Start Fullscreen Test →</Btn>
          </Card>
        </div>
      )}

      {phase==='starting' && <div className="min-h-screen flex items-center justify-center"><Spinner label="Requesting camera and fullscreen access…" /></div>}

      {phase==='done' && <div className="min-h-screen flex items-center justify-center"><Spinner label="Assessment complete — loading your dashboard…" /></div>}

      {live && (
        <div className="px-6 py-10">
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center justify-between mb-6 glass rounded-xl px-4 py-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-rose-300">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-400 pulse-dot"></span> PROCTORED — stay in fullscreen, keep this tab active
              </div>
              <span className={`text-xs font-medium ${faceOk===false ? 'text-amber-300' : 'text-emerald-300'}`}>
                {faceOk===false ? 'No face detected' : 'Face detected'}
              </span>
            </div>

            {phase==='face-check' && <Spinner label="Checking your camera…" />}
            {(phase==='quiz' || phase==='between') && current && (
              <AssessmentQuiz key={current} language={current} onDone={onLanguageDone} />
            )}
            {phase==='between' && !current && <Spinner label="Saving your results…" />}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================ APP SHELL ============================ */

// Crisp stroke-based SVG icons (Lucide-style path data, MIT-licensed icon
// set) rendered inline — no icon font or extra network request, and much
// crisper at any size than emoji, which render inconsistently across OSes.
const ICON_PATHS = {
  home: <><path d="M3 9.5 12 3l9 6.5" /><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" /></>,
  'file-text': <><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2Z" /><path d="M14 2v6h6" /><path d="M16 13H8" /><path d="M16 17H8" /><path d="M10 9H8" /></>,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" /></>,
  map: <><path d="M3 6.5 9 4l6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5Z" /><path d="M9 4v13.5" /><path d="M15 6.5V20" /></>,
  'book-open': <><path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2Z" /><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7Z" /></>,
  wrench: <><path d="m14.7 6.3 3 3L21.4 6a5 5 0 0 1-6.6 6.6l-7.3 7.3a2 2 0 1 1-2.8-2.8l7.3-7.3A5 5 0 0 1 18 2.6l-3.3 3.7Z" /></>,
  terminal: <><polyline points="4,17 10,11 4,5" /><line x1="12" y1="19" x2="20" y2="19" /></>,
  edit: <><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4Z" /></>,
  mic: <><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10v1a7 7 0 0 0 14 0v-1" /><line x1="12" y1="19" x2="12" y2="22" /><line x1="8" y1="22" x2="16" y2="22" /></>,
  'help-circle': <><circle cx="12" cy="12" r="9" /><path d="M9.2 9a3 3 0 0 1 5.6 1.5c0 2-2.8 2.5-2.8 4.5" /><line x1="12" y1="17.5" x2="12" y2="17.6" /></>,
  building: <><rect x="4" y="3" width="10" height="18" rx="1" /><path d="M14 8h6v13h-6" /><line x1="7" y1="7" x2="7" y2="7" /><line x1="11" y1="7" x2="11" y2="7" /><line x1="7" y1="11" x2="7" y2="11" /><line x1="11" y1="11" x2="11" y2="11" /><line x1="7" y1="15" x2="7" y2="15" /><line x1="11" y1="15" x2="11" y2="15" /></>,
  briefcase: <><rect x="2" y="7" width="20" height="13" rx="2" /><path d="M16 20V6a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v14" /><line x1="2" y1="12" x2="22" y2="12" /></>,
  bookmark: <><path d="M18 21 12 16l-6 5V4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5Z" /></>,
  sparkles: <><path d="m12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6Z" /><path d="M5 3v3.5" /><path d="M3.3 4.8h3.4" /><path d="M18.5 16v3.5" /><path d="M16.8 17.8h3.4" /></>,
  'trending-up': <><polyline points="3,17 10,10 14,14 21,6" /><polyline points="15,6 21,6 21,12" /></>,
  mail: <><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 6-10 7L2 6" /></>,
  send: <><line x1="21" y1="3" x2="10.5" y2="13.5" /><path d="M21 3 14.5 21l-3.5-7.5L3 10Z" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M3 20v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1" /><path d="M16 4.3a3.5 3.5 0 0 1 0 6.9" /><path d="M20 20v-1a5 5 0 0 0-3.2-4.7" /></>,
  link: <><path d="M9.5 15.5 15.5 9.5" /><path d="M8 17H6.5a4.5 4.5 0 0 1 0-9H8" /><path d="M16 7h1.5a4.5 4.5 0 0 1 0 9H16" /></>,
  'log-out': <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16,17 21,12 16,7" /><line x1="21" y1="12" x2="9" y2="12" /></>,
  'chevron-left': <polyline points="15,18 9,12 15,6" />,
  'chevron-right': <polyline points="9,18 15,12 9,6" />,
  search: <><circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 6.5-2.5 8.5-2.5 8.5h17S18 14.5 18 8Z" /><path d="M13.7 20.5a2 2 0 0 1-3.4 0" /></>,
  x: <><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>,
  phone: <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z" />,
  pin: <><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0Z" /><circle cx="12" cy="10" r="3" /></>,
};

function Icon({ name, className='w-[18px] h-[18px]' }){
  const paths = ICON_PATHS[name];
  if(!paths) return null;
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      {paths}
    </svg>
  );
}

const NAV = [
  { id:'dashboard', label:'Dashboard', icon:'home', group:'Overview' },
  { id:'resume', label:'Resume Analysis', icon:'file-text', group:'Career Readiness' },
  { id:'skillgap', label:'Skill Gap', icon:'target', group:'Career Readiness' },
  { id:'roadmap', label:'Roadmap', icon:'map', group:'Career Readiness' },
  { id:'resources', label:'Study Resources', icon:'book-open', group:'Career Readiness' },
  { id:'projects', label:'Projects', icon:'wrench', group:'Career Readiness' },
  { id:'coding', label:'Coding Practice', icon:'terminal', group:'Career Readiness' },
  { id:'interview', label:'Mock Interview', icon:'mic', group:'Interview Prep' },
  { id:'prep', label:'Interview Prep', icon:'help-circle', group:'Interview Prep' },
  { id:'companies', label:'Company Prep', icon:'building', group:'Interview Prep' },
  { id:'jobs', label:'Job Recommendations', icon:'briefcase', group:'Job Search' },
  { id:'tracker', label:'Job Tracker', icon:'bookmark', group:'Job Search' },
  { id:'mentor', label:'AI Career Mentor', icon:'sparkles', group:'AI Tools & Documents' },
  { id:'career-outlook', label:'Career & Salary', icon:'trending-up', group:'AI Tools & Documents' },
  { id:'builder', label:'Resume Builder', icon:'edit', group:'AI Tools & Documents' },
  { id:'coverletter', label:'Cover Letter', icon:'mail', group:'AI Tools & Documents' },
  { id:'emailgen', label:'Email Generator', icon:'send', group:'AI Tools & Documents' },
  { id:'networking', label:'Networking', icon:'users', group:'AI Tools & Documents' },
  { id:'profileanalysis', label:'Profile Analysis', icon:'link', group:'AI Tools & Documents' },
];
const NAV_GROUPS = ['Overview', 'Career Readiness', 'Interview Prep', 'Job Search', 'AI Tools & Documents'];

function Sidebar({ page, setPage, collapsed, setCollapsed, onLogout }){
  return (
    <aside className={`h-screen sticky top-0 glass border-r border-white/5 flex flex-col transition-all duration-300 ${collapsed?'w-[76px]':'w-64'} shrink-0`}>
      <div className="flex items-center gap-3 px-5 py-5">
        <div className="w-9 h-9 rounded-xl grad-bg flex items-center justify-center font-bold glow-sm shrink-0">S</div>
        {!collapsed && <span className="font-display font-bold text-white">SkillGap AI</span>}
      </div>
      <nav className="flex-1 overflow-y-auto scrollbar-thin px-3 space-y-4 pb-3">
        {NAV_GROUPS.map(group=>(
          <div key={group}>
            {!collapsed && <div className="px-3 mb-1.5 text-[10px] font-semibold tracking-wider text-[--text-faint] uppercase">{group}</div>}
            <div className="space-y-0.5">
              {NAV.filter(item=>item.group===group).map(item=>{
                const active = page===item.id;
                return (
                  <button key={item.id} onClick={()=>setPage(item.id)} title={collapsed ? item.label : undefined}
                    className={`group relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${active ? 'grad-bg text-white shadow-lg shadow-indigo-900/30' : 'text-[--text-dim] hover:bg-white/5 hover:text-white hover:translate-x-0.5'}`}>
                    {active && !collapsed && <span className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-3 w-1 h-5 rounded-full bg-white/90"></span>}
                    <Icon name={item.icon} className={`w-[18px] h-[18px] shrink-0 transition-transform ${active ? '' : 'group-hover:scale-110'}`} />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="p-3 border-t border-white/5 space-y-1">
        <button onClick={onLogout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-rose-300 hover:bg-rose-500/10 transition-colors">
          <Icon name="log-out" className="w-[18px] h-[18px] shrink-0" />{!collapsed && <span>Log out</span>}
        </button>
        <button onClick={()=>setCollapsed(!collapsed)} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-[--text-dim] hover:bg-white/5 hover:text-white transition-colors">
          <Icon name={collapsed ? 'chevron-right' : 'chevron-left'} className="w-[18px] h-[18px] shrink-0" />{!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  );
}

function Topbar({ user, career, onSearchSelect }){
  const [notifs, setNotifs] = useState([]);
  const [show, setShow] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchTimer = useRef(null);
  const searchBoxRef = useRef(null);
  const notifBoxRef = useRef(null);

  const refreshNotifs = () => api('/notifications').then(d=>setNotifs(d.notifications)).catch(()=>{});
  // Real events (skill verified, resume analyzed, interview completed, etc.)
  // happen anywhere in the app, not just while the bell is open — poll
  // periodically so the badge count reflects them without needing a full
  // page reload, and always refresh the instant the dropdown is opened.
  useEffect(()=>{
    refreshNotifs();
    const t = setInterval(refreshNotifs, 45000);
    window.addEventListener('skillgap:notify', refreshNotifs);
    return ()=>{ clearInterval(t); window.removeEventListener('skillgap:notify', refreshNotifs); };
  }, []);
  const unreadCount = notifs.filter(n=>!n.read).length;
  const markNotifRead = (n) => {
    if(!n.read && typeof n.id === 'number') {
      setNotifs(prev => prev.map(x => x===n ? { ...x, read:true } : x)); // optimistic — feels instant
      api('/notifications/'+n.id+'/read', { method:'POST' }).catch(()=>{});
    }
    setShow(false);
  };
  const deleteNotif = (e, n) => {
    e.stopPropagation(); // don't also trigger markNotifRead/close on the row
    setNotifs(prev => prev.filter(x => x !== n)); // optimistic
    api('/notifications/'+n.id, { method:'DELETE' }).catch(()=>{});
  };

  useEffect(()=>{
    clearTimeout(searchTimer.current);
    if(!q.trim()){ setResults(null); setSearching(false); return; }
    setSearching(true);
    searchTimer.current = setTimeout(()=>{
      api('/search?q=' + encodeURIComponent(q.trim()))
        .then(d=>{ setResults(d); setSearching(false); })
        .catch(()=>{ setResults({ skills:[], companies:[], jobs:[] }); setSearching(false); });
    }, 250);
    return ()=>clearTimeout(searchTimer.current);
  }, [q]);

  useEffect(()=>{
    const onDocClick = (e) => {
      if(searchBoxRef.current && !searchBoxRef.current.contains(e.target)) setSearchOpen(false);
      if(notifBoxRef.current && !notifBoxRef.current.contains(e.target)) setShow(false);
    };
    const onKeyDown = (e) => { if(e.key==='Escape'){ setSearchOpen(false); setShow(false); } };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return ()=>{ document.removeEventListener('mousedown', onDocClick); document.removeEventListener('keydown', onKeyDown); };
  }, []);

  const pick = (result) => {
    if(onSearchSelect) onSearchSelect(result);
    setQ(''); setResults(null); setSearchOpen(false);
  };

  const hasResults = !!(results && (results.skills.length + results.companies.length + results.jobs.length) > 0);

  return (
    <>
    <div className="sticky top-0 z-20 glass border-b border-white/5 px-6 py-3.5 flex items-center justify-between backdrop-blur-xl">
      <div className="relative w-80 max-w-[40vw]" ref={searchBoxRef}>
        <input
          value={q}
          onChange={e=>{ setQ(e.target.value); setSearchOpen(true); }}
          onFocus={()=>{ if(q.trim()) setSearchOpen(true); }}
          onKeyDown={e=>{ if(e.key==='Escape') setSearchOpen(false); }}
          placeholder="Search skills, companies, jobs..."
          className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-8 py-2 text-sm text-white focus:border-indigo-400/50 focus:bg-white/[0.07]" />
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[--text-faint]"><Icon name="search" className="w-4 h-4" /></span>
        {q && (
          <button onClick={()=>{ setQ(''); setResults(null); setSearchOpen(false); }} title="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[--text-faint] hover:text-white transition-colors">
            <Icon name="x" className="w-3.5 h-3.5" />
          </button>
        )}

        {searchOpen && q.trim() && (
          <div className="search-dropdown absolute left-0 mt-2 w-[26rem] max-w-[85vw] rounded-2xl p-2 max-h-[28rem] overflow-y-auto scrollbar-thin z-30">
            {searching && <div className="px-3 py-6 text-sm text-[--text-faint] text-center">Searching…</div>}
            {!searching && !hasResults && (
              <div className="px-3 py-6 text-sm text-[--text-faint] text-center">
                <Icon name="search" className="w-5 h-5 mx-auto mb-2 opacity-40" />
                No matches for "{q}"
              </div>
            )}
            {!searching && results && results.skills.length>0 && (
              <div className="search-group px-1 py-1.5">
                <div className="px-2 pb-1.5 text-[10px] font-semibold tracking-wider text-[--text-faint] uppercase">Skills</div>
                {results.skills.map(r=>(
                  <button key={'skill-'+r.name} onClick={()=>pick(r)} className="search-result-btn w-full flex items-center gap-3 px-2 py-2 rounded-xl text-left text-sm text-white">
                    <span className="search-icon-chip"><Icon name="book-open" className="w-4 h-4" /></span>
                    <span className="truncate">{r.name}</span>
                  </button>
                ))}
              </div>
            )}
            {!searching && results && results.companies.length>0 && (
              <div className="search-group px-1 py-1.5">
                <div className="px-2 pb-1.5 text-[10px] font-semibold tracking-wider text-[--text-faint] uppercase">Companies</div>
                {results.companies.map(r=>(
                  <button key={'company-'+r.name} onClick={()=>pick(r)} className="search-result-btn w-full flex items-center gap-3 px-2 py-2 rounded-xl text-left text-sm">
                    <span className="search-icon-chip"><Icon name="building" className="w-4 h-4" /></span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-white truncate">{r.name}</span>
                      <span className="block text-xs text-[--text-faint]">{r.salary}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
            {!searching && results && results.jobs.length>0 && (
              <div className="search-group px-1 py-1.5">
                <div className="px-2 pb-1.5 text-[10px] font-semibold tracking-wider text-[--text-faint] uppercase">Jobs</div>
                {results.jobs.map(r=>(
                  <button key={'job-'+r.id} onClick={()=>pick(r)} className="search-result-btn w-full flex items-center gap-3 px-2 py-2 rounded-xl text-left text-sm">
                    <span className="search-icon-chip"><Icon name="briefcase" className="w-4 h-4" /></span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-white truncate">{r.role}</span>
                      <span className="block text-xs text-[--text-faint] truncate">{r.company} · {r.location}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <div className="flex items-center gap-4">
        <div className="relative" ref={notifBoxRef}>
          <button onClick={()=>{ setShow(v=>!v); refreshNotifs(); }} className="relative w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-[--text-dim] hover:text-white transition-colors">
            <Icon name="bell" className="w-[18px] h-[18px]" />
            {unreadCount>0 && <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-[10px] flex items-center justify-center font-bold text-white">{unreadCount}</span>}
          </button>
          {show && (
            <div className="search-dropdown absolute right-0 mt-2 w-80 rounded-2xl p-2 max-h-96 overflow-y-auto scrollbar-thin">
              {notifs.length===0 && <div className="px-3 py-4 text-sm text-[--text-faint] text-center">No notifications yet</div>}
              {notifs.map((n)=>(
                <div key={n.id} onClick={()=>markNotifRead(n)} className={`search-result-btn px-3 py-2.5 rounded-xl text-sm cursor-pointer group ${!n.read ? 'bg-indigo-400/5' : ''}`}>
                  <div className="flex items-start gap-2">
                    {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5 shrink-0"></span>}
                    <div className="flex-1 min-w-0">
                  <div className="text-white font-medium">{n.title}</div>
                  <div className="text-[--text-dim] text-xs mt-0.5">{new Date(n.created_at).toLocaleString()}</div>
                    </div>
                    {typeof n.id === 'number' && (
                      <button onClick={(e)=>deleteNotif(e, n)} title="Dismiss" className="opacity-0 group-hover:opacity-100 shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[--text-faint] hover:text-white hover:bg-white/10 transition-opacity">✕</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <button onClick={()=>setProfileOpen(true)} title="View your profile"
          className="flex items-center gap-2.5 pl-3 border-l border-white/10 hover:bg-white/5 rounded-xl pr-2 py-1 transition-colors">
          <div className="w-8 h-8 rounded-full grad-bg flex items-center justify-center text-xs font-bold shrink-0">{user.name?.[0] || 'S'}</div>
          <div className="hidden md:block text-left">
            <div className="text-sm font-medium text-white leading-tight">{user.name || 'Student'}</div>
            <div className="text-xs text-[--text-faint] leading-tight">{career?.title || 'Career Explorer'}</div>
          </div>
        </button>
      </div>
    </div>
    {/* Rendered as a sibling of the topbar bar, not a descendant — the topbar
        itself has backdrop-filter (.glass), which creates a containing block
        for position:fixed children and would trap this modal inside the
        topbar's small bounding box instead of the real viewport. */}
    {profileOpen && <ProfileModal user={user} onClose={()=>setProfileOpen(false)} />}
    </>
  );
}

function ProfileDetail({ label, value }){
  return (
    <div>
      <div className="text-[--text-faint] text-xs">{label}</div>
      <div className="text-white text-sm mt-0.5">{value || '—'}</div>
    </div>
  );
}

// Real "full profile" view: pulls the student's actual onboarding profile
// (education, location, self-listed skills) plus their live skill-gap match
// for their chosen domain — shown as a donut/pie readiness percentage, the
// same visual language as the Dashboard's readiness ring.
function ProfileModal({ user, onClose }){
  const [profile, setProfile] = useState(null);
  const [gap, setGap] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(()=>{
    Promise.all([api('/profile'), api('/skills/gap')])
      .then(([p, g])=>{ setProfile(p.profile); setGap(g); })
      .catch(e=>setError(e.message))
      .finally(()=>setLoading(false));
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 overflow-y-auto scrollbar-thin" onClick={onClose}>
      <div className="min-h-screen flex items-center justify-center p-4">
        <div onClick={e=>e.stopPropagation()} className="max-w-lg w-full my-8">
          <div className="modal-panel rounded-2xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-display font-semibold text-white text-lg">Your Profile</h3>
            <button onClick={onClose} className="text-[--text-dim] hover:text-white"><Icon name="x" className="w-4 h-4" /></button>
          </div>

          {loading && <Spinner />}
          {!loading && error && <ErrorBanner message={error} />}

          {!loading && !error && (
            <>
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-full grad-bg flex items-center justify-center text-2xl font-bold shrink-0">{user.name?.[0] || 'S'}</div>
                <div className="min-w-0">
                  <div className="text-white font-semibold text-lg truncate">{user.name || 'Student'}</div>
                  <div className="text-sm text-[--text-faint] truncate">{user.email}</div>
                </div>
              </div>

              {gap && gap.career && (
                <div className="flex items-center gap-5 mb-6 bg-black/25 border border-white/10 rounded-2xl p-4">
                  <div className="relative shrink-0">
                    <ScoreRing value={gap.matchPct} size={84} />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-base font-bold text-white">{gap.matchPct}%</span>
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-[--text-faint] uppercase tracking-wider mb-0.5">Domain</div>
                    <div className="text-white font-semibold truncate">{gap.career.title}</div>
                    <div className="text-xs text-[--text-dim] mt-1">{(gap.have || []).length} of {(gap.have || []).length + (gap.missing || []).length} required skills matched</div>
                  </div>
                </div>
              )}

              {profile ? (
                <div className="mb-5">
                  <div className="text-xs text-[--text-faint] uppercase tracking-wider mb-2.5">Education</div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                    <ProfileDetail label="College" value={profile.college} />
                    <ProfileDetail label="Department" value={profile.department} />
                    <ProfileDetail label="Roll Number" value={profile.roll_number} />
                    <ProfileDetail label="Graduation Year" value={profile.graduation_year} />
                    <ProfileDetail label="CGPA" value={profile.cgpa} />
                    <ProfileDetail label="Preferred Location" value={profile.preferred_location} />
                  </div>
                </div>
              ) : (
                <div className="text-sm text-[--text-faint] mb-5">You haven't completed your student profile yet.</div>
              )}

              {profile && profile.current_skills && profile.current_skills.length>0 && (
                <div>
                  <div className="text-xs text-[--text-faint] uppercase tracking-wider mb-2">Skills you listed</div>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.current_skills.map(s=>(<Chip key={s} tone="accent">{s}</Chip>))}
                  </div>
                </div>
              )}
            </>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================ PAGES ============================ */

function Dashboard({ setPage }){
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(()=>{ api('/dashboard').then(setData).catch(e=>setError(e.message)); }, []);

  if(error) return <ErrorBanner message={error} />;
  if(!data) return <Spinner />;
  const s = data.stats;
  const stats = [
    { label:'Resume', value:s.resume, tone:'success' },
    { label:'Skills', value:s.skills, tone:'accent' },
    { label:'Interview Prep', value:s.interview, tone:'warning' },
    { label:'Projects', value:s.projects, tone:'accent' },
  ];
  return (
    <div className="page-enter">
      <PageHeader eyebrow="Overview" title={`Welcome back 👋`} subtitle={`Real-time placement readiness for ${data.career.title}.`} />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
        <Card className="md:col-span-1 flex flex-col items-center justify-center py-8">
          <div className="relative">
            <ScoreRing value={s.overall} />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-white">{s.overall}%</span>
              <span className="text-[10px] text-[--text-faint]">Overall</span>
            </div>
          </div>
          <div className="text-sm text-[--text-dim] mt-4">Placement Readiness</div>
        </Card>
        <div className="md:col-span-2 grid grid-cols-2 gap-4">
          {stats.map(st=>(
            <Card key={st.label} className="py-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-[--text-dim]">{st.label}</span>
                <span className="text-sm font-bold text-white">{st.value}%</span>
              </div>
              <ProgressBar value={st.value} tone={st.tone} />
            </Card>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card className="md:col-span-2">
          <h3 className="font-display font-semibold text-white mb-4">Coding Practice</h3>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-[--text-dim]">Questions solved</span>
            <span className="text-sm font-bold text-white">{s.coding}%</span>
          </div>
          <ProgressBar value={s.coding} tone="success" />
          <div className="text-xs text-[--text-dim] mt-4">{data.applicationsCount} job application{data.applicationsCount===1?'':'s'} tracked so far.</div>
        </Card>
        <Card>
          <h3 className="font-display font-semibold text-white mb-3">Next up</h3>
          <div className="space-y-2">
            {[['🧬','Review skill gap','skillgap'],['🎤','Mock interview practice','interview'],['💼','Check job matches','jobs']].map(([icon,label,id])=>(
              <button key={label} onClick={()=>setPage(id)} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-left text-sm">
                <span>{icon}</span><span className="text-[--text-dim]">{label}</span>
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function ResumePage(){
  const [resume, setResume] = useState(undefined);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  const load = () => api('/resume/latest').then(d=>setResume(d.resume)).catch(e=>setError(e.message));
  useEffect(()=>{ load(); }, []);

  const handleFile = async (file) => {
    if(!file) return;
    setUploading(true); setError('');
    const fd = new FormData();
    fd.append('resume', file);
    try {
      const result = await api('/resume/upload', { method:'POST', body: fd });
      setResume({ ...result, extractedSkills: result.extractedSkills, uploadedAt: new Date().toISOString() });
      pingNotifications();
    } catch(e){ setError(e.message); } finally { setUploading(false); }
  };

  return (
    <div className="page-enter">
      <PageHeader eyebrow="Module 3–4" title="Resume Upload & Analysis" subtitle="Real PDF/DOCX text extraction, real scoring, real skill detection." />
      <ErrorBanner message={error} />
      <input ref={fileRef} type="file" accept=".pdf,.docx" className="hidden" onChange={e=>handleFile(e.target.files[0])} />
      {resume === undefined && <Spinner />}
      {resume !== undefined && !resume && !uploading && (
        <Card className="border-dashed border-2 !border-white/15 text-center py-16 cursor-pointer" hover={false} onClick={()=>fileRef.current.click()}>
          <div className="text-4xl mb-3">📄</div>
          <div className="text-white font-medium mb-1">Click to upload your resume</div>
          <div className="text-[--text-dim] text-sm mb-5">Supports real PDF and DOCX files, up to 10MB</div>
          <Btn onClick={()=>fileRef.current.click()}>Upload Resume</Btn>
        </Card>
      )}
      {uploading && <Card hover={false}><Spinner label="Extracting text and analyzing your resume…" /></Card>}
      {resume && !uploading && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Card className="flex flex-col items-center py-8">
            <ScoreRing value={resume.score} />
            <div className="text-3xl font-bold text-white -mt-20 mb-16">{resume.score}<span className="text-base text-[--text-dim]">/100</span></div>
            <div className="text-sm text-[--text-dim]">Resume Score</div>
            <Chip tone="success">{resume.fileName}</Chip>
            <button onClick={()=>fileRef.current.click()} className="text-xs text-indigo-300 hover:underline mt-3">Upload a different file</button>
          </Card>
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-semibold text-white">Checks</h3>
              <Chip tone={resume.source==='ai' ? 'accent' : 'neutral'}>{resume.source==='ai' ? '✨ AI' : 'Rule-based'}</Chip>
            </div>
            <div className="space-y-2.5">
              {Object.entries(resume.checks).map(([label,ok])=>(
                <div key={label} className="flex items-center justify-between text-sm">
                  <span className="text-[--text-dim]">{label}</span>
                  <span>{ok ? '✅' : '⚠️'}</span>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <h3 className="font-display font-semibold text-white mb-4">Suggestions</h3>
            <ul className="space-y-2.5 text-sm text-[--text-dim] mb-4">
              {resume.suggestions.map(s=><li key={s} className="flex gap-2"><span className="text-indigo-300">→</span>{s}</li>)}
            </ul>
            <div className="text-xs text-[--text-faint] mb-1">Skills detected</div>
            <div className="flex flex-wrap gap-2">{(resume.extractedSkills||[]).map(s=><Chip key={s} tone="accent">{s}</Chip>)}</div>
          </Card>
        </div>
      )}
    </div>
  );
}

function SkillGapPage({ onExploreSkill }){
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(()=>{ api('/skills/gap').then(setData).catch(e=>setError(e.message)); }, []);
  if(error) return <ErrorBanner message={error} />;
  if(!data) return <Spinner />;
  return (
    <div className="page-enter">
      <PageHeader eyebrow="Module 5" title="Skill Gap Analysis" subtitle={`Computed live from your profile + resume, against ${data.career.title}.`} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card>
          <h3 className="font-display font-semibold text-white mb-4">✅ Skills You Have</h3>
          <div className="flex flex-wrap gap-2">{data.have.length ? data.have.map(s=><Chip key={s} tone="success">{s}</Chip>) : <span className="text-sm text-[--text-faint]">None yet — add skills to your profile or upload a resume.</span>}</div>
        </Card>
        <Card>
          <h3 className="font-display font-semibold text-white mb-4">❌ Missing Skills</h3>
          <div className="flex flex-wrap gap-2">
            {data.missing.length ? data.missing.map(s=>(
              <button key={s} onClick={()=>onExploreSkill && onExploreSkill(s)}
                className="text-xs font-medium px-2.5 py-1 rounded-full border bg-rose-400/10 text-rose-300 border-rose-400/20 hover:bg-rose-400/20 hover:text-rose-200 transition-colors inline-flex items-center gap-1">
                {s} <span className="text-[10px]">→ Learn</span>
              </button>
            )) : <span className="text-sm text-[--text-faint]">You've covered everything required 🎉</span>}
          </div>
          {data.missing.length > 0 && <div className="text-xs text-[--text-faint] mt-3">Click a missing skill to open Study Resources for it — pass a quick mastery check there to add it here for real.</div>}
        </Card>
      </div>
      <Card className="mt-5">
        <h3 className="font-display font-semibold text-white mb-4">Match Overview</h3>
        <ProgressBar value={data.matchPct} />
        <div className="text-sm text-[--text-dim] mt-2">{data.have.length} of {data.have.length + data.missing.length} required skills covered — {data.missing.length} gaps remaining.</div>
      </Card>
    </div>
  );
}

const SKILL_STATE_META = {
  have: { icon: '✅', tone: 'success', label: 'Mastered' },
  started: { icon: '🔵', tone: 'accent', label: 'In progress' },
  'not-started': { icon: '⚪', tone: 'neutral', label: 'Not started' },
};

function RoadmapPage(){
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(()=>{ api('/skills/roadmap').then(setData).catch(e=>setError(e.message)); }, []);
  if(error) return <ErrorBanner message={error} />;
  if(!data) return <Spinner />;
  return (
    <div className="page-enter">
      <PageHeader eyebrow="Module 6" title="Personalized Learning Roadmap" subtitle={`Live plan toward ${data.career.title}. Progress updates for real when you open a resource in the Study Resources tab.`} />
      <div className="flex items-center gap-4 mb-5 text-xs text-[--text-dim]">
        <span>✅ Mastered</span>
        <span>🔵 In progress (resource opened)</span>
        <span>⚪ Not started</span>
      </div>
      <div className="relative pl-8">
        <div className="absolute left-[11px] top-2 bottom-2 w-px bg-white/10"></div>
        <div className="space-y-5">
          {data.roadmap.map((m,i)=>(
            <div key={m.month} className="relative">
              <div className={`absolute -left-8 top-1.5 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${m.progress===100?'grad-bg':'bg-white/10'}`}>{m.progress===100?'✓':i+1}</div>
              <Card>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-display font-semibold text-white">{m.month}</h3>
                  <span className="text-xs text-[--text-dim]">{m.progress}%</span>
                </div>
                <div className="flex flex-wrap gap-2 mb-3">
                  {m.focusStates && m.focusStates.length ? m.focusStates.map(f=>{
                    const meta = SKILL_STATE_META[f.state];
                    return <Chip key={f.skill} tone={meta.tone}>{meta.icon} {f.skill}</Chip>;
                  }) : m.focus.map(f=><Chip key={f} tone="accent">{f}</Chip>)}
                </div>
                <ProgressBar value={m.progress} />
              </Card>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ResourcesPage({ initialSkill, onConsumeInitialSkill }){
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

  useEffect(()=>{
    api('/skills/resources').then(d=>{
      setSkills(d.skills);
      const initial = initialSkill && d.skills.includes(initialSkill) ? initialSkill : d.skills[0];
      setSkill(initial);
      setStartedSkills(new Set(d.started || []));
      if(onConsumeInitialSkill) onConsumeInitialSkill();
    }).catch(e=>setError(e.message));
  }, []);
  useEffect(()=>{
    if(skill) api('/skills/resources/'+encodeURIComponent(skill)).then(d=>{ setResources(d.resources); setStarted(d.started); setAlreadyHave(d.alreadyHave); }).catch(e=>setError(e.message));
  }, [skill]);

  // Fires the real engagement signal that feeds the Roadmap's progress —
  // a skill only counts as "in progress" once you've actually clicked into
  // a resource for it. The link still opens normally in a new tab regardless.
  const markStarted = (skillName) => {
    api(`/skills/resources/${encodeURIComponent(skillName)}/started`, { method:'POST' }).catch(()=>{});
    setStarted(true);
    setStartedSkills(prev => new Set(prev).add(skillName));
  };

  if(error) return <ErrorBanner message={error} />;
  // yt/docs/practice are real clickable links ({label,url}); Notes opens a
  // real generated study-notes modal (AI cheat-sheet + honest fallback —
  // see SkillNotesModal); quiz/project are just descriptive labels for
  // in-app study aids that live elsewhere on this page, so they stay plain.
  const items = resources ? [
    ['📺','YouTube Playlist', resources.yt, 'link'],
    ['📖','Notes', resources.notes, 'modal'],
    ['📚','Documentation', resources.docs, 'link'],
    ['💻','Practice Problems', resources.practice, 'link'],
    ['📝','Quizzes', resources.quiz, 'quiz-modal'],
    ['🎯','Mini Project', resources.project, 'static'],
  ] : [];
  return (
    <div className="page-enter">
      <PageHeader eyebrow="Module 7" title="Study Resources" subtitle="Click a video, docs, or practice link to start it — that's what makes your Roadmap progress live." />
      <div className="flex flex-wrap gap-2 mb-6">
        {skills.map(s=>(
          <button key={s} onClick={()=>setSkill(s)} className={`relative px-4 py-2 rounded-xl text-sm font-medium transition-colors ${skill===s?'grad-bg text-white':'bg-white/5 text-[--text-dim] hover:bg-white/10'}`}>
            {s}{startedSkills.has(s) && <span className="ml-1.5 text-emerald-400">●</span>}
          </button>
        ))}
      </div>
      {!resources ? <Spinner /> : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            {started && (
              <div className="px-4 py-2.5 rounded-xl bg-emerald-400/10 border border-emerald-400/20 text-emerald-300 text-sm inline-block">
                ✓ In progress on your Roadmap
              </div>
            )}
            {alreadyHave ? (
              <Chip tone="success">✅ Already in your verified skills</Chip>
            ) : (
              <Btn variant="primary" className="!py-2 !px-4 text-xs" onClick={()=>setQuizOpen(true)}>🧪 Verify & Add to My Skills</Btn>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {items.map(([icon,label,val,kind])=>{
              // 'link' items are {label,url} objects; 'modal'/'static' items
              // (notes/quiz/project) are plain descriptive strings.
              const display = kind==='link' ? val.label : val;
              const isModalKind = kind==='modal' || kind==='quiz-modal';
              const body = (
                <>
                  <div className="flex items-start justify-between mb-3">
                    <div className="text-2xl">{icon}</div>
                    {kind==='link' && <span className="text-[--text-faint] text-sm">↗</span>}
                    {isModalKind && <span className="text-[--text-faint] text-sm">👁</span>}
                  </div>
                  <div className="text-sm font-medium text-[--text-dim] mb-1">{label}</div>
                  <div className="text-white font-semibold">{display}</div>
                  {isModalKind && <div className="text-xs text-indigo-300/80 mt-1">✨ Generated by AI</div>}
                </>
              );
              if(kind==='link') return (
                <a key={label} href={val.url} target="_blank" rel="noopener noreferrer" onClick={()=>markStarted(skill)}>
                  <Card className="h-full">{body}</Card>
                </a>
              );
              if(kind==='modal') return (
                <button key={label} type="button" className="text-left w-full" onClick={()=>{ markStarted(skill); setNotesOpen(true); }}>
                  <Card className="h-full">{body}</Card>
                </button>
              );
              if(kind==='quiz-modal') return (
                <button key={label} type="button" className="text-left w-full" onClick={()=>{ markStarted(skill); setPracticeQuizOpen(true); }}>
                  <Card className="h-full">{body}</Card>
                </button>
              );
              return <Card key={label} hover={false}>{body}</Card>;
            })}
          </div>
        </>
      )}
      {quizOpen && skill && (
        <SkillQuizModal skill={skill} onClose={()=>setQuizOpen(false)} onAdded={()=>setAlreadyHave(true)} />
      )}
      {notesOpen && skill && (
        <SkillNotesModal skill={skill} onClose={()=>setNotesOpen(false)} />
      )}
      {practiceQuizOpen && skill && (
        <PracticeQuizModal skill={skill} onClose={()=>setPracticeQuizOpen(false)} />
      )}
    </div>
  );
}

const PRACTICE_QUIZ_LEVEL_LABEL = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };

// The real 15-20 question practice quiz behind the Study Resources "Quizzes"
// card (see lib/practiceQuiz.js) — purely a study aid, doesn't gate anything
// in the profile. Difficulty is picked server-side from real signals (already
// verified vs. already engaged vs. neither), never guessed here. One question
// at a time with a progress bar since 15-20 at once would be a wall of text;
// ends with a full per-question review (your answer, correct answer, why).
function PracticeQuizModal({ skill, onClose }){
  const [state, setState] = useState('loading'); // loading | quiz | unavailable | grading | result | error
  const [questions, setQuestions] = useState(null);
  const [level, setLevel] = useState('beginner');
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const load = (regenerate) => {
    setState('loading'); setError(''); setIdx(0); setAnswers({}); setResult(null);
    api('/skills/practice-quiz/'+encodeURIComponent(skill)+(regenerate?'?regenerate=true':''), { method:'POST' })
      .then(d=>{
        if(d.mode==='unavailable'){ setState('unavailable'); return; }
        setQuestions(d.questions); setLevel(d.level); setState('quiz');
      })
      .catch(e=>{ setError(e.message); setState('error'); });
  };
  useEffect(()=>{ load(false); }, [skill]);

  const current = questions && questions[idx];
  const selected = answers[idx];

  const submitQuiz = async () => {
    setState('grading'); setError('');
    try {
      const answersArr = questions.map((_,i)=> answers[i] ?? -1);
      const d = await api('/skills/practice-quiz/'+encodeURIComponent(skill)+'/submit', { method:'POST', body:{ answers: answersArr } });
      setResult(d); setState('result');
    } catch(e){ setError(e.message); setState('error'); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 overflow-y-auto" onClick={onClose}>
      <div className="min-h-screen flex items-center justify-center p-4">
        <div onClick={e=>e.stopPropagation()} className="max-w-xl w-full">
          <div className="modal-panel rounded-2xl p-7 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-1">
              <div className="text-xs uppercase tracking-wider text-indigo-300/80 font-medium">Practice Quiz</div>
              <button onClick={onClose} className="text-[--text-dim] hover:text-white text-sm">✕</button>
            </div>
            <h3 className="font-display font-bold text-xl text-white mb-4">{skill}</h3>

            {state==='loading' && <Spinner label="Generating a real practice quiz…" />}
            {state==='error' && <ErrorBanner message={error} />}
            {state==='unavailable' && (
              <div className="text-sm text-[--text-dim] bg-white/5 rounded-xl p-4">
                AI is off right now, so there's no way to honestly generate real practice questions for {skill}. Turn on AI (see the README) to use this feature — nothing fake is shown in its place.
              </div>
            )}

            {state==='quiz' && current && (
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <Chip tone="accent">{PRACTICE_QUIZ_LEVEL_LABEL[level] || 'Beginner'} level</Chip>
                  <div className="text-xs text-[--text-faint]">Question {idx+1} of {questions.length}</div>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full grad-bg rounded-full transition-all" style={{ width: ((idx+1)/questions.length*100)+'%' }} />
                </div>
                <div className="text-sm text-white font-medium">{current.question}</div>
                <div className="space-y-1.5">
                  {current.options.map((opt,oi)=>(
                    <label key={oi} className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm cursor-pointer ${selected===oi?'bg-indigo-400/20 text-white':'bg-white/5 text-[--text-dim] hover:bg-white/10'}`}>
                      <input type="radio" name={`pq${idx}`} className="accent-indigo-400" checked={selected===oi} onChange={()=>setAnswers(prev=>({...prev,[idx]:oi}))} />
                      {opt}
                    </label>
                  ))}
                </div>
                <div className="flex gap-2">
                  {idx>0 && <Btn variant="subtle" onClick={()=>setIdx(idx-1)}>Back</Btn>}
                  {idx < questions.length-1 ? (
                    <Btn className="flex-1" disabled={selected==null} onClick={()=>setIdx(idx+1)}>Next</Btn>
                  ) : (
                    <Btn className="flex-1" disabled={Object.keys(answers).length < questions.length} onClick={submitQuiz}>Submit Quiz</Btn>
                  )}
                </div>
              </div>
            )}

            {state==='grading' && <Spinner label="Grading…" />}

            {state==='result' && result && (
              <div className="space-y-5">
                <div className="text-center py-2">
                  <div className="text-4xl font-display font-bold text-white">{result.score}%</div>
                  <div className="text-sm text-[--text-dim] mt-1">{result.correctCount} of {result.total} correct · {PRACTICE_QUIZ_LEVEL_LABEL[result.level] || 'Beginner'} level</div>
                </div>
                <div className="space-y-3">
                  {result.breakdown.map((b,i)=>(
                    <div key={i} className={`rounded-xl p-3 border ${b.correct?'bg-emerald-400/5 border-emerald-400/20':'bg-rose-500/5 border-rose-500/20'}`}>
                      <div className="text-sm text-white font-medium mb-1">{i+1}. {b.question}</div>
                      <div className="text-xs text-[--text-dim]">Your answer: <span className={b.correct?'text-emerald-300':'text-rose-300'}>{b.givenIndex>=0 ? b.options[b.givenIndex] : '(skipped)'}</span></div>
                      {!b.correct && <div className="text-xs text-emerald-300 mt-0.5">Correct: {b.options[b.correctIndex]}</div>}
                      <div className="text-xs text-[--text-faint] mt-1.5">{b.explanation}</div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Btn variant="subtle" className="flex-1" onClick={()=>load(true)}>🔄 New Quiz</Btn>
                  <Btn className="flex-1" onClick={onClose}>Done</Btn>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Real study notes for a skill — a genuine AI-written cheat sheet, cached
// server-side per skill, with an honest rule-based fallback (a checklist
// pointing at this page's real links) when AI is unavailable. See
// lib/skillNotes.js.
function SkillNotesModal({ skill, onClose }){
  const [sections, setSections] = useState(null);
  const [source, setSource] = useState('rule-based');
  const [error, setError] = useState('');
  const [regenerating, setRegenerating] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const load = (regenerate) => {
    if(regenerate) setRegenerating(true);
    return api('/skills/notes/'+encodeURIComponent(skill)+(regenerate?'?regenerate=true':''))
      .then(d=>{ setSections(d.sections); setSource(d.source); })
      .catch(e=>setError(e.message))
      .finally(()=>setRegenerating(false));
  };
  useEffect(()=>{ load(false); }, [skill]);

  // Exports the exact notes currently shown (same server-cached content) as
  // a real PDF — regenerates it server-side first if nothing was cached yet.
  const downloadPdf = async () => {
    setDownloading(true); setError('');
    try {
      await downloadFile('/skills/notes/'+encodeURIComponent(skill)+'/download/pdf', {}, `${skill.replace(/[^a-z0-9]+/gi,'-')}-notes.pdf`);
    } catch(e){ setError(e.message); } finally { setDownloading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 overflow-y-auto scrollbar-thin" onClick={onClose}>
      <div className="min-h-screen flex items-center justify-center p-4">
        <div onClick={e=>e.stopPropagation()} className="max-w-xl w-full my-8">
          <div className="modal-panel rounded-2xl p-7 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <div>
                <div className="text-[11px] font-semibold tracking-widest uppercase text-indigo-300/70 mb-1">Study Notes</div>
                <h3 className="font-display font-bold text-white text-2xl leading-tight">{skill}</h3>
              </div>
              <button onClick={onClose} className="shrink-0 w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-[--text-dim] hover:text-white text-sm">✕</button>
            </div>

            {!sections && !error && <Spinner />}
            {error && <ErrorBanner message={error} />}

            {sections && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <Chip tone={source==='ai' ? 'accent' : 'neutral'}>{source==='ai' ? '✨ AI-generated' : '📋 Starter checklist'}</Chip>
                  <button onClick={()=>load(true)} disabled={regenerating} className="text-xs font-medium text-[--text-faint] hover:text-white disabled:opacity-50 transition-colors">
                    {regenerating ? 'Regenerating…' : '🔄 Regenerate'}
                  </button>
                </div>
                {sections.map((sec,i)=>(
                  <div key={i}>
                    <div className="font-display font-semibold text-white text-[15px] mb-2.5 pb-2 border-b border-white/10">{sec.heading}</div>
                    <ul className="space-y-2">
                      {sec.bullets.map((b,bi)=>(
                        <li key={bi} className="text-[13.5px] leading-relaxed text-[--text-dim] flex gap-2.5">
                          <span className="text-indigo-300 shrink-0 mt-0.5">◆</span><span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                <div className="flex gap-2">
                  <Btn variant="primary" className="flex-1" onClick={downloadPdf} disabled={downloading}>
                    {downloading ? 'Preparing PDF…' : '⬇ Download PDF'}
                  </Btn>
                  <Btn variant="subtle" onClick={onClose}>Close</Btn>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Verifies real understanding of a skill before it's added to the student's
// verified profile (which is what moves it from Missing to Have everywhere
// in the app). Prefers a fresh AI-generated quiz; if AI is off, falls back
// to an honest self-report confirmation instead of faking a quiz.
function SkillQuizModal({ skill, onClose, onAdded }){
  const [state, setState] = useState('loading'); // loading | quiz | self-declared | grading | passed | failed | error
  const [questions, setQuestions] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [checks, setChecks] = useState({ material:false, practice:false, explain:false });
  const [error, setError] = useState('');

  useEffect(()=>{
    api('/skills/quiz/'+encodeURIComponent(skill), { method:'POST' })
      .then(d=>{
        if(d.mode==='already-have'){ onAdded(); onClose(); return; }
        if(d.mode==='self-declared'){ setState('self-declared'); return; }
        setQuestions(d.questions); setState('quiz');
      })
      .catch(e=>{ setError(e.message); setState('error'); });
  }, [skill]);

  const submitQuiz = async () => {
    setState('grading'); setError('');
    try {
      const answersArr = questions.map((_,i)=> answers[i] ?? -1);
      const d = await api('/skills/quiz/'+encodeURIComponent(skill)+'/submit', { method:'POST', body:{ answers: answersArr } });
      setResult(d);
      if(d.passed){ setState('passed'); onAdded(); pingNotifications(); } else { setState('failed'); }
    } catch(e){ setError(e.message); setState('error'); }
  };

  const submitSelfDeclare = async () => {
    if(!(checks.material && checks.practice && checks.explain)){ setError('Please confirm all three before adding.'); return; }
    setState('grading'); setError('');
    try {
      await api('/skills/self-declare/'+encodeURIComponent(skill), { method:'POST', body:{ confirmed:true } });
      setState('passed'); onAdded(); pingNotifications();
    } catch(e){ setError(e.message); setState('error'); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
      <div onClick={e=>e.stopPropagation()} className="max-w-xl w-full">
        <Card hover={false} className="max-h-[85vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold text-white">Verify {skill}</h3>
            <button onClick={onClose} className="text-[--text-dim] hover:text-white text-sm">✕</button>
          </div>

          {state==='loading' && <Spinner />}
          {state==='error' && <ErrorBanner message={error} />}

          {state==='quiz' && questions && (
            <div className="space-y-5">
              <div className="text-sm text-[--text-dim]">Answer these to prove real understanding — pass 70%+ and {skill} gets added to your verified skills.</div>
              {questions.map((q,i)=>(
                <div key={i}>
                  <div className="text-sm text-white font-medium mb-2">{i+1}. {q.question}</div>
                  <div className="space-y-1.5">
                    {q.options.map((opt,oi)=>(
                      <label key={oi} className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm cursor-pointer ${answers[i]===oi?'bg-indigo-400/20 text-white':'bg-white/5 text-[--text-dim] hover:bg-white/10'}`}>
                        <input type="radio" name={`q${i}`} className="accent-indigo-400" checked={answers[i]===oi} onChange={()=>setAnswers(prev=>({...prev,[i]:oi}))} />
                        {opt}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
              <Btn onClick={submitQuiz} disabled={Object.keys(answers).length < questions.length} className="w-full">Submit Quiz</Btn>
            </div>
          )}

          {state==='self-declared' && (
            <div className="space-y-4">
              <div className="text-sm text-[--text-dim] bg-white/5 rounded-xl p-3">AI is off right now, so there's no auto-generated quiz — confirm honestly instead:</div>
              {[
                ['material','I actually watched/read the study material for this skill'],
                ['practice','I completed a real practice exercise or the mini project'],
                ['explain','I can explain the basics of this skill without notes'],
              ].map(([key,label])=>(
                <label key={key} className="flex items-start gap-2 text-sm text-[--text-dim]">
                  <input type="checkbox" className="mt-1 accent-indigo-400" checked={checks[key]} onChange={e=>setChecks(prev=>({...prev,[key]:e.target.checked}))} />
                  {label}
                </label>
              ))}
              {error && <div className="text-xs text-amber-300">{error}</div>}
              <Btn onClick={submitSelfDeclare} className="w-full">Add to My Skills</Btn>
            </div>
          )}

          {state==='grading' && <Spinner />}

          {state==='passed' && (
            <div className="text-center py-4">
              <div className="text-3xl mb-2">🎉</div>
              <div className="text-white font-semibold mb-1">{skill} added to your verified skills</div>
              {result && <div className="text-sm text-[--text-dim]">Scored {result.score}% ({result.correctCount}/{result.total})</div>}
              <Btn variant="subtle" className="mt-4" onClick={onClose}>Close</Btn>
            </div>
          )}

          {state==='failed' && result && (
            <div className="text-center py-4">
              <div className="text-3xl mb-2">📚</div>
              <div className="text-white font-semibold mb-1">Scored {result.score}% ({result.correctCount}/{result.total}) — not quite 70% yet</div>
              <div className="text-sm text-[--text-dim] mb-4">Review the resources above and try again when ready.</div>
              <Btn variant="subtle" onClick={onClose}>Close</Btn>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function ProjectSubmitForm({ project, onDone }){
  const [text, setText] = useState(project.review ? project.review.submissionText || '' : '');
  const [url, setUrl] = useState(project.review ? project.review.submissionUrl || '' : '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if(text.trim().length < 20){ setError('Describe what you built in a bit more detail (at least 20 characters).'); return; }
    setLoading(true); setError('');
    try {
      const d = await api('/skills/projects/'+encodeURIComponent(project.name)+'/submit', { method:'POST', body:{ submissionText: text, submissionUrl: url } });
      if(d.repoWarning) setError('Note: ' + d.repoWarning + ' — reviewed your description without repo data.');
      onDone(); pingNotifications();
    } catch(e){ setError(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="mt-3 space-y-3">
      <div>
        <label className="text-xs text-[--text-dim] block mb-1">What did you build? Describe your approach, the tech you used, a challenge you hit, and the result.</label>
        <textarea value={text} onChange={e=>setText(e.target.value)} rows={5}
          className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder:text-[--text-dim]"
          placeholder="I built this using React and Node... I structured it as... The hardest part was... In the end it..." />
      </div>
      <div>
        <label className="text-xs text-[--text-dim] block mb-1">GitHub repo link (optional, but strengthens the review)</label>
        <input value={url} onChange={e=>setUrl(e.target.value)} type="text"
          className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder:text-[--text-dim]"
          placeholder="https://github.com/you/your-repo" />
      </div>
      {error && <div className="text-xs text-amber-300">{error}</div>}
      <Btn variant="primary" className="!py-2 !px-4 text-xs" onClick={submit} disabled={loading}>
        {loading ? 'Analyzing…' : '🤖 Submit for AI Review'}
      </Btn>
    </div>
  );
}

function ProjectCard({ p, onChanged }){
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-display font-semibold text-white">{p.name}</h3>
        <div className="flex items-center gap-2">
          {p.review && <Chip tone="accent">{p.review.score}%</Chip>}
          {p.completed && <Chip tone="success">Completed</Chip>}
        </div>
      </div>
      <p className="text-sm text-[--text-dim] mb-3">{p.desc}</p>
      <div className="flex flex-wrap gap-2 mb-4">{p.tags.map(t=><Chip key={t}>{t}</Chip>)}</div>

      {p.review && !open && (
        <div className="mb-3">
          <AnalysisResultCard result={p.review} />
        </div>
      )}

      <div className="flex gap-2">
        <Btn variant={p.review ? 'subtle' : 'primary'} className="!py-2 !px-3 text-xs" onClick={()=>setOpen(o=>!o)}>
          {p.review ? (open ? 'Hide form' : '↺ Resubmit for review') : '🤖 Submit for AI Review'}
        </Btn>
      </div>
      {open && <ProjectSubmitForm project={p} onDone={()=>{ setOpen(false); onChanged(); }} />}
    </Card>
  );
}

function ProjectsPage(){
  const [projects, setProjects] = useState(null);
  const [level, setLevel] = useState('Beginner');
  const [error, setError] = useState('');

  const load = () => api('/skills/projects').then(d=>setProjects(d.projects)).catch(e=>setError(e.message));
  useEffect(()=>{ load(); }, []);

  if(error) return <ErrorBanner message={error} />;
  if(!projects) return <Spinner />;
  return (
    <div className="page-enter">
      <PageHeader eyebrow="Module 8" title="Project Recommendations" subtitle="Build a portfolio that matches your target role — submit your work for a real AI review with a percentage score." />
      <div className="flex gap-2 mb-6">
        {Object.keys(projects).map(l=>(
          <button key={l} onClick={()=>setLevel(l)} className={`px-4 py-2 rounded-xl text-sm font-medium ${level===l?'grad-bg text-white':'bg-white/5 text-[--text-dim] hover:bg-white/10'}`}>{l}</button>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {projects[level].map(p=>(
          <ProjectCard key={p.name} p={p} onChanged={load} />
        ))}
      </div>
    </div>
  );
}

// One question's expandable editor: language switcher + code textarea,
// autosaved to the account a moment after the student stops typing.
// Lazily loads real SQLite-compiled-to-WebAssembly (sql.js), once per page
// load, only when a student actually runs a SQL question — genuinely free
// forever, no API, no key, no rate limit, since it all runs in the browser.
let sqlJsPromise = null;
function loadSqlJs(){
  if(sqlJsPromise) return sqlJsPromise;
  sqlJsPromise = new Promise((resolve, reject) => {
    if(window.initSqlJs){ window.initSqlJs({ locateFile: f => '/vendor/'+f }).then(resolve).catch(reject); return; }
    const script = document.createElement('script');
    script.src = '/vendor/sql-wasm.js';
    script.onload = () => window.initSqlJs({ locateFile: f => '/vendor/'+f }).then(resolve).catch(reject);
    script.onerror = () => reject(new Error('Failed to load the SQL engine (sql-wasm.js)'));
    document.body.appendChild(script);
  });
  return sqlJsPromise;
}

// Runs the student's query for real against a fresh in-memory SQLite
// database seeded with the question's schema + sample rows.
async function runSqlQuery(seed, query){
  const SQL = await loadSqlJs();
  const db = new SQL.Database();
  try {
    if(seed) db.run(seed);
    const results = db.exec(query);
    if(!results.length) return { stdout: '(query ran, no rows returned)', stderr: '', status: 'Accepted' };
    const { columns, values } = results[0];
    const widths = columns.map((c,i)=>Math.max(String(c).length, ...values.map(r=>String(r[i]).length)));
    const row = (cells) => cells.map((c,i)=>String(c).padEnd(widths[i])).join('  ');
    const table = [row(columns), widths.map(w=>'-'.repeat(w)).join('  '), ...values.map(row)].join('\n');
    return { stdout: table, stderr: '', status: 'Accepted' };
  } catch(e){
    return { stdout: '', stderr: e.message, status: 'Error' };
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
function loadCodeMirror(){
  if(cmCorePromise) return cmCorePromise;
  const loadScript = (src) => new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('Failed to load ' + src));
    document.body.appendChild(s);
  });
  cmCorePromise = (async () => {
    if(!window.CodeMirror) await loadScript('/vendor/codemirror.js');
    await Promise.all([
      loadScript('/vendor/cm-mode-python.js'),
      loadScript('/vendor/cm-mode-clike.js'),
      loadScript('/vendor/cm-mode-sql.js'),
      loadScript('/vendor/cm-addon-matchbrackets.js'),
    ]);
    return window.CodeMirror;
  })();
  return cmCorePromise;
}

const CM_MODE_BY_LANG = {
  Python: 'python', Java: 'text/x-java', C: 'text/x-csrc', 'C++': 'text/x-c++src', 'C#': 'text/x-csharp', SQL: 'text/x-sql',
};

// Thin imperative wrapper around a CodeMirror instance — kept as a small
// standalone component since CodeMirror manages its own DOM and can't be
// driven as a normal controlled React input. `value`/`language` changes
// coming from outside (switching languages, loading saved code) are pushed
// in via effects; keystrokes flow back out through onChange.
function CodeEditor({ value, language, onChange }){
  const containerRef = useRef(null);
  const cmRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadCodeMirror().then(CM => {
      if(cancelled || !containerRef.current) return;
      const cm = CM(containerRef.current, {
        value,
        mode: CM_MODE_BY_LANG[language] || 'text/plain',
        theme: 'dracula',
        lineNumbers: true,
        matchBrackets: true,
        indentUnit: 4,
        tabSize: 4,
        viewportMargin: Infinity,
      });
      cm.on('change', (instance) => onChange(instance.getValue()));
      cmRef.current = cm;
      setReady(true);
    }).catch(()=>{});
    return () => { cancelled = true; cmRef.current = null; };
    // eslint-disable-next-line
  }, []);

  useEffect(() => {
    if(cmRef.current && cmRef.current.getValue() !== value) cmRef.current.setValue(value);
  }, [value]);

  useEffect(() => {
    if(cmRef.current) cmRef.current.setOption('mode', CM_MODE_BY_LANG[language] || 'text/plain');
  }, [language]);

  return (
    <div className="cm-wrap">
      <div ref={containerRef} />
      {!ready && <div className="text-xs text-[--text-faint] p-3 bg-black/40">Loading editor…</div>}
    </div>
  );
}

function CodingQuestionEditor({ q, onSaved }){
  const [language, setLanguage] = useState(q.savedLanguage && q.languages.includes(q.savedLanguage) ? q.savedLanguage : q.languages[0]);
  const [code, setCode] = useState(q.savedLanguage === language && q.savedCode != null ? q.savedCode : q.starters[language]);
  const [status, setStatus] = useState(''); // '', 'saving', 'saved'
  const saveTimer = useRef(null);

  const [stdin, setStdin] = useState('');
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState(null); // { enabled, stdout, stderr, compileOutput, status, time, memory, error }
  const [copied, setCopied] = useState(false);

  const copyCode = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(()=>setCopied(false), 1500); }
    catch(e){ /* clipboard permission denied — silently ignore, not critical */ }
  };

  const runCode = async () => {
    setRunning(true); setRunResult(null);
    try {
      if(language === 'SQL'){
        const r = await runSqlQuery(q.sqlSeed, code);
        setRunResult({ enabled: true, ...r });
      } else {
        const d = await api(`/coding/${q.id}/execute`, { method:'POST', body:{ code, language, stdin } });
        setRunResult(d);
      }
    } catch(e){ setRunResult({ enabled:true, error: e.message }); }
    finally { setRunning(false); }
  };

  // Switching languages: show saved code for that language if we have it
  // (only possible if it was the last-saved language), otherwise the
  // language's starter template.
  const changeLanguage = (lang) => {
    setLanguage(lang);
    setCode(q.savedLanguage === lang && q.savedCode != null ? q.savedCode : q.starters[lang]);
  };

  const scheduleSave = (nextCode, lang) => {
    setStatus('saving');
    if(saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        await api(`/coding/${q.id}/code`, { method:'POST', body:{ code: nextCode, language: lang } });
        setStatus('saved');
        onSaved(q.id, nextCode, lang);
      } catch(e){ setStatus(''); }
    }, 700);
  };

  const onCodeChange = (val) => { setCode(val); scheduleSave(val, language); };
  const onLanguageChange = (lang) => { changeLanguage(lang); scheduleSave(code, lang); };

  useEffect(() => () => { if(saveTimer.current) clearTimeout(saveTimer.current); }, []);

  return (
    <div className="mt-3 pt-3 border-t border-white/10" onClick={e=>e.stopPropagation()}>
      {q.prompt && <p className="text-sm text-[--text-dim] mb-3">{q.prompt}</p>}
      <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
        <div className="flex gap-1.5">
          {q.languages.map(lang=>(
            <button key={lang} onClick={()=>onLanguageChange(lang)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${language===lang?'grad-bg text-white':'bg-white/5 text-[--text-dim] hover:bg-white/10'}`}>
              {lang}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-[--text-dim]">{status==='saving' ? 'Saving…' : status==='saved' ? 'Saved ✓' : ''}</span>
          <button onClick={copyCode} className="text-xs font-medium px-3 py-1.5 rounded-lg bg-white/5 text-[--text-dim] hover:bg-white/10 hover:text-white transition-colors">
            {copied ? 'Copied ✓' : '⧉ Copy'}
          </button>
        </div>
      </div>
      <CodeEditor value={code} language={language} onChange={onCodeChange} />
      {language!=='SQL' && (
        <div className="text-xs text-[--text-faint] mt-2">Your code runs exactly as written — add a call to your function and print the result (e.g. <code className="bg-white/10 px-1 rounded">print(two_sum([2,7,11,15], 9))</code>) to see output below.</div>
      )}

      <div className="flex items-center gap-3 mt-3">
        <Btn variant="primary" className="!py-2 !px-4 text-xs" onClick={runCode} disabled={running}>
          {running ? 'Running…' : '▶ Run Code'}
        </Btn>
        {language!=='SQL' && (
          <input value={stdin} onChange={e=>setStdin(e.target.value)} placeholder="stdin (optional)"
            className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white placeholder:text-[--text-faint]" />
        )}
      </div>

      {runResult && (
        <div className="mt-3">
          {runResult.enabled===false && (
            <div className="text-sm text-[--text-dim] bg-white/5 rounded-xl p-4">
              Real execution needs a free OnlineCompiler.io API key (genuinely free up to 1M requests/month, no credit card) — sign up with Google at{' '}
              <a href="https://api.onlinecompiler.io" target="_blank" rel="noopener noreferrer" className="text-indigo-300 underline">api.onlinecompiler.io</a>,
              create an API key, then add <code className="text-xs bg-white/10 px-1.5 py-0.5 rounded">COMPILER_API_KEY</code> to your <code className="text-xs bg-white/10 px-1.5 py-0.5 rounded">.env</code>.
            </div>
          )}
          {runResult.error && (
            <div className="text-sm text-amber-300 bg-amber-400/10 rounded-xl p-4">{runResult.error}</div>
          )}
          {runResult.enabled && !runResult.error && (
            <div className="rounded-xl bg-black/40 border border-white/10 p-4 font-mono text-xs space-y-2">
              <div className="flex items-center justify-between text-[--text-faint]">
                <span>{runResult.status}</span>
                {runResult.time && <span>{runResult.time}s · {runResult.memory ? Math.round(runResult.memory/1024)+' MB' : ''}</span>}
              </div>
              {runResult.compileOutput && <div><div className="text-amber-300 mb-1">Compile output</div><pre className="whitespace-pre-wrap text-amber-200">{runResult.compileOutput}</pre></div>}
              {runResult.stdout && <div><div className="text-emerald-300 mb-1">stdout</div><pre className="whitespace-pre-wrap text-[--text]">{runResult.stdout}</pre></div>}
              {runResult.stderr && <div><div className="text-rose-300 mb-1">stderr</div><pre className="whitespace-pre-wrap text-rose-200">{runResult.stderr}</pre></div>}
              {!runResult.stdout && !runResult.stderr && !runResult.compileOutput && <div className="text-[--text-faint]">Ran with no output.</div>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function CodingPage(){
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState('All');
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(null);
  const diffs = ['All','Easy','Medium','Hard'];
  const diffColor = { Easy:'success', Medium:'warning', Hard:'danger' };

  const load = () => api('/coding').then(setData).catch(e=>setError(e.message));
  useEffect(()=>{ load(); }, []);

  const toggleSolved = async (e, id) => {
    e.stopPropagation();
    try { await api(`/coding/${id}/toggle`, { method:'POST' }); load(); }
    catch(err){ setError(err.message); }
  };

  // Update local state in place after an autosave, so re-renders don't
  // reset the editor to the starter template mid-typing.
  const onSaved = (id, code, language) => {
    setData(prev => prev && ({ ...prev, questions: prev.questions.map(q => q.id===id ? { ...q, savedCode: code, savedLanguage: language } : q) }));
  };

  if(error) return <ErrorBanner message={error} />;
  if(!data) return <Spinner />;
  const shown = filter==='All' ? data.questions : data.questions.filter(q=>q.diff===filter);
  return (
    <div className="page-enter">
      <PageHeader eyebrow="Module 9" title="Coding Practice" subtitle="Click a question to open the editor and pick a language — code autosaves as you type, and Run Code actually compiles and executes it." />
      <Card className="mb-5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-[--text-dim]">Progress</span>
          <span className="text-sm font-bold text-white">{data.solvedCount}/{data.total} solved</span>
        </div>
        <ProgressBar value={Math.round((data.solvedCount/data.total)*100)} tone="success" />
      </Card>
      <div className="flex gap-2 mb-4">
        {diffs.map(d=><button key={d} onClick={()=>setFilter(d)} className={`px-4 py-2 rounded-xl text-sm font-medium ${filter===d?'grad-bg text-white':'bg-white/5 text-[--text-dim] hover:bg-white/10'}`}>{d}</button>)}
      </div>
      <div className="space-y-2.5">
        {shown.map(q=>(
          <Card key={q.id} className="!p-4 cursor-pointer" onClick={()=>setExpanded(x=>x===q.id?null:q.id)}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span onClick={(e)=>toggleSolved(e,q.id)}>{q.solved ? '✅' : '⬜'}</span>
                <span className="text-white text-sm font-medium">{q.title}</span>
                <Chip>{q.languages.length>1 ? `${q.languages.length} languages` : q.lang}</Chip>
              </div>
              <div className="flex items-center gap-2">
                <Chip tone={diffColor[q.diff]}>{q.diff}</Chip>
                <span className="text-[--text-dim] text-xs">{expanded===q.id ? '▲' : '▼'}</span>
              </div>
            </div>
            {expanded===q.id && <CodingQuestionEditor q={q} onSaved={onSaved} />}
          </Card>
        ))}
      </div>
    </div>
  );
}

const RESUME_SECTIONS = [
  ['summary', 'Summary'],
  ['education', 'Education'],
  ['skills', 'Skills'],
  ['experience', 'Experience'],
  ['projects', 'Projects'],
  ['certifications', 'Certifications'],
];
const DEFAULT_RESUME_SECTIONS = { summary: true, education: true, skills: true, experience: true, projects: true, certifications: true };

function SectionHeading({ icon, children, right }){
  return (
    <div className="flex items-center justify-between mb-3">
      <h3 className="text-xs font-semibold tracking-widest uppercase text-indigo-300/70 flex items-center gap-1.5">
        {icon && <Icon name={icon} className="w-3.5 h-3.5" />}
        {children}
      </h3>
      {right}
    </div>
  );
}

function LabeledInput({ label, value, onChange, placeholder, disabled, className='' }){
  return (
    <label className={`block ${className}`}>
      <div className="text-xs text-[--text-faint] mb-1">{label}</div>
      <input value={value||''} disabled={disabled} onChange={e=>onChange(e.target.value)} placeholder={placeholder||label}
        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder:text-[--text-faint] focus:border-indigo-400/50 disabled:opacity-50" />
    </label>
  );
}

function ContactField({ icon, value, placeholder, onChange, readOnly, className='' }){
  return (
    <div className={`flex items-center gap-2.5 bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 ${className}`}>
      <Icon name={icon} className="w-4 h-4 text-indigo-300 shrink-0" />
      {readOnly ? (
        <span className="text-sm text-[--text-dim] truncate">{value || '—'}</span>
      ) : (
        <input value={value||''} onChange={e=>onChange(e.target.value)} placeholder={placeholder}
          className="flex-1 min-w-0 bg-transparent text-sm text-white placeholder:text-[--text-faint] focus:outline-none" />
      )}
    </div>
  );
}

function emptyExperienceForm(){
  return { kind:'internship', title:'', organization:'', location:'', startDate:'', endDate:'', current:false, description:'' };
}

// Manages the student's real work experience / internship entries — the one
// resume section this app has no other in-app signal for, so it's entirely
// hand-entered (unlike projects/certifications, which auto-populate from
// real platform activity).
function ExperienceManager({ experience, onChange }){
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyExperienceForm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const openNew = () => { setForm(emptyExperienceForm()); setEditingId(null); setError(''); setFormOpen(true); };
  const openEdit = (e) => {
    setForm({ kind:e.kind, title:e.title, organization:e.organization||'', location:e.location||'', startDate:e.startDate||'', endDate:e.endDate||'', current:e.current, description:e.description||'' });
    setEditingId(e.id); setError(''); setFormOpen(true);
  };
  const setF = (key, value) => setForm(f=>({ ...f, [key]: value }));

  const save = async () => {
    if(!form.title.trim()){ setError('A title / role is required.'); return; }
    setSaving(true); setError('');
    try {
      const d = editingId
        ? await api('/builder/experience/'+editingId, { method:'PUT', body: form })
        : await api('/builder/experience', { method:'POST', body: form });
      onChange(d.experience);
      setFormOpen(false);
    } catch(e){ setError(e.message); } finally { setSaving(false); }
  };

  const remove = async (id) => {
    try { const d = await api('/builder/experience/'+id, { method:'DELETE' }); onChange(d.experience); }
    catch(e){ setError(e.message); }
  };

  return (
    <div>
      {experience.length>0 && (
        <div className="space-y-2.5 mb-3">
          {experience.map(e=>(
            <div key={e.id} className="bg-white/5 border border-white/10 rounded-xl p-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-white font-medium text-sm">{e.title}{e.organization ? ` — ${e.organization}` : ''}</span>
                    <Chip tone={e.kind==='work' ? 'success' : 'accent'}>{e.kind==='work' ? 'Job' : 'Internship'}</Chip>
                  </div>
                  <div className="text-xs text-[--text-faint] mt-0.5">
                    {[[e.startDate, e.current ? 'Present' : e.endDate].filter(Boolean).join(' – '), e.location].filter(Boolean).join('  ·  ')}
                  </div>
                  {e.description && <div className="text-sm text-[--text-dim] mt-1.5">{e.description}</div>}
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={()=>openEdit(e)} title="Edit" className="text-[--text-faint] hover:text-white p-1.5 rounded-lg hover:bg-white/5"><Icon name="edit" className="w-3.5 h-3.5" /></button>
                  <button onClick={()=>remove(e.id)} title="Remove" className="text-[--text-faint] hover:text-rose-300 p-1.5 rounded-lg hover:bg-white/5"><Icon name="x" className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {!experience.length && !formOpen && (
        <div className="text-sm text-[--text-faint] mb-3">No experience added yet — add an internship or job below.</div>
      )}

      {!formOpen ? (
        <Btn variant="subtle" className="!py-2 !px-4 text-xs" onClick={openNew}>+ Add Experience</Btn>
      ) : (
        <div className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-3">
          <div className="flex gap-2">
            {[['internship','Internship'],['work','Job']].map(([k,label])=>(
              <button key={k} onClick={()=>setF('kind', k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${form.kind===k?'grad-bg text-white':'bg-white/5 text-[--text-dim] hover:bg-white/10'}`}>
                {label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <LabeledInput label="Title / Role" value={form.title} onChange={v=>setF('title',v)} placeholder="e.g. Frontend Developer Intern" />
            <LabeledInput label="Organization" value={form.organization} onChange={v=>setF('organization',v)} placeholder="Company / team name" />
            <LabeledInput label="Location" value={form.location} onChange={v=>setF('location',v)} placeholder="City or Remote" />
            <LabeledInput label="Start Date" value={form.startDate} onChange={v=>setF('startDate',v)} placeholder="e.g. Jun 2025" />
            <LabeledInput label="End Date" value={form.endDate} onChange={v=>setF('endDate',v)} placeholder="e.g. Aug 2025" disabled={form.current} />
          </div>
          <label className="flex items-center gap-2 text-xs text-[--text-dim] cursor-pointer">
            <input type="checkbox" className="accent-indigo-400" checked={form.current} onChange={e=>setF('current', e.target.checked)} />
            I currently work here
          </label>
          <div>
            <div className="text-xs text-[--text-faint] mb-1">Description</div>
            <textarea value={form.description} onChange={e=>setF('description', e.target.value)} rows={2}
              placeholder="What did you build, ship, or learn?"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder:text-[--text-faint] focus:border-indigo-400/50" />
          </div>
          {error && <div className="text-xs text-rose-300">{error}</div>}
          <div className="flex gap-2">
            <Btn variant="primary" className="!py-2 !px-4 text-xs" onClick={save} disabled={saving}>{saving?'Saving…':(editingId?'Save Changes':'Add')}</Btn>
            <Btn variant="ghost" className="!py-2 !px-4 text-xs" onClick={()=>setFormOpen(false)}>Cancel</Btn>
          </div>
        </div>
      )}
    </div>
  );
}

function BuilderPage(){
  const [data, setData] = useState(null);
  const [sections, setSections] = useState(DEFAULT_RESUME_SECTIONS);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState('');
  const [saveStatus, setSaveStatus] = useState(''); // '' | 'saving' | 'saved'
  const saveTimer = useRef(null);

  const load = () => {
    setError('');
    api('/builder/generate').then(d=>{ setData(d); setSections(DEFAULT_RESUME_SECTIONS); }).catch(e=>setError(e.message));
  };
  useEffect(()=>{ load(); }, []);

  const toggleSection = (key) => setSections(prev=>({ ...prev, [key]: !prev[key] }));
  const updateField = (key, value) => setData(prev=>({ ...prev, [key]: value }));
  const removeSkill = (skill) => setData(prev=>({ ...prev, skills: prev.skills.filter(s=>s!==skill) }));
  const updateBullet = (idx, text) => setData(prev=>({ ...prev, projects: prev.projects.map((p,i)=> i===idx ? { ...p, bullet: text } : p) }));

  // Autosaves manually-entered header/education fields back to the real
  // profile (debounced) — this is what lets "Full Stack Developer @
  // Company" phone/LinkedIn/GitHub/education persist for next time, not
  // just live in this one download.
  const saveProfilePatch = (patch) => {
    setSaveStatus('saving');
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async ()=>{
      try { await api('/profile', { method:'PUT', body: patch }); setSaveStatus('saved'); setTimeout(()=>setSaveStatus(''), 1500); }
      catch(e){ setSaveStatus(''); setError(e.message); }
    }, 700);
  };
  const updateHeaderField = (key, value, profileKey) => {
    setData(prev=>({ ...prev, header: { ...prev.header, [key]: value } }));
    if(profileKey) saveProfilePatch({ [profileKey]: value });
  };
  const updateEducationField = (key, value, profileKey) => {
    setData(prev=>({ ...prev, education: { ...(prev.education||{}), [key]: value } }));
    saveProfilePatch({ [profileKey]: value });
  };

  const download = async (format) => {
    setDownloading(format); setError('');
    try { await downloadFile(`/builder/download/${format}`, { ...data, sections }, format==='pdf' ? 'resume.pdf' : 'resume.docx'); }
    catch(e){ setError(e.message); } finally { setDownloading(''); }
  };

  if(error && !data) return <ErrorBanner message={error} />;
  if(!data) return <Spinner />;
  const edu = data.education || {};
  return (
    <div className="page-enter">
      <PageHeader eyebrow="Module 10" title="AI Resume Writing" subtitle="A complete resume built from your real profile, verified skills, and completed projects — edit it your way, then download as PDF or Word." />
      <ErrorBanner message={error} />
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Chip tone={data.source==='ai' ? 'accent' : 'neutral'}>{data.source==='ai' ? '✨ AI-written' : 'Rule-based'}</Chip>
          {saveStatus && <span className="text-xs text-[--text-faint]">{saveStatus==='saving' ? 'Saving…' : 'Saved ✓'}</span>}
        </div>
        <div className="flex gap-2">
          <Btn variant="ghost" onClick={load}>✨ Regenerate with AI</Btn>
          <Btn variant="subtle" onClick={()=>download('pdf')} disabled={!!downloading}>{downloading==='pdf' ? 'Building…' : '⬇ Download PDF'}</Btn>
          <Btn variant="subtle" onClick={()=>download('docx')} disabled={!!downloading}>{downloading==='docx' ? 'Building…' : '⬇ Download Word'}</Btn>
        </div>
      </div>

      <Card className="max-w-3xl mb-5" hover={false}>
        <h3 className="text-xs font-semibold tracking-widest uppercase text-indigo-300/70 mb-3">Build it your way — choose what to include</h3>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {RESUME_SECTIONS.map(([key, label])=>(
            <label key={key} className="flex items-center gap-2 text-sm text-[--text-dim] cursor-pointer">
              <input type="checkbox" className="accent-indigo-400" checked={sections[key]} onChange={()=>toggleSection(key)} />
              {label}
            </label>
          ))}
        </div>
        <p className="text-xs text-[--text-faint] mt-3">Every field below is editable — contact info and education save automatically to your profile as you type.</p>
      </Card>

      <Card className="max-w-3xl overflow-hidden" hover={false}>
        <div className="h-1.5 -mx-6 -mt-6 mb-6 grad-bg" />

        <div className="flex items-start gap-4 mb-5">
          <div className="w-16 h-16 rounded-2xl grad-bg flex items-center justify-center text-2xl font-bold glow-sm shrink-0">{(data.header.name||'?')[0]}</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline justify-between flex-wrap gap-2">
              <h2 className="font-display text-2xl font-bold text-white">{data.header.name}</h2>
              <Chip tone="accent">Target: {data.header.targetRole}</Chip>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-6">
          <ContactField icon="mail" value={data.header.email} readOnly />
          <ContactField icon="phone" value={data.header.phone} placeholder="Phone number" onChange={v=>updateHeaderField('phone', v, 'phone')} />
          <ContactField icon="pin" value={data.header.location} placeholder="City, State" onChange={v=>updateHeaderField('location', v, 'preferredLocation')} />
          <ContactField icon="link" value={data.header.linkedin} placeholder="linkedin.com/in/you" onChange={v=>updateHeaderField('linkedin', v, 'linkedinUrl')} />
          <ContactField icon="link" value={data.header.github} placeholder="github.com/you" onChange={v=>updateHeaderField('github', v, 'githubUrl')} />
          <ContactField icon="pin" value={data.header.address} placeholder="Full address (optional)" onChange={v=>updateHeaderField('address', v, 'address')} />
        </div>

        {sections.summary && (
          <div className="mb-6">
            <SectionHeading icon="sparkles">Summary / Objective</SectionHeading>
            <textarea value={data.summary} onChange={e=>updateField('summary', e.target.value)} rows={3}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-[--text-dim] leading-relaxed focus:border-indigo-400/50" />
          </div>
        )}

        {sections.education && (
          <div className="mb-6">
            <SectionHeading icon="book-open">Education</SectionHeading>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <LabeledInput label="College / University" value={edu.college} onChange={v=>updateEducationField('college', v, 'college')} />
              <LabeledInput label="Department" value={edu.department} onChange={v=>updateEducationField('department', v, 'department')} />
              <LabeledInput label="Graduation Year" value={edu.graduationYear} onChange={v=>updateEducationField('graduationYear', v, 'graduationYear')} />
              <LabeledInput label="CGPA" value={edu.cgpa} onChange={v=>updateEducationField('cgpa', v, 'cgpa')} />
            </div>
          </div>
        )}

        {sections.skills && (
          <div className="mb-6">
            <SectionHeading icon="target">Technical Skills</SectionHeading>
            <div className="flex flex-wrap gap-2">
              {data.skills.length ? data.skills.map(s=>(
                <button key={s} onClick={()=>removeSkill(s)} title="Remove from this resume" className="group">
                  <Chip tone="accent">{s} <span className="text-indigo-300/70 group-hover:text-white ml-1">✕</span></Chip>
                </button>
              )) : <span className="text-sm text-[--text-faint]">Add skills to your profile to include them here.</span>}
            </div>
          </div>
        )}

        {sections.experience && (
          <div className="mb-6">
            <SectionHeading icon="briefcase">Experience &amp; Internships</SectionHeading>
            <ExperienceManager experience={data.experience || []} onChange={(exp)=>setData(prev=>({ ...prev, experience: exp }))} />
          </div>
        )}

        {sections.projects && (
          <div className="mb-6">
            <SectionHeading icon="wrench">Projects</SectionHeading>
            {data.projects.length ? (
              <div className="space-y-4">
                {data.projects.map((p,i)=>(
                  <div key={p.name}>
                    <div className="text-white font-medium text-sm mb-1">{p.name}</div>
                    <textarea value={p.bullet} onChange={e=>updateBullet(i, e.target.value)} rows={2}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-[--text-dim] focus:border-indigo-400/50" />
                    <div className="flex flex-wrap gap-1.5 mt-1.5">{p.tags.map(t=><Chip key={t}>{t}</Chip>)}</div>
                  </div>
                ))}
              </div>
            ) : <span className="text-sm text-[--text-faint]">Mark projects complete in the Projects tab to include them here.</span>}
          </div>
        )}

        {sections.certifications && (
          <div>
            <SectionHeading icon="bookmark">Certifications &amp; Verified Learning</SectionHeading>
            {data.certifications && data.certifications.length ? (
              <div className="space-y-3">
                {data.certifications.map(c=>(
                  <div key={c.kind+c.label} className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-white font-medium text-sm">{c.label}</div>
                      <div className="text-xs text-[--text-faint]">{c.detail}</div>
                    </div>
                    <Chip tone="success">Verified</Chip>
                  </div>
                ))}
              </div>
            ) : (
              <span className="text-sm text-[--text-faint]">Nothing verified yet — pass a skill quiz on the Roadmap or complete the placement assessment, and it'll show up here automatically.</span>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}

// Simple animated avatar that reacts to speaking/listening state using the
// browser's free built-in speech APIs — no paid video-avatar service involved.
function InterviewAvatar({ speaking, listening }){
  return (
    <div className="flex flex-col items-center justify-center py-6">
      <div className="relative w-24 h-24 flex items-center justify-center">
        {(speaking || listening) && (
          <span className={`absolute inset-0 rounded-full ${speaking ? 'bg-indigo-500/30' : 'bg-emerald-500/30'} animate-ping`}></span>
        )}
        <div className={`relative w-20 h-20 rounded-full grad-bg flex items-center justify-center text-3xl transition-transform duration-300 ${speaking ? 'scale-110' : listening ? 'scale-105' : 'scale-100'}`}>
          {speaking ? '🗣️' : listening ? '👂' : '🙂'}
        </div>
      </div>
      <div className="text-xs text-[--text-faint] mt-3">
        {speaking ? 'Speaking the question…' : listening ? 'Listening for your answer…' : 'Ready'}
      </div>
    </div>
  );
}

const INTERVIEW_TYPE_LABELS = { intro: 'Introduction', technical: 'Technical', behavioral: 'Behavioral', closing: 'Closing' };

function fmtElapsed(s){
  const m = Math.floor(s/60), sec = s%60;
  return `${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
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
function InterviewPage(){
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

  const loadQuestions = (regenerate) => {
    (regenerate ? setRegenerating : setLoading)(true);
    setError('');
    return api('/interview/questions' + (regenerate ? '?regenerate=true' : ''))
      .then(d => { setQuestions(d.questions); setCareer(d.career); setSource(d.source); })
      .catch(e => setError(e.message))
      .finally(() => (regenerate ? setRegenerating : setLoading)(false));
  };
  useEffect(() => { loadQuestions(false); }, []);

  // A visible, real elapsed-time clock per question — no hard cutoff, just
  // the same time-awareness a real interview creates. Resets every time a
  // new question is shown.
  useEffect(() => {
    if(phase !== 'interview') return;
    setElapsed(0);
    const t = setInterval(() => setElapsed(e => e+1), 1000);
    return () => clearInterval(t);
  }, [phase, idx]);

  const speakQuestion = (text) => {
    if(!ttsSupported) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  // Auto-read each question aloud when voice mode is on and the question changes.
  useEffect(()=>{
    if(phase==='interview' && voiceMode && questions[idx]) speakQuestion(questions[idx].q);
    return () => { if(ttsSupported) window.speechSynthesis.cancel(); };
    // eslint-disable-next-line
  }, [phase, voiceMode, idx, questions.length]);

  const startListening = () => {
    if(!sttSupported) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SR();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => setListening(true);
    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setAnswer(prev => (prev ? prev + ' ' : '') + transcript);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
  };
  const stopListening = () => { recognitionRef.current && recognitionRef.current.stop(); };

  const recordAnswer = (entry) => {
    setAnswers(prev => { const next = [...prev]; next[idx] = entry; return next; });
    setAnswer('');
    if(idx+1 >= questions.length){
      setPhase('report');
      // Server recomputes the real average from this session's actual scored
      // answers and files a real notification — see routes/interview.js.
      api('/interview/complete', { method:'POST' }).catch(()=>{});
    } else setIdx(i => i+1);
  };

  const submitAndContinue = async () => {
    setSubmitting(true); setError('');
    try {
      const d = await api('/interview/answer', { method:'POST', body:{ questionIndex: idx, answer } });
      recordAnswer({ question: questions[idx].q, type: questions[idx].type, feedback: d.feedback, skipped: false });
    } catch(e){ setError(e.message); } finally { setSubmitting(false); }
  };
  const skipQuestion = () => recordAnswer({ question: questions[idx].q, type: questions[idx].type, feedback: null, skipped: true });

  const startInterview = () => { setPhase('interview'); setIdx(0); setAnswers([]); setAnswer(''); setError(''); };
  const retakeSame = () => { setPhase('interview'); setIdx(0); setAnswers([]); setAnswer(''); setError(''); };
  const newInterview = () => loadQuestions(true).then(() => { setPhase('start'); setIdx(0); setAnswers([]); setAnswer(''); });

  if(loading) return <Spinner label="Preparing your mock interview…" />;
  if(error && !questions.length) return <ErrorBanner message={error} />;

  const VoiceControls = ({ compact }) => (
    <div className={`flex items-center gap-2 flex-wrap ${compact ? '' : 'mb-4'}`}>
      <button onClick={()=>setVoiceMode(v=>!v)} disabled={!ttsSupported && !sttSupported}
        className={`px-3.5 py-2 rounded-xl text-xs font-medium ${voiceMode?'grad-bg text-white':'bg-white/5 text-[--text-dim] hover:bg-white/10'} disabled:opacity-40 disabled:cursor-not-allowed`}>
        🎙️ Voice Mode
      </button>
      {voiceMode && (
        <button onClick={()=>setAvatarMode(v=>!v)}
          className={`px-3.5 py-2 rounded-xl text-xs font-medium ${avatarMode?'grad-bg text-white':'bg-white/5 text-[--text-dim] hover:bg-white/10'}`}>
          🧑‍💻 Avatar
        </button>
      )}
      {!ttsSupported && !sttSupported && (
        <span className="text-xs text-[--text-faint]">Voice features aren't supported in this browser — try Chrome or Edge.</span>
      )}
    </div>
  );

  /* ---------------- START (pre-interview briefing) ---------------- */
  if(phase === 'start'){
    return (
      <div className="page-enter">
        <PageHeader eyebrow="Module 11" title="AI Mock Interview" subtitle="A structured, role-aware interview — answered like the real thing, scored in a full report at the end." />
        <ErrorBanner message={error} />
        <Card className="max-w-2xl">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-12 h-12 rounded-xl grad-bg flex items-center justify-center text-xl shrink-0">{career ? career.icon : '🎯'}</div>
            <div>
              <div className="text-white font-semibold">{career ? `${career.title} Mock Interview` : 'General Mock Interview'}</div>
              <div className="text-xs text-[--text-faint]">
                {questions.length} questions · ~{questions.length * 2} min · {source==='ai' ? 'Tailored by AI to this role' : 'Curated question bank'}
              </div>
            </div>
          </div>

          <div className="space-y-2 mb-5">
            {questions.map((q,i)=>(
              <div key={i} className="flex items-center gap-3 text-sm">
                <span className="w-6 h-6 rounded-full bg-white/5 flex items-center justify-center text-xs shrink-0 text-[--text-faint]">{i+1}</span>
                <Chip tone="neutral">{INTERVIEW_TYPE_LABELS[q.type] || 'Question'}</Chip>
              </div>
            ))}
          </div>

          <div className="bg-white/5 rounded-xl p-4 text-sm text-[--text-dim] mb-5">
            💡 Answer like it's the real thing — full sentences, out loud if you use Voice Mode. Scores and feedback stay hidden until your Interview Report at the end, just like a real debrief.
          </div>

          {!career && (
            <div className="bg-indigo-400/10 border border-indigo-400/20 rounded-xl p-4 text-sm text-indigo-200 mb-5">
              Pick a target role on the Skill Gap page to get questions tailored specifically to it instead of this general set.
            </div>
          )}

          <div className="flex gap-2 flex-wrap items-center">
            <Btn onClick={startInterview}>Start Interview →</Btn>
            <Btn variant="ghost" onClick={()=>loadQuestions(true)} disabled={regenerating}>{regenerating ? 'Building…' : '🔄 New Question Set'}</Btn>
          </div>
        </Card>
      </div>
    );
  }

  /* ---------------- INTERVIEW (one question at a time, no scores) ---------------- */
  if(phase === 'interview'){
    const q = questions[idx];
    const isLast = idx+1 >= questions.length;
    return (
      <div className="page-enter">
        <PageHeader eyebrow="Module 11" title="AI Mock Interview" subtitle={`${career ? career.title + ' · ' : ''}Question ${idx+1} of ${questions.length}`} />
        <ErrorBanner message={error} />

        <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
          <div className="flex items-center gap-1.5">
            {questions.map((_,i)=>(
              <span key={i} className={`w-2.5 h-2.5 rounded-full transition-colors ${i<idx?'bg-emerald-400':i===idx?'grad-bg':'bg-white/10'}`}></span>
            ))}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${elapsed>150?'bg-amber-400/10 text-amber-300':'bg-white/5 text-[--text-dim]'}`}>
              ⏱ {fmtElapsed(elapsed)}
            </span>
            <VoiceControls compact />
          </div>
        </div>

        <Card className="max-w-2xl">
          {voiceMode && avatarMode && <InterviewAvatar speaking={speaking} listening={listening} />}
          <Chip tone="accent">{INTERVIEW_TYPE_LABELS[q.type] || 'Question'}</Chip>
          <div className="flex items-center gap-2 mt-3 mb-1">
            <h3 className="font-display text-lg font-semibold text-white flex-1">{q.q}</h3>
            {voiceMode && ttsSupported && (
              <button onClick={()=>speakQuestion(q.q)} title="Read question aloud"
                className="shrink-0 w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center">
                {speaking ? '🔊' : '🔈'}
              </button>
            )}
          </div>
          {q.tip && <div className="text-xs text-[--text-faint] mb-4">💡 {q.tip}</div>}

          <textarea value={answer} onChange={e=>setAnswer(e.target.value)} rows={6} placeholder="Type your answer…"
            className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white mb-4" />
          <div className="flex gap-2 flex-wrap">
            <Btn onClick={submitAndContinue} disabled={!answer || submitting}>
              {submitting ? 'Scoring…' : isLast ? 'Submit & View Report →' : 'Submit & Continue →'}
            </Btn>
            {voiceMode && sttSupported && (
              <Btn variant="subtle" onClick={listening ? stopListening : startListening}>
                {listening ? '⏹ Stop Listening' : '🎤 Speak Answer'}
              </Btn>
            )}
            <Btn variant="ghost" onClick={skipQuestion} disabled={submitting}>Skip →</Btn>
          </div>
        </Card>
      </div>
    );
  }

  /* ---------------- REPORT (final debrief, once everything is answered/skipped) ---------------- */
  const answered = answers.filter(a => a && !a.skipped && a.feedback);
  const avg = (key) => answered.length ? Math.round(answered.reduce((s,a)=>s+a.feedback[key],0)/answered.length) : 0;
  const overallAvg = avg('overall');
  const dimAvgs = ['confidence','communication','technical'].map(key => ({ key, value: avg(key) }));
  const sortedDims = [...dimAvgs].sort((a,b)=>b.value-a.value);
  const strongest = sortedDims[0], weakest = sortedDims[sortedDims.length-1];
  const scoreTone = (v) => v>=70 ? 'success' : v<40 ? 'danger' : 'accent';

  return (
    <div className="page-enter">
      <PageHeader eyebrow="Module 11" title="Interview Report" subtitle={`${career ? career.title + ' mock interview' : 'Mock interview'} — complete.`} />
      <ErrorBanner message={error} />

      {answered.length === 0 ? (
        <Card className="max-w-2xl">
          <div className="text-sm text-[--text-dim] mb-4">Every question was skipped, so there's nothing to score yet. Give it a real shot next time — even a rough answer beats no data.</div>
          <Btn onClick={retakeSame}>Retake This Set →</Btn>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
            <Card className="text-center">
              <div className="text-xs text-[--text-faint] mb-3">Overall Readiness</div>
              <div className="relative w-28 h-28 mx-auto">
                <ScoreRing value={overallAvg} size={112} />
                <div className="absolute inset-0 flex items-center justify-center text-2xl font-bold text-white">{overallAvg}</div>
              </div>
              <div className="text-xs text-[--text-faint] mt-3">{answered.length} of {questions.length} answered</div>
            </Card>
            <Card className="md:col-span-2">
              <div className="grid grid-cols-3 gap-4">
                {dimAvgs.map(d=>(
                  <div key={d.key} className="text-center">
                    <div className="text-xl font-bold text-white">{d.value}</div>
                    <div className="text-xs text-[--text-faint] capitalize">{d.key}</div>
                  </div>
                ))}
              </div>
              <div className="mt-5 pt-5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs font-semibold text-emerald-300 mb-1">💪 Strongest area</div>
                  <div className="text-sm text-[--text-dim] capitalize">{strongest.key} — {strongest.value}/100</div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-amber-300 mb-1">🎯 Focus next</div>
                  <div className="text-sm text-[--text-dim] capitalize">{weakest.key} — {weakest.value}/100</div>
                </div>
              </div>
            </Card>
          </div>

          <div className="space-y-3 mb-6">
            {answers.map((a,i)=>(
              <Card key={i} className="!p-4">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <Chip tone="neutral">{INTERVIEW_TYPE_LABELS[a.type] || 'Question'}</Chip>
                  {a.skipped ? <Chip tone="neutral">Skipped</Chip> : <Chip tone={scoreTone(a.feedback.overall)}>{a.feedback.overall}/100</Chip>}
                </div>
                <div className="text-sm text-white font-medium">{a.question}</div>
                {!a.skipped && a.feedback.feedback && <div className="text-xs text-[--text-dim] mt-2">💬 {a.feedback.feedback}</div>}
              </Card>
            ))}
          </div>

          <div className="flex gap-2 flex-wrap">
            <Btn onClick={retakeSame}>🔁 Retake These Questions</Btn>
            <Btn variant="ghost" onClick={newInterview} disabled={regenerating}>{regenerating ? 'Building…' : '✨ New Mock Interview'}</Btn>
          </div>
        </>
      )}
    </div>
  );
}

function PrepPage(){
  const [prep, setPrep] = useState(null);
  const [tab, setTab] = useState(null);
  const [error, setError] = useState('');
  useEffect(()=>{ api('/interview/prep').then(d=>{ setPrep(d.prep); setTab(Object.keys(d.prep)[0]); }).catch(e=>setError(e.message)); }, []);
  if(error) return <ErrorBanner message={error} />;
  if(!prep) return <Spinner />;
  return (
    <div className="page-enter">
      <PageHeader eyebrow="Module 12" title="Interview Preparation" subtitle="Role-based question bank across formats." />
      <div className="flex gap-2 mb-5 flex-wrap">
        {Object.keys(prep).map(t=><button key={t} onClick={()=>setTab(t)} className={`px-4 py-2 rounded-xl text-sm font-medium ${tab===t?'grad-bg text-white':'bg-white/5 text-[--text-dim] hover:bg-white/10'}`}>{t}</button>)}
      </div>
      <div className="space-y-2.5">
        {prep[tab].map((q,i)=>(
          <Card key={i} className="!p-4 flex items-center gap-3">
            <span className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-xs shrink-0">{i+1}</span>
            <span className="text-sm text-[--text-dim]">{q}</span>
          </Card>
        ))}
      </div>
    </div>
  );
}

function CompaniesPage({ initialCompany, onConsumeInitialCompany }){
  const [companies, setCompanies] = useState([]);
  const [selName, setSelName] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');

  useEffect(()=>{
    api('/jobs/companies').then(d=>{
      setCompanies(d.companies);
      const initial = initialCompany && d.companies.some(c=>c.name===initialCompany) ? initialCompany : d.companies[0]?.name;
      setSelName(initial);
      if(onConsumeInitialCompany) onConsumeInitialCompany();
    }).catch(e=>setError(e.message));
  }, []);
  useEffect(()=>{ if(selName) api('/jobs/companies/'+encodeURIComponent(selName)).then(d=>setDetail(d.company)).catch(e=>setError(e.message)); }, [selName]);

  if(error) return <ErrorBanner message={error} />;
  if(!companies.length || !detail) return <Spinner />;
  return (
    <div className="page-enter">
      <PageHeader eyebrow="Module 13" title="Company-wise Preparation" subtitle="Hiring process, rounds, and your real skill match per company." />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="space-y-2">
          {companies.map(c=>(
            <button key={c.name} onClick={()=>setSelName(c.name)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-colors ${selName===c.name?'grad-bg text-white':'glass glass-hover'}`}>
              <span className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-xs font-bold shrink-0">{c.name[0]}</span>
              <span className="text-sm font-medium">{c.name}</span>
            </button>
          ))}
        </div>
        <Card className="md:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-xl font-semibold text-white">{detail.name}</h3>
            <Chip tone="success">{detail.match}% Match</Chip>
          </div>
          <div className="grid grid-cols-3 gap-4 mb-5">
            <div><div className="text-xs text-[--text-faint]">Rounds</div><div className="text-white font-semibold">{detail.rounds}</div></div>
            <div><div className="text-xs text-[--text-faint]">Past Questions</div><div className="text-white font-semibold">{detail.questions}</div></div>
            <div><div className="text-xs text-[--text-faint]">Expected Salary</div><div className="text-white font-semibold">{detail.salary}</div></div>
          </div>
          <div className="text-xs text-[--text-faint] mb-2">Hiring Process</div>
          <div className="flex flex-wrap gap-2 mb-5">
            {detail.process.map((p,i)=>(<React.Fragment key={p}><Chip tone="accent">{p}</Chip>{i<detail.process.length-1 && <span className="text-[--text-faint]">→</span>}</React.Fragment>))}
          </div>
          <div className="bg-white/5 rounded-xl p-4 text-sm text-[--text-dim]">💡 Tip: Focus on DSA fundamentals + a strong "why {detail.name}" story for HR round.</div>
        </Card>
      </div>
    </div>
  );
}

// Small pill-style link buttons that open a real, live, pre-filled search
// on the actual job portal in a new tab — not a fake "Apply" action.
function JobSiteLinks({ links }){
  if(!links) return null;
  const sites = [
    { key:'naukri', label:'Naukri', url: links.naukri },
    { key:'linkedin', label:'LinkedIn', url: links.linkedin },
    { key:'indeed', label:'Indeed', url: links.indeed },
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {sites.map(s=>(
        <a key={s.key} href={s.url} target="_blank" rel="noopener noreferrer"
          className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[--text-dim] hover:text-white transition-colors inline-flex items-center gap-1">
          {s.label} <span className="text-[10px]">↗</span>
        </a>
      ))}
    </div>
  );
}

function JobsPage({ initialJobId, onConsumeInitialJobId }){
  const [jobs, setJobs] = useState(null);
  const [error, setError] = useState('');
  const [applyingId, setApplyingId] = useState(null);
  const [highlightId, setHighlightId] = useState(null);

  const [what, setWhat] = useState('');
  const [where, setWhere] = useState('');
  const [live, setLive] = useState(null); // { enabled, results, error }
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveSearched, setLiveSearched] = useState(false);

  const load = () => api('/jobs').then(d=>setJobs(d.jobs)).catch(e=>setError(e.message));
  useEffect(()=>{ load(); }, []);

  // Deep-link from search: scroll to and briefly highlight the matching job card.
  useEffect(()=>{
    if(initialJobId && jobs){
      setHighlightId(initialJobId);
      const el = document.getElementById('job-'+initialJobId);
      if(el) el.scrollIntoView({ behavior:'smooth', block:'center' });
      if(onConsumeInitialJobId) onConsumeInitialJobId();
      const t = setTimeout(()=>setHighlightId(null), 2500);
      return ()=>clearTimeout(t);
    }
  }, [jobs, initialJobId]);

  const apply = async (job) => {
    setApplyingId(job.id); setError('');
    try { await api('/applications', { method:'POST', body:{ jobId: job.id } }); }
    catch(e){ setError(e.message); } finally { setApplyingId(null); }
  };

  const searchLive = async () => {
    setLiveLoading(true); setLiveSearched(true);
    try {
      const qs = new URLSearchParams({ what, where }).toString();
      const d = await api('/jobs/live?' + qs);
      setLive(d);
    } catch(e){ setLive({ enabled:true, error:e.message, results:[] }); }
    finally { setLiveLoading(false); }
  };

  // Check live-search availability once on load (empty query) so we know
  // whether to show the "connect a free key" prompt before the user searches.
  useEffect(()=>{ api('/jobs/live').then(d=>setLive(d)).catch(()=>{}); }, []);

  if(error) return <ErrorBanner message={error} />;
  if(!jobs) return <Spinner />;
  return (
    <div className="page-enter">
      <PageHeader eyebrow="Module 14" title="Job Recommendations" subtitle="Match % computed live from your real skill profile. Links go to real, live listings — nothing here is fake." />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
        {jobs.map(j=>(
          <Card key={j.id} id={'job-'+j.id} className={`flex flex-col transition-shadow ${highlightId===j.id ? 'ring-2 ring-indigo-400 shadow-lg shadow-indigo-500/20' : ''}`}>
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="text-white font-semibold">{j.role}</div>
                <div className="text-sm text-[--text-dim]">{j.company} · {j.location}</div>
              </div>
              <Chip tone="success">{j.match}% Match</Chip>
            </div>
            <ProgressBar value={j.match} tone="success" />
            <div className="mt-4 mb-3">
              <div className="text-xs text-[--text-faint] mb-1.5">Search live listings for this role</div>
              <JobSiteLinks links={j.links} />
            </div>
            <Btn variant="subtle" className="mt-auto self-start !py-2 !px-3 text-xs" disabled={applyingId===j.id} onClick={()=>apply(j)}>
              {applyingId===j.id ? 'Adding…' : '📌 Track in Job Tracker'}
            </Btn>
          </Card>
        ))}
      </div>

      <PageHeader eyebrow="Live" title="Live Job Search" subtitle="Real, current postings — powered by Adzuna's job API." />
      <Card className="mb-6">
        <div className="flex flex-col sm:flex-row gap-3 mb-2">
          <input value={what} onChange={e=>setWhat(e.target.value)} placeholder="Role or keyword (e.g. Python Developer)"
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder:text-[--text-dim]" />
          <input value={where} onChange={e=>setWhere(e.target.value)} placeholder="Location (e.g. Bengaluru)"
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder:text-[--text-dim]" />
          <Btn onClick={searchLive} disabled={liveLoading || (live && live.enabled===false)} className="!py-2 !px-4 text-sm">
            {liveLoading ? 'Searching…' : '🔎 Search'}
          </Btn>
        </div>

        {live && live.enabled===false && (
          <div className="text-sm text-[--text-dim] bg-white/5 rounded-xl p-4 mt-2">
            Live in-app listings need a free Adzuna API key (no credit card) — get one at{' '}
            <a href="https://developer.adzuna.com/signup" target="_blank" rel="noopener noreferrer" className="text-indigo-300 underline">developer.adzuna.com/signup</a>,
            then add <code className="text-xs bg-white/10 px-1.5 py-0.5 rounded">ADZUNA_APP_ID</code> and <code className="text-xs bg-white/10 px-1.5 py-0.5 rounded">ADZUNA_APP_KEY</code> to your <code className="text-xs bg-white/10 px-1.5 py-0.5 rounded">.env</code>.
            Until then, use the Naukri / LinkedIn / Indeed buttons above — those are real live searches too.
          </div>
        )}

        {live && live.enabled && live.error && (
          <div className="text-sm text-amber-300 bg-amber-400/10 rounded-xl p-4 mt-2">{live.error}</div>
        )}

        {live && live.enabled && !live.error && liveSearched && live.results && live.results.length===0 && !liveLoading && (
          <div className="text-sm text-[--text-dim] mt-2">No live results for that search — try a broader role or location.</div>
        )}
      </Card>

      {live && live.enabled && live.results && live.results.length>0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {live.results.map(r=>(
            <Card key={r.id}>
              <div className="text-white font-semibold mb-1">{r.title}</div>
              <div className="text-sm text-[--text-dim] mb-2">{r.company}{r.location ? ' · ' + r.location : ''}</div>
              {(r.salaryMin || r.salaryMax) && (
                <div className="text-xs text-emerald-300 mb-2">
                  ₹{Math.round(r.salaryMin||0).toLocaleString('en-IN')}–₹{Math.round(r.salaryMax||0).toLocaleString('en-IN')}{r.salaryIsPredicted ? ' (estimated)' : ''}
                </div>
              )}
              {r.description && <p className="text-xs text-[--text-dim] mb-3 line-clamp-3">{r.description}</p>}
              <a href={r.redirectUrl} target="_blank" rel="noopener noreferrer">
                <Btn variant="primary" className="!py-2 !px-3 text-xs">View & Apply →</Btn>
              </a>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function TrackerPage(){
  const [apps, setApps] = useState(null);
  const [error, setError] = useState('');
  const cols = ['Applied','Interview Scheduled','Rejected','Selected'];
  const colColor = { Applied:'accent', 'Interview Scheduled':'warning', Rejected:'danger', Selected:'success' };

  const load = () => api('/applications').then(d=>setApps(d.applications)).catch(e=>setError(e.message));
  useEffect(()=>{ load(); }, []);

  const setStatus = async (id, status) => {
    try { await api(`/applications/${id}/status`, { method:'PATCH', body:{ status } }); load(); }
    catch(e){ setError(e.message); }
  };

  if(error) return <ErrorBanner message={error} />;
  if(!apps) return <Spinner />;
  return (
    <div className="page-enter">
      <PageHeader eyebrow="Module 15–16" title="Job Tracker" subtitle="Real applications, persisted to your account. Click a card to advance its status." />
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {cols.map((col, colIdx)=>(
          <div key={col}>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sm font-semibold text-white">{col}</span>
              <Chip tone={colColor[col]}>{apps.filter(a=>a.status===col).length}</Chip>
            </div>
            <div className="space-y-2.5 min-h-[80px]">
              {apps.filter(a=>a.status===col).map((a)=>(
                <Card key={a.id} className="!p-3.5 cursor-pointer" onClick={()=>{ const next = cols[(colIdx+1)%cols.length]; setStatus(a.id, next); }}>
                  <div className="text-sm font-medium text-white">{a.role}</div>
                  <div className="text-xs text-[--text-dim]">{a.company}</div>
                </Card>
              ))}
              {apps.filter(a=>a.status===col).length===0 && <div className="text-xs text-[--text-faint] italic px-1">No applications</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MentorPage(){
  const [messages, setMessages] = useState([{ role:'ai', text:"Hi! I'm your AI Career Mentor. Ask me anything — which skill to learn next, which company suits you, or how to answer HR questions." }]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  useEffect(()=>{
    api('/mentor/history').then(d=>{ if(d.messages.length) setMessages(d.messages); }).catch(()=>{});
  }, []);
  useEffect(()=>{ if(typeof endRef.current?.scrollIntoView === 'function') endRef.current.scrollIntoView({ behavior:'smooth' }); }, [messages]);

  const send = async (text) => {
    const q = text ?? input;
    if(!q.trim() || sending) return;
    setMessages(m=>[...m, { role:'user', text:q }]);
    setInput('');
    setSending(true);
    try {
      const d = await api('/mentor/chat', { method:'POST', body:{ message: q } });
      setMessages(m=>[...m, { role:'ai', text: d.reply }]);
    } catch(e){
      setMessages(m=>[...m, { role:'ai', text: 'Something went wrong reaching the mentor service: ' + e.message }]);
    } finally { setSending(false); }
  };

  const suggestions = ['Which skill should I learn first?','Which company suits me?','Which certification is useful?'];
  return (
    <div className="page-enter flex flex-col h-[calc(100vh-140px)]">
      <PageHeader eyebrow="Module 18" title="AI Career Mentor" subtitle="Reasons over your real skill gaps — AI-powered when a key is configured, rule-based otherwise." />
      <Card className="flex-1 flex flex-col overflow-hidden" hover={false}>
        <div className="flex-1 overflow-y-auto scrollbar-thin space-y-4 pr-2">
          {messages.map((m,i)=>(
            <div key={i} className={`flex ${m.role==='user'?'justify-end':'justify-start'}`}>
              <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${m.role==='user' ? 'grad-bg text-white' : 'bg-white/5 text-[--text-dim]'}`}>{m.text}</div>
            </div>
          ))}
          <div ref={endRef}></div>
        </div>
        <div className="flex flex-wrap gap-2 mt-4 mb-3">
          {suggestions.map(s=><button key={s} onClick={()=>send(s)} className="text-xs px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 text-[--text-dim]">{s}</button>)}
        </div>
        <div className="flex gap-2">
          <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==='Enter' && send()} placeholder="Ask your mentor…"
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white" />
          <Btn onClick={()=>send()} disabled={sending}>{sending ? '…' : 'Send'}</Btn>
        </div>
      </Card>
    </div>
  );
}

function CareerOutlookPage(){
  const [career, setCareer] = useState(null);
  const [salary, setSalary] = useState(null);
  const [error, setError] = useState('');

  useEffect(()=>{
    Promise.all([api('/predictions/career'), api('/predictions/salary')])
      .then(([c,s])=>{ setCareer(c.prediction); setSalary(s.prediction); })
      .catch(e=>setError(e.message));
  }, []);

  if(error) return <ErrorBanner message={error} />;
  if(!career || !salary) return <Spinner />;

  const pct = (v) => Math.max(0, Math.min(100, Math.round(((v - salary.marketRange.min) / ((salary.marketRange.max - salary.marketRange.min) || 1)) * 100)));

  return (
    <div className="page-enter">
      <PageHeader eyebrow="Career Outlook" title="Career & Salary Prediction" subtitle="Grounded in your real skill match — not a generic estimate." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-semibold text-white">🔮 Career Trajectory</h3>
            <Chip tone={career.source==='ai' ? 'accent' : 'neutral'}>{career.source==='ai' ? '✨ AI' : 'Rule-based'}</Chip>
          </div>
          <div className="text-2xl font-bold text-white mb-1">{career.readiness}</div>
          <div className="text-sm text-[--text-dim] mb-4">Estimated timeline: {career.timeline}</div>
          <ProgressBar value={career.matchPct} />
          <div className="text-xs text-[--text-faint] mt-1 mb-4">{career.matchPct}% skill match to {career.careerTitle}</div>
          {career.narrative && <div className="bg-white/5 rounded-xl p-3 text-sm text-[--text-dim]">💬 {career.narrative}</div>}
        </Card>
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-semibold text-white">💰 Salary Prediction</h3>
            <Chip tone={salary.source==='ai' ? 'accent' : 'neutral'}>{salary.source==='ai' ? '✨ AI' : 'Rule-based'}</Chip>
          </div>
          <div className="text-2xl font-bold text-white mb-1">₹{salary.personalRange.min}–{salary.personalRange.max} LPA</div>
          <div className="text-sm text-[--text-dim] mb-4">Market range for {salary.careerTitle}: ₹{salary.marketRange.min}–{salary.marketRange.max} LPA</div>
          <div className="relative h-2 rounded-full bg-white/5 mb-4">
            <div className="absolute h-2 rounded-full grad-bg" style={{ left:`${pct(salary.personalRange.min)}%`, right:`${100-pct(salary.personalRange.max)}%` }}></div>
          </div>
          {salary.narrative && <div className="bg-white/5 rounded-xl p-3 text-sm text-[--text-dim] mb-3">💬 {salary.narrative}</div>}
          <div className="text-xs text-[--text-faint] mb-1">Top-paying relevant companies</div>
          <div className="flex flex-wrap gap-2">{salary.topPayingCompanies.map(c=><Chip key={c} tone="accent">{c}</Chip>)}</div>
        </Card>
      </div>
      <Card>
        <h3 className="font-display font-semibold text-white mb-4">Trajectory Stages</h3>
        <div className="space-y-3">
          {career.stages.map((s,i)=>(
            <div key={s.stage} className="flex gap-3">
              <span className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold shrink-0">{i+1}</span>
              <div>
                <div className="text-sm font-semibold text-white">{s.stage} <span className="text-[--text-faint] font-normal">· {s.years}</span></div>
                <div className="text-sm text-[--text-dim]">{s.focus}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function CoverLetterPage(){
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const generate = async () => {
    if(!company.trim()){ setError('Target company is required'); return; }
    setLoading(true); setError(''); setCopied(false);
    try { setResult(await api('/documents/cover-letter', { method:'POST', body:{ company, role } })); }
    catch(e){ setError(e.message); } finally { setLoading(false); }
  };

  const copy = () => { navigator.clipboard.writeText(result.letter); setCopied(true); setTimeout(()=>setCopied(false), 1500); };

  return (
    <div className="page-enter">
      <PageHeader eyebrow="AI Resume Writing" title="Cover Letter Generator" subtitle="Grounded in your real profile skills and target career." />
      <ErrorBanner message={error} />
      <Card className="max-w-2xl mb-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
          <div>
            <label className="text-xs text-[--text-faint] block mb-1">Target Company *</label>
            <input value={company} onChange={e=>setCompany(e.target.value)} placeholder="e.g. Google" className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white" />
          </div>
          <div>
            <label className="text-xs text-[--text-faint] block mb-1">Target Role</label>
            <input value={role} onChange={e=>setRole(e.target.value)} placeholder="e.g. Data Analyst" className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white" />
          </div>
        </div>
        <Btn onClick={generate} disabled={loading}>{loading ? 'Writing…' : '✨ Generate Cover Letter'}</Btn>
      </Card>
      {result && (
        <Card className="max-w-2xl">
          <div className="flex items-center justify-between mb-4">
            <Chip tone={result.source==='ai' ? 'accent' : 'neutral'}>{result.source==='ai' ? '✨ AI' : 'Rule-based'}</Chip>
            <Btn variant="ghost" onClick={copy}>{copied ? 'Copied ✓' : 'Copy'}</Btn>
          </div>
          <div className="whitespace-pre-wrap text-sm text-[--text-dim] leading-relaxed">{result.letter}</div>
        </Card>
      )}
    </div>
  );
}

function EmailGeneratorPage(){
  const [types, setTypes] = useState({});
  const [type, setType] = useState('networking-intro');
  const [recipientName, setRecipientName] = useState('');
  const [company, setCompany] = useState('');
  const [context, setContext] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(()=>{ api('/documents/email-types').then(d=>setTypes(d.types)).catch(()=>{}); }, []);

  const generate = async () => {
    setLoading(true); setError(''); setCopied(false);
    try { setResult(await api('/documents/email', { method:'POST', body:{ type, recipientName, company, context } })); }
    catch(e){ setError(e.message); } finally { setLoading(false); }
  };

  const copy = () => { navigator.clipboard.writeText(`Subject: ${result.subject}\n\n${result.body}`); setCopied(true); setTimeout(()=>setCopied(false), 1500); };

  return (
    <div className="page-enter">
      <PageHeader eyebrow="AI Writing" title="Email Generator" subtitle="Networking intros, follow-ups, thank-yous, and cold outreach — genuinely drafted, not fill-in-the-blank." />
      <ErrorBanner message={error} />
      <Card className="max-w-2xl mb-5">
        <label className="text-xs text-[--text-faint] block mb-1">Email Type</label>
        <div className="flex flex-wrap gap-2 mb-4">
          {Object.entries(types).map(([id,label])=>(
            <button key={id} onClick={()=>setType(id)} className={`px-3 py-2 rounded-xl text-xs font-medium ${type===id?'grad-bg text-white':'bg-white/5 text-[--text-dim] hover:bg-white/10'}`}>{label}</button>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
          <div>
            <label className="text-xs text-[--text-faint] block mb-1">Recipient Name</label>
            <input value={recipientName} onChange={e=>setRecipientName(e.target.value)} placeholder="e.g. Priya" className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white" />
          </div>
          <div>
            <label className="text-xs text-[--text-faint] block mb-1">Company</label>
            <input value={company} onChange={e=>setCompany(e.target.value)} placeholder="e.g. Google" className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white" />
          </div>
        </div>
        <label className="text-xs text-[--text-faint] block mb-1">Extra context (optional)</label>
        <textarea value={context} onChange={e=>setContext(e.target.value)} rows={2} placeholder="e.g. her talk on data pipelines, our interview last week…" className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white mb-4" />
        <Btn onClick={generate} disabled={loading}>{loading ? 'Writing…' : '✨ Generate Email'}</Btn>
      </Card>
      {result && (
        <Card className="max-w-2xl">
          <div className="flex items-center justify-between mb-4">
            <Chip tone={result.source==='ai' ? 'accent' : 'neutral'}>{result.source==='ai' ? '✨ AI' : 'Rule-based'}</Chip>
            <Btn variant="ghost" onClick={copy}>{copied ? 'Copied ✓' : 'Copy'}</Btn>
          </div>
          <div className="text-white font-semibold mb-3">Subject: {result.subject}</div>
          <div className="whitespace-pre-wrap text-sm text-[--text-dim] leading-relaxed">{result.body}</div>
        </Card>
      )}
    </div>
  );
}

function NetworkingPage(){
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(()=>{ api('/networking/suggestions').then(d=>setData(d.suggestions)).catch(e=>setError(e.message)); }, []);
  if(error) return <ErrorBanner message={error} />;
  if(!data) return <Spinner />;
  return (
    <div className="page-enter">
      <PageHeader eyebrow="AI Networking" title="Networking Suggestions" subtitle={`Grounded in your real skill match toward ${data.careerTitle}.`} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
        <Card>
          <h3 className="font-display font-semibold text-white mb-4">Top-Matching Companies to Target</h3>
          <div className="space-y-2.5">
            {data.topCompanies.map(c=>(
              <div key={c.name} className="flex items-center justify-between text-sm">
                <span className="text-white">{c.name}</span>
                <Chip tone="accent">{c.match}% match</Chip>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <h3 className="font-display font-semibold text-white mb-4">LinkedIn Search Strings</h3>
          <div className="space-y-2">
            {data.linkedinSearchStrings.map(s=>(
              <div key={s} className="bg-white/5 rounded-xl p-2.5 text-xs text-[--text-dim] font-mono break-all">{s}</div>
            ))}
          </div>
        </Card>
      </div>
      <Card className="mb-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-semibold text-white">Tips</h3>
          <Chip tone={data.source==='ai' ? 'accent' : 'neutral'}>{data.source==='ai' ? '✨ AI' : 'Rule-based'}</Chip>
        </div>
        <ul className="space-y-2.5 text-sm text-[--text-dim]">
          {data.tips.map((t,i)=><li key={i} className="flex gap-2"><span className="text-indigo-300">→</span>{t}</li>)}
        </ul>
      </Card>
      <Card>
        <h3 className="font-display font-semibold text-white mb-4">Where to Network</h3>
        <div className="space-y-3">
          {data.communities.map(c=>(
            <div key={c.name} className="flex items-start gap-3">
              <Chip>{c.type}</Chip>
              <div>
                <div className="text-sm font-medium text-white">{c.name}</div>
                <div className="text-xs text-[--text-dim]">{c.note}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function AnalysisResultCard({ result }){
  if(!result) return null;
  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <div className="text-2xl font-bold text-white">{result.score}<span className="text-sm text-[--text-dim]">/100</span></div>
        <Chip tone={result.source==='ai' ? 'accent' : 'neutral'}>{result.source==='ai' ? '✨ AI' : 'Rule-based'}</Chip>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <div className="text-sm text-white font-semibold mb-3">Checks</div>
          <div className="space-y-2">
            {Object.entries(result.checks).map(([label,ok])=>(
              <div key={label} className="flex items-center justify-between text-sm">
                <span className="text-[--text-dim]">{label}</span>
                <span>{ok ? '✅' : '⚠️'}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="text-sm text-white font-semibold mb-3">Suggestions</div>
          <ul className="space-y-2 text-sm text-[--text-dim]">
            {result.suggestions.map((s,i)=><li key={i} className="flex gap-2"><span className="text-indigo-300">→</span>{s}</li>)}
          </ul>
        </div>
      </div>
    </Card>
  );
}

function ProfileAnalysisPage(){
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
    if(liText.trim().length < 20){ setError('Paste at least a few sentences from your LinkedIn profile.'); return; }
    setLoading(true); setError('');
    try { const d = await api('/external/linkedin', { method:'POST', body:{ text: liText } }); setLiResult(d.analysis); }
    catch(e){ setError(e.message); } finally { setLoading(false); }
  };
  const analyzeGithubUser = async () => {
    if(!ghUsername.trim()){ setError('Enter a GitHub username.'); return; }
    setLoading(true); setError('');
    try { const d = await api('/external/github', { method:'POST', body:{ username: ghUsername } }); setGhStats(d.stats); setGhResult(d.analysis); }
    catch(e){ setError(e.message); } finally { setLoading(false); }
  };
  const analyzePortfolioUrl = async () => {
    if(!pfUrl.trim()){ setError('Enter a portfolio URL.'); return; }
    setLoading(true); setError('');
    try { const d = await api('/external/portfolio', { method:'POST', body:{ url: pfUrl } }); setPfPage(d.page); setPfResult(d.analysis); }
    catch(e){ setError(e.message); } finally { setLoading(false); }
  };

  const tabs = [['linkedin','LinkedIn'],['github','GitHub'],['portfolio','Portfolio']];

  return (
    <div className="page-enter">
      <PageHeader eyebrow="Profile Analysis" title="LinkedIn, GitHub & Portfolio Analysis" subtitle="Real analysis of what you paste or link — not a mock preview." />
      <div className="flex gap-2 mb-5">
        {tabs.map(([id,label])=>(
          <button key={id} onClick={()=>{setTab(id); setError('');}} className={`px-4 py-2 rounded-xl text-sm font-medium ${tab===id?'grad-bg text-white':'bg-white/5 text-[--text-dim] hover:bg-white/10'}`}>{label}</button>
        ))}
      </div>
      <ErrorBanner message={error} />

      {tab==='linkedin' && (
        <div className="space-y-5">
          <Card className="max-w-2xl">
            <div className="text-xs text-[--text-faint] mb-2">LinkedIn blocks automated scraping, so paste your headline/About/experience text below.</div>
            <textarea value={liText} onChange={e=>setLiText(e.target.value)} rows={6} placeholder="Paste your LinkedIn headline, About section, and a few experience bullets…" className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white mb-4" />
            <Btn onClick={analyzeLinkedInText} disabled={loading}>{loading ? 'Analyzing…' : 'Analyze Profile'}</Btn>
          </Card>
          <AnalysisResultCard result={liResult} />
        </div>
      )}

      {tab==='github' && (
        <div className="space-y-5">
          <Card className="max-w-2xl">
            <div className="flex gap-3">
              <input value={ghUsername} onChange={e=>setGhUsername(e.target.value)} placeholder="GitHub username, e.g. torvalds" className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white" />
              <Btn onClick={analyzeGithubUser} disabled={loading}>{loading ? 'Fetching…' : 'Analyze'}</Btn>
            </div>
          </Card>
          {ghStats && (
            <Card className="flex items-center gap-4">
              {ghStats.avatarUrl && <img src={ghStats.avatarUrl} className="w-14 h-14 rounded-full" />}
              <div>
                <div className="text-white font-semibold">{ghStats.name || ghStats.username} <span className="text-[--text-faint] font-normal">@{ghStats.username}</span></div>
                <div className="text-sm text-[--text-dim]">{ghStats.bio || 'No bio'}</div>
                <div className="flex gap-4 mt-2 text-xs text-[--text-faint]">
                  <span>{ghStats.publicRepos} repos</span>
                  <span>{ghStats.followers} followers</span>
                  <span>{ghStats.totalStars} stars</span>
                  <span>{ghStats.topLanguages.slice(0,3).join(', ') || 'no languages detected'}</span>
                </div>
              </div>
            </Card>
          )}
          <AnalysisResultCard result={ghResult} />
        </div>
      )}

      {tab==='portfolio' && (
        <div className="space-y-5">
          <Card className="max-w-2xl">
            <div className="flex gap-3">
              <input value={pfUrl} onChange={e=>setPfUrl(e.target.value)} placeholder="yoursite.dev" className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white" />
              <Btn onClick={analyzePortfolioUrl} disabled={loading}>{loading ? 'Fetching…' : 'Analyze'}</Btn>
            </div>
          </Card>
          {pfPage && (
            <Card>
              <div className="text-white font-semibold">{pfPage.title || pfPage.url}</div>
              <div className="text-sm text-[--text-dim]">{pfPage.description || 'No meta description found'}</div>
            </Card>
          )}
          <AnalysisResultCard result={pfResult} />
        </div>
      )}
    </div>
  );
}

/* ============================ APP ============================ */

const APP_PAGE_IDS = [
  'dashboard', 'resume', 'skillgap', 'roadmap', 'resources', 'projects', 'coding', 'builder',
  'interview', 'prep', 'companies', 'jobs', 'tracker', 'mentor', 'career-outlook', 'coverletter',
  'emailgen', 'networking', 'profileanalysis',
];

// Reads the current page id out of the URL hash (e.g. "#builder" -> "builder")
// so a hard refresh lands back on the same page instead of always resetting
// to the Dashboard. Falls back to 'dashboard' for an empty/unknown hash.
function pageFromHash(){
  const id = (window.location.hash || '').replace(/^#/, '');
  return APP_PAGE_IDS.includes(id) ? id : 'dashboard';
}

function AppShell({ user, onLogout }){
  const [page, setPageState] = useState(pageFromHash);
  const [collapsed, setCollapsed] = useState(false);
  const [career, setCareer] = useState(null);
  const [jumpToSkill, setJumpToSkill] = useState(null);
  const [jumpToCompany, setJumpToCompany] = useState(null);
  const [jumpToJobId, setJumpToJobId] = useState(null);

  // Keeps the URL hash in sync with the active page (so refresh/back/forward
  // all behave correctly), without adding a router dependency.
  const setPage = (id) => {
    setPageState(id);
    if(window.location.hash.replace(/^#/, '') !== id) window.location.hash = id;
  };
  useEffect(()=>{
    const onHashChange = () => setPageState(pageFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(()=>{ api('/skills/gap').then(d=>setCareer(d.career)).catch(()=>{}); }, [page]);

  const exploreSkill = (skill) => { setJumpToSkill(skill); setPage('resources'); };

  // Handles a click on any Topbar search result — jumps to the right page
  // and pre-selects/highlights the matching real record.
  const handleSearchSelect = (result) => {
    if(result.type==='skill'){ setJumpToSkill(result.name); setPage('resources'); }
    else if(result.type==='company'){ setJumpToCompany(result.name); setPage('companies'); }
    else if(result.type==='job'){ setJumpToJobId(result.id); setPage('jobs'); }
  };

  const pages = {
    dashboard: <Dashboard setPage={setPage} />,
    resume: <ResumePage />,
    skillgap: <SkillGapPage onExploreSkill={exploreSkill} />,
    roadmap: <RoadmapPage />,
    resources: <ResourcesPage initialSkill={jumpToSkill} onConsumeInitialSkill={()=>setJumpToSkill(null)} />,
    projects: <ProjectsPage />,
    coding: <CodingPage />,
    builder: <BuilderPage />,
    interview: <InterviewPage />,
    prep: <PrepPage />,
    companies: <CompaniesPage initialCompany={jumpToCompany} onConsumeInitialCompany={()=>setJumpToCompany(null)} />,
    jobs: <JobsPage initialJobId={jumpToJobId} onConsumeInitialJobId={()=>setJumpToJobId(null)} />,
    tracker: <TrackerPage />,
    mentor: <MentorPage />,
    'career-outlook': <CareerOutlookPage />,
    coverletter: <CoverLetterPage />,
    emailgen: <EmailGeneratorPage />,
    networking: <NetworkingPage />,
    profileanalysis: <ProfileAnalysisPage />,
  };

  return (
    <div className="flex">
      <Sidebar page={page} setPage={setPage} collapsed={collapsed} setCollapsed={setCollapsed} onLogout={onLogout} />
      <div className="flex-1 min-w-0">
        <Topbar user={user} career={career} onSearchSelect={handleSearchSelect} />
        <main className="p-6 md:p-8 max-w-6xl mx-auto">
          {pages[page]}
        </main>
      </div>
    </div>
  );
}

// Purely decorative, purely client-side: a trail of small star-shaped
// particles follows the cursor everywhere, and a bigger burst fires wherever
// the user clicks a sidebar nav item (see Sidebar below, which dispatches a
// 'star-burst' CustomEvent at the click position). Rendered once at the true
// React root (see ReactDOM.createRoot(...).render(...) below) so it sits
// above every page/modal and never gets clipped by any component's own
// stacking context.
function CursorSparkles(){
  const canvasRef = useRef(null);

  useEffect(()=>{
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const colors = ['#B4B4FF', '#D6A8FF', '#8F8FFF', '#F0D6FF'];
    let particles = [];
    let raf = null;
    let lastSpawn = 0;
    let reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);

    function spawnStar(x, y, opts={}){
      const angle = opts.angle != null ? opts.angle : Math.random()*Math.PI*2;
      const speed = opts.speed != null ? opts.speed : Math.random()*0.3;
      particles.push({
        x, y,
        vx: Math.cos(angle)*speed,
        vy: Math.sin(angle)*speed - 0.12,
        size: opts.size || (Math.random()*4 + 2.5),
        rotation: Math.random()*Math.PI*2,
        rotSpeed: (Math.random()-0.5)*0.15,
        life: 0,
        maxLife: opts.maxLife || (500 + Math.random()*350),
        color: colors[Math.floor(Math.random()*colors.length)],
      });
    }

    function drawStar(x, y, size, rotation, opacity, color){
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.globalAlpha = Math.max(0, opacity);
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = size * 2.6;
      ctx.beginPath();
      for(let i=0;i<4;i++){
        ctx.rotate(Math.PI/2);
        ctx.moveTo(0,0);
        ctx.quadraticCurveTo(size*0.18, size*0.18, size, 0);
        ctx.quadraticCurveTo(size*0.18, -size*0.18, 0, 0);
      }
      ctx.fill();
      ctx.restore();
    }

    let lastX = null, lastY = null;
    function onMove(e){
      lastX = e.clientX; lastY = e.clientY;
      if(reduceMotion) return;
      const now = performance.now();
      if(now - lastSpawn > 45){
        lastSpawn = now;
        spawnStar(e.clientX, e.clientY);
      }
    }
    window.addEventListener('mousemove', onMove);

    function burstAt(x, y){
      const count = reduceMotion ? 0 : 14;
      for(let i=0;i<count;i++){
        const angle = (Math.PI*2*i)/count + Math.random()*0.3;
        spawnStar(x, y, { angle, speed: Math.random()*1.9+0.8, size: Math.random()*5+3.5, maxLife: 650+Math.random()*300 });
      }
    }

    // Any click anywhere in the app bursts — not just sidebar nav clicks.
    function onClick(e){ burstAt(e.clientX, e.clientY); }
    window.addEventListener('click', onClick);

    // Kept for anything that wants to trigger a burst programmatically
    // without a real click event (e.g. a future non-click interaction).
    function onBurst(e){
      const { x, y } = e.detail || {};
      if(x == null) return;
      burstAt(x, y);
    }
    window.addEventListener('star-burst', onBurst);

    function tick(){
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if(particles.length){
        particles = particles.filter(p => p.life < p.maxLife);
        for(const p of particles){
          p.life += 16;
          p.x += p.vx;
          p.y += p.vy;
          p.rotation += p.rotSpeed;
          const t = p.life / p.maxLife;
          drawStar(p.x, p.y, p.size * (1 - t*0.4), p.rotation, 1 - t, p.color);
        }
      }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);

    return ()=>{
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('click', onClick);
      window.removeEventListener('star-burst', onBurst);
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-[9999]" />;
}

function App(){
  // stage: 'boot' | 'landing' | 'auth' | 'assessment' | 'profile' | 'career' | 'resume-intro' | 'app'
  const [stage, setStage] = useState('boot');
  const [user, setUser] = useState(null);
  const [notice, setNotice] = useState('');

  const resolveStage = async () => {
    if(!getToken()){ setStage('landing'); return; }
    try {
      const me = await api('/auth/me');
      setUser(me.user);
      // The proctored placement assessment gates everything else — it must
      // be completed (or invalidated and retaken) before profile/career
      // setup or the rest of the app.
      if(!me.user.assessmentCompleted){ setStage('assessment'); return; }
      const p = await api('/profile');
      if(!p.profile){ setStage('profile'); return; }
      if(!p.profile.career_id){ setStage('career'); return; }
      setStage('app');
    } catch(e){
      setToken(null);
      setStage('landing');
    }
  };

  useEffect(()=>{ resolveStage(); }, []);

  const handleAuthed = (u) => { setNotice(''); setUser(u); resolveStage(); };
  const handleLogout = () => { setToken(null); setUser(null); setStage('landing'); };
  const handleInvalidated = (reason) => { setUser(null); setNotice(reason); setStage('landing'); };

  if(stage==='boot') return <div className="min-h-screen flex items-center justify-center"><Spinner /></div>;
  if(stage==='landing') return <Landing onStart={()=>{ setNotice(''); setStage('auth'); }} notice={notice} />;
  if(stage==='auth') return <AuthScreen onAuthed={handleAuthed} />;
  if(stage==='assessment') return <OnboardingAssessment onNext={resolveStage} onInvalidated={handleInvalidated} />;
  if(stage==='profile') return <OnboardingProfile onNext={resolveStage} />;
  if(stage==='career') return <OnboardingCareer onNext={()=>setStage('resume-intro')} />;
  if(stage==='resume-intro') return (
    <div className="min-h-screen flex items-center justify-center px-6 page-enter">
      <Card className="max-w-lg text-center p-10" hover={false}>
        <div className="text-4xl mb-4">🎉</div>
        <h2 className="font-display text-2xl font-bold text-white mb-2">You're all set, {user?.name?.split(' ')[0]}!</h2>
        <p className="text-[--text-dim] text-sm mb-6">Your account is saved. Next, upload your resume so we can compute a real skill gap and roadmap.</p>
        <Btn onClick={()=>setStage('app')} className="w-full py-3">Enter Dashboard →</Btn>
      </Card>
    </div>
  );
  return <AppShell user={user} onLogout={handleLogout} />;
}

ReactDOM.createRoot(document.getElementById('root')).render(<><App /><CursorSparkles /></>);
