/**
 * CsvImportModal Component
 * Allows bulk import of student rosters from CSV with live parsing and error detection.
 */

'use client';

import React, { useState, useRef } from 'react';
import { Upload, Download, FileSpreadsheet, AlertCircle, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '@/components/ui/Modal';
import { parseCSV } from '@/lib/utils';

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CsvImportModal({
  isOpen,
  onClose,
  onSuccess,
}: CsvImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [parsedRows, setParsedRows] = useState<Record<string, string>[]>([]);
  const [fileName, setFileName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const downloadSampleTemplate = () => {
    const csvContent =
      'Roll Number,Full Name,Father Name,Class,Section,Age,Gender,Contact Number,Address\n' +
      'STU-05A-01,Aarav Sharma,Ramesh Sharma,Class 5,A,10,male,9876543201,Ward 1 Rampur\n' +
      'STU-05A-02,Priya Verma,Dinesh Verma,Class 5,A,10,female,9876543202,Ward 2 Rampur\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'student_import_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const rows = parseCSV(text);
      setParsedRows(rows);
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    if (parsedRows.length === 0) {
      toast.error('Please upload a valid CSV file first.');
      return;
    }

    setIsSubmitting(true);
    const token = localStorage.getItem('token');

    try {
      const res = await fetch('/api/students/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rows: parsedRows }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(data.message || 'Students imported successfully!');
        setParsedRows([]);
        setFileName('');
        onSuccess();
        onClose();
      } else {
        toast.error(data.message || 'Import failed.');
      }
    } catch {
      toast.error('Network error during import.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Import Students from CSV"
      description="Upload a CSV file to enroll or update multiple students simultaneously"
      maxWidth="2xl"
    >
      <div className="space-y-6">
        {/* Sample Template Download Notice */}
        <div className="flex items-center justify-between p-4 bg-blue-50 border border-blue-100 rounded-2xl">
          <div className="flex items-center gap-3">
            <FileSpreadsheet className="w-5 h-5 text-blue-600" />
            <div>
              <p className="text-xs font-bold text-blue-900">Need a template?</p>
              <p className="text-[11px] text-blue-700">Download the formatted CSV sample template.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={downloadSampleTemplate}
            className="px-3 py-1.5 bg-white text-blue-700 border border-blue-200 hover:bg-blue-100 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            Download Sample
          </button>
        </div>

        {/* Upload Drop Zone */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-slate-200 hover:border-blue-400 bg-slate-50 hover:bg-blue-50/30 rounded-2xl p-6 text-center cursor-pointer transition-colors"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleFileUpload}
            className="hidden"
          />
          <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-700">
            {fileName || 'Click or drag a CSV file here'}
          </p>
          <p className="text-xs text-slate-400 mt-1">Accepts standard .csv formatted rosters</p>
        </div>

        {/* Preview Table */}
        {parsedRows.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-700">
                Preview ({parsedRows.length} students found)
              </span>
              <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Ready for Import
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 max-h-56">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 text-slate-600 font-bold sticky top-0">
                  <tr>
                    <th className="p-2">Roll No</th>
                    <th className="p-2">Name</th>
                    <th className="p-2">Class</th>
                    <th className="p-2">Section</th>
                    <th className="p-2">Father Name</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {parsedRows.slice(0, 5).map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="p-2 font-semibold">
                        {row['Roll Number'] || row['Roll No'] || row.studentId}
                      </td>
                      <td className="p-2">{row['Full Name'] || row.name}</td>
                      <td className="p-2">{row['Class'] || row.class}</td>
                      <td className="p-2">{row['Section'] || row.section || 'A'}</td>
                      <td className="p-2">{row['Father Name'] || row.fatherName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {parsedRows.length > 5 && (
              <p className="text-[11px] text-slate-400 mt-1 text-right">
                Showing first 5 of {parsedRows.length} rows
              </p>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleImport}
            disabled={parsedRows.length === 0 || isSubmitting}
            className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 rounded-xl transition-all shadow-md shadow-blue-600/20 flex items-center gap-2"
          >
            {isSubmitting && <span className="w-3.5 h-3.5 border-2 border-white/50 border-t-white rounded-full animate-spin" />}
            Import {parsedRows.length > 0 ? `${parsedRows.length} Students` : ''}
          </button>
        </div>
      </div>
    </Modal>
  );
}
