const KEY = 'kids-encyclopedia-progress-v1';

export interface ProgressState {
  readIds: string[];
  solvedQuizIds: string[];
  completedLabIds: string[];
}

export function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { readIds: [], solvedQuizIds: [], completedLabIds: [] };
    const parsed = JSON.parse(raw);
    return {
      readIds: Array.isArray(parsed.readIds) ? parsed.readIds : [],
      solvedQuizIds: Array.isArray(parsed.solvedQuizIds) ? parsed.solvedQuizIds : [],
      completedLabIds: Array.isArray(parsed.completedLabIds) ? parsed.completedLabIds : []
    };
  } catch {
    return { readIds: [], solvedQuizIds: [], completedLabIds: [] };
  }
}

function save(state: ProgressState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
}

export function markArticleRead(id: string): ProgressState {
  const cur = loadProgress();
  if (!cur.readIds.includes(id)) {
    cur.readIds.push(id);
    save(cur);
  }
  return cur;
}

export function markQuizSolved(id: string): ProgressState {
  const cur = loadProgress();
  if (!cur.solvedQuizIds.includes(id)) {
    cur.solvedQuizIds.push(id);
    save(cur);
  }
  return cur;
}

export function markLabCompleted(id: string): ProgressState {
  const cur = loadProgress();
  if (!cur.completedLabIds.includes(id)) {
    cur.completedLabIds.push(id);
    save(cur);
  }
  return cur;
}
