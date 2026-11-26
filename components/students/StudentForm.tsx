/**
 * StudentFormModal Component
 * Add / Edit student with full details: Roll number, Name, Father's Name,
 * Class, Section, Age, Gender, Contact Number, Address.
 */

'use client';

import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import Modal from '@/components/ui/Modal';

export interface StudentFormData {
  _id?: string;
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

interface StudentFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData?: StudentFormData | null;
  availableClasses?: string[];
}

const DEFAULT_FORM: StudentFormData = {
  studentId: '',
  name: '',
  fatherName: '',
  class: 'Class 5',
  section: 'A',
  age: 10,
  gender: 'male',
  contactNumber: '',
  address: '',
};

export default function StudentFormModal({
  isOpen,
  onClose,
  onSuccess,
  initialData,
  availableClasses = ['Class 5', 'Class 6', 'Class 7', 'Class 8'],
}: StudentFormModalProps) {
  const [form, setForm] = useState<StudentFormData>(DEFAULT_FORM);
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
    if (!form.studentId || !form.name || !form.class) {
      toast.error('Student ID, Full Name, and Class are required.');
      return;
    }

    setIsSubmitting(true);
    const token = localStorage.getItem('token');
    const isEdit = Boolean(initialData?._id);
    const url = isEdit ? `/api/students/${initialData!._id}` : '/api/students';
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
        toast.success(isEdit ? 'Student updated successfully!' : 'Student enrolled successfully!');
        onSuccess();
        onClose();
      } else {
        toast.error(data.message || 'Operation failed');
      }
    } catch {
      toast.error('Network error. Check connection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Student Details' : 'Enroll New Student'}
      description="Enter official student registration details for attendance tracking"
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Roll Number / ID */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Roll Number / Student ID *
            </label>
            <input
              type="text"
              required
              className="input text-xs"
              placeholder="e.g. STU-05A-01"
              value={form.studentId}
              onChange={(e) => setForm({ ...form, studentId: e.target.value })}
            />
          </div>

          {/* Full Name */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              className="input text-xs"
              placeholder="e.g. Aarav Sharma"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          {/* Father's Name */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Father / Guardian Name *
            </label>
            <input
              type="text"
              required
              className="input text-xs"
              placeholder="e.g. Ramesh Sharma"
              value={form.fatherName}
              onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
            />
          </div>

          {/* Contact Number */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Parent Contact Number *
            </label>
            <input
              type="tel"
              required
              className="input text-xs"
              placeholder="e.g. 9876543201"
              value={form.contactNumber}
              onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
            />
          </div>

          {/* Class */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Class *
            </label>
            <select
              className="input text-xs"
              value={form.class}
              onChange={(e) => setForm({ ...form, class: e.target.value })}
            >
              {availableClasses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Section */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Section *
            </label>
            <select
              className="input text-xs"
              value={form.section}
              onChange={(e) => setForm({ ...form, section: e.target.value })}
            >
              <option value="A">Section A</option>
              <option value="B">Section B</option>
              <option value="C">Section C</option>
            </select>
          </div>

          {/* Age */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Age (Years)
            </label>
            <input
              type="number"
              min={4}
              max={20}
              className="input text-xs"
              value={form.age}
              onChange={(e) => setForm({ ...form, age: parseInt(e.target.value, 10) || 10 })}
            />
          </div>

          {/* Gender */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Gender
            </label>
            <select
              className="input text-xs"
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value as 'male' | 'female' | 'other' })}
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>

        {/* Address */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Village / Residential Address
          </label>
          <input
            type="text"
            className="input text-xs"
            placeholder="e.g. Ward 2, Gram Rampur"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </div>

        {/* Buttons */}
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
            {initialData ? 'Update Student' : 'Enroll Student'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
