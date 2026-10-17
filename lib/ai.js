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
function parseJsonLoose(text) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;
  const match = candidate.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
  if (!match) throw new Error('No JSON found in AI response: ' + text.slice(0, 200));
  return JSON.parse(match[0]);
}

async function askAiForJson({ system, prompt, maxTokens = 1024 }) {
  const c = getClient();
  if (!c) throw new Error('AI disabled: GROQ_API_KEY is not set');

  const attempt = async () => {
    const res = await c.chat.completions.create({
      model: MODEL,
      max_tokens: maxTokens,
      response_format: { type: 'json_object' },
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
    console.error('[ai] askAiForJson first attempt failed, retrying once:', err.message);
    return attempt();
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

module.exports = { isAiEnabled, askAi, askAiForJson, chatReply, MODEL };
