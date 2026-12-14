/**
 * Deterministic Mulberry32 PRNG and string hashing utilities.
 */
export function hashString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = result[i];
    result[i] = result[j];
    result[j] = tmp;
  }
  return result;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDailySeed(dateKey: string): number {
  return hashString(`recall-daily-${dateKey}`);
}

export function getDailyStageId(dateKey: string, stageCount = 10): number {
  // Deterministic rotation across stages 1..10 based on calendar day count
  const parts = dateKey.split('-').map(Number);
  const utcDay = Math.floor(Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86400000);
  const idx = ((utcDay % stageCount) + stageCount) % stageCount;
  return idx + 1;
}

let seedNonce = 0;

export function randomSeed(): number {
  seedNonce = (seedNonce + 1) >>> 0;
  const timeMix = ((Date.now() & 0xffffffff) ^ Math.imul(seedNonce, 0x9e3779b1)) >>> 0;
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(2);
    crypto.getRandomValues(buf);
    return ((buf[0] ^ buf[1] ^ timeMix) >>> 0) || 1;
  }
  return ((timeMix ^ Math.floor(Math.random() * 0xffffffff)) >>> 0) || 1;
}
