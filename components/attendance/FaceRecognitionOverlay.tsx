/**
 * FaceRecognitionOverlay Component
 * Overlays detected face bounding boxes with confidence scores and student labels
 * on top of the classroom photo.
 */

'use client';

import React from 'react';
import { Sparkles, User, AlertTriangle } from 'lucide-react';
import { DetectedFaceMatch } from '@/lib/recognition-service';

interface FaceRecognitionOverlayProps {
  imageSrc: string;
  faces: DetectedFaceMatch[];
  selectedFaceId?: string;
  onSelectFace: (face: DetectedFaceMatch) => void;
}

export default function FaceRecognitionOverlay({
  imageSrc,
  faces,
  selectedFaceId,
  onSelectFace,
}: FaceRecognitionOverlayProps) {
  return (
    <div className="relative w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 shadow-sm aspect-[4/3] md:aspect-[16/9]">
      {/* Background Classroom Image */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageSrc}
        alt="Classroom face detection"
        className="w-full h-full object-cover select-none pointer-events-none"
      />

      {/* SVG / HTML Overlays for Bounding Boxes */}
      <div className="absolute inset-0">
        {faces.map((face) => {
          const isSelected = selectedFaceId === face.faceId;
          const isMatched = face.status === 'matched';
          const isUncertain = face.status === 'uncertain';

          const borderColor = isMatched
            ? 'border-emerald-500 bg-emerald-500/10'
            : isUncertain
            ? 'border-amber-500 bg-amber-500/15'
            : 'border-slate-400 bg-slate-500/10';

          const badgeBg = isMatched
            ? 'bg-emerald-600 text-white'
            : isUncertain
            ? 'bg-amber-600 text-white'
            : 'bg-slate-700 text-white';

          return (
            <div
              key={face.faceId}
              onClick={() => onSelectFace(face)}
              className={`absolute border-2 rounded-lg cursor-pointer transition-all duration-150 transform hover:scale-[1.02] ${borderColor} ${
                isSelected ? 'ring-4 ring-blue-500 shadow-xl z-20' : 'z-10'
              }`}
              style={{
                left: `${face.boundingBox.x * 100}%`,
                top: `${face.boundingBox.y * 100}%`,
                width: `${face.boundingBox.width * 100}%`,
                height: `${face.boundingBox.height * 100}%`,
              }}
            >
              {/* Top Tag with Confidence & Student Name */}
              <div
                className={`absolute -top-6 left-0 px-2 py-0.5 rounded-md text-[10px] font-extrabold whitespace-nowrap shadow-md flex items-center gap-1 ${badgeBg}`}
              >
                {isMatched ? (
                  <Sparkles className="w-2.5 h-2.5" />
                ) : isUncertain ? (
                  <AlertTriangle className="w-2.5 h-2.5" />
                ) : (
                  <User className="w-2.5 h-2.5" />
                )}
                <span>
                  {face.matchedStudent?.name || 'Unmatched'} ({Math.round(face.confidence * 100)}%)
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Overlay Legend */}
      <div className="absolute bottom-3 left-3 bg-slate-900/80 backdrop-blur-md rounded-xl px-3 py-1.5 flex items-center gap-3 text-[10px] text-white font-semibold">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          Matched (&gt;= 70%)
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-amber-500" />
          Uncertain Review
        </span>
        <span className="text-slate-400">
          {faces.length} Student Faces Detected
        </span>
      </div>
    </div>
  );
}
