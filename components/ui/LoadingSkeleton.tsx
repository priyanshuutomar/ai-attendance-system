/**
 * Loading Skeleton Components
 */

import React from 'react';

export function CardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 animate-pulse">
      <div className="flex items-center justify-between mb-4">
        <div className="w-12 h-12 bg-slate-200 rounded-2xl" />
        <div className="w-14 h-6 bg-slate-100 rounded-full" />
      </div>
      <div className="w-20 h-8 bg-slate-200 rounded mb-2" />
      <div className="w-32 h-4 bg-slate-100 rounded mb-1" />
      <div className="w-24 h-3 bg-slate-100 rounded" />
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 animate-pulse">
      <div className="flex justify-between items-center mb-6">
        <div className="w-48 h-6 bg-slate-200 rounded" />
        <div className="w-32 h-9 bg-slate-100 rounded-xl" />
      </div>
      <div className="space-y-4">
        <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {Array.from({ length: cols }).map((_, i) => (
            <div key={i} className="h-4 bg-slate-200 rounded" />
          ))}
        </div>
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="grid gap-4 pt-3 border-t border-slate-50" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
            {Array.from({ length: cols }).map((_, c) => (
              <div key={c} className="h-5 bg-slate-100 rounded" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
