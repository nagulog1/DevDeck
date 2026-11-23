import { config } from '../config.js';
import { ResumeParseError } from './errors.js';

// Gemini's schema dialect: uppercase type names, `nullable` instead of union types.
const str = { type: 'STRING' };
const nullableStr = { type: 'STRING', nullable: true };
const strList = { type: 'ARRAY', items: str };
const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    skills: strList,
    education: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { degree: str, school: nullableStr, location: nullableStr, dates: nullableStr, details: strList },
        required: ['degree', 'details'],
      },
    },
    projects: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { title: str, description: nullableStr, url: nullableStr },
        required: ['title'],
      },
    },
    headline: nullableStr,
    summary: nullableStr,
    current_status: nullableStr,
    experience: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { role: str, company: nullableStr, location: nullableStr, dates: nullableStr, highlights: strList },
        required: ['role', 'highlights'],
      },
    },
  },
  required: ['skills', 'education', 'experience', 'projects', 'headline', 'summary', 'current_status'],
};

/** Sends the PDF to Gemini (generateContent) and returns the raw JSON it produced; the caller validates it. */
export async function extractWithGemini(pdf: Buffer, system: string): Promise<unknown> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiModel)}:generateContent`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      // The key goes in a header, never the URL, so it can't leak into logs.
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.geminiApiKey },
      signal: AbortSignal.timeout(90_000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{
          role: 'user',
          parts: [
            { inline_data: { mime_type: 'application/pdf', data: pdf.toString('base64') } },
            { text: 'Extract the skills, education and work experience from this resume.' },
          ],
        }],
        generationConfig: { responseMimeType: 'application/json', responseSchema: RESPONSE_SCHEMA, temperature: 0 },
      }),
    });
  } catch (e: any) {
    throw new ResumeParseError(e?.name === 'TimeoutError' ? 'Gemini took too long to respond. Try again.' : 'Could not reach the Gemini API.');
  }

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    console.error('gemini resume error', res.status, body.slice(0, 300));
    if (res.status === 429) throw new ResumeParseError('Gemini rate limit reached. Wait a minute and try again.', 429);
    if (res.status === 404) throw new ResumeParseError(`Gemini model "${config.geminiModel}" was not found. Set GEMINI_MODEL in backend/.env to a current model.`);
    if (res.status === 400 && /api key/i.test(body)) throw new ResumeParseError('The Gemini API key was rejected.');
    if (res.status === 401 || res.status === 403) {
      // Google explains why (billing required, region, key restrictions); pass that along.
      let why = '';
      try { why = String(JSON.parse(body)?.error?.message ?? '').split('\n')[0].slice(0, 220); } catch { /* not JSON */ }
      throw new ResumeParseError(`Gemini refused the request${why ? `: ${why}` : ' (key rejected or no access)'}`);
    }
    throw new ResumeParseError('Gemini could not process this resume.');
  }

  const json: any = await res.json().catch(() => null);
  const cand = json?.candidates?.[0];
  const text: string | undefined = cand?.content?.parts?.map((p: any) => p.text ?? '').join('');
  if (!text) {
    throw new ResumeParseError(json?.promptFeedback?.blockReason ? 'Gemini declined to read this file.' : 'Gemini returned no result for this resume.');
  }
  try { return JSON.parse(text); }
  catch { throw new ResumeParseError('Gemini returned data in an unexpected format. Try again.'); }
}
