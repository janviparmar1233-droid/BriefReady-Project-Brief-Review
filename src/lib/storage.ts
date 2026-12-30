import type { SavedBriefDraft, StructuredBrief } from '../types/brief';

const STORAGE_KEY_DRAFTS = 'briefready_saved_drafts_v1';
const STORAGE_KEY_ACTIVE_ID = 'briefready_active_draft_id_v1';

export interface WorkspacePersistence {
  drafts: SavedBriefDraft[];
  activeDraftId: string | null;
}

export function loadWorkspaceState(): WorkspacePersistence {
  if (typeof window === 'undefined') {
    return { drafts: [], activeDraftId: null };
  }
  try {
    const rawDrafts = window.localStorage.getItem(STORAGE_KEY_DRAFTS);
    const activeDraftId = window.localStorage.getItem(STORAGE_KEY_ACTIVE_ID);
    const parsed = rawDrafts ? JSON.parse(rawDrafts) : [];
    const drafts: SavedBriefDraft[] = Array.isArray(parsed) ? parsed : [];
    return {
      drafts,
      activeDraftId:
        activeDraftId && drafts.some((d) => d.id === activeDraftId)
          ? activeDraftId
          : drafts[0]?.id ?? null,
    };
  } catch {
    return { drafts: [], activeDraftId: null };
  }
}

export function saveDrafts(drafts: SavedBriefDraft[]): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(STORAGE_KEY_DRAFTS, JSON.stringify(drafts));
    return true;
  } catch {
    return false;
  }
}

export function saveActiveDraftId(id: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (id) {
      window.localStorage.setItem(STORAGE_KEY_ACTIVE_ID, id);
    } else {
      window.localStorage.removeItem(STORAGE_KEY_ACTIVE_ID);
    }
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function upsertDraft(
  drafts: SavedBriefDraft[],
  payload: {
    id: string;
    projectTitle: string;
    rawInput: string;
    brief: StructuredBrief | null;
  }
): SavedBriefDraft[] {
  const updated: SavedBriefDraft = {
    ...payload,
    updatedAt: new Date().toISOString(),
  };
  const existingIdx = drafts.findIndex((d) => d.id === payload.id);
  if (existingIdx === -1) {
    return [updated, ...drafts].slice(0, 20);
  }
  const next = [...drafts];
  next[existingIdx] = updated;
  return next;
}
