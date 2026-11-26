/**
 * System Settings & Offline Sync Queue Page (/settings)
 */

'use client';

import React, { useState, useEffect } from 'react';
import {
  Settings,
  Database,
  Wifi,
  WifiOff,
  RefreshCw,
  HardDrive,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import AppLayout from '@/components/layout/AppLayout';
import {
  getAllQueuedSessions,
  removeSyncedSession,
  getRecentSyncLogs,
  PendingAttendanceSession,
  OfflineSyncLog,
} from '@/lib/offline-db';
import { synchronizePendingAttendance } from '@/lib/sync-service';
import { formatDate } from '@/lib/utils';

export default function SettingsPage() {
  const [user, setUser] = useState<{ name: string; email: string; role: string; school: string } | null>(null);
  const [offlineQueue, setOfflineQueue] = useState<PendingAttendanceSession[]>([]);
  const [syncLogs, setSyncLogs] = useState<OfflineSyncLog[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  const refreshQueueAndLogs = async () => {
    try {
      const queue = await getAllQueuedSessions();
      setOfflineQueue(queue);
      const logs = await getRecentSyncLogs();
      setSyncLogs(logs);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (stored) setUser(JSON.parse(stored));
    setIsOnline(navigator.onLine);

    refreshQueueAndLogs();
  }, []);

  const handleManualSync = async () => {
    if (!navigator.onLine) {
      toast.error('Cannot sync while offline. Please connect to the internet.');
      return;
    }

    setIsSyncing(true);
    try {
      const res = await synchronizePendingAttendance();
      if (res.synced > 0 || res.duplicatesSkipped > 0) {
        toast.success(`Synced ${res.synced} sessions!`);
      } else if (res.totalPending === 0) {
        toast.success('Queue is empty. Everything is synchronized!');
      } else if (res.failed > 0) {
        toast.error(`Sync had ${res.failed} errors`);
      }
      refreshQueueAndLogs();
    } catch {
      toast.error('Sync failed');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSeedDatabase = async () => {
    setIsSeeding(true);
    try {
      const res = await fetch('/api/seed', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        toast.success('MongoDB seeded with sample school, classes, and 14 days of attendance!');
      } else {
        toast.error(data.message || 'Seeding failed');
      }
    } catch {
      toast.error('Network error during seeding. Is MongoDB running?');
    } finally {
      setIsSeeding(false);
    }
  };

  const handlePurgeQueueItem = async (sessionId: string) => {
    await removeSyncedSession(sessionId);
    toast.success('Session purged from offline queue');
    refreshQueueAndLogs();
  };

  return (
    <AppLayout title="System Settings & Offline Storage">
      <div className="space-y-6 max-w-4xl mx-auto">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800">System Utilities</h2>
          <p className="text-xs text-slate-500">
            Offline IndexedDB queue manager, database seed, and PWA synchronization
          </p>
        </div>

        {/* Offline Queue Inspector */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                <HardDrive className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800">
                  IndexedDB Offline Attendance Queue
                </h3>
                <p className="text-xs text-slate-500">
                  {offlineQueue.length} attendance sessions stored locally on this device
                </p>
              </div>
            </div>

            <button
              onClick={handleManualSync}
              disabled={isSyncing || offlineQueue.length === 0}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-sm self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Synchronizing...' : 'Sync Queue to Atlas'}</span>
            </button>
          </div>

          <div className="pt-4">
            {offlineQueue.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <span>All local records are synchronized with MongoDB Atlas cloud.</span>
              </div>
            ) : (
              <div className="space-y-3">
                {offlineQueue.map((item) => (
                  <div
                    key={item.sessionId}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-800">
                          {item.class} - {item.section} ({formatDate(item.date)})
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            item.syncStatus === 'failed'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {item.syncStatus}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {item.records?.length || 0} student records • ID: {item.sessionId.slice(0, 16)}...
                      </p>
                      {item.syncError && (
                        <p className="text-[10px] text-rose-600 mt-0.5 font-medium">
                          Error: {item.syncError}
                        </p>
                      )}
                    </div>

                    <button
                      onClick={() => handlePurgeQueueItem(item.sessionId)}
                      className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-white transition-colors"
                      title="Discard from queue"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Database Seed & Setup */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">
                Database Initialization & Demo Seed
              </h3>
              <p className="text-xs text-slate-500">
                Populate MongoDB Atlas with demo classes, enrolled students, and 14 days of history
              </p>
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 mb-4">
            <h4 className="text-xs font-bold text-slate-700 mb-1">Default School Data Included:</h4>
            <p className="text-xs text-slate-500">
              • School: Rajkiya Madhyamik Vidyalaya, Rampur
              <br />• 4 Class Sections (Class 5A, 5B, 6A, 7A)
              <br />• 24 Enrolled Students with demographic profiles
              <br />• Faculty Credentials (Admin: admin@school.edu / Teacher: teacher@school.edu)
              <br />• Past 14 days of realistic attendance history with varying percentages
            </p>
          </div>

          <button
            onClick={handleSeedDatabase}
            disabled={isSeeding}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 disabled:bg-slate-300 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-md shadow-emerald-600/20"
          >
            {isSeeding ? (
              <span className="w-3.5 h-3.5 border-2 border-white/50 border-t-white rounded-full animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>Seed Demo School Records</span>
          </button>
        </div>
      </div>
    </AppLayout>
  );
}
