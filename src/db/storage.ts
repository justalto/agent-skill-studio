import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { ActivityEvent, AppSettings, SkillProject } from '../types/skill';

const DB_NAME = 'agentskill-studio-db';
const DB_VERSION = 1;

interface StudioDBSchema extends DBSchema {
  skills: {
    key: string;
    value: SkillProject;
    indexes: { 'by-updated': string };
  };
  activity: {
    key: string;
    value: ActivityEvent;
    indexes: { 'by-timestamp': string };
  };
  settings: {
    key: string;
    value: AppSettings & { id: string };
  };
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  defaultLicense: 'MIT',
  autoSaveDelayMs: 600,
  defaultAuthor: '',
  showStarBanner: true,
  defaultContextWindow: 128_000,
};

let dbPromise: Promise<IDBPDatabase<StudioDBSchema>> | null = null;

function getDb(): Promise<IDBPDatabase<StudioDBSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<StudioDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('skills')) {
          const skillsStore = db.createObjectStore('skills', { keyPath: 'id' });
          skillsStore.createIndex('by-updated', 'updatedAt');
        }
        if (!db.objectStoreNames.contains('activity')) {
          const actStore = db.createObjectStore('activity', { keyPath: 'id' });
          actStore.createIndex('by-timestamp', 'timestamp');
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export async function loadAllSkills(): Promise<SkillProject[]> {
  try {
    const db = await getDb();
    const all = await db.getAll('skills');
    return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch {
    return [];
  }
}

export async function saveSkill(project: SkillProject): Promise<void> {
  const db = await getDb();
  await db.put('skills', project);
}

export async function deleteSkillRecord(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('skills', id);
}

export async function loadActivityLog(limit = 30): Promise<ActivityEvent[]> {
  try {
    const db = await getDb();
    const all = await db.getAll('activity');
    return all.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, limit);
  } catch {
    return [];
  }
}

export async function appendActivity(event: ActivityEvent): Promise<void> {
  const db = await getDb();
  await db.put('activity', event);
  // Trim very old entries to keep IndexedDB tidy
  const all = await db.getAll('activity');
  if (all.length > 100) {
    const sorted = all.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    const toRemove = sorted.slice(0, all.length - 100);
    const tx = db.transaction('activity', 'readwrite');
    for (const item of toRemove) {
      await tx.store.delete(item.id);
    }
    await tx.done;
  }
}

export async function loadSettings(): Promise<AppSettings> {
  try {
    const db = await getDb();
    const record = await db.get('settings', 'app');
    if (!record) return DEFAULT_SETTINGS;
    return {
      theme: record.theme ?? DEFAULT_SETTINGS.theme,
      defaultLicense: record.defaultLicense ?? DEFAULT_SETTINGS.defaultLicense,
      autoSaveDelayMs: record.autoSaveDelayMs ?? DEFAULT_SETTINGS.autoSaveDelayMs,
      defaultAuthor: record.defaultAuthor ?? DEFAULT_SETTINGS.defaultAuthor,
      showStarBanner: record.showStarBanner ?? DEFAULT_SETTINGS.showStarBanner,
      defaultContextWindow: record.defaultContextWindow ?? DEFAULT_SETTINGS.defaultContextWindow,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await getDb();
  await db.put('settings', { id: 'app', ...settings });
}

export async function clearAllWorkspaceData(): Promise<void> {
  const db = await getDb();
  await db.clear('skills');
  await db.clear('activity');
}
