/**
 * File: tst-services.js
 * Description: AI API service integration for the Social Toolkit.
 * Version: 1.0.0
 */

const TST_AIService = {
  /* ---- Usage tracking (for cost display) ---- */
  sessionUsage: { prompt: 0, completion: 0, cached: 0, calls: 0 },
  onRetry: null,
  resetUsage() { this.sessionUsage = { prompt: 0, completion: 0, cached: 0, calls: 0 }; },
  _recordUsage(d) {
    const u = d && d.usage;
    if (!u) return;
    const cached = (u.prompt_tokens_details && u.prompt_tokens_details.cached_tokens) || 0;
    this.sessionUsage.prompt += (u.prompt_tokens || 0);
    this.sessionUsage.completion += (u.completion_tokens || 0);
    this.sessionUsage.cached += cached;
    this.sessionUsage.calls += 1;
  },

  /**
   * Unified dispatcher with automatic retry.
   * Retries only transient failures (rate limit 429 / 5xx / network); never retries bad keys (401/403/400).
   */
  async call(provider, prompt, keys, options = {}) {
    const maxRetries = 2;
    let lastErr;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await this._callOnce(provider, prompt, keys, options);
      } catch (e) {
        lastErr = e;
        const msg = ((e && e.message) || '').toLowerCase();
        const retryable = /429|500|502|503|504|network|failed to fetch|timeout|timed out|temporarily/.test(msg);
        if (!retryable || attempt === maxRetries) break;
        if (typeof this.onRetry === 'function') this.onRetry(attempt + 1, maxRetries, e.message);
        await new Promise(r => setTimeout(r, 700 * (attempt + 1))); // 0.7s → 1.4s backoff
      }
    }
    throw lastErr;
  },

  async _callOnce(provider, prompt, keys, options = {}) {
    const { photos = [], ollamaUrl, ollamaModel, deepseekModel } = options;
    const keyMap = TST_PROVIDER_KEY_MAP || {};
    switch (provider) {
      case 'claude':  return this.callClaude(prompt, keys[keyMap.claude], photos);
      case 'openai':  return this.callOpenAI(prompt, keys[keyMap.openai], photos);
      case 'gemini':  return this.callGemini(prompt, keys[keyMap.gemini], photos);
      case 'ollama':  return this.callOllama(prompt, ollamaUrl, ollamaModel, photos);
      case 'deepseek': return this.callDeepSeek(prompt, keys[keyMap.deepseek], photos, deepseekModel);
      default: throw new Error(`Unknown AI provider: ${provider}`);
    }
  },

  _extractBase64(dataUrl) {
    const arr = dataUrl.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const base64 = arr[1];
    return { mime, base64 };
  },

  async callClaude(p, key, photos = []) {
    let content = [];
    
    photos.forEach(photo => {
      const { mime, base64 } = this._extractBase64(photo.url);
      content.push({
        type: 'image',
        source: { type: 'base64', media_type: mime, data: base64 }
      });
    });
    content.push({ type: 'text', text: p });

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json', 
        'anthropic-version': '2023-06-01', 
        'anthropic-dangerous-direct-browser-access': 'true', 
        'x-api-key': key 
      },
      body: JSON.stringify({ model: 'claude-3-5-haiku-latest', max_tokens: 4096, messages: [{ role: 'user', content }] })
    });
    if (!r.ok) throw new Error(`Claude API error: ${r.status}`);
    const d = await r.json();
    this._recordUsage(d);
    return d.content?.[0]?.text || '';
  },

  async callOpenAI(p, key, photos = []) {
    let content = [{ type: 'text', text: p }];
    photos.forEach(photo => {
      content.push({ type: 'image_url', image_url: { url: photo.url } });
    });

    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
      body: JSON.stringify({ model: 'gpt-5-nano', messages: [{ role: 'user', content }] })
    });
    if (!r.ok) throw new Error(`OpenAI API error: ${r.status}`);
    const d = await r.json();
    this._recordUsage(d);
    return d.choices?.[0]?.message?.content || '';
  },

  async callDeepSeek(p, key, photos = [], model = 'deepseek-chat') {
    const r = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
      body: JSON.stringify({ model: model || 'deepseek-chat', messages: [{ role: 'user', content: p }], stream: false })
    });
    if (!r.ok) {
      const errData = await r.json().catch(() => ({}));
      throw new Error(`DeepSeek API 错误 ${r.status}: ${errData.error?.message || ''}`);
    }
    const d = await r.json();
    this._recordUsage(d);
    return d.choices?.[0]?.message?.content || '';
  },

  async callGemini(p, key, photos = []) {
    let parts = [{ text: p }];
    photos.forEach(photo => {
      const { mime, base64 } = this._extractBase64(photo.url);
      parts.push({ inline_data: { mime_type: mime, data: base64 } });
    });

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemma-3-27b-it:generateContent?key=${key}`;
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts }] })
    });
    if (!r.ok) {
      const errData = await r.json().catch(() => ({}));
      console.error('[Gemma] API Failure:', r.status, errData);
      throw new Error(`Gemma API error: ${r.status} ${errData.error?.message || ''}`);
    }
    const d = await r.json();
    this._recordUsage(d);
    return d.candidates?.[0]?.content?.parts?.[0]?.text || '';
  },

  async callOllama(p, baseUrlRaw, model, photos = []) {
    const baseUrl = baseUrlRaw.trim().replace(/\/+$/, '');
    let content = [{ type: 'text', text: p }];
    
    photos.forEach(photo => {
      content.push({ type: 'image_url', image_url: { url: photo.url } });
    });

    const r = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: model, messages: [{ role: 'user', content }] })
    });
    if (!r.ok) throw new Error(`Ollama API error: ${r.status}`);
    const d = await r.json();
    this._recordUsage(d);
    return d.choices?.[0]?.message?.content || '';
  }
};
