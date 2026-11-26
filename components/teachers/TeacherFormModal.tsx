/**
 * TeacherFormModal Component
 * Add / Edit teacher with assigned classes and contact info
 */

'use client';

import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import Modal from '@/components/ui/Modal';

export interface TeacherFormData {
  _id?: string;
  teacherId: string;
  name: string;
  email: string;
  phone: string;
  assignedClasses: string[];
  qualification?: string;
  password?: string;
}

interface TeacherFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData?: TeacherFormData | null;
  availableClasses?: string[];
}

const DEFAULT_FORM: TeacherFormData = {
  teacherId: '',
  name: '',
  email: '',
  phone: '',
  assignedClasses: [],
  qualification: 'B.Ed, Primary Education',
  password: 'teacher123',
};

export default function TeacherFormModal({
  isOpen,
  onClose,
  onSuccess,
  initialData,
  availableClasses = ['Class 5-A', 'Class 5-B', 'Class 6-A', 'Class 7-A'],
}: TeacherFormModalProps) {
  const [form, setForm] = useState<TeacherFormData>(DEFAULT_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      setForm(initialData);
    } else {
      setForm(DEFAULT_FORM);
    }
  }, [initialData, isOpen]);

  const toggleClass = (className: string) => {
    const current = form.assignedClasses || [];
    if (current.includes(className)) {
      setForm({ ...form, assignedClasses: current.filter((c) => c !== className) });
    } else {
      setForm({ ...form, assignedClasses: [...current, className] });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.teacherId || !form.name || !form.email || !form.phone) {
      toast.error('All fields marked * are required.');
      return;
    }

    setIsSubmitting(true);
    const token = localStorage.getItem('token');
    const isEdit = Boolean(initialData?._id);
    const url = isEdit ? `/api/teachers/${initialData!._id}` : '/api/teachers';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(isEdit ? 'Teacher updated!' : 'Teacher added successfully!');
        onSuccess();
        onClose();
      } else {
        toast.error(data.message || 'Operation failed');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Teacher' : 'Add New Teacher'}
      description="Assign grades and manage teacher login credentials"
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Teacher ID *</label>
            <input
              type="text"
              required
              disabled={Boolean(initialData)}
              className="input text-xs disabled:bg-slate-100"
              placeholder="e.g. TCH-004"
              value={form.teacherId}
              onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              required
              className="input text-xs"
              placeholder="e.g. Ramesh Chandra"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Email Address *</label>
            <input
              type="email"
              required
              disabled={Boolean(initialData)}
              className="input text-xs disabled:bg-slate-100"
              placeholder="ramesh@school.edu"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number *</label>
            <input
              type="tel"
              required
              className="input text-xs"
              placeholder="9876500005"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Qualification</label>
          <input
            type="text"
            className="input text-xs"
            placeholder="e.g. M.Sc., B.Ed"
            value={form.qualification || ''}
            onChange={(e) => setForm({ ...form, qualification: e.target.value })}
          />
        </div>

        {!initialData && (
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Initial Login Password *
            </label>
            <input
              type="password"
              required
              className="input text-xs"
              placeholder="••••••••"
              value={form.password || ''}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
        )}

        {/* Assigned Classes Multi-Select */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-2">
            Assigned Classes (Select all that apply)
          </label>
          <div className="flex flex-wrap gap-2">
            {availableClasses.map((c) => {
              const isSelected = form.assignedClasses?.includes(c);
              return (
                <button
                  type="button"
                  key={c}
                  onClick={() => toggleClass(c)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                    isSelected
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  {c} {isSelected ? '✓' : '+'}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md shadow-blue-600/20 flex items-center gap-2"
          >
            {isSubmitting && <span className="w-3.5 h-3.5 border-2 border-white/50 border-t-white rounded-full animate-spin" />}
            {initialData ? 'Update Teacher' : 'Add Teacher'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
