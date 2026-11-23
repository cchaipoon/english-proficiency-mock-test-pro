import React, { useRef, useState } from 'react';
import {
  History,
  Award,
  Calendar,
  Trash2,
  Headphones,
  BookOpen,
  PenTool,
  Mic,
  ArrowRight,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  HardDrive,
} from 'lucide-react';
import { TestAttemptRecord, TestModule } from '../types';
import { getCEFRLevel } from '../utils/ieltsScoring';

interface ProgressHistoryProps {
  attempts: TestAttemptRecord[];
  onClearHistory: () => void;
  onNavigateModule: (mod: TestModule) => void;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => { ok: boolean; message: string };
}

export const ProgressHistory: React.FC<ProgressHistoryProps> = ({
  attempts,
  onClearHistory,
  onNavigateModule,
  onExportBackup,
  onImportBackup,
}) => {
  const [isConfirmingClear, setIsConfirmingClear] = useState<boolean>(false);
  const [backupNotice, setBackupNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleTriggerExport = () => {
    onExportBackup();
    setBackupNotice({
      type: 'success',
      text: 'Progress backup downloaded. Keep this file to restore your scores on any device or browser.',
    });
  };

  const handleFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setBackupNotice({ type: 'error', text: 'Backup file is too large (maximum 2 MB).' });
      return;
    }

    try {
      const text = await file.text();
      const result = onImportBackup(text);
      setBackupNotice({
        type: result.ok ? 'success' : 'error',
        text: result.message,
      });
    } catch {
      setBackupNotice({
        type: 'error',
        text: 'Could not read the selected file. Please try another backup file.',
      });
    }
  };

  const renderBackupToolbar = () => (
    <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm space-y-3">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-700 shrink-0 mt-0.5">
            <HardDrive className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="space-y-0.5 text-left">
            <h2 className="text-sm font-bold text-stone-900">
              On-Device Progress Storage &amp; Portable Backup
            </h2>
            <p className="text-xs text-stone-600 leading-relaxed max-w-2xl">
              Your practice answers, target scores, and attempt history are saved automatically in
              this browser at $0 cost. Export a backup file anytime to move or restore your progress
              on another phone, tablet, or computer.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleTriggerExport}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export Backup (.json)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200/80 text-stone-800 border border-stone-200 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restore Backup</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileSelected}
            className="hidden"
            aria-label="Upload progress backup JSON file"
          />
        </div>
      </div>

      {backupNotice && (
        <div
          role="status"
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium border ${
            backupNotice.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {backupNotice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{backupNotice.text}</span>
        </div>
      )}
    </div>
  );

  if (attempts.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
        {renderBackupToolbar()}

        <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-stone-100 flex items-center justify-center mx-auto text-stone-400">
            <History className="w-8 h-8" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold text-stone-900">No Past Mock Test Attempts Yet</h2>
          <p className="text-sm text-stone-500 max-w-md mx-auto">
            Complete sections in Listening, Reading, Writing, and Speaking, then click &ldquo;Save Attempt to
            History&rdquo; on the Score Dashboard to track your progress over time — or restore a previous
            backup file above.
          </p>
          <button
            type="button"
            onClick={() => onNavigateModule('listening')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-stone-900 text-white text-xs font-bold hover:bg-stone-800 transition-colors shadow-sm cursor-pointer"
          >
            <span>Begin Listening Test</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-xs font-bold rounded bg-stone-100 text-stone-700">
              Exam History Log
            </span>
            <span className="text-xs text-stone-500">{attempts.length} Attempt(s) recorded</span>
          </div>
          <h1 className="text-xl font-bold text-stone-900 mt-1">Mock Test Performance History</h1>
          <p className="text-sm text-stone-600 mt-0.5">
            Track your historical trajectory towards your university or immigration band targets
          </p>
        </div>

        {isConfirmingClear ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClearHistory();
                setIsConfirmingClear(false);
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-700 transition-colors cursor-pointer shadow-xs"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Confirm Clear All</span>
            </button>
            <button
              type="button"
              onClick={() => setIsConfirmingClear(false)}
              className="px-2.5 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 border border-stone-200 transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setIsConfirmingClear(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 border border-red-200 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {renderBackupToolbar()}

      {/* Attempts List */}
      <div className="space-y-4">
        {attempts.map((att, idx) => {
          const cefr = getCEFRLevel(att.overallBand);
          const numericSetId = att.examSetId != null ? Number(att.examSetId) : NaN;
          const isGT = !isNaN(numericSetId) && numericSetId > 100;
          const setBadge = !isNaN(numericSetId)
            ? isGT
              ? `GT #${(numericSetId - 100).toString().padStart(2, '0')} (Set #${numericSetId})`
              : `Set #${numericSetId.toString().padStart(2, '0')}`
            : null;

          return (
            <div
              key={att.id}
              className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm hover:border-stone-300 transition-all space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-stone-100 flex items-center justify-center font-bold text-xs text-stone-700">
                    #{attempts.length - idx}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-stone-800">
                      <Calendar className="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                      {new Date(att.timestamp).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-stone-500">
                      <span>{isGT ? 'General Training Mock Test' : 'Academic Mock Test'}</span>
                      {setBadge && (
                        <span className="px-1.5 py-0.2 rounded bg-stone-100 text-stone-700 font-semibold border border-stone-200">
                          {setBadge}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Band Badge */}
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <span
                    className={`px-2.5 py-1 rounded-lg border text-xs font-bold flex items-center gap-1.5 ${cefr.badgeColor}`}
                  >
                    <Award className="w-3.5 h-3.5" aria-hidden="true" />
                    Overall Band {att.overallBand.toFixed(1)} ({cefr.level})
                  </span>
                </div>
              </div>

              {/* 4 Section breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                {/* Listening */}
                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                  <div className="flex items-center gap-1.5 text-stone-600 font-semibold">
                    <Headphones className="w-3.5 h-3.5 text-red-600" aria-hidden="true" />
                    <span>Listening</span>
                  </div>
                  <div className="text-lg font-black text-stone-900">
                    {att.scores.listening ? `Band ${att.scores.listening.band.toFixed(1)}` : '--'}
                  </div>
                  <div className="text-[10px] text-stone-500">
                    {att.scores.listening ? `${att.scores.listening.raw} / 40 correct` : 'Skipped'}
                  </div>
                </div>

                {/* Reading */}
                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                  <div className="flex items-center gap-1.5 text-stone-600 font-semibold">
                    <BookOpen className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                    <span>Reading</span>
                  </div>
                  <div className="text-lg font-black text-stone-900">
                    {att.scores.reading ? `Band ${att.scores.reading.band.toFixed(1)}` : '--'}
                  </div>
                  <div className="text-[10px] text-stone-500">
                    {att.scores.reading ? `${att.scores.reading.raw} / 40 correct` : 'Skipped'}
                  </div>
                </div>

                {/* Writing */}
                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                  <div className="flex items-center gap-1.5 text-stone-600 font-semibold">
                    <PenTool className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                    <span>Writing</span>
                  </div>
                  <div className="text-lg font-black text-stone-900">
                    {att.scores.writing ? `Band ${att.scores.writing.overallBand.toFixed(1)}` : '--'}
                  </div>
                  <div className="text-[10px] text-stone-500">
                    {att.scores.writing
                      ? `T1: B${att.scores.writing.task1Band || '-'} | T2: B${att.scores.writing.task2Band || '-'}`
                      : 'Skipped'}
                  </div>
                </div>

                {/* Speaking */}
                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                  <div className="flex items-center gap-1.5 text-stone-600 font-semibold">
                    <Mic className="w-3.5 h-3.5 text-purple-600" aria-hidden="true" />
                    <span>Speaking</span>
                  </div>
                  <div className="text-lg font-black text-stone-900">
                    {att.scores.speaking ? `Band ${att.scores.speaking.overallBand.toFixed(1)}` : '--'}
                  </div>
                  <div className="text-[10px] text-stone-500">
                    {att.scores.speaking ? 'On-Device Rubric Evaluated' : 'Skipped'}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
