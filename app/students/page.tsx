/**
 * Students Management Page
 * Search, filter by class/section, CSV import/export, add/edit/delete students.
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Users,
  Search,
  Filter,
  Plus,
  Upload,
  Download,
  Pencil,
  Trash2,
  Eye,
  Phone,
  User as UserIcon,
} from 'lucide-react';
import toast from 'react-hot-toast';
import AppLayout from '@/components/layout/AppLayout';
import StudentFormModal, { StudentFormData } from '@/components/students/StudentForm';
import CsvImportModal from '@/components/students/CsvImportModal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { TableSkeleton } from '@/components/ui/LoadingSkeleton';
import EmptyState from '@/components/ui/EmptyState';
import { getAvatarColor, getInitials, exportToCSV } from '@/lib/utils';
import { getCachedStudents, cacheStudents } from '@/lib/offline-db';

interface StudentItem {
  _id: string;
  studentId: string;
  name: string;
  fatherName: string;
  class: string;
  section: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  contactNumber: string;
  address: string;
  photoUrl?: string;
}

export default function StudentsPage() {
  const router = useRouter();
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [availableClasses, setAvailableClasses] = useState<string[]>([]);

  // Modals
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentFormData | null>(null);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    const token = localStorage.getItem('token');
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (classFilter) params.set('class', classFilter);
    if (sectionFilter) params.set('section', sectionFilter);

    try {
      const res = await fetch(`/api/students?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success) {
        setStudents(json.data);
        // Cache to IndexedDB for offline access
        cacheStudents(json.data).catch(() => {});

        // Extract unique classes
        const classes = Array.from(new Set(json.data.map((s: StudentItem) => s.class))) as string[];
        if (classes.length > 0) setAvailableClasses(classes.sort());
      }
    } catch {
      // Fallback to offline IndexedDB
      const cached = await getCachedStudents(classFilter || undefined);
      if (cached && cached.length > 0) {
        setStudents(cached as unknown as StudentItem[]);
        toast('Loaded students from offline local cache.', { icon: '📡' });
      } else {
        toast.error('Unable to fetch students');
      }
    } finally {
      setLoading(false);
    }
  }, [search, classFilter, sectionFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchStudents, 250);
    return () => clearTimeout(timer);
  }, [fetchStudents]);

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    setIsDeleting(true);
    const token = localStorage.getItem('token');

    try {
      const res = await fetch(`/api/students/${deleteConfirm.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Removed ${deleteConfirm.name} from records.`);
        setDeleteConfirm(null);
        fetchStudents();
      } else {
        toast.error(data.message);
      }
    } catch {
      toast.error('Network error while deleting student');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExportCSV = () => {
    if (students.length === 0) {
      toast.error('No students to export.');
      return;
    }
    const exportData = students.map((s) => ({
      'Roll Number': s.studentId,
      'Full Name': s.name,
      "Father's Name": s.fatherName,
      Class: s.class,
      Section: s.section,
      Age: s.age,
      Gender: s.gender,
      'Contact Number': s.contactNumber,
      Address: s.address,
    }));
    exportToCSV(exportData, `students_roster_${new Date().toISOString().split('T')[0]}.csv`);
    toast.success('Roster exported to CSV!');
  };

  return (
    <AppLayout title="Student Management">
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-800">Enrolled Students</h2>
            <p className="text-xs text-slate-500">
              Manage student demographic data and reference profiles
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={() => setCsvModalOpen(true)}
              className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Upload className="w-3.5 h-3.5" />
              Import CSV
            </button>

            <button
              onClick={handleExportCSV}
              className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              Export
            </button>

            <button
              onClick={() => {
                setEditingStudent(null);
                setFormModalOpen(true);
              }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-md shadow-blue-600/20 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              Add Student
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col md:flex-row items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search by student name, roll number, or father's name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Class Filter */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full md:w-40"
            >
              <option value="">All Classes</option>
              {availableClasses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* Section Filter */}
            <select
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full md:w-32"
            >
              <option value="">All Sections</option>
              <option value="A">Section A</option>
              <option value="B">Section B</option>
              <option value="C">Section C</option>
            </select>
          </div>
        </div>

        {/* Students Table */}
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : students.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No students found"
            description={
              search || classFilter
                ? 'No students match your filter criteria. Try resetting filters.'
                : 'No students enrolled yet. Add your first student or import via CSV.'
            }
            actionLabel="Enroll Student"
            onAction={() => {
              setEditingStudent(null);
              setFormModalOpen(true);
            }}
          />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/75 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Student</th>
                    <th className="py-3.5 px-4">Roll No</th>
                    <th className="py-3.5 px-4">Father / Guardian</th>
                    <th className="py-3.5 px-4">Class & Section</th>
                    <th className="py-3.5 px-4">Age / Gender</th>
                    <th className="py-3.5 px-4">Parent Contact</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {students.map((st) => (
                    <tr
                      key={st._id}
                      className="hover:bg-slate-50/80 transition-colors group"
                    >
                      {/* Name & Avatar */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl ${getAvatarColor(
                              st.name
                            )} text-white font-bold text-xs flex items-center justify-center shadow-sm flex-shrink-0`}
                          >
                            {getInitials(st.name)}
                          </div>
                          <div>
                            <Link
                              href={`/students/${st._id}`}
                              className="font-bold text-slate-800 hover:text-blue-600 transition-colors"
                            >
                              {st.name}
                            </Link>
                            <p className="text-[11px] text-slate-400 truncate max-w-[150px]">
                              {st.address || 'Gram Rampur'}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Roll Number */}
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                          {st.studentId}
                        </span>
                      </td>

                      {/* Father's Name */}
                      <td className="py-3.5 px-4 text-slate-600 font-medium">
                        {st.fatherName}
                      </td>

                      {/* Class & Section */}
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                          {st.class} - {st.section}
                        </span>
                      </td>

                      {/* Age / Gender */}
                      <td className="py-3.5 px-4 text-slate-600 capitalize">
                        {st.age} yrs • {st.gender}
                      </td>

                      {/* Contact */}
                      <td className="py-3.5 px-4">
                        {st.contactNumber ? (
                          <a
                            href={`tel:${st.contactNumber}`}
                            className="inline-flex items-center gap-1.5 text-slate-600 hover:text-blue-600 font-semibold"
                          >
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{st.contactNumber}</span>
                          </a>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* Action Buttons */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/students/${st._id}`}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="View Student Profile & Attendance History"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingStudent(st);
                              setFormModalOpen(true);
                            }}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                            title="Edit Student"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirm({ id: st._id, name: st.name })
                            }
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Remove Student"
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

            {/* Pagination Footer */}
            <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex items-center justify-between">
              <span>Showing {students.length} students</span>
              <span className="font-semibold text-slate-700">All registered pupils</span>
            </div>
          </div>
        )}

        {/* Modals */}
        <StudentFormModal
          isOpen={formModalOpen}
          onClose={() => setFormModalOpen(false)}
          onSuccess={fetchStudents}
          initialData={editingStudent}
          availableClasses={availableClasses.length > 0 ? availableClasses : ['Class 5', 'Class 6', 'Class 7', 'Class 8']}
        />

        <CsvImportModal
          isOpen={csvModalOpen}
          onClose={() => setCsvModalOpen(false)}
          onSuccess={fetchStudents}
        />

        <ConfirmDialog
          isOpen={Boolean(deleteConfirm)}
          onClose={() => setDeleteConfirm(null)}
          onConfirm={handleDelete}
          title="Remove Student from School?"
          message={`Are you sure you want to remove ${deleteConfirm?.name}? Their attendance history will be preserved in archived records.`}
          confirmLabel="Remove Student"
          isDestructive
          isLoading={isDeleting}
        />
      </div>
    </AppLayout>
  );
}
