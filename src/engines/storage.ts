import type { ResumeData, SavedVersion } from '../types/resume';

const DB_NAME = 'cvforge_ats_local_db';
const DB_VERSION = 1;
const STORE_NAME = 'versions';
const DRAFT_KEY = 'cvforge_ats_active_draft';

let cachedDbPromise: Promise<IDBDatabase | null> | null = null;

function isValidResumeShape(val: unknown): val is ResumeData {
  if (!val || typeof val !== 'object') return false;
  const r = val as Partial<ResumeData>;
  return (
    Boolean(r.contact && typeof r.contact === 'object') &&
    Array.isArray(r.experience) &&
    Array.isArray(r.projects) &&
    Array.isArray(r.skills) &&
    Array.isArray(r.education) &&
    Array.isArray(r.sectionOrder)
  );
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (cachedDbPromise) return cachedDbPromise;

  cachedDbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onclose = () => {
          cachedDbPromise = null;
        };
        resolve(db);
      };
      req.onerror = () => {
        cachedDbPromise = null;
        resolve(null);
      };
      req.onblocked = () => {
        cachedDbPromise = null;
        resolve(null);
      };
    } catch {
      cachedDbPromise = null;
      resolve(null);
    }
  });

  return cachedDbPromise;
}

export async function saveResumeVersion(version: SavedVersion): Promise<void> {
  const db = await openDb();
  if (!db) {
    const existing = await listResumeVersions();
    const updated = [version, ...existing.filter((v) => v.id !== version.id)].slice(0, 12);
    try {
      localStorage.setItem('cvforge_versions_fallback', JSON.stringify(updated));
    } catch {
      // Ignore storage quota issues
    }
    return;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(version);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function listResumeVersions(): Promise<SavedVersion[]> {
  const db = await openDb();
  if (!db) {
    try {
      const raw = localStorage.getItem('cvforge_versions_fallback');
      const parsed = raw ? (JSON.parse(raw) as unknown[]) : [];
      return Array.isArray(parsed)
        ? parsed.filter(
            (v): v is SavedVersion =>
              Boolean(v && typeof v === 'object' && typeof (v as SavedVersion).updatedAt === 'string' && isValidResumeShape((v as SavedVersion).resume))
          )
        : [];
    } catch {
      return [];
    }
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const items = ((req.result as SavedVersion[]) || []).filter(
          (v) => typeof v?.updatedAt === 'string' && isValidResumeShape(v.resume)
        );
        items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        resolve(items);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function deleteResumeVersion(id: string): Promise<void> {
  const db = await openDb();
  if (!db) {
    const existing = await listResumeVersions();
    try {
      localStorage.setItem(
        'cvforge_versions_fallback',
        JSON.stringify(existing.filter((v) => v.id !== id))
      );
    } catch {
      // Ignore
    }
    return;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function saveActiveDraft(resume: ResumeData, jobDescription: string): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ resume, jobDescription }));
  } catch {
    // Retry without large base64 photo so text edits are NEVER lost on QuotaExceededError
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ resume: { ...resume, photoDataUrl: null }, jobDescription })
      );
    } catch {
      // Storage completely unavailable
    }
  }
}

export function loadActiveDraft(): { resume: ResumeData; jobDescription: string } | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { resume?: unknown; jobDescription?: unknown };
    if (!parsed || !isValidResumeShape(parsed.resume)) return null;
    return {
      resume: parsed.resume,
      jobDescription: typeof parsed.jobDescription === 'string' ? parsed.jobDescription : '',
    };
  } catch {
    return null;
  }
}
