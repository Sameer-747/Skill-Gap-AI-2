const Groq = require('groq-sdk');

// Groq's free developer tier: no credit card required, gated only by rate
// limits. llama-3.3-70b-versatile (this app's original default) has since
// been fully deprecated by Groq — openai/gpt-oss-120b is the current
// flagship production model (verified against console.groq.com/docs/models),
// 131K context, ~500 tokens/sec on Groq's LPU hardware.
const MODEL = process.env.AI_MODEL || 'openai/gpt-oss-120b';
let client = null;

// openai/gpt-oss-120b is a reasoning model: before writing its actual answer
// it silently spends part of max_tokens on internal chain-of-thought. Left
// at Groq's default effort, that reasoning alone can exhaust a modest
// max_tokens budget, which is exactly what "max completion tokens reached
// before generating a valid document" means — the JSON got cut off because
// there was no budget left for it (verified against
// console.groq.com/docs/reasoning). This app's tasks (quizzes, resume
// scoring, mentor replies) don't need deep reasoning, so every call pins
// reasoning_effort to 'low' to leave the token budget for the real answer.
// include_reasoning:false additionally keeps any reasoning text out of the
// response content itself. Both are no-ops on non-GPT-OSS models.
const REASONING_OPTS = { reasoning_effort: 'low', include_reasoning: false };

function isAiEnabled() {
  return !!process.env.GROQ_API_KEY;
}

function getClient() {
  if (!isAiEnabled()) return null;
  if (!client) client = new Groq({ apiKey: process.env.GROQ_API_KEY });
  return client;
}

// Sends a single-turn request and returns the raw text response. Throws on
// any failure (missing key, network error, API error) — callers are
// expected to catch and fall back to rule-based logic.
async function askAi({ system, prompt, maxTokens = 1024 }) {
  const c = getClient();
  if (!c) throw new Error('AI disabled: GROQ_API_KEY is not set');
  const res = await c.chat.completions.create({
    model: MODEL,
    max_tokens: maxTokens,
    ...REASONING_OPTS,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: prompt },
    ],
  });
  const text = res.choices && res.choices[0] && res.choices[0].message && res.choices[0].message.content;
  if (!text) throw new Error('AI returned no text content');
  return text;
}

// The model is asked to respond with JSON, but sometimes wraps it in prose
// or a markdown code fence — this pulls out the first {...} or [...] block
// and parses it, throwing a clear error if nothing usable is found.
// Pulls JSON out of a model reply even when it is wrapped in code fences,
// surrounded by prose, or split into several separate objects (which some
// models do for lists): it scans for every complete top-level {...} or
// [...] block, parses each, and merges question objects into one list.
function parseJsonLoose(text) {
  const src = String(text).replace(/```(?:json)?/gi, ' ');
  try { return JSON.parse(src.trim()); } catch (e) { /* fall through to scanning */ }
  const blocks = [];
  for (let i = 0; i < src.length; i++) {
    const open = src[i];
    if (open !== '{' && open !== '[') continue;
    let depth = 0, inStr = false, esc = false, end = -1;
    for (let j = i; j < src.length; j++) {
      const ch = src[j];
      if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
      if (ch === '"') inStr = true;
      else if (ch === '{' || ch === '[') depth++;
      else if (ch === '}' || ch === ']') { depth--; if (depth === 0) { end = j; break; } }
    }
    if (end === -1) break;
    try { blocks.push(JSON.parse(src.slice(i, end + 1))); i = end; } catch (e) { /* not valid JSON here; keep scanning */ }
  }
  if (!blocks.length) throw new Error('No JSON found in AI response: ' + src.slice(0, 160));
  const withList = blocks.find((b) => b && !Array.isArray(b) && typeof b === 'object' && Object.values(b).some(Array.isArray));
  if (blocks.length === 1 || withList && blocks.length === 1) return blocks[0];
  // Several blocks: merge any arrays and loose question objects into one list.
  const items = [];
  for (const b of blocks) {
    if (Array.isArray(b)) items.push(...b);
    else if (b && Array.isArray(b.questions)) items.push(...b.questions);
    else if (b && typeof b === 'object' && (b.question || b.q || b.options)) items.push(b);
  }
  if (items.length) return { questions: items };
  return withList || blocks[0];
}

async function askAiForJson({ system, prompt, maxTokens = 1024 }) {
  const c = getClient();
  if (!c) throw new Error('AI disabled: GROQ_API_KEY is not set');

  const attempt = async (jsonMode = true) => {
    const res = await c.chat.completions.create({
      model: MODEL,
      max_tokens: maxTokens,
      ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      ...REASONING_OPTS,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: prompt + '\n\nRespond with JSON only.' },
      ],
    });
    const text = res.choices && res.choices[0] && res.choices[0].message && res.choices[0].message.content;
    if (!text) throw new Error('AI returned no text content');
    return parseJsonLoose(text);
  };

  try {
    return await attempt();
  } catch (err) {
    // Groq's JSON mode occasionally emits malformed JSON on larger/complex
    // payloads (e.g. an 8-question quiz) — a real, known model quirk, not a
    // bug in this app. Callers already have an honest rule-based/
    // self-declared fallback for when AI genuinely can't produce a usable
    // result, but one quiet retry here meaningfully cuts how often that
    // fallback triggers for requests that would normally succeed fine.
    console.error('[ai] askAiForJson first attempt failed, retrying once:', err.status || '', err.message);
    // Groq's JSON mode rejects some replies outright (HTTP 400
    // json_validate_failed); the retry then asks in plain mode and the
    // loose parser pulls the JSON out of the text.
    const jsonModeRejected = err.status === 400 || /json_validate_failed|Failed to generate JSON/i.test(String(err.message));
    if (err.status === 429) await new Promise((r) => setTimeout(r, 2500));
    return attempt(!jsonModeRejected);
  }
}

// Multi-turn chat helper used by the AI Career Mentor. `history` is a list
// of { role: 'user' | 'assistant', content: string } turns already
// exchanged; `message` is the new user message to send.
async function chatReply({ system, history = [], message, maxTokens = 400 }) {
  const c = getClient();
  if (!c) throw new Error('AI disabled: GROQ_API_KEY is not set');
  const messages = [
    { role: 'system', content: system },
    ...history.map((h) => ({ role: h.role, content: h.content })),
    { role: 'user', content: message },
  ];
  const res = await c.chat.completions.create({ model: MODEL, max_tokens: maxTokens, ...REASONING_OPTS, messages });
  const text = res.choices && res.choices[0] && res.choices[0].message && res.choices[0].message.content;
  if (!text) throw new Error('AI returned no text content');
  return text.trim();
}

// Turns a failed AI call into a plain-language reason the student can act
// on, so the app never claims "AI is off" when the real problem is the
// network, the key or a rate limit.
function describeAiError(err) {
  if (!isAiEnabled()) return { reason: 'no-key', message: 'AI is turned off on this computer: there is no GROQ_API_KEY in the .env file. Add the key and restart the server.' };
  const status = err && (err.status || (err.response && err.response.status));
  const text = String((err && (err.message || err.code)) || '');
  if (status === 401 || status === 403) return { reason: 'bad-key', message: 'Groq rejected the API key in .env. Check that the key is correct and still active, then restart the server.' };
  if (status === 429 || /rate.?limit|429/i.test(text)) return { reason: 'rate-limit', message: "Groq's free-tier rate limit was reached. Wait about a minute, then try again." };
  if (/ENOTFOUND|ECONNREFUSED|ECONNRESET|ETIMEDOUT|EAI_AGAIN|fetch failed|network|Connection error|timed? ?out|socket/i.test(text)) return { reason: 'network', message: "This computer can't reach the AI service (api.groq.com). Check the internet connection; venue Wi-Fi sometimes blocks it, so try a phone hotspot." };
  if (status >= 500) return { reason: 'service', message: 'The AI service had a temporary problem. Try again in a moment.' };
  return { reason: 'bad-reply', message: "The AI's reply came back incomplete. Try again; it usually works on the next attempt." };
}

// Tiny live check used by /api/ai-status for diagnosing problems on a new
// computer or network.
async function checkAi() {
  if (!isAiEnabled()) return { ok: false, model: MODEL, ...describeAiError(null) };
  const started = Date.now();
  try {
    const c = getClient();
    await c.chat.completions.create({ model: MODEL, max_tokens: 20, ...REASONING_OPTS, messages: [{ role: 'user', content: 'Reply with the word ok.' }] });
    return { ok: true, model: MODEL, ms: Date.now() - started, message: 'AI is working.' };
  } catch (err) {
    return { ok: false, model: MODEL, ...describeAiError(err), detail: String(err.message || err).slice(0, 200) };
  }
}

module.exports = { isAiEnabled, askAi, askAiForJson, chatReply, describeAiError, checkAi, MODEL };
