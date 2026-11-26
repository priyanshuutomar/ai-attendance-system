/**
 * Top Navigation Header Component
 * Displays page title, live online/offline indicator, pending offline sync count, and user dropdown.
 */

'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Wifi,
  WifiOff,
  RefreshCw,
  LogOut,
  User as UserIcon,
  ChevronDown,
  Menu,
  Shield,
  School,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { synchronizePendingAttendance, subscribeToSyncStatus } from '@/lib/sync-service';
import { getPendingCount } from '@/lib/offline-db';
import { getInitials } from '@/lib/utils';

interface HeaderProps {
  onToggleSidebar: () => void;
  title?: string;
}

interface StoredUser {
  name: string;
  email: string;
  role: 'admin' | 'teacher';
  school: string;
}

export default function Header({ onToggleSidebar, title }: HeaderProps) {
  const router = useRouter();
  const [user, setUser] = useState<StoredUser | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (stored) {
      try {
        setUser(JSON.parse(stored));
      } catch (e) {
        console.error(e);
      }
    }

    setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);

    const handleOnline = () => {
      setIsOnline(true);
      toast.success('Back online! Checking for pending records…');
      handleSync();
    };

    const handleOffline = () => {
      setIsOnline(false);
      toast('Offline mode active. Attendance will be saved locally.', {
        icon: '📡',
      });
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial pending check
    getPendingCount().then(setPendingCount).catch(() => {});

    // Subscribe to sync service updates
    const unsubscribe = subscribeToSyncStatus((status) => {
      setIsSyncing(status.isSyncing);
      setPendingCount(status.pendingCount);
    });

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      unsubscribe();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSync = async () => {
    if (!navigator.onLine) {
      toast.error('Cannot sync while offline. Please connect to internet.');
      return;
    }

    setIsSyncing(true);
    try {
      const res = await synchronizePendingAttendance();
      if (res.synced > 0 || res.duplicatesSkipped > 0) {
        toast.success(`Synced ${res.synced} attendance sessions!`);
      } else if (res.totalPending === 0) {
        toast.success('All records are already up to date!');
      } else if (res.failed > 0) {
        toast.error(`Sync had ${res.failed} errors.`);
      }
    } catch {
      toast.error('Sync failed. Will retry automatically.');
    } finally {
      setIsSyncing(false);
      getPendingCount().then(setPendingCount).catch(() => {});
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    toast.success('Logged out successfully');
    router.push('/login');
  };

  return (
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 lg:px-8 py-3.5 flex items-center justify-between">
      {/* Left: Mobile hamburger & title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 text-slate-500 hover:text-slate-800 rounded-xl hover:bg-slate-100 lg:hidden transition-colors"
          aria-label="Toggle Navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight">
            {title || 'Dashboard'}
          </h1>
          {user?.school && (
            <p className="hidden md:flex items-center gap-1.5 text-xs text-slate-500">
              <School className="w-3.5 h-3.5 text-indigo-500" />
              <span>{user.school}</span>
            </p>
          )}
        </div>
      </div>

      {/* Right: Online Status, Sync Button, User Profile */}
      <div className="flex items-center gap-3">
        {/* Connectivity Status Pill */}
        <div
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
            isOnline
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-amber-50 text-amber-700 border border-amber-200'
          }`}
        >
          {isOnline ? (
            <>
              <Wifi className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">Online</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
              <span>Offline Mode</span>
            </>
          )}
        </div>

        {/* Sync Button & Pending Badge */}
        {pendingCount > 0 && (
          <button
            onClick={handleSync}
            disabled={isSyncing || !isOnline}
            className="flex items-center gap-1.5 px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-full text-xs font-semibold transition-all shadow-sm active:scale-95 disabled:opacity-60"
            title="Click to synchronize offline records with MongoDB Atlas"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-indigo-600 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>
              {isSyncing ? 'Syncing...' : `${pendingCount} Unsynced`}
            </span>
          </button>
        )}

        {/* User Profile Dropdown */}
        <div className="relative">
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-slate-100 transition-colors border border-transparent hover:border-slate-200"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shadow-sm">
              {getInitials(user?.name || 'User')}
            </div>
            <div className="hidden md:block text-left">
              <p className="text-xs font-bold text-slate-800 leading-tight">
                {user?.name || 'Logged In'}
              </p>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-400">
                  {user?.role || 'Teacher'}
                </span>
              </div>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-400 hidden sm:block" />
          </button>

          {/* Dropdown Menu */}
          {userMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setUserMenuOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-40 animate-fadeIn">
                <div className="px-4 py-2.5 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-800">{user?.name}</p>
                  <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                  <span className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[10px] font-bold uppercase">
                    <Shield className="w-3 h-3" />
                    {user?.role}
                  </span>
                </div>

                <div className="py-1">
                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      router.push('/profile');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors text-left"
                  >
                    <UserIcon className="w-4 h-4 text-slate-400" />
                    My Profile
                  </button>
                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      router.push('/settings');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors text-left"
                  >
                    <RefreshCw className="w-4 h-4 text-slate-400" />
                    Offline Sync Queue
                  </button>
                </div>

                <div className="border-t border-slate-100 pt-1">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors text-left"
                  >
                    <LogOut className="w-4 h-4 text-red-500" />
                    Sign Out
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
