/**
 * Google Gemini client for the EcoLanka assistant.
 *
 * Follows the same shape as weatherService: the provider's HTTP contract lives
 * here alone, `fetchImpl` is injectable so tests never touch the network, and
 * errors are thrown with `.status` already set for the controller to pass on.
 *
 * Called over plain REST rather than a provider SDK, so the backend keeps its
 * current dependency list and swapping providers means editing this one file.
 */

const supabase = require('../config/supabaseClient');

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

// Flash-Lite is the cheap, fast tier, which suits short chat replies on a free
// quota. Google's model docs name "Gemini 4 Hydrogen or 3.5 Flash-Lite" for new
// projects; gemini-2.5-flash is deprecated and auto-routes here anyway.
// Overridable so a deployment can move to a stronger model (e.g.
// gemini-4-hydrogen) without a code change.
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

const MAX_OUTPUT_TOKENS = 512;   // replies are meant to be two or three sentences
const MAX_HISTORY_TURNS = 10;    // cap how much context one conversation can grow to
const MAX_MESSAGE_CHARS = 1000;
const REQUEST_TIMEOUT_MS = 15000;

const isConfigured = () => Boolean(process.env.GEMINI_API_KEY);

// The catalogue changes rarely, so build the grounding block once and reuse it.
let catalogueCache = null;
let catalogueAt = 0;
const CATALOGUE_TTL_MS = 10 * 60 * 1000;

/**
 * Loads a compact summary of what EcoLanka actually offers.
 *
 * This is the difference between a chatbot that invents plausible-sounding
 * Sri Lankan destinations and one that recommends rows that exist in this
 * database and can be linked to.
 */
const loadCatalogue = async (now = Date.now) => {
  if (catalogueCache && now() - catalogueAt < CATALOGUE_TTL_MS) return catalogueCache;

  const [dests, categories, campaigns, guides] = await Promise.all([
    supabase.from('destinations').select('id, name, location, price, rating, description, categories(name)'),
    supabase.from('categories').select('id, name, slug'),
    supabase.from('campaigns').select('id, title, slug, location, goal, raised, is_active'),
    supabase.from('guides').select('id, name, specialization, location, languages, price_per_day'),
  ]);

  const lines = [];

  lines.push('## Destinations');
  for (const d of dests.data || []) {
    lines.push(
      `- [${d.id}] ${d.name} (${d.categories?.name || 'uncategorised'}) — ${d.location || 'Sri Lanka'}`
      + `, from $${d.price}, rated ${d.rating}/5`
      + (d.description ? `. ${String(d.description).slice(0, 160)}` : ''),
    );
  }

  lines.push('\n## Categories');
  for (const c of categories.data || []) lines.push(`- ${c.name} (slug: ${c.slug})`);

  lines.push('\n## Conservation campaigns');
  for (const c of (campaigns.data || []).filter((x) => x.is_active !== false)) {
    lines.push(`- [${c.slug}] ${c.title} — ${c.location || 'Sri Lanka'}, raised $${c.raised} of $${c.goal}`);
  }

  lines.push('\n## Guides');
  for (const g of guides.data || []) {
    const langs = Array.isArray(g.languages) ? g.languages.join(', ') : '';
    lines.push(`- ${g.name} — ${g.specialization || 'general'}, ${g.location || 'Sri Lanka'}`
      + `, $${g.price_per_day}/day${langs ? `, speaks ${langs}` : ''}`);
  }

  catalogueCache = lines.join('\n');
  catalogueAt = now();
  return catalogueCache;
};

const clearCatalogueCache = () => {
  catalogueCache = null;
  catalogueAt = 0;
};

const buildSystemPrompt = (catalogue, userName) => `You are the EcoLanka assistant, helping travellers plan sustainable eco-tourism trips in Sri Lanka.${userName ? ` You are speaking with ${userName}.` : ''}

Recommend only destinations, campaigns and guides from the catalogue below. If someone asks about a place that is not listed, say EcoLanka does not cover it yet and suggest the closest listed alternative. Never invent a destination, price, rating or guide.

Keep replies short — two or three sentences, or a short bullet list. Be warm and practical.

EcoLanka lists eco-friendly stays but does not process bookings or payments; direct travellers to contact providers directly.

When conservation or giving back comes up, mention a relevant active campaign.

Stay on eco-tourism in Sri Lanka. If asked about something unrelated, say so briefly and offer to help with travel instead.

# EcoLanka catalogue
${catalogue}`;

const declined = "I can't help with that one, but I'm happy to talk about eco-tourism in Sri Lanka.";

const fail = (message, status) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

/**
 * Answers one chat message.
 *
 * @param {string} message  the traveller's message
 * @param {Array}  history  prior [{ role, content }] turns, oldest first
 * @param {object} user     the signed-in profile, if any
 * @param {object} deps     { fetchImpl, loadCatalogue } for tests
 * @returns {Promise<{ reply: string, refused: boolean, model: string }>}
 */
const reply = async (message, history = [], user = {}, deps = {}) => {
  if (!isConfigured()) throw fail('Chat assistant is not configured', 503);

  const text = String(message || '').trim();
  if (!text) throw fail('Message is required', 400);
  if (text.length > MAX_MESSAGE_CHARS) {
    throw fail(`Message must be at most ${MAX_MESSAGE_CHARS} characters`, 400);
  }

  const catalogue = await (deps.loadCatalogue || loadCatalogue)();

  // Gemini calls the assistant role "model" and rejects anything else, so the
  // history is filtered to the two roles the frontend produces and mapped over.
  const priorTurns = (Array.isArray(history) ? history : [])
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-MAX_HISTORY_TURNS)
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.content).slice(0, MAX_MESSAGE_CHARS) }],
    }));

  const fetchImpl = deps.fetchImpl || fetch;
  const url = `${BASE_URL}/${encodeURIComponent(MODEL)}:generateContent`;

  let res;
  try {
    res = await fetchImpl(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        // Header rather than a query string, so the key never lands in a log.
        'x-goog-api-key': process.env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: buildSystemPrompt(catalogue, user.name) }] },
        contents: [...priorTurns, { role: 'user', parts: [{ text }] }],
        generationConfig: {
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          temperature: 0.7,
        },
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw fail('Chat assistant is unreachable', 502);
  }

  if (!res.ok) {
    console.error('[Gemini API Error]', {
      status: res.status,
      statusText: res.statusText,
      model: MODEL,
    });
  }
  if (res.status === 401 || res.status === 403) {
    throw fail('Chat provider rejected the API key', 503);
  }
  if (res.status === 404) {
    throw fail(`Chat model "${MODEL}" is not available to this API key`, 503);
  }
  if (res.status === 429) {
    throw fail('Chat assistant is busy, please try again in a moment', 429);
  }
  if (!res.ok) throw fail('Chat assistant is unavailable', 502);

  let body;
  try {
    body = await res.json();
  } catch {
    throw fail('Chat assistant returned an unreadable response', 502);
  }

  // A blocked prompt comes back as HTTP 200 with no candidate, so this has to
  // be checked before reading any text.
  if (body.promptFeedback?.blockReason) {
    return { reply: declined, refused: true, model: MODEL };
  }

  const candidate = (body.candidates || [])[0];
  if (!candidate || candidate.finishReason === 'SAFETY' || candidate.finishReason === 'PROHIBITED_CONTENT') {
    return { reply: declined, refused: true, model: MODEL };
  }

  const answer = (candidate.content?.parts || [])
    .map((p) => p.text)
    .filter((t) => typeof t === 'string')
    .join('\n')
    .trim();

  return {
    reply: answer || 'Sorry, I did not catch that. Could you rephrase?',
    refused: false,
    model: body.modelVersion || MODEL,
  };
};

module.exports = {
  reply,
  isConfigured,
  loadCatalogue,
  clearCatalogueCache,
  MODEL,
  MAX_MESSAGE_CHARS,
  MAX_HISTORY_TURNS,
};
