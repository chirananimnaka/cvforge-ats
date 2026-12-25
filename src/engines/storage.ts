import type { ResumeData, SavedVersion } from '../types/resume';

const DB_NAME = 'cvforge_ats_local_db';
const DB_VERSION = 1;
const STORE_NAME = 'versions';
const DRAFT_KEY = 'cvforge_ats_active_draft';

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);

  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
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
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(version);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function listResumeVersions(): Promise<SavedVersion[]> {
  const db = await openDb();
  if (!db) {
    try {
      const raw = localStorage.getItem('cvforge_versions_fallback');
      return raw ? (JSON.parse(raw) as SavedVersion[]) : [];
    } catch {
      return [];
    }
  }

  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => {
      const items = (req.result as SavedVersion[]) || [];
      items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      resolve(items);
    };
    req.onerror = () => resolve([]);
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
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export function saveActiveDraft(resume: ResumeData, jobDescription: string): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ resume, jobDescription }));
  } catch {
    // Ignore quota errors (e.g., huge photo)
  }
}

export function loadActiveDraft(): { resume: ResumeData; jobDescription: string } | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as { resume: ResumeData; jobDescription: string };
  } catch {
    return null;
  }
}
