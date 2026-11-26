/**
 * ClassFormModal Component
 * Add / Edit class details: name, section, academic year, room number, capacity.
 */

'use client';

import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import Modal from '@/components/ui/Modal';

export interface ClassFormData {
  _id?: string;
  name: string;
  section: string;
  academicYear: string;
  roomNumber: string;
  capacity: number;
}

interface ClassFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData?: ClassFormData | null;
}

const DEFAULT_FORM: ClassFormData = {
  name: 'Class 5',
  section: 'A',
  academicYear: '2026-2027',
  roomNumber: 'Room 101',
  capacity: 40,
};

export default function ClassFormModal({
  isOpen,
  onClose,
  onSuccess,
  initialData,
}: ClassFormModalProps) {
  const [form, setForm] = useState<ClassFormData>(DEFAULT_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      setForm(initialData);
    } else {
      setForm(DEFAULT_FORM);
    }
  }, [initialData, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.section) {
      toast.error('Class name and Section are required.');
      return;
    }

    setIsSubmitting(true);
    const token = localStorage.getItem('token');
    const isEdit = Boolean(initialData?._id);
    const url = isEdit ? `/api/classes/${initialData!._id}` : '/api/classes';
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
        toast.success(isEdit ? 'Class updated!' : 'Class created successfully!');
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
      title={initialData ? 'Edit Class' : 'Create New Class'}
      description="Configure academic class grade and classroom capacity"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Class Name *</label>
            <input
              type="text"
              required
              className="input text-xs"
              placeholder="e.g. Class 8"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Section *</label>
            <input
              type="text"
              required
              className="input text-xs uppercase"
              placeholder="e.g. A"
              value={form.section}
              onChange={(e) => setForm({ ...form, section: e.target.value.toUpperCase() })}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Room Number</label>
            <input
              type="text"
              className="input text-xs"
              placeholder="e.g. Room 203"
              value={form.roomNumber}
              onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Student Capacity</label>
            <input
              type="number"
              min={10}
              max={100}
              className="input text-xs"
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: parseInt(e.target.value, 10) || 40 })}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Academic Year</label>
          <input
            type="text"
            className="input text-xs"
            value={form.academicYear}
            onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
          />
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
            {initialData ? 'Update Class' : 'Create Class'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
