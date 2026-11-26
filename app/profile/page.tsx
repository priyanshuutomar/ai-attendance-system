/**
 * User Profile Page (/profile)
 */

'use client';

import React, { useState, useEffect } from 'react';
import { User, Shield, School, Mail, Phone, Calendar, BookOpen } from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import { getAvatarColor, getInitials } from '@/lib/utils';

export default function ProfilePage() {
  const [user, setUser] = useState<{
    name: string;
    email: string;
    role: string;
    school: string;
    phone?: string;
    assignedClasses?: string[];
  } | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (stored) {
      setUser(JSON.parse(stored));
    }
  }, []);

  return (
    <AppLayout title="Faculty Profile">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-4 pb-6 border-b border-slate-100">
            <div
              className={`w-16 h-16 rounded-3xl ${getAvatarColor(
                user?.name || 'Staff'
              )} text-white font-extrabold text-xl flex items-center justify-center shadow-md`}
            >
              {getInitials(user?.name || 'Staff')}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-extrabold text-slate-800">{user?.name}</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 uppercase">
                  {user?.role}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">{user?.school}</p>
            </div>
          </div>

          <div className="space-y-4 pt-6">
            <div className="flex items-center gap-3 p-3.5 bg-slate-50 rounded-2xl">
              <Mail className="w-4 h-4 text-slate-400" />
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase">Email Address</p>
                <p className="text-xs font-bold text-slate-800">{user?.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3.5 bg-slate-50 rounded-2xl">
              <School className="w-4 h-4 text-slate-400" />
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase">Institution</p>
                <p className="text-xs font-bold text-slate-800">{user?.school}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3.5 bg-slate-50 rounded-2xl">
              <BookOpen className="w-4 h-4 text-slate-400" />
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase">Assigned Classes</p>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {user?.assignedClasses && user.assignedClasses.length > 0 ? (
                    user.assignedClasses.map((cls) => (
                      <span
                        key={cls}
                        className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-100 text-blue-700"
                      >
                        {cls}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-600 font-medium">All School Grades</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
