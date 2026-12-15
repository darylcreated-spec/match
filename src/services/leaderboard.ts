import type { Difficulty } from '../types/game';

export interface LeaderboardEntry {
  id: number;
  player_name: string;
  mode: 'atlas' | 'daily';
  stage_id: number;
  difficulty: Difficulty;
  date_key: string | null;
  flips: number;
  time_ms: number;
  stars: 1 | 2 | 3;
  created_at: string;
}

export interface SubmitScoreInput {
  playerName: string;
  mode: 'atlas' | 'daily';
  stageId: number;
  difficulty: Difficulty;
  dateKey?: string;
  flips: number;
  timeMs: number;
  stars: 1 | 2 | 3;
}

export type FetchScoresResult =
  | { status: 'ok'; entries: LeaderboardEntry[] }
  | { status: 'unconfigured' }
  | { status: 'offline' }
  | { status: 'error'; message: string };

export type SubmitScoreResult =
  | { status: 'ok'; entry: LeaderboardEntry }
  | { status: 'unconfigured' }
  | { status: 'offline' }
  | { status: 'error'; message: string };

function getConfig(): { url: string; anonKey: string } | null {
  const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();
  if (!url || !anonKey) return null;
  return { url: url.replace(/\/+$/, ''), anonKey };
}

function buildHeaders(anonKey: string, extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: anonKey,
    ...extra,
  };
  // Only send Authorization: Bearer for legacy JWT anon keys (three dot-separated parts).
  // Supabase publishable keys (sb_publishable_...) authenticate via the apikey header alone.
  if (anonKey.split('.').length === 3) {
    headers.Authorization = `Bearer ${anonKey}`;
  }
  return headers;
}

export function isLeaderboardConfigured(): boolean {
  return getConfig() !== null;
}

export function sanitizePlayerName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, 18);
}

export async function fetchLeaderboard(params: {
  mode: 'atlas' | 'daily';
  stageId?: number;
  dateKey?: string;
  difficulty: Difficulty;
  limit?: number;
}): Promise<FetchScoresResult> {
  const cfg = getConfig();
  if (!cfg) return { status: 'unconfigured' };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { status: 'offline' };
  }

  const query = new URLSearchParams();
  query.set(
    'select',
    'id,player_name,mode,stage_id,difficulty,date_key,flips,time_ms,stars,created_at',
  );
  query.set('mode', `eq.${params.mode}`);
  query.set('difficulty', `eq.${params.difficulty}`);
  if (params.mode === 'daily' && params.dateKey) {
    query.set('date_key', `eq.${params.dateKey}`);
  } else if (params.mode === 'atlas' && params.stageId !== undefined) {
    query.set('stage_id', `eq.${params.stageId}`);
  }
  query.set('order', 'flips.asc,time_ms.asc,created_at.asc');
  query.set('limit', String(params.limit ?? 50));

  try {
    const res = await fetch(`${cfg.url}/rest/v1/leaderboard_scores?${query.toString()}`, {
      method: 'GET',
      headers: buildHeaders(cfg.anonKey, { Accept: 'application/json' }),
    });
    if (!res.ok) {
      return { status: 'error', message: `Could not load scores (${res.status})` };
    }
    const entries = (await res.json()) as LeaderboardEntry[];
    return { status: 'ok', entries };
  } catch {
    return { status: 'offline' };
  }
}

export async function submitLeaderboardScore(
  input: SubmitScoreInput,
): Promise<SubmitScoreResult> {
  const cfg = getConfig();
  if (!cfg) return { status: 'unconfigured' };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { status: 'offline' };
  }

  const playerName = sanitizePlayerName(input.playerName);
  if (playerName.length < 2) {
    return { status: 'error', message: 'Enter at least 2 characters for your name.' };
  }

  const payload = {
    player_name: playerName,
    mode: input.mode,
    stage_id: input.stageId,
    difficulty: input.difficulty,
    date_key: input.mode === 'daily' ? (input.dateKey ?? null) : null,
    flips: Math.round(input.flips),
    time_ms: Math.max(3000, Math.round(input.timeMs)),
    stars: input.stars,
  };

  try {
    const res = await fetch(`${cfg.url}/rest/v1/leaderboard_scores`, {
      method: 'POST',
      headers: buildHeaders(cfg.anonKey, {
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      }),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      return { status: 'error', message: `Score could not be saved (${res.status})` };
    }
    const rows = (await res.json()) as LeaderboardEntry[];
    if (!rows || rows.length === 0) {
      return { status: 'error', message: 'Score saved without response data.' };
    }
    return { status: 'ok', entry: rows[0] };
  } catch {
    return { status: 'offline' };
  }
}

export type FeedbackRating = 'love' | 'good' | 'improve';

export async function submitPlayerFeedback(input: {
  playerName?: string;
  rating: FeedbackRating;
  note?: string;
  stageId?: number;
  difficulty?: Difficulty;
}): Promise<{ ok: boolean; message?: string }> {
  const cfg = getConfig();
  if (!cfg) return { ok: false, message: 'Database not configured.' };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, message: 'Offline — reconnect to send feedback.' };
  }

  const cleanNote = (input.note ?? '').trim().slice(0, 500);
  const cleanName = sanitizePlayerName(input.playerName ?? '');

  try {
    const res = await fetch(`${cfg.url}/rest/v1/player_feedback`, {
      method: 'POST',
      headers: buildHeaders(cfg.anonKey, {
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      }),
      body: JSON.stringify({
        player_name: cleanName || null,
        rating: input.rating,
        note: cleanNote || null,
        stage_id: input.stageId ?? null,
        difficulty: input.difficulty ?? null,
      }),
    });
    if (!res.ok) {
      return { ok: false, message: `Could not send feedback (${res.status})` };
    }
    return { ok: true };
  } catch {
    return { ok: false, message: 'Offline — reconnect to send feedback.' };
  }
}
