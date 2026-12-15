import express, { type Request, type Response, type Router } from 'express';
import { GoogleGenAI, ThinkingLevel, Type, type GenerateContentParameters, type GenerateContentResponse } from '@google/genai';

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';

interface RateBucket {
  timestamps: number[];
}

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const rateBuckets = new Map<string, RateBucket>();

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || req.ip || 'unknown';
}

function checkRateLimit(req: Request, res: Response): boolean {
  const ip = getClientIp(req);
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;

  // Periodic map hygiene
  if (rateBuckets.size > 500) {
    for (const [key, bucket] of rateBuckets.entries()) {
      bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);
      if (bucket.timestamps.length === 0) rateBuckets.delete(key);
    }
  }

  const bucket = rateBuckets.get(ip) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    res.status(429).json({
      error: 'Too many AI requests. Please wait a moment before trying again.',
    });
    return false;
  }

  bucket.timestamps.push(now);
  rateBuckets.set(ip, bucket);
  return true;
}

function getConfiguredApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY' || key === 'YOUR_GEMINI_API_KEY') {
    return null;
  }
  return key;
}

function createGenAIClient(): GoogleGenAI | null {
  const apiKey = getConfiguredApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function requireAiClient(req: Request, res: Response): GoogleGenAI | null {
  if (!checkRateLimit(req, res)) return null;
  const ai = createGenAIClient();
  if (!ai) {
    res.status(503).json({
      configured: false,
      error:
        'AI service is not configured yet. Please add GEMINI_API_KEY in the server environment to enable AI tools.',
    });
    return null;
  }
  return ai;
}

function cleanString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function parseJsonSafe<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    const match = raw.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

function extractErrorStatus(err: unknown): number {
  if (typeof err === 'object' && err !== null && 'status' in err) {
    const s = (err as { status: unknown }).status;
    if (typeof s === 'number') return s;
  }
  const msg = err instanceof Error ? err.message : String(err ?? '');
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('"code":429') || msg.includes('429')) return 429;
  if (msg.includes('PERMISSION_DENIED') || msg.includes('"code":403')) return 403;
  if (msg.includes('API_KEY_INVALID') || msg.includes('"code":400')) return 400;
  return 500;
}

// Track primary model daily quota cooldown so we don't repeatedly hammer an exhausted quota bucket
let primaryQuotaBlockedUntil = 0;

async function generateWithFallback(
  ai: GoogleGenAI,
  params: Omit<GenerateContentParameters, 'model'>
): Promise<GenerateContentResponse> {
  const now = Date.now();
  const baseConfig = params.config ?? {};

  // Try primary model first unless its daily quota was recently exhausted
  if (now >= primaryQuotaBlockedUntil) {
    try {
      return await ai.models.generateContent({
        ...params,
        model: PRIMARY_MODEL,
        config: {
          ...baseConfig,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
    } catch (err) {
      const status = extractErrorStatus(err);
      if (status === 429) {
        // Cool down primary model for 10 minutes and fall back to flash-lite's separate free-tier bucket
        primaryQuotaBlockedUntil = Date.now() + 10 * 60_000;
      } else if (status >= 500) {
        // One brief retry on transient upstream error before falling back
        await new Promise((r) => setTimeout(r, 600));
      } else {
        throw err;
      }
    }
  }

  // Real Gemini fallback model (gemini-3.5-flash-lite)
  return await ai.models.generateContent({
    ...params,
    model: FALLBACK_MODEL,
    config: baseConfig,
  });
}

function handleAiError(err: unknown, res: Response) {
  const status = extractErrorStatus(err);
  const msg = err instanceof Error ? err.message : 'Unexpected AI processing error.';

  if (status === 429) {
    console.warn('[AI Route Quota]', 'Gemini API quota or rate limit reached.');
    res.status(429).json({
      error:
        'Gemini API free-tier quota reached. Please wait a little while or select a billing-enabled API key in Settings > Secrets for higher limits.',
    });
    return;
  }

  if (status === 403 || msg.includes('API_KEY_INVALID')) {
    console.warn('[AI Route Auth]', 'Gemini API key permission or validity error.');
    res.status(403).json({
      error:
        'The configured Gemini API key was rejected or lacks permission. Please verify your API key in Settings > Secrets.',
    });
    return;
  }

  console.error('[AI Route Error]', msg.slice(0, 300));
  res.status(502).json({
    error: 'AI processing failed right now. Please try again with shorter input or retry shortly.',
  });
}

export function createAiRouter(): Router {
  const router = express.Router();
  router.use(express.json({ limit: '4mb' }));

  router.get('/status', (_req, res) => {
    res.json({
      configured: Boolean(getConfiguredApiKey()),
      model: Date.now() < primaryQuotaBlockedUntil ? FALLBACK_MODEL : PRIMARY_MODEL,
    });
  });

  // 1. Chat with PDF (page-grounded Q&A + Document Summary)
  router.post('/chat-pdf', async (req, res) => {
    const ai = requireAiClient(req, res);
    if (!ai) return;

    const mode = req.body?.mode === 'summary' ? 'summary' : 'qa';
    const question = cleanString(req.body?.question, 2000);
    const fileName = cleanString(req.body?.fileName, 160) || 'document.pdf';
    const rawPages = Array.isArray(req.body?.pages) ? req.body.pages : [];
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];

    const pages: { page: number; text: string }[] = rawPages
      .slice(0, 80)
      .map((item: unknown, idx: number) => {
        const obj = typeof item === 'object' && item !== null ? (item as Record<string, unknown>) : {};
        const pageNum = typeof obj.page === 'number' && obj.page > 0 ? Math.floor(obj.page) : idx + 1;
        const text = cleanString(obj.text, 6000);
        return { page: pageNum, text };
      })
      .filter((p: { page: number; text: string }) => p.text.length > 0);

    if (pages.length === 0) {
      res.status(400).json({ error: 'No readable text pages were supplied from the PDF.' });
      return;
    }

    if (mode === 'qa' && !question) {
      res.status(400).json({ error: 'Please enter a question about the PDF document.' });
      return;
    }

    // Build compact, page-tagged context up to ~95,000 chars
    let contextBudget = 95_000;
    const contextChunks: string[] = [];
    for (const p of pages) {
      const chunk = `--- PAGE ${p.page} ---\n${p.text}\n`;
      if (chunk.length > contextBudget) {
        if (contextBudget > 400) {
          contextChunks.push(chunk.slice(0, contextBudget));
        }
        break;
      }
      contextChunks.push(chunk);
      contextBudget -= chunk.length;
    }

    const recentHistory = rawHistory
      .slice(-6)
      .map((h: unknown) => {
        const obj = typeof h === 'object' && h !== null ? (h as Record<string, unknown>) : {};
        const role = obj.role === 'assistant' ? 'Assistant' : 'User';
        const content = cleanString(obj.content, 1200);
        return content ? `${role}: ${content}` : '';
      })
      .filter(Boolean)
      .join('\n');

    const taskPrompt =
      mode === 'summary'
        ? `Provide a clear, structured summary of the PDF document "${fileName}" covering its purpose, main sections, key figures/facts, and key takeaways. Cite page numbers using [Page N] format wherever facts appear.`
        : `Answer the user's question accurately using ONLY the provided PDF pages from "${fileName}". Always include inline page references like [Page 2] or [Page 4] for every key fact. If the answer is not found in the document, state clearly that the uploaded PDF does not contain that information.\n\n${
            recentHistory ? `Recent conversation:\n${recentHistory}\n\n` : ''
          }User Question: ${question}`;

    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `DOCUMENT PAGES:\n${contextChunks.join('\n')}\n\nTASK:\n${taskPrompt}`,
        config: {
          systemInstruction:
            'You are a precise PDF document analyst for Toolixoo. Stay strictly grounded in the provided PDF text, never invent facts not in the document, and cite page numbers cleanly as [Page N]. Return JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: { type: Type.STRING, description: 'Clear answer or structured summary with [Page N] citations.' },
              citedPages: {
                type: Type.ARRAY,
                items: { type: Type.INTEGER },
                description: 'Sorted unique page numbers referenced in the answer.',
              },
              followUpSuggestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 concise follow-up questions the user could ask next about this PDF.',
              },
            },
            required: ['answer', 'citedPages', 'followUpSuggestions'],
          },
        },
      });

      const parsed = parseJsonSafe(response.text, {
        answer: response.text || 'Unable to generate an answer.',
        citedPages: [] as number[],
        followUpSuggestions: [] as string[],
      });

      res.json({
        answer: parsed.answer,
        citedPages: Array.isArray(parsed.citedPages) ? parsed.citedPages : [],
        followUpSuggestions: Array.isArray(parsed.followUpSuggestions) ? parsed.followUpSuggestions.slice(0, 4) : [],
        mode,
      });
    } catch (err) {
      handleAiError(err, res);
    }
  });

  // 2. AI Resume Builder Enhancer
  router.post('/resume', async (req, res) => {
    const ai = requireAiClient(req, res);
    if (!ai) return;

    const targetRole = cleanString(req.body?.targetRole, 120);
    const experienceLevel = cleanString(req.body?.experienceLevel, 60) || 'Mid-level';
    const currentSummary = cleanString(req.body?.summary, 2000);
    const skills = cleanString(req.body?.skills, 1000);
    const experienceText = cleanString(req.body?.experienceText, 5000);

    if (!targetRole && !currentSummary && !experienceText) {
      res.status(400).json({ error: 'Please provide at least a target role, summary, or work experience to optimize.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Target Role: ${targetRole || 'Not specified'}\nExperience Level: ${experienceLevel}\nCurrent Summary: ${currentSummary || '(none)'}\nSkills: ${skills || '(none)'}\nWork Experience Draft:\n${experienceText || '(none)'}`,
        config: {
          systemInstruction:
            'You are an expert ATS resume strategist. Rewrite the professional summary and experience bullet points to be concise, action-verb driven, ATS-friendly, and impact-oriented without fabricating specific metrics or employers. Suggest relevant ATS keywords.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING, description: 'Polished 2-3 sentence ATS-friendly professional summary.' },
              improvedBullets: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '4-6 high-impact action-verb bullet points based on the user input.',
              },
              suggestedSkills: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '6-10 ATS-relevant skills for the target role.',
              },
              atsTips: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 actionable ATS optimization tips.',
              },
            },
            required: ['summary', 'improvedBullets', 'suggestedSkills', 'atsTips'],
          },
        },
      });

      const parsed = parseJsonSafe(response.text, {
        summary: currentSummary,
        improvedBullets: [] as string[],
        suggestedSkills: [] as string[],
        atsTips: [] as string[],
      });

      res.json(parsed);
    } catch (err) {
      handleAiError(err, res);
    }
  });

  // 3. AI Email Writer
  router.post('/email', async (req, res) => {
    const ai = requireAiClient(req, res);
    if (!ai) return;

    const mode = req.body?.mode === 'reply' ? 'reply' : 'compose';
    const tone = cleanString(req.body?.tone, 40) || 'Formal';
    const length = cleanString(req.body?.length, 40) || 'Medium';
    const recipient = cleanString(req.body?.recipient, 120);
    const senderName = cleanString(req.body?.senderName, 120);
    const purpose = cleanString(req.body?.purpose, 3000);
    const incomingEmail = cleanString(req.body?.incomingEmail, 5000);

    if (!purpose && !incomingEmail) {
      res.status(400).json({ error: 'Please describe what the email should say or paste the email to reply to.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents:
          mode === 'reply'
            ? `Mode: Reply to an email\nTone: ${tone}\nLength: ${length}\nSender Name: ${senderName || '[Your Name]'}\nIncoming Email:\n${incomingEmail}\n\nKey points to include in reply:\n${purpose || 'Write a polite, helpful reply.'}`
            : `Mode: Compose new email\nTone: ${tone}\nLength: ${length}\nRecipient: ${recipient || 'Recipient'}\nSender Name: ${senderName || '[Your Name]'}\nGoal / Key Points:\n${purpose}`,
        config: {
          systemInstruction:
            'You are a professional business communication writer. Generate natural, well-structured, ready-to-send emails with clear subject line options and zero fluff.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              subjectLines: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 strong subject line options.',
              },
              emailBody: { type: Type.STRING, description: 'Complete ready-to-send email body with greeting and sign-off.' },
              alternativeReply: {
                type: Type.STRING,
                description: 'A shorter alternative version (2-4 sentences) for quick messaging.',
              },
            },
            required: ['subjectLines', 'emailBody', 'alternativeReply'],
          },
        },
      });

      const parsed = parseJsonSafe(response.text, {
        subjectLines: ['Follow-up'],
        emailBody: response.text || '',
        alternativeReply: '',
      });

      res.json(parsed);
    } catch (err) {
      handleAiError(err, res);
    }
  });

  // 4. AI Meeting Notes Generator
  router.post('/meeting-notes', async (req, res) => {
    const ai = requireAiClient(req, res);
    if (!ai) return;

    const transcript = cleanString(req.body?.transcript, 45_000);
    const meetingTitle = cleanString(req.body?.meetingTitle, 160);

    if (transcript.length < 20) {
      res.status(400).json({ error: 'Please paste a meeting transcript (at least 20 characters).' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `${meetingTitle ? `Meeting Title: ${meetingTitle}\n\n` : ''}Meeting Transcript:\n${transcript}`,
        config: {
          systemInstruction:
            'You are an executive assistant that converts raw meeting transcripts into structured minutes: concise executive summary, key discussion points, clear decisions made, concrete action items with owner/due date (use "Unassigned" or "TBD" if not stated), and open follow-up questions.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              summary: { type: Type.STRING },
              keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
              decisions: { type: Type.ARRAY, items: { type: Type.STRING } },
              actionItems: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    task: { type: Type.STRING },
                    owner: { type: Type.STRING },
                    due: { type: Type.STRING },
                  },
                  required: ['task', 'owner', 'due'],
                },
              },
              followUpQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['title', 'summary', 'keyPoints', 'decisions', 'actionItems', 'followUpQuestions'],
          },
        },
      });

      const parsed = parseJsonSafe(response.text, {
        title: meetingTitle || 'Meeting Notes',
        summary: '',
        keyPoints: [] as string[],
        decisions: [] as string[],
        actionItems: [] as { task: string; owner: string; due: string }[],
        followUpQuestions: [] as string[],
      });

      res.json(parsed);
    } catch (err) {
      handleAiError(err, res);
    }
  });

  // 5. AI Text Summarizer
  router.post('/summarize', async (req, res) => {
    const ai = requireAiClient(req, res);
    if (!ai) return;

    const text = cleanString(req.body?.text, 50_000);
    const lengthMode = ['short', 'medium', 'detailed'].includes(req.body?.length)
      ? (req.body.length as 'short' | 'medium' | 'detailed')
      : 'medium';
    const formatMode = req.body?.format === 'bullets' ? 'bullets' : 'paragraph';

    if (text.length < 30) {
      res.status(400).json({ error: 'Please provide at least 30 characters of text to summarize.' });
      return;
    }

    const lengthGuide =
      lengthMode === 'short'
        ? '2-3 crisp sentences (very concise)'
        : lengthMode === 'detailed'
          ? 'thorough multi-paragraph summary preserving nuances, numbers, and key arguments'
          : '1 balanced paragraph covering the core ideas clearly';

    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Target length: ${lengthGuide}\nPrimary style: ${formatMode}\n\nSource Text:\n${text}`,
        config: {
          systemInstruction:
            'You are a precise summarization engine. Preserve factual accuracy, key metrics, and essential conclusions without adding outside assumptions.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING, description: 'Main prose summary matching target length.' },
              bullets: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3-7 clear bullet-point takeaways.',
              },
              keyTakeaway: { type: Type.STRING, description: 'One-sentence headline takeaway.' },
            },
            required: ['summary', 'bullets', 'keyTakeaway'],
          },
        },
      });

      const parsed = parseJsonSafe(response.text, {
        summary: response.text || '',
        bullets: [] as string[],
        keyTakeaway: '',
      });

      const originalWords = text.split(/\s+/).filter(Boolean).length;
      const summaryWords = (parsed.summary || '').split(/\s+/).filter(Boolean).length;

      res.json({
        ...parsed,
        originalWords,
        summaryWords,
      });
    } catch (err) {
      handleAiError(err, res);
    }
  });

  // 6. AI Grammar and Writing Assistant
  router.post('/grammar', async (req, res) => {
    const ai = requireAiClient(req, res);
    if (!ai) return;

    const text = cleanString(req.body?.text, 20_000);
    const style = cleanString(req.body?.style, 40) || 'Professional';

    if (text.length < 5) {
      res.status(400).json({ error: 'Please enter text to check and improve.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Target rewrite style: ${style}\n\nText to review:\n${text}`,
        config: {
          systemInstruction:
            'You are an expert copy editor and writing assistant. Fix grammar, spelling, punctuation, and awkward phrasing while preserving the author’s meaning. Also provide a polished rewrite in the requested style and explain the most important corrections clearly.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              correctedText: {
                type: Type.STRING,
                description: 'Minimal-edit version fixing grammar, spelling, and punctuation errors.',
              },
              rewrittenText: {
                type: Type.STRING,
                description: 'Enhanced version rewritten cleanly in the requested style.',
              },
              readabilityNote: {
                type: Type.STRING,
                description: 'Brief 1-sentence assessment of clarity and tone.',
              },
              corrections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    original: { type: Type.STRING },
                    corrected: { type: Type.STRING },
                    category: { type: Type.STRING },
                    reason: { type: Type.STRING },
                  },
                  required: ['original', 'corrected', 'category', 'reason'],
                },
              },
            },
            required: ['correctedText', 'rewrittenText', 'readabilityNote', 'corrections'],
          },
        },
      });

      const parsed = parseJsonSafe(response.text, {
        correctedText: text,
        rewrittenText: text,
        readabilityNote: '',
        corrections: [] as { original: string; corrected: string; category: string; reason: string }[],
      });

      res.json(parsed);
    } catch (err) {
      handleAiError(err, res);
    }
  });

  return router;
}
