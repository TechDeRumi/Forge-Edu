import React, { useMemo } from 'react';
import { ArrowRight, Calendar, Play, Radio } from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PROGRAMS } from '../data/curriculum';
import {
  Lesson,
  LessonProgressRecord,
  LiveEvent,
  NavSection,
  Program,
  TrainerCourse,
  UserProfile,
} from '../types/campus';
import { MediaThumb } from './MediaThumb';

interface HomeViewProps {
  profile: UserProfile;
  programs?: Program[];
  liveEvents: LiveEvent[];
  progress: Record<string, LessonProgressRecord>;
  completedLessonsCount: number;
  totalLessonsCount: number;
  totalLearningMinutes: number;
  certificatesCount: number;
  totalXp: number;
  getProgramProgress: (programId: string) => {
    completed: number;
    total: number;
    percent: number;
  };
  onOpenLesson: (program: Program, lesson: Lesson) => void;
  onOpenTrainerCourse?: (course: TrainerCourse) => void;
  onOpenStage: (event: LiveEvent) => void;
  onNavigate: (section: NavSection) => void;
  rsvps: Record<string, boolean>;
  onToggleRsvp: (event: LiveEvent) => void;
  theme: 'dark' | 'light';
}

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const HomeView: React.FC<HomeViewProps> = ({
  profile,
  programs = PROGRAMS,
  liveEvents,
  progress,
  completedLessonsCount,
  totalLessonsCount,
  totalLearningMinutes,
  certificatesCount,
  totalXp,
  getProgramProgress,
  onOpenLesson,
  onOpenTrainerCourse,
  onOpenStage,
  onNavigate,
  rsvps,
  onToggleRsvp,
  theme,
}) => {
  const featuredProgram = PROGRAMS[0];
  const featuredLessons = featuredProgram.modules.flatMap((m) => m.lessons);
  const nextLesson = featuredLessons[0];
  const featuredProg = getProgramProgress(featuredProgram.id);

  const upcomingEvents = useMemo(
    () => liveEvents.filter((e) => e.status === 'live' || e.status === 'scheduled').slice(0, 3),
    [liveEvents]
  );

  // Real-time weekly rhythm computed strictly from actual learner progress records
  const weeklyActivityData = useMemo(() => {
    const totals: Record<string, number> = {
      Mon: 0,
      Tue: 0,
      Wed: 0,
      Thu: 0,
      Fri: 0,
      Sat: 0,
      Sun: 0,
    };
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    Object.values(progress).forEach((rec) => {
      if (rec.updatedAtMs && rec.updatedAtMs >= sevenDaysAgo) {
        const dayName = WEEK_DAYS[new Date(rec.updatedAtMs).getDay()];
        const mins = Math.max(
          rec.completed ? 7 : 0,
          Math.round((rec.watchedSeconds || 0) / 60)
        );
        totals[dayName] = (totals[dayName] || 0) + mins;
      }
    });
    return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => ({
      day,
      minutes: totals[day] || 0,
    }));
  }, [progress]);

  const weeklyGoalPercent = Math.min(
    100,
    Math.round((totalLearningMinutes / Math.max(profile.weeklyGoalMinutes, 30)) * 100)
  );

  return (
    <div className="space-y-10 pb-12">
      {/* Hero Spotlight: Single machine-side AI Video Trainer program */}
      <section className="relative rounded-2xl overflow-hidden bg-[#121420] border border-slate-200/80 dark:border-[#222536] min-h-[340px] lg:min-h-[380px] flex items-end">
        <MediaThumb
          src={featuredProgram.heroImage || featuredProgram.image}
          alt={featuredProgram.title}
          className="absolute inset-0 w-full h-full"
          imgClassName="object-center object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090A10] via-[#090A10]/70 to-[#090A10]/15" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#090A10]/90 via-[#090A10]/45 to-transparent" />

        <div className="relative z-10 w-full p-6 sm:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#BDC845] mb-3 tracking-normal">
              Continue learning · {featuredProgram.track} · {nextLesson.durationLabel}
              {nextLesson.isAiTrainerLesson ? ' · AI Video Trainer' : ''}
            </p>
            <h1
              className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-white leading-[1.12] mb-3"
              style={{ textWrap: 'balance' }}
            >
              {nextLesson.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl mb-6">
              {nextLesson.summary}
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={() => onOpenLesson(featuredProgram, nextLesson)}
                className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{nextLesson.isAiTrainerLesson ? 'Watch AI trainer' : 'Resume lesson'}</span>
              </button>
              <button
                onClick={() => onNavigate('programs')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white/90 hover:text-white border border-white/20 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Browse programs</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="w-full lg:w-64 shrink-0 bg-[#0D0E14]/75 backdrop-blur-md border border-white/12 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-300 mb-2">
              <span>{featuredProgram.shortTitle}</span>
              <span className="font-mono tabular-nums text-[#BDC845]">
                {featuredProg.percent}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden mb-2.5">
              <div
                className="h-full bg-[#BDC845] transition-all duration-300"
                style={{ width: `${featuredProg.percent}%` }}
              />
            </div>
            <p className="text-xs text-slate-400 tabular-nums">
              {featuredProg.completed} of {featuredProg.total} lessons complete · {nextLesson.instructor}
            </p>
          </div>
        </div>
      </section>

      {/* Real-time 4-Metric Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-[#222536] rounded-xl bg-white dark:bg-[#141622] divide-y lg:divide-y-0 divide-x divide-slate-200 dark:divide-[#222536]">
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Lessons completed</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F111A] dark:text-white">
            {completedLessonsCount}
            <span className="text-sm font-normal text-slate-400 dark:text-slate-500 ml-1">
              / {totalLessonsCount}
            </span>
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Active streak</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F111A] dark:text-white">
            {profile.streakDays}
            <span className="text-sm font-normal text-slate-400 dark:text-slate-500 ml-1">
              days
            </span>
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Campus XP</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F111A] dark:text-white">
            {totalXp}
            <span className="text-sm font-normal text-slate-400 dark:text-slate-500 ml-1">
              pts
            </span>
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Certificates</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F111A] dark:text-white">
            {certificatesCount}
            <span className="text-sm font-normal text-slate-400 dark:text-slate-500 ml-1">
              earned
            </span>
          </p>
        </div>
      </section>

      {/* Active Programs Grid */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#0F111A] dark:text-white">
              Your learning paths
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              1 built-in AI Trainer program plus live courses published by verified trainers, schools, and companies.
            </p>
          </div>
          <button
            onClick={() => onNavigate('programs')}
            className="text-sm font-medium text-[#4338CA] dark:text-[#A5B4FC] hover:underline whitespace-nowrap shrink-0"
          >
            View all programs
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {programs.slice(0, 6).map((program) => {
            const p = getProgramProgress(program.id);
            const firstLesson = program.modules[0].lessons[0];
            const openProgram = () => {
              if (program.isTrainerCourse && program.trainerCourse && onOpenTrainerCourse) {
                onOpenTrainerCourse(program.trainerCourse);
              } else if (firstLesson) {
                onOpenLesson(program, firstLesson);
              }
            };
            return (
              <button
                key={program.id}
                onClick={openProgram}
                className="group text-left flex flex-col rounded-xl overflow-hidden bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] hover:border-[#5045C8]/60 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5045C8]"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden">
                  <MediaThumb
                    src={program.image}
                    alt={program.title}
                    className="w-full h-full"
                    imgClassName="transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                    {program.track} · {program.level}
                    {program.modules.some((m) => m.lessons.some((l) => l.isAiTrainerLesson))
                      ? ' · AI Trainer'
                      : program.isTrainerCourse
                      ? ' · Live Cohort'
                      : ''}
                  </p>
                  <h3 className="font-display text-lg font-semibold text-[#0F111A] dark:text-white leading-snug mb-2">
                    {program.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 mb-5">
                    {program.description}
                  </p>
                  <div className="mt-auto space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>{program.durationLabel}</span>
                      <span className="font-mono text-[#4338CA] dark:text-[#BDC845]">
                        {p.percent}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#222536] overflow-hidden">
                      <div
                        className="h-full bg-[#5045C8] dark:bg-[#BDC845] transition-all duration-300"
                        style={{ width: `${p.percent}%` }}
                      />
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Split Row: Real-Time Weekly Study Rhythm + Real-Time Upcoming Live Events */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-5 rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0F111A] dark:text-white">
                Weekly study rhythm
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                Goal: {profile.weeklyGoalMinutes} min · {weeklyGoalPercent}% reached
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-[#4338CA] dark:text-[#BDC845]">
              {totalLearningMinutes} min
            </span>
          </div>

          <div className="h-[220px] w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyActivityData} margin={{ top: 6, right: 4, left: -24, bottom: 0 }}>
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: theme === 'dark' ? '#94A3B8' : '#64748B', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: theme === 'dark' ? '#94A3B8' : '#64748B', fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(15,17,26,0.04)' }}
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#191C2B' : '#FFFFFF',
                    borderColor: theme === 'dark' ? '#2A2E42' : '#E2E8F0',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: theme === 'dark' ? '#F1F3F9' : '#0F111A',
                  }}
                  formatter={(value: unknown) => [`${value} min`, 'Watched']}
                />
                <Bar
                  dataKey="minutes"
                  fill={theme === 'dark' ? '#6366F1' : '#5045C8'}
                  radius={[5, 5, 0, 0]}
                  barSize={26}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-7 rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0F111A] dark:text-white">
                Live & upcoming sessions
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Real-time workshops and RTMP broadcasts hosted on Forge.
              </p>
            </div>
            <button
              onClick={() => onNavigate('events')}
              className="text-xs font-medium text-[#4338CA] dark:text-[#A5B4FC] hover:underline whitespace-nowrap shrink-0"
            >
              Full calendar
            </button>
          </div>

          {upcomingEvents.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
              <Radio className="w-6 h-6 text-slate-400 mb-2" />
              <p className="text-sm font-medium text-[#0F111A] dark:text-white">
                No live sessions scheduled right now
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
                Trainers and companies can go live or schedule RTMP streams from their studio at any time.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-[#222536] flex-1">
              {upcomingEvents.map((evt) => {
                const reserved = Boolean(rsvps[evt.id]);
                return (
                  <div
                    key={evt.id}
                    className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1.5 tabular-nums">
                        {evt.status === 'live' ? (
                          <span className="w-2 h-2 rounded-full bg-[#E53E3E] animate-pulse shrink-0" />
                        ) : (
                          <Calendar className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>
                          {evt.status === 'live' ? 'LIVE NOW' : evt.dateLabel} · {evt.durationMinutes} min · {evt.category}
                        </span>
                      </p>
                      <h3 className="text-sm font-semibold text-[#0F111A] dark:text-white truncate">
                        {evt.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Hosted by {evt.host}{evt.orgName ? ` · ${evt.orgName}` : ''}
                      </p>
                    </div>
                    {evt.status === 'live' ? (
                      <button
                        onClick={() => onOpenStage(evt)}
                        className="px-4 py-2 rounded-lg bg-[#E53E3E] hover:bg-[#C53030] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        Join live
                      </button>
                    ) : (
                      <button
                        onClick={() => onToggleRsvp(evt)}
                        className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          reserved
                            ? 'bg-[#BDC845]/20 text-[#5C6400] dark:text-[#BDC845] border border-[#BDC845]/40'
                            : 'border border-slate-300 dark:border-[#2A2E42] text-[#0F111A] dark:text-white hover:bg-slate-100 dark:hover:bg-[#191C2B]'
                        }`}
                      >
                        {reserved ? 'Reserved' : 'Reserve seat'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
