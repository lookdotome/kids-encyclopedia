const KEY = 'kids-encyclopedia-progress-v1';

export interface ProgressState {
  readIds: string[];
  solvedQuizIds: string[];
}

export function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { readIds: [], solvedQuizIds: [] };
    const parsed = JSON.parse(raw);
    return {
      readIds: Array.isArray(parsed.readIds) ? parsed.readIds : [],
      solvedQuizIds: Array.isArray(parsed.solvedQuizIds) ? parsed.solvedQuizIds : []
    };
  } catch {
    return { readIds: [], solvedQuizIds: [] };
  }
}

export function markArticleRead(id: string): ProgressState {
  const cur = loadProgress();
  if (!cur.readIds.includes(id)) {
    cur.readIds.push(id);
    try {
      localStorage.setItem(KEY, JSON.stringify(cur));
    } catch {}
  }
  return cur;
}

export function markQuizSolved(id: string): ProgressState {
  const cur = loadProgress();
  if (!cur.solvedQuizIds.includes(id)) {
    cur.solvedQuizIds.push(id);
    try {
      localStorage.setItem(KEY, JSON.stringify(cur));
    } catch {}
  }
  return cur;
}
