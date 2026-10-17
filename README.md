# SkillGap AI

A real, working full-stack version of the SkillGap AI concept: Express + SQLite backend, React frontend, everything connected — no mock data.

## What's actually real here

- **Auth**: real signup/login with bcrypt-hashed passwords and JWT sessions, stored in a real SQLite database.
- **Resume analysis**: upload an actual PDF or DOCX — the server extracts real text (via `pdfjs-dist` / `mammoth`), scores it against genuine heuristic checks (sections present, ATS-friendliness, measurable achievements, contact info, etc.), and extracts real skills from the text.
- **Skill gap & roadmap**: computed live from your profile + resume skills against your chosen career's requirements. Roadmap progress is a real 3-state signal per skill — Mastered (it's in your real skill set), In Progress (you've actually clicked a video/docs/practice link for it on Study Resources), or Not Started — not just assumed from your profile.
- **Skill mastery verification**: clicking a missing skill on the Skill Gap page jumps straight to Study Resources for it. Once you're ready, "Verify & Add to My Skills" opens a fresh 5-question quiz (Groq generates it on the spot — a new one each time, answer key never sent to the browser) testing real understanding, not memorized syntax. Score 70%+ and the skill is genuinely added to your verified profile, which is what actually moves it from "Missing" to "Have" everywhere in the app (Skill Gap, Roadmap, Job match %). If AI is off, there's no fake static quiz to fall back to — instead you get an honest self-report confirmation (did you use the material, complete a practice exercise, can you explain it) before it's added.
- **Study Resources**: the video, docs, and practice cards are real clickable links (YouTube search, official docs sites, LeetCode/Kaggle/etc.), not placeholder text. Clicking one is what marks that skill "in progress" on the Roadmap.
- **Jobs & companies**: match percentages are computed from your real skill overlap, not hardcoded. Every recommended role links to real, live, pre-filled searches on Naukri, LinkedIn Jobs, and Indeed India (built from the actual role + location, no API key needed) — no fake "Apply Now" button that goes nowhere. There's also an optional **Live Job Search** panel that pulls genuine current listings (with real links straight to the posting) from Adzuna's free job API, if you add a free `ADZUNA_APP_ID`/`ADZUNA_APP_KEY` — without those, the panel just tells you how to get them and the real search-link buttons still work fully.
- **Job tracker**: real applications persisted to the database; click a card to advance its status.
- **Coding practice**: solved/completed state, code, and language choice are saved per account. The editor is a real syntax-highlighted code editor (CodeMirror 5, MIT-licensed) with line numbers and bracket matching — not a plain textarea — plus a Copy button and per-language tabs, closer to what you'd get on LeetCode. **Run Code** actually compiles and executes your Python, Java, C, C++, or C# via OnlineCompiler.io's real sandboxed Docker execution engine (genuinely free up to 1M requests/month, no credit card) — real stdout/stderr, not a simulated result. The SQL question runs your query for real too — entirely client-side against an actual SQLite database compiled to WebAssembly (`sql.js`), so it needs no API key at all and works forever with zero setup. Without a free `COMPILER_API_KEY`, the editor still works fully for writing and autosaving code — Run Code just shows setup instructions for the other languages, while SQL keeps working regardless.
- **Project Review**: submit what you actually built for any recommended project (plus an optional public GitHub repo link) and Groq reviews it — real checks (explains what was built, mentions the expected tech, describes approach, mentions challenges/learnings, includes a result) and a percentage score, with specific suggestions, using the same rule-based fallback pattern as the other analyzers. If you link a GitHub repo, the app fetches real repo metadata and README text via GitHub's public API to ground the review — if the link is bad or unreachable, the review still runs on your written description and tells you why. Nothing is graded by actually running your code (there's no code execution in this app), so this evaluates the quality/completeness of your explanation, not correctness.
- **Mock interview**: Groq (running GPT-OSS 120B) evaluates your actual answer to the actual question (confidence/communication/technical scores + one line of specific feedback), with rule-based scoring as an automatic fallback.
- **AI Career Mentor**: Groq replies conversationally, grounded in your real stored skill gaps, career goal, and best-matching companies — with conversation history for context. Falls back to pattern-matched replies if no API key is set.
- **"Continue with Google"**: this app has no public domain, so real Google OAuth isn't possible. Clicking it logs you into a real account on *this app's own backend* using a fixed demo Google identity — a real session, just not real Google authentication.
- **AI Resume Writing**: a complete resume (header, AI-written summary, real skills, a real "Certifications & Verified Learning" section, real education from your profile, and real completed projects from the Projects tab) — downloadable as an actual PDF or Word file (via `pdfkit`/`docx`, pure JS, no native install step). It never invents work experience or projects you haven't actually marked complete.
  - **Certifications auto-populate from real proof, not from what you typed.** Every entry comes from `skill_verifications` (written only when you pass a Roadmap skill-mastery quiz or explicitly self-declare through that flow) or `language_assessment` (from the proctored placement assessment) — never from skills just typed into your onboarding profile. Pass a quiz on the Roadmap or complete the placement assessment, and the next time you open Resume Writing, it's already there.
  - **Build it your own way.** Checkboxes above the preview let you include/exclude each section (Summary, Skills, Certifications, Education, Projects) for a given download — the same generated data stays intact, only what gets rendered into the file changes. The Summary and each project bullet are editable textareas, and skill chips have a ✕ to drop one from this resume only (it doesn't touch your actual profile skills). Edits and section choices apply to whichever format you download next; hitting Regenerate discards them and starts from a fresh AI/rule-based draft.
- **Cover Letter Generator**: writes a genuine, specific cover letter grounded in your real skills and a company/role you enter.
- **Email Generator**: drafts networking intros, post-interview follow-ups, thank-you notes, and cold outreach emails — not fill-in-the-blank templates when AI is on.
- **Networking Suggestions**: ranks your real top-matching companies (same match % math as the Jobs page), generates real LinkedIn search strings, and gives specific tips.
- **Career & Salary Prediction**: career readiness/timeline and a salary range are computed from your real skill-gap % and real company salary data in `data/seed.js` (weighted by how relevant each company is to your target career — not just min/max across everything), with an AI narrative layered on top when enabled.
- **Profile Analysis (LinkedIn / GitHub / Portfolio)**:
  - *LinkedIn*: LinkedIn blocks automated scraping, so you paste your headline/About/experience text and it's analyzed the same way resumes are.
  - *GitHub*: enter a username and the app calls GitHub's real public API (`api.github.com`) — actual repo count, languages, stars, activity, no mock data.
  - *Portfolio*: enter your site's URL and the app actually fetches the live page and checks real signals (title, meta description, mobile viewport tag, visible text, contact info, projects section).
- **AI Voice Interview & Avatar Interviewer**: Mock Interview has a "Voice Mode" toggle that reads questions aloud and transcribes your spoken answer, using the browser's free built-in speech APIs (`SpeechSynthesis` / `SpeechRecognition`) — no paid service involved. "Avatar" mode adds a simple animated avatar that reacts while it's speaking or listening. A true lip-synced video avatar (like HeyGen/D-ID) needs a paid API, so this is the free equivalent. Voice input requires a Chromium-based browser (Chrome/Edge); question read-aloud works in most browsers.

## Requirements

- Node.js **22.5 or newer** (uses the built-in `node:sqlite` module — check with `node -v`)
- Optional, for AI features: a free Groq API key (see below) — genuinely free, no credit card required

## Setup

```bash
npm install
npm start
```

Then open **http://localhost:3000**.

No separate database to install, no accounts required to just run it. The database is a single file (`skillgap.db`) created automatically on first run in the project folder.

## Turning on real AI features

Resume analysis, skill extraction, mock interview feedback, career mentor chat, resume writing, cover letters, emails, networking tips, career/salary predictions, profile analysis, project reviews, and skill mastery quizzes can all be powered by [Groq](https://groq.com) instead of rule-based logic. Groq's developer tier is genuinely free — no credit card, no trial period, just rate limits — and runs on their custom LPU hardware so responses are very fast.

1. Get a free API key at [console.groq.com/keys](https://console.groq.com/keys) (sign up, then "Create API Key").
2. Copy `.env.example` to `.env` and paste your key in:
   ```bash
   cp .env.example .env
   ```
   ```
   GROQ_API_KEY=gsk_...
   ```
3. Restart the server (`npm start`). The startup log will say `AI features: ON`.

**Cost**: free, permanently — this uses `openai/gpt-oss-120b`, which on Groq's free Developer plan gets 1,000 requests/minute and 250,000 tokens/minute, no billing setup or card on file required. (Note: some other providers, like Google Gemini, recently restricted their truly-free tier to a 0 rate limit unless you link a card — Groq's free tier doesn't have that requirement as of this writing.)

**A note on the model name**: this app originally defaulted to `llama-3.3-70b-versatile`, which Groq has since fully deprecated — if you ever see `AI features fell back to rule-based: ... model_not_found` in your server logs, that means Groq deprecated the current default too. Check [console.groq.com/docs/models](https://console.groq.com/docs/models) for whatever their current flagship model is, and set `AI_MODEL=` in your `.env` to it.

**If the key is missing, invalid, rate-limited, or a request fails for any reason** (network blip, etc.), every AI-backed feature automatically and silently falls back to its rule-based version — the app never breaks because of this. You can see which mode produced a given result: the Resume Analysis and Mock Interview pages show a small "✨ AI" or "Rule-based" badge next to their results.

## If you edit the frontend

The UI source lives in `public-src/app.jsx`. The actual served files (`public/app.js`, `public/styles.css`, `public/vendor/*.js`) are pre-built and committed, so `npm start` alone works out of the box. If you change `public-src/app.jsx`, rebuild with:

```bash
npm run build
```

## Project structure

```
server.js              # Express entry point
db.js                  # SQLite schema (node:sqlite, no native compile needed)
middleware/auth.js      # JWT auth middleware
lib/ai.js               # Groq API wrapper (used only if GROQ_API_KEY is set)
lib/                    # resume analysis, skill matching, mentor logic, PDF text extraction
data/seed.js            # careers, skill dictionary, resources, companies, jobs, prep questions
routes/                 # one file per API resource (auth, profile, resume, skills, jobs, predictions, documents, networking, external, ...)
public-src/app.jsx       # React frontend source
public/                 # built frontend (app.js, styles.css, vendor/, index.html) — served statically
uploads/                # scratch dir for in-flight resume uploads (files are deleted after parsing)
.env.example            # copy to .env and add your free Groq key to enable AI features
```

## What's still rule-based / computed (by design)

Skill gap %, the learning roadmap, job/company match %, and the resume builder's generated text are plain computed logic, not AI calls — they're deterministic math over your real stored data (skill overlap, career requirements), which is more reliable and instant than asking a model to do arithmetic. The AI is used specifically where real judgment matters: reading resume text, evaluating an open-ended interview answer, and holding a conversation.

## Notes on the newer features

- The search box in the top bar (`GET /api/search?q=`) is real and live — it queries your actual skill dictionary, company list, and job list from `data/seed.js`, not mock data. Clicking a result jumps you to the right page and pre-selects/highlights that item (a skill on Study Resources, a company on Company Prep, a job card on Job Recommendations).
- Generated cover letters, emails, and networking suggestions aren't saved to the database — they're generated fresh each time you click Generate. Copy anything you want to keep.
- GitHub Analysis calls GitHub's public API without authentication, which is capped at 60 requests/hour per IP by GitHub itself (not something this app controls). If you hit that limit, wait a bit and try again.
- Portfolio Analysis does a plain HTTP fetch of your site's HTML (no headless browser), so JavaScript-rendered single-page sites will show little visible text — that's a real, useful signal about how search engines and quick-skimming recruiters see your site too, not a bug.

## Proctored placement assessment (what it actually can and can't do)

Right after signup/login, every student must pass a proctored language placement test before reaching the rest of the app (`assessment_completed_at` on the `users` row gates this). Be clear-eyed about what "proctored" means here:

- **Real, not fake.** Fullscreen and camera access are genuinely requested via browser APIs (`requestFullscreen()`, `getUserMedia()`). Face presence is checked with a real neural network — TensorFlow.js + Google's BlazeFace model — running the actual model graph client-side against the live camera feed, not a canned animation.
- **Detection, not prevention.** Browsers cannot literally stop someone from minimizing a window, switching tabs, or exiting fullscreen — they can only fire an event when it happens. This app listens for `visibilitychange`, `window.blur`, and `fullscreenchange`, and on any of them (or ~9 seconds with no face visible) it immediately calls the invalidate endpoint, wipes any recorded results for that attempt, and force-logs the student out back to the login screen, per your instructions. A determined person could still find ways around browser-level detection (e.g., a second physical device) — no browser-based proctoring product can fully close that gap.
- **Face-presence, not identity verification.** BlazeFace confirms *a* face is in frame; it does not verify *whose* face it is. That's an intentional, disclosed limitation — full identity/proctoring (ID verification, gaze tracking, multiple-person detection) is a materially bigger feature.
- **Needs real internet access at runtime**, separate from your app server: BlazeFace's ~1.5MB TensorFlow.js runtime ships with the app, but its actual model weights are fetched live from `tfhub.dev` the first time a student takes the test. If that domain is blocked on your network, the face check will fail to load — report it as an error rather than silently letting the test start unproctored.
- **Quiz questions are freshly AI-generated per attempt** (same pattern as the skill-mastery quiz) when `GROQ_API_KEY` is set, graded server-side only — the answer key is never sent to the browser. With AI off, students honestly self-declare their level per language instead, clearly labeled `source: 'self-declared'` everywhere results are shown, exactly like the rest of the app's AI/no-AI fallback pattern.

## Security notes for going further

This is built to run locally for one user at a time. Before deploying it publicly, you'd want to: move the JWT secret into a real environment variable (`JWT_SECRET`), add rate limiting on `/api/auth/*`, and add HTTPS in front of it (e.g. via a reverse proxy).
