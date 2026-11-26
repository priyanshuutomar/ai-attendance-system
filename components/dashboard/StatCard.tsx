/**
 * Dashboard StatCard Component
 */

'use client';

import React from 'react';
import { ArrowUp, ArrowDown } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle: string;
  icon: React.ElementType;
  colorScheme: 'blue' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'purple';
  change?: number;
}

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  colorScheme,
  change,
}: StatCardProps) {
  const schemes = {
    blue: {
      bg: 'bg-blue-500',
      shadow: 'shadow-blue-500/20',
      lightBg: 'bg-blue-50',
      text: 'text-blue-600',
    },
    indigo: {
      bg: 'bg-indigo-600',
      shadow: 'shadow-indigo-600/20',
      lightBg: 'bg-indigo-50',
      text: 'text-indigo-600',
    },
    emerald: {
      bg: 'bg-emerald-600',
      shadow: 'shadow-emerald-600/20',
      lightBg: 'bg-emerald-50',
      text: 'text-emerald-600',
    },
    amber: {
      bg: 'bg-amber-500',
      shadow: 'shadow-amber-500/20',
      lightBg: 'bg-amber-50',
      text: 'text-amber-600',
    },
    rose: {
      bg: 'bg-rose-500',
      shadow: 'shadow-rose-500/20',
      lightBg: 'bg-rose-50',
      text: 'text-rose-600',
    },
    purple: {
      bg: 'bg-purple-600',
      shadow: 'shadow-purple-600/20',
      lightBg: 'bg-purple-50',
      text: 'text-purple-600',
    },
  }[colorScheme];

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div
          className={`w-12 h-12 rounded-2xl ${schemes.bg} text-white flex items-center justify-center shadow-md ${schemes.shadow}`}
        >
          <Icon className="w-6 h-6" />
        </div>
        {change !== undefined && (
          <span
            className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full ${
              change >= 0
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}
          >
            {change >= 0 ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
            {Math.abs(change)}%
          </span>
        )}
      </div>

      <p className="text-3xl font-extrabold text-slate-800 tracking-tight">{value}</p>
      <p className="text-sm font-bold text-slate-700 mt-1">{title}</p>
      <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
    </div>
  );
}
