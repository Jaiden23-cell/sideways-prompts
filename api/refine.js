import { refinePrompt, RefineError } from '../lib/refine.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Use POST for AI polish.' });
  }

  try {
    let body = req.body;
    if (typeof body === 'string') body = JSON.parse(body || '{}');
    if (!body || typeof body !== 'object') body = {};
    const result = await refinePrompt(body.prompt, body.mode);
    return res.status(200).json({ text: result.text });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return res.status(400).json({ error: 'The request body is not valid JSON.' });
    }
    if (!(error instanceof RefineError)) {
      console.error('AI polish route failed:', error);
    }
    const status = error instanceof RefineError ? error.status : 500;
    const message =
      error instanceof RefineError
        ? error.message
        : 'AI polish could not finish. Try again in a moment.';
    return res.status(status).json({ error: message });
  }
}
