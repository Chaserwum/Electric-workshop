import { PlayerProgress } from '../types/circuit';

const STORAGE_KEY = 'voltcraft_zh_progress_v1';

function createDefaultProgress(): PlayerProgress {
  return {
    levelRecords: {},
    masteredKnowledgeIds: [],
    knowledgeScore: 0,
    mistakeStats: {
      shortCircuits: 0,
      openCircuits: 0,
      overloads: 0,
      polarityConflicts: 0,
    },
    totalVerifications: 0,
    firstTryClears: 0,
  };
}

export function loadProgress(): PlayerProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      levelRecords: parsed.levelRecords ?? {},
      masteredKnowledgeIds: Array.isArray(parsed.masteredKnowledgeIds)
        ? parsed.masteredKnowledgeIds
        : [],
      knowledgeScore: typeof parsed.knowledgeScore === 'number' ? parsed.knowledgeScore : 0,
      mistakeStats: {
        shortCircuits: parsed.mistakeStats?.shortCircuits ?? 0,
        openCircuits: parsed.mistakeStats?.openCircuits ?? 0,
        overloads: parsed.mistakeStats?.overloads ?? 0,
        polarityConflicts: parsed.mistakeStats?.polarityConflicts ?? 0,
      },
      totalVerifications: parsed.totalVerifications ?? 0,
      firstTryClears: parsed.firstTryClears ?? 0,
    };
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export function clearProgress(): PlayerProgress {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return createDefaultProgress();
}
