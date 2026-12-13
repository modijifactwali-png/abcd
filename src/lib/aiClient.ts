export interface AiStatusResponse {
  configured: boolean;
  model: string;
}

export class AiServiceError extends Error {
  status: number;
  unconfigured: boolean;

  constructor(message: string, status: number, unconfigured = false) {
    super(message);
    this.name = 'AiServiceError';
    this.status = status;
    this.unconfigured = unconfigured;
  }
}

export async function fetchAiStatus(): Promise<AiStatusResponse> {
  try {
    const res = await fetch('/api/ai/status');
    if (!res.ok) return { configured: false, model: 'gemini-4-hydrogen' };
    return (await res.json()) as AiStatusResponse;
  } catch {
    return { configured: false, model: 'gemini-4-hydrogen' };
  }
}

export async function postAiEndpoint<TResponse>(
  endpoint: 'chat-pdf' | 'resume' | 'email' | 'meeting-notes' | 'summarize' | 'grammar',
  payload: Record<string, unknown>
): Promise<TResponse> {
  const res = await fetch(`/api/ai/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as { error?: string; configured?: boolean };

  if (!res.ok) {
    throw new AiServiceError(
      data.error || `AI request failed (${res.status}).`,
      res.status,
      res.status === 503 || data.configured === false
    );
  }

  return data as TResponse;
}
