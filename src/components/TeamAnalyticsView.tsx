import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  TEAM_COHORT_VELOCITY,
  TEAM_DEPARTMENTS,
  TEAM_ROSTER,
} from '../data/curriculum';

interface TeamAnalyticsViewProps {
  theme: 'dark' | 'light';
}

export const TeamAnalyticsView: React.FC<TeamAnalyticsViewProps> = ({ theme }) => {
  const totalSeats = TEAM_DEPARTMENTS.reduce((a, d) => a + d.seats, 0);
  const avgCompletion = Math.round(
    TEAM_DEPARTMENTS.reduce((a, d) => a + d.completion, 0) / TEAM_DEPARTMENTS.length
  );
  const totalHours = TEAM_DEPARTMENTS.reduce((a, d) => a + d.hours, 0);
  const avgActive = Math.round(
    TEAM_DEPARTMENTS.reduce((a, d) => a + d.active, 0) / TEAM_DEPARTMENTS.length
  );

  const axisColor = theme === 'dark' ? '#94A3B8' : '#64748B';
  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? '#191C2B' : '#FFFFFF',
    borderColor: theme === 'dark' ? '#2A2E42' : '#E2E8F0',
    borderRadius: '8px',
    fontSize: '12px',
    color: theme === 'dark' ? '#F1F3F9' : '#0F111A',
  };

  return (
    <div className="space-y-8 pb-12">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F111A] dark:text-white">
          Team analytics
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
          Enterprise cohort overview illustrating seat activation, completion rates, and department momentum.
        </p>
      </div>

      {/* 4-KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-[#222536] rounded-xl bg-white dark:bg-[#141622] divide-y lg:divide-y-0 divide-x divide-slate-200 dark:divide-[#222536]">
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Active licenses</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F111A] dark:text-white">
            {totalSeats}
            <span className="text-sm font-normal text-slate-400 ml-1">seats</span>
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Monthly engagement</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F111A] dark:text-white">
            {avgActive}%
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Average completion</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F111A] dark:text-white">
            {avgCompletion}%
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Team study hours</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F111A] dark:text-white">
            {totalHours}
            <span className="text-sm font-normal text-slate-400 ml-1">hrs</span>
          </p>
        </div>
      </section>

      {/* Dual Charts */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6">
          <h2 className="font-display text-base font-semibold text-[#0F111A] dark:text-white mb-1">
            Completion by department
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Percentage of assigned program lessons completed this quarter.
          </p>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={TEAM_DEPARTMENTS}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 20, bottom: 0 }}
              >
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisColor, fontSize: 11 }}
                />
                <YAxis
                  type="category"
                  dataKey="department"
                  width={120}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisColor, fontSize: 12 }}
                />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: unknown) => [`${v}%`, 'Completion']} />
                <Bar
                  dataKey="completion"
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
            Weekly cohort velocity
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Active learners vs. cumulative lesson completions across six weeks.
          </p>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={TEAM_COHORT_VELOCITY} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
                <XAxis
                  dataKey="week"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisColor, fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisColor, fontSize: 11 }}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="completions"
                  stroke="#5045C8"
                  fill="#5045C8"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="activeLearners"
                  stroke="#BDC845"
                  fill="#BDC845"
                  fillOpacity={0.12}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Roster Table */}
      <section className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] overflow-hidden">
        <div className="p-6 border-b border-slate-200 dark:border-[#222536]">
          <h2 className="font-display text-base font-semibold text-[#0F111A] dark:text-white">
            Leading learners
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Representative sample roster showing progress across assigned tracks.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#222536] text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-6">Learner</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Primary track</th>
                <th className="py-3 px-4 text-right">Streak</th>
                <th className="py-3 px-6 text-right">Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#222536] text-sm">
              {TEAM_ROSTER.map((person) => (
                <tr
                  key={person.name}
                  className="hover:bg-slate-50 dark:hover:bg-[#191C2B] transition-colors"
                >
                  <td className="py-3.5 px-6">
                    <p className="font-medium text-[#0F111A] dark:text-white">{person.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{person.role}</p>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">{person.dept}</td>
                  <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">{person.track}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {person.streak}d
                  </td>
                  <td className="py-3.5 px-6 text-right font-mono tabular-nums text-[#4338CA] dark:text-[#BDC845]">
                    {person.progress}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
