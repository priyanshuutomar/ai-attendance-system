/**
 * Take Attendance Page (/attendance/take)
 * Flagship AI-Assisted Attendance Module:
 * 1. Select Class & Section
 * 2. Capture / Upload classroom photograph
 * 3. AI face detection & confidence scoring
 * 4. Human-in-the-loop review interface with manual overrides
 * 5. Online/Offline persistent submission (MongoDB Atlas or IndexedDB)
 */

'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Camera,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  WifiOff,
  Wifi,
  ShieldCheck,
  RefreshCw,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import AppLayout from '@/components/layout/AppLayout';
import CameraCapture from '@/components/attendance/CameraCapture';
import FaceRecognitionOverlay from '@/components/attendance/FaceRecognitionOverlay';
import StudentReviewList, { StudentRosterItem } from '@/components/attendance/StudentReviewList';
import { DetectedFaceMatch } from '@/lib/recognition-service';
import { queuePendingAttendance, getCachedStudents, getCachedClasses } from '@/lib/offline-db';
import { generateUUID, getTodayString } from '@/lib/utils';

export default function TakeAttendancePage() {
  const router = useRouter();

  const [classes, setClasses] = useState<{ name: string; section: string }[]>([]);
  const [selectedClass, setSelectedClass] = useState('Class 5');
  const [selectedSection, setSelectedSection] = useState('A');
  const [sessionDate, setSessionDate] = useState(getTodayString());
  const [sessionType, setSessionType] = useState<'morning' | 'afternoon'>('morning');

  // Step flow: 1: Capture/Upload, 2: AI Processing, 3: Review & Submit
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [detectedFaces, setDetectedFaces] = useState<DetectedFaceMatch[]>([]);
  const [studentRoster, setStudentRoster] = useState<StudentRosterItem[]>([]);
  const [selectedFaceId, setSelectedFaceId] = useState<string | undefined>();
  const [isTeacherConfirmed, setIsTeacherConfirmed] = useState(false);

  const [isProcessingAI, setIsProcessingAI] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  // Load available classes
  useEffect(() => {
    setIsOffline(!navigator.onLine);
    const token = localStorage.getItem('token');

    fetch('/api/classes', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data.length > 0) {
          setClasses(d.data);
          setSelectedClass(d.data[0].name);
          setSelectedSection(d.data[0].section);
        }
      })
      .catch(async () => {
        // Fallback to offline cached classes
        const cached = await getCachedClasses();
        if (cached && cached.length > 0) {
          setClasses(cached);
          setSelectedClass(cached[0].name);
          setSelectedSection(cached[0].section);
        }
      });
  }, []);

  // When class changes, preload roster
  useEffect(() => {
    loadClassRoster(selectedClass, selectedSection);
  }, [selectedClass, selectedSection]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadClassRoster = async (cls: string, sec: string) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`/api/students?class=${cls}&section=${sec}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const d = await res.json();
      if (d.success) {
        const roster: StudentRosterItem[] = d.data.map((s: { _id: string; studentId: string; name: string }) => ({
          _id: s._id,
          studentId: s.studentId,
          name: s.name,
          status: 'present',
          aiMatched: false,
        }));
        setStudentRoster(roster);
      }
    } catch {
      // Fallback offline
      const cached = await getCachedStudents(cls);
      if (cached && cached.length > 0) {
        const filtered = cached.filter((s) => s.section === sec);
        setStudentRoster(
          filtered.map((s) => ({
            _id: s._id,
            studentId: s.studentId,
            name: s.name,
            status: 'present',
            aiMatched: false,
          }))
        );
      }
    }
  };

  // Step 2: Handle photo capture and run AI recognition
  const handlePhotoCaptured = async (imageBase64: string) => {
    setCapturedPhoto(imageBase64);
    setStep(2);
    setIsProcessingAI(true);

    const token = localStorage.getItem('token');
    const sessionId = generateUUID();

    try {
      const res = await fetch('/api/attendance/recognition', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          image: imageBase64,
          class: selectedClass,
          section: selectedSection,
          date: sessionDate,
          sessionId,
        }),
      });

      const data = await res.json();

      if (data.success && data.faces) {
        setDetectedFaces(data.faces);

        // Map AI matches onto student roster
        const updatedRoster: StudentRosterItem[] = studentRoster.map((st) => {
          const match = data.faces.find(
            (f: DetectedFaceMatch) =>
              f.matchedStudent?.id === st._id || f.matchedStudent?.studentId === st.studentId
          );

          if (match) {
            return {
              ...st,
              status: 'present',
              aiMatched: true,
              confidence: match.confidence,
              manualOverride: false,
            };
          } else {
            // Unmatched students defaulted to absent for teacher review
            return {
              ...st,
              status: 'absent',
              aiMatched: false,
              confidence: 0,
            };
          }
        });

        setStudentRoster(updatedRoster);
        toast.success(`AI identified ${data.matchedCount} students in classroom!`);
      } else {
        toast.error(data.message || 'AI recognition could not match students');
      }
    } catch (e) {
      console.warn('AI API call failed or offline:', e);
      toast('Operating in manual fallback mode. Please verify student attendance.', {
        icon: 'ℹ️',
      });
    } finally {
      setIsProcessingAI(false);
      setStep(3);
    }
  };

  // Toggle status for a student
  const handleStatusChange = (studentId: string, status: 'present' | 'absent' | 'late') => {
    setStudentRoster((prev) =>
      prev.map((s) => (s._id === studentId ? { ...s, status, manualOverride: true } : s))
    );
  };

  // Submit attendance (Online direct to MongoDB, or Offline to IndexedDB)
  const handleSubmitAttendance = async () => {
    if (!isTeacherConfirmed) {
      toast.error('Please check the confirmation box before submitting.');
      return;
    }

    setIsSubmitting(true);
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    const user = userStr ? JSON.parse(userStr) : null;
    const sessionId = generateUUID();

    const payload = {
      sessionId,
      date: sessionDate,
      class: selectedClass,
      section: selectedSection,
      sessionType,
      records: studentRoster.map((s) => ({
        studentId: s._id,
        rollNo: s.studentId,
        name: s.name,
        status: s.status,
        aiMatched: s.aiMatched,
        confidence: s.confidence,
        manualOverride: s.manualOverride,
      })),
      classroomPhotoUrl: capturedPhoto || undefined,
      aiAssisted: detectedFaces.length > 0,
      createdAt: new Date().toISOString(),
    };

    if (navigator.onLine) {
      try {
        const res = await fetch('/api/attendance', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        if (data.success) {
          toast.success('Attendance saved and synchronized to MongoDB Atlas!');
          router.push('/attendance');
          return;
        } else {
          throw new Error(data.message || 'Server error');
        }
      } catch (err: unknown) {
        console.warn('Server sync failed, falling back to local queue:', err);
      }
    }

    // Save locally to IndexedDB queue if offline or server failed
    try {
      await queuePendingAttendance({
        ...payload,
        markedBy: user?.id || 'offline_teacher',
        markedByName: user?.name || 'Class Teacher',
        syncStatus: 'pending',
      });

      toast.success(
        'Offline Mode: Attendance saved locally in IndexedDB! It will automatically sync when connected.',
        { duration: 5000 }
      );
      router.push('/attendance');
    } catch {
      toast.error('Failed to save attendance locally');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppLayout title="Take Classroom Attendance">
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Session Configuration Card */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-slate-800">
                  New Attendance Session
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-100 text-blue-700 flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5" /> AI Assisted
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Select your class, date, and take a photo to automatically identify students
              </p>
            </div>

            {/* Offline Pill */}
            <div
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold self-start md:self-auto ${
                isOffline
                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}
            >
              {isOffline ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
              <span>{isOffline ? 'Offline Mode (Local Save)' : 'Cloud Connected'}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-4">
            {/* Class Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Class</label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                disabled={step === 3}
                className="input text-xs"
              >
                {Array.from(new Set(classes.map((c) => c.name))).map((cName) => (
                  <option key={cName} value={cName}>
                    {cName}
                  </option>
                ))}
              </select>
            </div>

            {/* Section Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Section</label>
              <select
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                disabled={step === 3}
                className="input text-xs"
              >
                <option value="A">Section A</option>
                <option value="B">Section B</option>
                <option value="C">Section C</option>
              </select>
            </div>

            {/* Date Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Date</label>
              <input
                type="date"
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                disabled={step === 3}
                className="input text-xs"
              />
            </div>

            {/* Session Type */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Session</label>
              <select
                value={sessionType}
                onChange={(e) => setSessionType(e.target.value as 'morning' | 'afternoon')}
                disabled={step === 3}
                className="input text-xs"
              >
                <option value="morning">Morning Session</option>
                <option value="afternoon">Afternoon Session</option>
              </select>
            </div>
          </div>
        </div>

        {/* Step 1: Camera Capture Viewfinder */}
        {step === 1 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <CameraCapture onCapture={handlePhotoCaptured} />
            </div>

            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-800">
                  Privacy & AI Guidelines
                </h3>
                <ul className="text-xs text-slate-500 space-y-2.5 mt-3 leading-relaxed">
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 flex-shrink-0" />
                    <span>
                      Photographs are analyzed strictly against the enrolled class roster.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 flex-shrink-0" />
                    <span>
                      Every student identification requires explicit teacher verification.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 flex-shrink-0" />
                    <span>
                      Confidence scores below 70% are automatically flagged for manual review.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="mt-6 pt-6 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="w-full py-2.5 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                >
                  Skip Camera (Take Attendance Manually)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: AI Processing Spinner */}
        {step === 2 && (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center shadow-sm max-w-lg mx-auto">
            <div className="w-16 h-16 rounded-full border-4 border-blue-600 border-t-transparent animate-spin mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-800">
              Analyzing Classroom Photograph...
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Comparing facial landmarks and reference embeddings with {selectedClass} roster
            </p>
          </div>
        )}

        {/* Step 3: Review Interface */}
        {step === 3 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: Photograph with Bounding Boxes (if photo was taken) */}
            <div className="space-y-4">
              {capturedPhoto ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">
                      Classroom Image Analysis
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Retake Photo
                    </button>
                  </div>
                  <FaceRecognitionOverlay
                    imageSrc={capturedPhoto}
                    faces={detectedFaces}
                    selectedFaceId={selectedFaceId}
                    onSelectFace={(face) => setSelectedFaceId(face.faceId)}
                  />
                </div>
              ) : (
                <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-sm">
                  <Users className="w-12 h-12 text-blue-500 mx-auto mb-3" />
                  <h4 className="text-sm font-bold text-slate-800">Manual Roster Mode</h4>
                  <p className="text-xs text-slate-500 mt-1 mb-4">
                    Mark attendance directly on the student list below
                  </p>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 mx-auto"
                  >
                    <Camera className="w-4 h-4" /> Open Camera
                  </button>
                </div>
              )}
            </div>

            {/* Right: Student Review List */}
            <div>
              <StudentReviewList
                students={studentRoster}
                onStatusChange={handleStatusChange}
                confirmed={isTeacherConfirmed}
                onConfirmChange={setIsTeacherConfirmed}
                onSubmit={handleSubmitAttendance}
                isSubmitting={isSubmitting}
                isOffline={isOffline}
              />
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
