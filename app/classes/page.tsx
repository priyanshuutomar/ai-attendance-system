/**
 * Classes Management Page
 */

'use client';

import React, { useState, useEffect } from 'react';
import { BookOpen, Plus, Pencil, Trash2, Users, School } from 'lucide-react';
import toast from 'react-hot-toast';
import AppLayout from '@/components/layout/AppLayout';
import ClassFormModal, { ClassFormData } from '@/components/classes/ClassFormModal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { TableSkeleton } from '@/components/ui/LoadingSkeleton';
import EmptyState from '@/components/ui/EmptyState';

interface ClassItem {
  _id: string;
  name: string;
  section: string;
  academicYear: string;
  roomNumber: string;
  capacity: number;
  studentCount?: number;
  classTeacher?: { name: string; email: string };
}

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassFormData | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchClasses = async () => {
    setLoading(true);
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('/api/classes', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setClasses(data.data);
      }
    } catch {
      toast.error('Network error fetching classes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClasses();
  }, []);

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    setIsDeleting(true);
    const token = localStorage.getItem('token');

    try {
      const res = await fetch(`/api/classes/${deleteConfirm.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Class ${deleteConfirm.name} removed.`);
        setDeleteConfirm(null);
        fetchClasses();
      } else {
        toast.error(data.message);
      }
    } catch {
      toast.error('Network error removing class');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AppLayout title="Classes & Sections">
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-800">School Classes</h2>
            <p className="text-xs text-slate-500">
              Manage academic grade levels, rooms, and sections
            </p>
          </div>

          <button
            onClick={() => {
              setEditingClass(null);
              setFormModalOpen(true);
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-md shadow-blue-600/20 active:scale-95 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Create Class
          </button>
        </div>

        {loading ? (
          <TableSkeleton rows={4} cols={5} />
        ) : classes.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No Classes Configured"
            description="Configure your first class section to enroll students and take attendance."
            actionLabel="Create Class"
            onAction={() => {
              setEditingClass(null);
              setFormModalOpen(true);
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {classes.map((cls) => (
              <div
                key={cls._id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 font-bold text-sm flex items-center justify-center border border-blue-100">
                      {cls.section}
                    </span>
                    <span className="text-[11px] font-bold text-slate-400 bg-slate-100 px-2.5 py-0.5 rounded-full">
                      {cls.academicYear}
                    </span>
                  </div>

                  <h3 className="text-base font-extrabold text-slate-800">
                    {cls.name} - Section {cls.section}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">{cls.roomNumber || 'Room 1'}</p>

                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs text-slate-600 font-semibold">
                      <Users className="w-4 h-4 text-blue-500" />
                      <span>{cls.studentCount ?? 0} Enrolled</span>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      Cap: {cls.capacity || 40}
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingClass(cls);
                      setFormModalOpen(true);
                    }}
                    className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Edit Class"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteConfirm({ id: cls._id, name: `${cls.name}-${cls.section}` })
                    }
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="Delete Class"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <ClassFormModal
          isOpen={formModalOpen}
          onClose={() => setFormModalOpen(false)}
          onSuccess={fetchClasses}
          initialData={editingClass}
        />

        <ConfirmDialog
          isOpen={Boolean(deleteConfirm)}
          onClose={() => setDeleteConfirm(null)}
          onConfirm={handleDelete}
          title="Delete Class Section?"
          message={`Are you sure you want to delete ${deleteConfirm?.name}?`}
          confirmLabel="Delete"
          isDestructive
          isLoading={isDeleting}
        />
      </div>
    </AppLayout>
  );
}
