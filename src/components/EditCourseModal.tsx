import React, { useEffect, useState } from 'react';
import { Check, Loader2, X } from 'lucide-react';
import { CAMPUS_TRACKS } from '../data/curriculum';
import { TrackName, TrainerCourse } from '../types/campus';

export interface CourseDetailsUpdate {
  title: string;
  trainerName: string;
  track: TrackName;
  level: TrainerCourse['level'];
  scheduleLabel: string;
  description: string;
  status: 'active' | 'draft';
}

interface EditCourseModalProps {
  course: TrainerCourse | null;
  onClose: () => void;
  onSave: (courseId: string, input: CourseDetailsUpdate) => Promise<boolean | void>;
}

export const EditCourseModal: React.FC<EditCourseModalProps> = ({
  course,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [trainerName, setTrainerName] = useState('');
  const [track, setTrack] = useState('');
  const [level, setLevel] = useState<TrainerCourse['level']>('Applied');
  const [scheduleLabel, setScheduleLabel] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'active' | 'draft'>('active');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!course) return;
    setTitle(course.title || '');
    setTrainerName(course.trainerName || '');
    setTrack(course.track || 'AI Strategy');
    setLevel(course.level || 'Applied');
    setScheduleLabel(course.scheduleLabel || '');
    setDescription(course.description || '');
    setStatus(course.status === 'draft' ? 'draft' : 'active');
    setError(null);
  }, [course]);

  useEffect(() => {
    if (!course) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [course, saving, onClose]);

  if (!course) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanTitle = title.trim();
    const cleanTrainer = trainerName.trim();
    const cleanTrack = track.trim();
    const cleanSchedule = scheduleLabel.trim();
    const cleanDesc = description.trim();

    if (cleanTitle.length < 3 || cleanTitle.length > 140) {
      setError('Course title must be between 3 and 140 characters.');
      return;
    }
    if (cleanTrainer.length < 1 || cleanTrainer.length > 100) {
      setError('Instructor name must be between 1 and 100 characters.');
      return;
    }
    if (cleanTrack.length < 2 || cleanTrack.length > 60) {
      setError('Track must be between 2 and 60 characters.');
      return;
    }
    if (cleanSchedule.length < 2 || cleanSchedule.length > 80) {
      setError('Schedule label must be between 2 and 80 characters.');
      return;
    }
    if (cleanDesc.length < 10 || cleanDesc.length > 1500) {
      setError('Description must be between 10 and 1,500 characters.');
      return;
    }

    setSaving(true);
    try {
      const ok = await onSave(course.id, {
        title: cleanTitle,
        trainerName: cleanTrainer,
        track: cleanTrack,
        level,
        scheduleLabel: cleanSchedule,
        description: cleanDesc,
        status,
      });
      if (ok !== false) {
        onClose();
      } else {
        setError('Could not save course details. Check your permissions and try again.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save course details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-course-title"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-[#222536] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2
              id="edit-course-title"
              className="font-display text-lg font-bold text-[#0F111A] dark:text-white truncate"
            >
              Edit course details
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              Changes sync live across Programs, Virtual Campus, and the landing page.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close course editor"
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

          <div className="space-y-1.5">
            <label
              htmlFor="edit-course-name"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Course title
            </label>
            <input
              id="edit-course-name"
              type="text"
              required
              minLength={3}
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="edit-course-trainer"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Instructor name
              </label>
              <input
                id="edit-course-trainer"
                type="text"
                required
                minLength={1}
                maxLength={100}
                value={trainerName}
                onChange={(e) => setTrainerName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="edit-course-track"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Track / category
              </label>
              <input
                id="edit-course-track"
                type="text"
                required
                minLength={2}
                maxLength={60}
                list="forge-track-presets"
                value={track}
                onChange={(e) => setTrack(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
              />
              <datalist id="forge-track-presets">
                {CAMPUS_TRACKS.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="edit-course-level"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Level
              </label>
              <select
                id="edit-course-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as TrainerCourse['level'])}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
              >
                <option value="Foundation">Foundation</option>
                <option value="Applied">Applied</option>
                <option value="Leadership">Leadership</option>
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="edit-course-schedule"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Schedule
              </label>
              <input
                id="edit-course-schedule"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={scheduleLabel}
                onChange={(e) => setScheduleLabel(e.target.value)}
                placeholder="e.g., Mon / Wed · 18:00"
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="edit-course-status"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Visibility
            </label>
            <select
              id="edit-course-status"
              value={status}
              onChange={(e) => setStatus(e.target.value === 'draft' ? 'draft' : 'active')}
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
            >
              <option value="active">Published (visible to learners)</option>
              <option value="draft">Draft (hidden from catalog)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="edit-course-description"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Description
            </label>
            <textarea
              id="edit-course-description"
              rows={4}
              required
              minLength={10}
              maxLength={1500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white leading-relaxed focus:outline-none focus:border-[#5045C8]"
            />
            <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 text-right">
              {description.length} / 1,500 chars
            </p>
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
              disabled={saving}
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
                  <span>Save changes</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
