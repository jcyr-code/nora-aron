// Nora & Aron – AI adapter.
// One small interface for every provider, so the admin can switch models in settings.
// Providers:
//   "anthropic" – Claude Messages API, called directly from the browser
//   "openai"    – any OpenAI-compatible endpoint (OpenAI, Gemini's OpenAI endpoint, OpenRouter, local Ollama, LM Studio …)
// The API key is stored only on this device.

const AI_PRESETS = {
  anthropic: { label: "Claude (Anthropic)", baseUrl: "https://api.anthropic.com", model: "claude-opus-5-5" },
  openai: { label: "OpenAI", baseUrl: "https://api.openai.com/v1", model: "gpt-5" },
  gemini: { label: "Google Gemini", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", model: "gemini-2.5-flash", kind: "openai" },
  openrouter: { label: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1", model: "anthropic/claude-opus-5-5", kind: "openai" },
  local: { label: "Lokal (Ollama / LM Studio)", baseUrl: "http://localhost:11434/v1", model: "llama3.1", kind: "openai" }
};

function aiConfigured(ai) {
  return !!(ai && ai.provider && ai.model && (ai.apiKey || ai.provider === "local"));
}

// messages: [{role: "user"|"assistant", content: "text"}]
async function aiChat(ai, system, messages, opts = {}) {
  const preset = AI_PRESETS[ai.provider] || AI_PRESETS.openai;
  const kind = preset.kind || ai.provider;
  const baseUrl = (ai.baseUrl || preset.baseUrl).replace(/\/$/, "");

  if (kind === "anthropic") {
    const body = {
      model: ai.model,
      max_tokens: opts.maxTokens || 16000,
      system,
      messages,
      output_config: { effort: opts.effort || "low" }
    };
    const headers = {
      "content-type": "application/json",
      "x-api-key": ai.apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true"
    };
    // Server-side fallback if a request is declined, routed by Anthropic (Claude 5.x models).
    if (/^claude-(opus-5|sonnet-5-5|fable-5)/.test(ai.model)) {
      headers["anthropic-beta"] = "server-side-fallback-2026-07-01";
      body.fallbacks = "default";
    }
    const res = await fetch(baseUrl + "/v1/messages", { method: "POST", headers, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data.error && data.error.message) || ("HTTP " + res.status));
    if (data.stop_reason === "refusal") throw new Error("refusal");
    return (data.content || []).filter(b => b.type === "text").map(b => b.text).join("").trim();
  }

  // OpenAI-compatible chat completions
  const headers = { "content-type": "application/json" };
  if (ai.apiKey) headers["authorization"] = "Bearer " + ai.apiKey;
  const res = await fetch(baseUrl + "/chat/completions", {
    method: "POST",
    headers,
    body: JSON.stringify({ model: ai.model, messages: [{ role: "system", content: system }, ...messages] })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data.error && data.error.message) || ("HTTP " + res.status));
  return ((data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || "").trim();
}

// Pull the first JSON object out of a model answer.
function aiParseJson(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("no JSON");
  return JSON.parse(text.slice(start, end + 1));
}
