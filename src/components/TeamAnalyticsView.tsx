import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CommunityPost,
  LiveEvent,
  OrganizationProfile,
  Program,
  TrainerApplication,
} from '../types/campus';

interface TeamAnalyticsViewProps {
  theme: 'dark' | 'light';
  programs: Program[];
  liveEvents: LiveEvent[];
  communityPosts: CommunityPost[];
  organizations: OrganizationProfile[];
  applications: TrainerApplication[];
  certificatesCount: number;
  completedLessonsCount: number;
  getProgramProgress: (programId: string) => {
    completed: number;
    total: number;
    percent: number;
  };
}

export const TeamAnalyticsView: React.FC<TeamAnalyticsViewProps> = ({
  theme,
  programs,
  liveEvents,
  communityPosts,
  organizations,
  applications,
  certificatesCount,
  completedLessonsCount,
  getProgramProgress,
}) => {
  const axisColor = theme === 'dark' ? '#94A3B8' : '#64748B';
  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? '#191C2B' : '#FFFFFF',
    borderColor: theme === 'dark' ? '#2A2E42' : '#E2E8F0',
    borderRadius: '8px',
    fontSize: '12px',
    color: theme === 'dark' ? '#F1F3F9' : '#0F111A',
  };

  // Real-time distribution of programs by track
  const trackDistribution = useMemo(() => {
    const map: Record<string, { track: string; programs: number; avgProgress: number; sumProgress: number }> = {};
    programs.forEach((p) => {
      const pct = getProgramProgress(p.id).percent;
      if (!map[p.track]) {
        map[p.track] = { track: p.track, programs: 0, avgProgress: 0, sumProgress: 0 };
      }
      map[p.track].programs += 1;
      map[p.track].sumProgress += pct;
    });
    return Object.values(map).map((row) => ({
      track: row.track,
      programs: row.programs,
      avgProgress: row.programs > 0 ? Math.round(row.sumProgress / row.programs) : 0,
    }));
  }, [programs, getProgramProgress]);

  const liveCounts = useMemo(
    () => [
      { label: 'Live now', count: liveEvents.filter((e) => e.status === 'live').length },
      { label: 'Scheduled', count: liveEvents.filter((e) => e.status === 'scheduled').length },
      { label: 'Ended', count: liveEvents.filter((e) => e.status === 'ended').length },
      { label: 'Posts', count: communityPosts.length },
    ],
    [liveEvents, communityPosts.length]
  );

  const totalRsvps = useMemo(
    () => liveEvents.reduce((sum, e) => sum + (e.attendeesCount || 0), 0),
    [liveEvents]
  );

  const trainerCoursesCount = useMemo(
    () => programs.filter((p) => p.isTrainerCourse).length,
    [programs]
  );

  const approvedTrainersCount = useMemo(
    () => applications.filter((a) => a.status === 'approved').length,
    [applications]
  );

  return (
    <div className="space-y-8 pb-12">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F111A] dark:text-white">
          Campus live analytics
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
          Real-time snapshot computed strictly from live Firestore records and active courses.
        </p>
      </div>

      {/* Real-time KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-[#222536] rounded-xl bg-white dark:bg-[#141622] divide-y lg:divide-y-0 divide-x divide-slate-200 dark:divide-[#222536]">
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Active programs</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F111A] dark:text-white">
            {programs.length}
            <span className="text-sm font-normal text-slate-400 ml-1.5">
              ({trainerCoursesCount} live)
            </span>
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Event RSVPs</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F111A] dark:text-white">
            {totalRsvps}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Lessons completed</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F111A] dark:text-white">
            {completedLessonsCount}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Certificates issued</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F111A] dark:text-white">
            {certificatesCount}
          </p>
        </div>
      </section>

      {/* Dual Real-Time Charts */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6">
          <h2 className="font-display text-base font-semibold text-[#0F111A] dark:text-white mb-1">
            Programs by track
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Live catalog count grouped by custom and built-in tracks.
          </p>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={trackDistribution}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 20, bottom: 0 }}
              >
                <XAxis
                  type="number"
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisColor, fontSize: 11 }}
                />
                <YAxis
                  type="category"
                  dataKey="track"
                  width={130}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisColor, fontSize: 12 }}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar
                  dataKey="programs"
                  fill={theme === 'dark' ? '#BDC845' : '#5045C8'}
                  radius={[0, 5, 5, 0]}
                  barSize={20}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6">
          <h2 className="font-display text-base font-semibold text-[#0F111A] dark:text-white mb-1">
            Live campus activity
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Current real-time counts of broadcasts and community discussions.
          </p>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={liveCounts} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisColor, fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisColor, fontSize: 11 }}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar
                  dataKey="count"
                  fill="#5045C8"
                  radius={[5, 5, 0, 0]}
                  barSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Live Programs Table */}
      <section className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] overflow-hidden">
        <div className="p-6 border-b border-slate-200 dark:border-[#222536] flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0F111A] dark:text-white">
              Published courses & progress
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {organizations.length > 0 || approvedTrainersCount > 0
                ? `${organizations.length} organizations · ${approvedTrainersCount} verified trainers`
                : 'Synced in real time from Firestore'}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#222536] text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-6">Program</th>
                <th className="py-3 px-4">Track</th>
                <th className="py-3 px-4">Source</th>
                <th className="py-3 px-4">Instructor</th>
                <th className="py-3 px-6 text-right">Your progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#222536] text-sm">
              {programs.map((program) => {
                const prog = getProgramProgress(program.id);
                return (
                  <tr
                    key={program.id}
                    className="hover:bg-slate-50 dark:hover:bg-[#191C2B] transition-colors"
                  >
                    <td className="py-3.5 px-6 font-medium text-[#0F111A] dark:text-white">
                      {program.title}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                      {program.track}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                      {program.isTrainerCourse
                        ? program.orgName || 'Verified Trainer'
                        : 'Built-in'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                      {program.instructor}
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono tabular-nums text-[#4338CA] dark:text-[#BDC845]">
                      {prog.percent}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
