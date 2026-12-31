import React, { useEffect, useState } from 'react';
import { Check, FileText, Loader2, Video, X } from 'lucide-react';
import { CourseVideo } from '../types/campus';

export interface LessonDetailsUpdate {
  sessionDate: string;
  title: string;
  contentType: 'video' | 'text';
  videoUrl?: string;
  textContent?: string;
  notes?: string;
  transcript?: string;
}

interface EditLessonModalProps {
  lesson: CourseVideo | null;
  onClose: () => void;
  onSave: (videoId: string, input: LessonDetailsUpdate) => Promise<boolean | void>;
}

export const EditLessonModal: React.FC<EditLessonModalProps> = ({
  lesson,
  onClose,
  onSave,
}) => {
  const [sessionDate, setSessionDate] = useState('');
  const [title, setTitle] = useState('');
  const [contentType, setContentType] = useState<'video' | 'text'>('video');
  const [videoUrl, setVideoUrl] = useState('');
  const [textContent, setTextContent] = useState('');
  const [notes, setNotes] = useState('');
  const [transcript, setTranscript] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!lesson) return;
    setSessionDate(lesson.sessionDate || new Date().toISOString().slice(0, 10));
    setTitle(lesson.title || '');
    setContentType(lesson.contentType === 'text' ? 'text' : 'video');
    setVideoUrl(lesson.videoUrl || '');
    setTextContent(lesson.textContent || '');
    setNotes(lesson.notes || '');
    setTranscript(lesson.transcript || '');
    setError(null);
  }, [lesson]);

  useEffect(() => {
    if (!lesson) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lesson, saving, onClose]);

  if (!lesson) return null;

  const wordCount = textContent.trim() ? textContent.trim().split(/\s+/).filter(Boolean).length : 0;
  const overWordLimit = wordCount > 10000;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanTitle = title.trim();
    const cleanUrl = videoUrl.trim();
    const cleanText = textContent.trim();

    if (cleanTitle.length < 2 || cleanTitle.length > 140) {
      setError('Lesson title must be between 2 and 140 characters.');
      return;
    }
    if (contentType === 'video' && !cleanUrl.startsWith('https://')) {
      setError('Video URL must start with https://');
      return;
    }
    if (contentType === 'text') {
      if (cleanText.length < 5) {
        setError('Enter at least 5 characters of reading text.');
        return;
      }
      if (overWordLimit) {
        setError(`Reading text exceeds 10,000 words (${wordCount.toLocaleString()} words).`);
        return;
      }
    }

    setSaving(true);
    try {
      const ok = await onSave(lesson.id, {
        sessionDate,
        title: cleanTitle,
        contentType,
        videoUrl: contentType === 'video' ? cleanUrl : cleanUrl.startsWith('https://') ? cleanUrl : '',
        textContent: contentType === 'text' ? cleanText : '',
        notes: notes.trim(),
        transcript: contentType === 'video' ? transcript.trim() : '',
      });
      if (ok !== false) {
        onClose();
      } else {
        setError('Could not update lesson. Please check your entries and try again.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save lesson.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-lesson-title"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-[#222536] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2
              id="edit-lesson-title"
              className="font-display text-lg font-bold text-[#0F111A] dark:text-white truncate"
            >
              Edit lesson
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Update title, date, video link, reading text (up to 10,000 words), or notes.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close lesson editor"
            className="p-1.5 rounded-lg text-slate-500 hover:text-[#0F111A] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1E2235] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="px-3.5 py-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setContentType('video')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-semibold border transition-colors ${
                contentType === 'video'
                  ? 'bg-[#5045C8] text-white border-[#5045C8]'
                  : 'border-slate-200 dark:border-[#2A2E42] text-slate-600 dark:text-slate-300'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              <span>Video link</span>
            </button>
            <button
              type="button"
              onClick={() => setContentType('text')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-semibold border transition-colors ${
                contentType === 'text'
                  ? 'bg-[#5045C8] text-white border-[#5045C8]'
                  : 'border-slate-200 dark:border-[#2A2E42] text-slate-600 dark:text-slate-300'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Text / reading</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="edit-lesson-date"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Session date
              </label>
              <input
                id="edit-lesson-date"
                type="date"
                required
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="edit-lesson-name"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Lesson title
              </label>
              <input
                id="edit-lesson-name"
                type="text"
                required
                minLength={2}
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
              />
            </div>
          </div>

          {contentType === 'video' ? (
            <>
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-lesson-url"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Video URL (https://)
                </label>
                <input
                  id="edit-lesson-url"
                  type="url"
                  required
                  maxLength={500}
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-lesson-transcript"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Transcript (optional, for translation & quiz generation)
                </label>
                <textarea
                  id="edit-lesson-transcript"
                  rows={4}
                  maxLength={12000}
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm leading-relaxed"
                />
              </div>
            </>
          ) : (
            <div className="space-y-1.5">
              <label
                htmlFor="edit-lesson-text"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Reading lesson text
              </label>
              <textarea
                id="edit-lesson-text"
                rows={8}
                required
                minLength={5}
                maxLength={120000}
                value={textContent}
                onChange={(e) => setTextContent(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm leading-relaxed"
              />
              <p
                className={`text-[11px] font-mono tabular-nums text-right ${
                  overWordLimit
                    ? 'text-rose-500 font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {wordCount.toLocaleString()} / 10,000 words
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="edit-lesson-notes"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Short note / homework (optional)
            </label>
            <input
              id="edit-lesson-notes"
              type="text"
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-[#222536] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#2A2E42] hover:bg-slate-100 dark:hover:bg-[#191C2B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || (contentType === 'text' && overWordLimit)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-60 text-white"
            >
              {saving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Save lesson</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
