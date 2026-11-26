/**
 * Teachers Management Page (Admin Only)
 */

'use client';

import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Plus,
  Pencil,
  Trash2,
  Phone,
  Mail,
  Shield,
  BookOpen,
} from 'lucide-react';
import toast from 'react-hot-toast';
import AppLayout from '@/components/layout/AppLayout';
import TeacherFormModal, { TeacherFormData } from '@/components/teachers/TeacherFormModal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { TableSkeleton } from '@/components/ui/LoadingSkeleton';
import EmptyState from '@/components/ui/EmptyState';
import { getAvatarColor, getInitials } from '@/lib/utils';

interface TeacherItem {
  _id: string;
  teacherId: string;
  name: string;
  email: string;
  phone: string;
  assignedClasses: string[];
  qualification?: string;
  joinDate?: string;
}

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<TeacherFormData | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchTeachers = async () => {
    setLoading(true);
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('/api/teachers', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setTeachers(data.data);
      } else {
        toast.error(data.message || 'Failed to fetch teachers');
      }
    } catch {
      toast.error('Network error fetching teachers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeachers();
  }, []);

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    setIsDeleting(true);
    const token = localStorage.getItem('token');

    try {
      const res = await fetch(`/api/teachers/${deleteConfirm.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Teacher ${deleteConfirm.name} removed.`);
        setDeleteConfirm(null);
        fetchTeachers();
      } else {
        toast.error(data.message);
      }
    } catch {
      toast.error('Network error removing teacher');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AppLayout title="Teacher Management">
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-800">Faculty Members</h2>
            <p className="text-xs text-slate-500">
              Manage classroom teachers, credentials, and grade assignments
            </p>
          </div>

          <button
            onClick={() => {
              setEditingTeacher(null);
              setFormModalOpen(true);
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-md shadow-blue-600/20 active:scale-95 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Add Teacher
          </button>
        </div>

        {loading ? (
          <TableSkeleton rows={4} cols={5} />
        ) : teachers.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="No Teachers Found"
            description="No teacher profiles exist in the system yet. Add your school teachers."
            actionLabel="Add Teacher"
            onAction={() => {
              setEditingTeacher(null);
              setFormModalOpen(true);
            }}
          />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/75 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Faculty Member</th>
                    <th className="py-3.5 px-4">Teacher ID</th>
                    <th className="py-3.5 px-4">Contact Info</th>
                    <th className="py-3.5 px-4">Assigned Classes</th>
                    <th className="py-3.5 px-4">Qualification</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {teachers.map((t) => (
                    <tr key={t._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl ${getAvatarColor(
                              t.name
                            )} text-white font-bold text-xs flex items-center justify-center shadow-sm flex-shrink-0`}
                          >
                            {getInitials(t.name)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-800">{t.name}</p>
                            <p className="text-[11px] text-slate-400">{t.email}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                          {t.teacherId}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <a
                            href={`tel:${t.phone}`}
                            className="flex items-center gap-1.5 text-slate-600 hover:text-blue-600 font-medium"
                          >
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{t.phone}</span>
                          </a>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1">
                          {t.assignedClasses && t.assignedClasses.length > 0 ? (
                            t.assignedClasses.map((cls) => (
                              <span
                                key={cls}
                                className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200"
                              >
                                {cls}
                              </span>
                            ))
                          ) : (
                            <span className="text-slate-400 italic">All School Classes</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-slate-600">
                        {t.qualification || 'B.Ed'}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTeacher(t);
                              setFormModalOpen(true);
                            }}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Edit Teacher"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirm({ id: t._id, name: t.name })
                            }
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Remove Teacher"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <TeacherFormModal
          isOpen={formModalOpen}
          onClose={() => setFormModalOpen(false)}
          onSuccess={fetchTeachers}
          initialData={editingTeacher}
        />

        <ConfirmDialog
          isOpen={Boolean(deleteConfirm)}
          onClose={() => setDeleteConfirm(null)}
          onConfirm={handleDelete}
          title="Remove Teacher?"
          message={`Are you sure you want to remove ${deleteConfirm?.name}? They will no longer be able to log in.`}
          confirmLabel="Remove"
          isDestructive
          isLoading={isDeleting}
        />
      </div>
    </AppLayout>
  );
}
