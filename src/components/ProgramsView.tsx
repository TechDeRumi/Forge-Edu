import React, { useMemo, useState } from 'react';
import { Bookmark, Play, Search, UserPlus } from 'lucide-react';
import { CAMPUS_TRACKS } from '../data/curriculum';
import {
  BookmarkRecord,
  EnrollmentStatus,
  Lesson,
  Program,
  TrackName,
  TrainerCourse,
} from '../types/campus';
import { MediaThumb } from './MediaThumb';

interface ProgramsViewProps {
  programs: Program[];
  getProgramProgress: (programId: string) => {
    completed: number;
    total: number;
    percent: number;
  };
  bookmarks: Record<string, BookmarkRecord>;
  enrollmentStatuses?: Record<string, EnrollmentStatus>;
  onToggleBookmark: (itemType: 'lesson' | 'toolkit' | 'program', itemId: string, title: string) => void;
  onOpenLesson: (program: Program, lesson: Lesson) => void;
  onOpenTrainerCourse: (course: TrainerCourse) => void;
  onEnrollCourse: (course: TrainerCourse) => Promise<boolean | void>;
}

export const ProgramsView: React.FC<ProgramsViewProps> = ({
  programs,
  getProgramProgress,
  bookmarks,
  enrollmentStatuses = {},
  onToggleBookmark,
  onOpenLesson,
  onOpenTrainerCourse,
  onEnrollCourse,
}) => {
  const [selectedTrack, setSelectedTrack] = useState<'All' | TrackName>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const allTracks = useMemo(() => {
    const seen = new Set<string>(CAMPUS_TRACKS);
    programs.forEach((p) => {
      if (p.track?.trim()) seen.add(p.track.trim());
    });
    return Array.from(seen);
  }, [programs]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return programs.filter((program) => {
      const matchTrack = selectedTrack === 'All' || program.track === selectedTrack;
      if (!matchTrack) return false;
      if (!q) return true;
      return (
        program.title.toLowerCase().includes(q) ||
        program.description.toLowerCase().includes(q) ||
        program.instructor.toLowerCase().includes(q) ||
        program.track.toLowerCase().includes(q) ||
        program.partnerLabel.toLowerCase().includes(q)
      );
    });
  }, [programs, selectedTrack, searchQuery]);

  const handleOpenProgram = (program: Program) => {
    if (program.isTrainerCourse && program.trainerCourse) {
      onOpenTrainerCourse(program.trainerCourse);
      return;
    }
    const firstLesson = program.modules[0]?.lessons[0];
    if (firstLesson) {
      onOpenLesson(program, firstLesson);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F111A] dark:text-white">
            Programs & micro-courses
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-2xl">
            Structured online tracks and verified trainer cohorts designed for working professionals — short video lessons, practical workflows, and verifiable credentials.
          </p>
        </div>

        <div className="relative w-full md:w-72 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search programs or faculty..."
            aria-label="Search programs"
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] text-sm text-[#0F111A] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5045C8]"
          />
        </div>
      </div>

      {/* Interactive Track Segmented Controls (includes custom tracks) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(['All', ...allTracks] as const).map((track) => {
          const active = selectedTrack === track;
          return (
            <button
              key={track}
              onClick={() => setSelectedTrack(track)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#5045C8] text-white'
                  : 'bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] text-slate-600 dark:text-slate-300 hover:text-[#0F111A] dark:hover:text-white'
              }`}
            >
              {track}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-[#222536] bg-white dark:bg-[#141622] p-12 text-center">
          <p className="font-display text-lg font-semibold text-[#0F111A] dark:text-white mb-2">
            No matching programs
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
            Try clearing your search or selecting another track above.
          </p>
          <button
            onClick={() => {
              setSelectedTrack('All');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-lg bg-[#5045C8] text-white text-xs font-medium hover:bg-[#4338B8] transition-colors"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtered.map((program) => {
            const prog = getProgramProgress(program.id);
            const saved = Boolean(bookmarks[program.id]);
            const hasAiTrainer = program.modules.some((m) =>
              m.lessons.some((l) => l.isAiTrainerLesson)
            );
            const durationSummary = program.isTrainerCourse
              ? program.scheduleLabel || program.durationLabel
              : program.durationLabel.split('·')[1]?.trim() || program.durationLabel;

            return (
              <article
                key={program.id}
                className="group flex flex-col rounded-xl overflow-hidden bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] hover:border-[#5045C8]/60 transition-colors"
              >
                <button
                  onClick={() => handleOpenProgram(program)}
                  className="relative aspect-[16/9] w-full overflow-hidden text-left focus:outline-none"
                >
                  <MediaThumb
                    src={program.image}
                    alt={program.title}
                    className="w-full h-full"
                    imgClassName="transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-white/90">
                    <span>{program.partnerLabel}</span>
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Open
                    </span>
                  </div>
                </button>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {program.track} · {program.level}
                      {hasAiTrainer ? ' · AI Trainer' : ''}
                      {program.quiz ? ' · Final quiz' : ''}
                    </p>
                    <button
                      onClick={() => onToggleBookmark('program', program.id, program.title)}
                      aria-label={saved ? 'Remove bookmark' : 'Bookmark program'}
                      className={`p-1 rounded transition-colors ${
                        saved
                          ? 'text-[#5045C8] dark:text-[#BDC845]'
                          : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <button
                    onClick={() => handleOpenProgram(program)}
                    className="text-left focus:outline-none"
                  >
                    <h2 className="font-display text-lg font-semibold text-[#0F111A] dark:text-white leading-snug mb-2 group-hover:text-[#4338CA] dark:group-hover:text-[#A5B4FC] transition-colors">
                      {program.title}
                    </h2>
                  </button>

                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4 flex-1 line-clamp-3">
                    {program.description}
                  </p>

                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-4">
                    <span className="truncate">
                      {program.isTrainerCourse ? 'Trainer: ' : 'Instructor: '}
                      <span className="text-[#0F111A] dark:text-slate-200 font-medium">
                        {program.instructor}
                      </span>
                    </span>
                    {program.isTrainerCourse && program.trainerCourse && (() => {
                      const status = enrollmentStatuses[program.id];
                      const label =
                        status === 'approved'
                          ? 'Enrolled'
                          : status === 'pending'
                          ? 'Pending approval'
                          : status === 'rejected'
                          ? 'Request again'
                          : 'Request enroll';
                      return (
                        <button
                          disabled={status === 'pending' || status === 'approved'}
                          onClick={() => onEnrollCourse(program.trainerCourse!)}
                          className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                            status === 'approved'
                              ? 'text-[#5C6400] dark:text-[#BDC845]'
                              : status === 'pending'
                              ? 'text-amber-600 dark:text-amber-400 cursor-default'
                              : 'text-[#4338CA] dark:text-[#BDC845] hover:underline'
                          }`}
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>{label}</span>
                        </button>
                      );
                    })()}
                  </div>

                  <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-[#222536]">
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400 truncate pr-2">
                        {prog.completed} / {prog.total} {program.isTrainerCourse ? 'sessions' : 'lessons'} · {durationSummary}
                      </span>
                      <span className="font-mono text-[#4338CA] dark:text-[#BDC845] shrink-0">
                        {prog.percent}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#222536] overflow-hidden">
                      <div
                        className="h-full bg-[#5045C8] dark:bg-[#BDC845] transition-all duration-300"
                        style={{ width: `${prog.percent}%` }}
                      />
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
