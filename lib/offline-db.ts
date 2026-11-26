/**
 * Offline Database Utility using IndexedDB (via idb)
 * Provides persistent local storage for students, classes, and pending attendance queue.
 */

import { openDB, DBSchema, IDBPDatabase } from 'idb';

export interface OfflineStudent {
  _id: string;
  studentId: string;
  name: string;
  fatherName?: string;
  class: string;
  section: string;
  age?: number;
  gender: string;
  contactNumber?: string;
  photoUrl?: string;
}

export interface OfflineClass {
  _id: string;
  name: string;
  section: string;
  academicYear: string;
  roomNumber?: string;
  studentCount?: number;
}

export interface OfflineAttendanceRecordItem {
  studentId: string; // Mongo ID or roll number
  rollNo?: string;
  name?: string;
  status: 'present' | 'absent' | 'late';
  aiMatched?: boolean;
  confidence?: number;
  manualOverride?: boolean;
  note?: string;
}

export interface PendingAttendanceSession {
  sessionId: string; // UUID
  date: string; // YYYY-MM-DD
  class: string;
  section: string;
  sessionType: 'morning' | 'afternoon';
  markedBy: string; // user id
  markedByName: string;
  records: OfflineAttendanceRecordItem[];
  classroomPhotoUrl?: string;
  aiAssisted: boolean;
  syncStatus: 'pending' | 'syncing' | 'failed' | 'synced';
  createdAt: string; // ISO string
  syncError?: string;
}

export interface OfflineSyncLog {
  id?: number;
  timestamp: string;
  status: 'success' | 'partial' | 'failed';
  message: string;
  syncedCount: number;
}

interface SchoolAttendanceDB extends DBSchema {
  students: {
    key: string;
    value: OfflineStudent;
    indexes: { 'by-class': string };
  };
  classes: {
    key: string;
    value: OfflineClass;
  };
  attendance_queue: {
    key: string;
    value: PendingAttendanceSession;
    indexes: { 'by-status': string; 'by-date': string };
  };
  sync_logs: {
    key: number;
    value: OfflineSyncLog;
    autoIncrement: true;
  };
}

const DB_NAME = 'rural-school-attendance-db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<SchoolAttendanceDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<SchoolAttendanceDB>> | null {
  if (typeof window === 'undefined') return null;

  if (!dbPromise) {
    dbPromise = openDB<SchoolAttendanceDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        // Students store
        if (!db.objectStoreNames.contains('students')) {
          const studentStore = db.createObjectStore('students', { keyPath: '_id' });
          studentStore.createIndex('by-class', 'class');
        }

        // Classes store
        if (!db.objectStoreNames.contains('classes')) {
          db.createObjectStore('classes', { keyPath: '_id' });
        }

        // Attendance queue store
        if (!db.objectStoreNames.contains('attendance_queue')) {
          const queueStore = db.createObjectStore('attendance_queue', { keyPath: 'sessionId' });
          queueStore.createIndex('by-status', 'syncStatus');
          queueStore.createIndex('by-date', 'date');
        }

        // Sync logs store
        if (!db.objectStoreNames.contains('sync_logs')) {
          db.createObjectStore('sync_logs', { keyPath: 'id', autoIncrement: true });
        }
      },
    });
  }

  return dbPromise;
}

// Student cache methods
export async function cacheStudents(students: OfflineStudent[]): Promise<void> {
  const db = await getDB();
  if (!db) return;
  const tx = db.transaction('students', 'readwrite');
  for (const s of students) {
    await tx.store.put(s);
  }
  await tx.done;
}

export async function getCachedStudents(className?: string): Promise<OfflineStudent[]> {
  const db = await getDB();
  if (!db) return [];
  if (className) {
    return db.getAllFromIndex('students', 'by-class', className);
  }
  return db.getAll('students');
}

// Classes cache methods
export async function cacheClasses(classes: OfflineClass[]): Promise<void> {
  const db = await getDB();
  if (!db) return;
  const tx = db.transaction('classes', 'readwrite');
  for (const c of classes) {
    await tx.store.put(c);
  }
  await tx.done;
}

export async function getCachedClasses(): Promise<OfflineClass[]> {
  const db = await getDB();
  if (!db) return [];
  return db.getAll('classes');
}

// Pending attendance queue methods
export async function queuePendingAttendance(session: PendingAttendanceSession): Promise<void> {
  const db = await getDB();
  if (!db) return;
  await db.put('attendance_queue', session);
}

export async function getPendingAttendance(): Promise<PendingAttendanceSession[]> {
  const db = await getDB();
  if (!db) return [];
  const all = await db.getAll('attendance_queue');
  return all.filter((s) => s.syncStatus === 'pending' || s.syncStatus === 'failed');
}

export async function getAllQueuedSessions(): Promise<PendingAttendanceSession[]> {
  const db = await getDB();
  if (!db) return [];
  return db.getAll('attendance_queue');
}

export async function updateSessionSyncStatus(
  sessionId: string,
  status: PendingAttendanceSession['syncStatus'],
  error?: string
): Promise<void> {
  const db = await getDB();
  if (!db) return;
  const session = await db.get('attendance_queue', sessionId);
  if (session) {
    session.syncStatus = status;
    if (error) session.syncError = error;
    await db.put('attendance_queue', session);
  }
}

export async function removeSyncedSession(sessionId: string): Promise<void> {
  const db = await getDB();
  if (!db) return;
  await db.delete('attendance_queue', sessionId);
}

export async function getPendingCount(): Promise<number> {
  const list = await getPendingAttendance();
  return list.length;
}

// Sync log methods
export async function addSyncLog(log: Omit<OfflineSyncLog, 'id'>): Promise<void> {
  const db = await getDB();
  if (!db) return;
  await db.add('sync_logs', log);
}

export async function getRecentSyncLogs(limit = 10): Promise<OfflineSyncLog[]> {
  const db = await getDB();
  if (!db) return [];
  const logs = await db.getAll('sync_logs');
  return logs.reverse().slice(0, limit);
}
