// Real code execution via OnlineCompiler.io (https://onlinecompiler.io) —
// a genuine sandboxed Docker-based execution engine, not a fake "simulated
// output" string. Free for up to 1,000,000 requests/month, no credit card
// required (sign up with Google at https://api.onlinecompiler.io). Gated
// behind an optional COMPILER_API_KEY so the app still works fully (just
// without live execution) if it isn't configured — same pattern as
// Groq/Adzuna elsewhere in this app.
//
// SQL is deliberately NOT routed through here — OnlineCompiler.io doesn't
// run SQL/SQLite, so the SQL coding question is executed for real entirely
// client-side via sql.js (see public-src/app.jsx), which is genuinely free
// forever with no API or rate limit at all.

const API_BASE = 'https://api.onlinecompiler.io';

function isCodeExecutionEnabled() {
  return !!process.env.COMPILER_API_KEY;
}

// Maps our language names to OnlineCompiler.io's compiler identifiers
// (from GET /api/compilers/, current as of this app's build).
const COMPILER_IDS = {
  Python: 'python-3.14',
  Java: 'openjdk-25',
  C: 'gcc-15',
  'C++': 'g++-15',
  'C#': 'dotnet-csharp-9',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runOnce({ compiler, code, stdin }) {
  const res = await fetch(`${API_BASE}/api/run-code-sync/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: process.env.COMPILER_API_KEY,
    },
    body: JSON.stringify({ compiler, code, input: stdin || '' }),
  });

  if (res.status === 401 || res.status === 403) throw new Error('OnlineCompiler.io rejected the API key — check COMPILER_API_KEY in your .env.');
  if (res.status === 404) {
    // OnlineCompiler.io returns 404 (not 401) for a key it doesn't recognize
    // at all — the most common cause is pasting the wrong kind of key. They
    // issue two separate key types from two separate dashboard pages: an
    // "API" key (API Keys page) for REST calls like this one, and a
    // "WebSocket" key (Widgets page) for the embeddable editor only — the
    // two are not interchangeable. Point the user at the right page instead
    // of just saying "invalid".
    throw new Error('OnlineCompiler.io says this API key doesn\'t exist. Make sure COMPILER_API_KEY is a REST "API" key from the API Keys page at api.onlinecompiler.io — not a "WebSocket" key from the Widgets page (those only work for the embeddable widget), and not a key from a third-party marketplace listing.');
  }
  if (res.status === 429) throw new Error('Execution engine is at capacity right now — try again in a moment.');
  if (!res.ok) {
    // Surface whatever OnlineCompiler.io actually said instead of a bare
    // status code — a 404 here is coming from their server (confirmed
    // against their live docs: our endpoint/headers/compiler IDs match
    // exactly), so the response body usually explains why.
    let detail = '';
    try {
      const body = await res.clone().json();
      detail = body && (body.detail || body.error || body.message);
    } catch (e) {
      try { detail = (await res.text()).slice(0, 200); } catch (e2) { /* nothing usable */ }
    }
    throw new Error(`Code execution error: ${res.status}${detail ? ` — ${detail}` : ''}`);
  }

  return res.json();
}

// exit_code -1 with error "Internal error: code execution failed" and
// time/memory both 0 is OnlineCompiler.io's signature for their sandbox
// container failing to even start (a cold-start/scheduling hiccup on their
// side, not something wrong with the submitted code — real code errors come
// back as documented exit codes like 1, 137, 139). It's transient, so one
// automatic retry clears the vast majority of them instead of showing the
// student a scary "internal error" for code that's actually fine.
function looksLikeInfraFailure(data) {
  return data.exit_code === -1 && Number(data.time) === 0 && Number(data.total) === 0;
}

async function executeCode({ language, code, stdin }) {
  if (!isCodeExecutionEnabled()) throw new Error('Code execution is not configured (missing COMPILER_API_KEY)');

  const compiler = COMPILER_IDS[language];
  if (!compiler) throw new Error(`No available runtime for "${language}" right now`);

  let data = await runOnce({ compiler, code, stdin });
  if (data.status !== 'success' && looksLikeInfraFailure(data)) {
    await sleep(600);
    data = await runOnce({ compiler, code, stdin });
  }

  return {
    stdout: data.output || '',
    stderr: data.error || '',
    status: data.status === 'success' ? 'Accepted' : `Error (exit code ${data.exit_code}${data.signal ? `, signal ${data.signal}` : ''})`,
    time: data.time,
    memory: data.memory,
  };
}

module.exports = { isCodeExecutionEnabled, executeCode };
