/**
 * Offline Sync Service
 * Manages bi-directional synchronization between IndexedDB and MongoDB Atlas.
 * Handles auto-sync on reconnect, deduplication, conflict detection, and progress callbacks.
 */

import {
  getPendingAttendance,
  updateSessionSyncStatus,
  removeSyncedSession,
  addSyncLog,
  cacheStudents,
  cacheClasses,
  PendingAttendanceSession,
} from './offline-db';

export interface SyncResult {
  totalPending: number;
  synced: number;
  duplicatesSkipped: number;
  failed: number;
  errors: string[];
}

export type SyncListener = (status: {
  isSyncing: boolean;
  pendingCount: number;
  lastSyncResult?: SyncResult;
}) => void;

const listeners: Set<SyncListener> = new Set();
let isSyncing = false;

export function subscribeToSyncStatus(listener: SyncListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notifyListeners(lastResult?: SyncResult) {
  if (typeof window === 'undefined') return;
  getPendingAttendance().then((pending) => {
    listeners.forEach((fn) =>
      fn({
        isSyncing,
        pendingCount: pending.length,
        lastSyncResult: lastResult,
      })
    );
  });
}

/**
 * Synchronize all pending attendance records with MongoDB Atlas
 */
export async function synchronizePendingAttendance(token?: string): Promise<SyncResult> {
  if (isSyncing) {
    return { totalPending: 0, synced: 0, duplicatesSkipped: 0, failed: 0, errors: ['Sync already in progress'] };
  }

  const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
  if (!authToken) {
    return { totalPending: 0, synced: 0, duplicatesSkipped: 0, failed: 0, errors: ['Authentication required for sync'] };
  }

  isSyncing = true;
  notifyListeners();

  const pendingList = await getPendingAttendance();
  const result: SyncResult = {
    totalPending: pendingList.length,
    synced: 0,
    duplicatesSkipped: 0,
    failed: 0,
    errors: [],
  };

  if (pendingList.length === 0) {
    isSyncing = false;
    notifyListeners(result);
    return result;
  }

  try {
    for (const session of pendingList) {
      await updateSessionSyncStatus(session.sessionId, 'syncing');

      try {
        const response = await fetch('/api/attendance/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ session }),
        });

        const data = await response.json();

        if (response.ok && data.success) {
          if (data.isDuplicate) {
            result.duplicatesSkipped++;
          } else {
            result.synced++;
          }
          // Mark as synced and purge from pending queue
          await removeSyncedSession(session.sessionId);
        } else {
          result.failed++;
          const errMsg = data.message || `Failed to sync session ${session.sessionId}`;
          result.errors.push(errMsg);
          await updateSessionSyncStatus(session.sessionId, 'failed', errMsg);
        }
      } catch (err: unknown) {
        result.failed++;
        const errMsg = err instanceof Error ? err.message : 'Network failure during sync';
        result.errors.push(errMsg);
        await updateSessionSyncStatus(session.sessionId, 'failed', errMsg);
      }
    }

    // Record sync log in IndexedDB
    await addSyncLog({
      timestamp: new Date().toISOString(),
      status: result.failed === 0 ? 'success' : result.synced > 0 ? 'partial' : 'failed',
      message: `Synced ${result.synced} sessions (${result.duplicatesSkipped} duplicates resolved, ${result.failed} failed)`,
      syncedCount: result.synced,
    });
  } finally {
    isSyncing = false;
    notifyListeners(result);
  }

  return result;
}

/**
 * Pre-cache student lists and classes into IndexedDB for offline capability
 */
export async function primeOfflineCache(token?: string): Promise<{ studentsCount: number; classesCount: number }> {
  const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
  if (!authToken || !navigator.onLine) return { studentsCount: 0, classesCount: 0 };

  try {
    const [studRes, classRes] = await Promise.all([
      fetch('/api/students', { headers: { Authorization: `Bearer ${authToken}` } }),
      fetch('/api/classes', { headers: { Authorization: `Bearer ${authToken}` } }),
    ]);

    const studData = await studRes.json();
    const classData = await classRes.json();

    let studentsCount = 0;
    let classesCount = 0;

    if (studData.success && Array.isArray(studData.data)) {
      await cacheStudents(studData.data);
      studentsCount = studData.data.length;
    }

    if (classData.success && Array.isArray(classData.data)) {
      await cacheClasses(classData.data);
      classesCount = classData.data.length;
    }

    return { studentsCount, classesCount };
  } catch (e) {
    console.error('Error priming offline cache:', e);
    return { studentsCount: 0, classesCount: 0 };
  }
}
