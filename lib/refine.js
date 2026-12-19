// Server-side AI polish. The API key never reaches the browser.

const MODE_NOTES = {
  collide:
    'This prompt merges two unrelated worlds. Keep both worlds concrete and keep the forced collision in the plot.',
  third:
    'This prompt is a pressurized scene brief. Keep the subtext, the claim, and the reason the claim is in trouble.',
  pressure:
    'This prompt is built from hard constraints. Every constraint must survive the edit and still change the writing.',
  unbeige:
    'This prompt asks another AI to remove predictable choices from an original request. Keep the original request and every rule.',
  lastline:
    'This prompt builds a story backwards from a fixed closing beat. Keep the exact closing beat and the reverse structure.',
};

export class RefineError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.name = 'RefineError';
    this.status = status;
  }
}

export function extractText(data) {
  if (!data || typeof data !== 'object') return '';
  if (typeof data.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim();
  }
  const parts = [];
  for (const item of Array.isArray(data.output) ? data.output : []) {
    for (const content of Array.isArray(item?.content) ? item.content : []) {
      if (
        (content?.type === 'output_text' || content?.type === 'text') &&
        typeof content.text === 'string'
      ) {
        parts.push(content.text);
      }
    }
  }
  return parts.join('\n').trim();
}

export async function refinePrompt(prompt, mode = '') {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    throw new RefineError(
      'AI polish is off. Add OPENAI_API_KEY to the server, then reload.',
      503,
    );
  }
  if (typeof prompt !== 'string' || !prompt.trim()) {
    throw new RefineError('Generate a prompt first.', 400);
  }
  if (prompt.length > 8000) {
    throw new RefineError('This prompt is too long to polish.', 400);
  }

  const model = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
  const instructions = [
    'You are the finishing editor for Sideways, a tool that makes unusual prompts for writing and images.',
    'Improve the prompt you receive. Sharpen its instructions. Remove vague or padded language. Keep its distinctive angle and every hard constraint.',
    'Keep the result directly usable as a prompt for another AI. Return only the improved prompt. No title, preamble, notes, or markdown fences. Do not turn it into a generic prompt.',
    MODE_NOTES[mode] ? `Context: ${MODE_NOTES[mode]}` : '',
  ]
    .filter(Boolean)
    .join(' ');

  let response;
  try {
    response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        instructions,
        input: prompt,
        max_output_tokens: 900,
      }),
      signal: AbortSignal.timeout(35000),
    });
  } catch (error) {
    const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
    throw new RefineError(
      timedOut
        ? 'OpenAI took too long to answer. Try again.'
        : 'Could not reach OpenAI from the server. Check the connection and try again.',
      502,
    );
  }

  if (!response.ok) {
    let detail = '';
    try {
      const body = await response.json();
      detail = body?.error?.message || '';
    } catch {
      // The upstream error body was not JSON. The status code is enough.
    }
    console.error('OpenAI refine failed:', response.status, detail);
    if (response.status === 401) {
      throw new RefineError(
        'OpenAI rejected the API key. Check OPENAI_API_KEY on the server.',
        502,
      );
    }
    if (response.status === 429) {
      throw new RefineError(
        'OpenAI is rate-limited right now. Wait a moment and try again.',
        502,
      );
    }
    throw new RefineError('AI polish could not finish. Try again in a moment.', 502);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new RefineError('OpenAI sent an answer the server could not read.', 502);
  }
  const text = extractText(data);
  if (!text) {
    throw new RefineError('OpenAI returned an empty answer. Try again.', 502);
  }
  return { text, model };
}
