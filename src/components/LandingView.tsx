import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Calendar,
  Menu,
  Moon,
  Play,
  Sun,
  X,
} from 'lucide-react';
import { IMAGES } from '../data/curriculum';
import { LiveEvent, Program } from '../types/campus';
import { MediaThumb } from './MediaThumb';

interface LandingViewProps {
  programs: Program[];
  liveEvents: LiveEvent[];
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onEnterCampus: () => void;
  onOpenProgram: (program: Program) => void;
  onOpenEvents: () => void;
  onOpenLiveEvent: (event: LiveEvent) => void;
  onSignIn: () => void;
  onOpenOrgPortal: () => void;
}

const CAPABILITIES = [
  {
    index: '01',
    title: 'Mixed video & reading lessons',
    body: 'Combine recorded video links with long-form written guides up to 10,000 words inside a single syllabus. Every reading lesson supports instant translation across English, Urdu, Turkish, Pashto, and Arabic.',
    meta: 'Video · Up to 10,000 words · 5 languages',
    span: 'md:col-span-2',
  },
  {
    index: '02',
    title: 'Approval-gated cohorts',
    body: 'Keep courses structured by reviewing learner enrollment requests before granting access, with built-in cohort attendance logs.',
    meta: 'Manual review · Attendance',
    span: 'md:col-span-1',
  },
  {
    index: '03',
    title: 'Quizzes & custom credentials',
    body: 'Gate completion behind final quizzes and upload existing certificate or badge artwork to extract fields and issue verified credentials.',
    meta: 'Final quiz · Custom design upload',
    span: 'md:col-span-1',
  },
  {
    index: '04',
    title: 'RTMP live stage & replays',
    body: 'Broadcast live workshops directly inside Forge or push from external encoders over RTMP ingest with real-time learner chat.',
    meta: 'RTMP ingest · Live chat · Replay links',
    span: 'md:col-span-2',
  },
];

const NAV_LINKS = [
  { label: 'Programs', href: '#programs' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Live Events', href: '#events' },
  { label: 'For Organizations', href: '#organizations' },
];

export const LandingView: React.FC<LandingViewProps> = ({
  programs,
  liveEvents,
  theme,
  onToggleTheme,
  onEnterCampus,
  onOpenProgram,
  onOpenEvents,
  onOpenLiveEvent,
  onSignIn,
  onOpenOrgPortal,
}) => {
  const [selectedTrack, setSelectedTrack] = useState<string>('All');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const tracks = useMemo(() => {
    const unique = Array.from(new Set(programs.map((p) => p.track).filter(Boolean)));
    return ['All', ...unique];
  }, [programs]);

  const filteredPrograms = useMemo(() => {
    if (selectedTrack === 'All') return programs;
    return programs.filter((p) => p.track === selectedTrack);
  }, [programs, selectedTrack]);

  const upcomingEvents = useMemo(
    () =>
      liveEvents
        .filter((e) => e.status === 'live' || e.status === 'scheduled')
        .slice(0, 3),
    [liveEvents]
  );

  const featuredProgram = programs[0];
  const activeEventsCount = upcomingEvents.length;

  const scrollToSection = (href: string) => {
    setMobileMenuOpen(false);
    const id = href.replace('#', '');
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7FB] dark:bg-[#0D0E14] text-[#0F111A] dark:text-[#F1F3F9]">
      {/* Sticky 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 h-16 bg-[#F6F7FB]/85 dark:bg-[#0D0E14]/85 backdrop-blur-md border-b border-slate-200 dark:border-[#222536]">
        <div className="max-w-7xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-6">
          {/* Zone 1: Clean Brand Lockup */}
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 shrink-0 whitespace-nowrap focus:outline-none"
          >
            <img
              src="/assets/aistudio/Forge_icon_2b797827.png"
              alt="Forge"
              className="w-7 h-7 rounded-md object-cover shrink-0"
            />
            <span className="font-display text-lg font-bold tracking-tight text-[#0F111A] dark:text-white">
              Forge
            </span>
          </button>

          {/* Zone 2: Concise Single-Line Navigation */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(link.href);
                }}
                className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#0F111A] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action (+ mobile menu toggle on small screens) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onSignIn}
              className="px-4 py-2 rounded-lg bg-[#0F111A] dark:bg-white text-white dark:text-[#0D0E14] text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              Sign in
            </button>
            <button
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#191C2B] shrink-0"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-[#222536] bg-[#F6F7FB] dark:bg-[#0D0E14] px-5 py-4 flex flex-col gap-3">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(link.href);
                }}
                className="py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-[#5045C8] dark:hover:text-[#BDC845]"
              >
                {link.label}
              </a>
            ))}
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onEnterCampus();
              }}
              className="mt-1 py-2 text-left text-sm font-semibold text-[#5045C8] dark:text-[#BDC845]"
            >
              Enter campus →
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-12 pb-14 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-8">
              <div className="space-y-6">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5045C8] dark:text-[#BDC845]">
                  Applied AI & Business Campus
                </p>

                <h1
                  className="font-display font-bold tracking-tight text-[#0F111A] dark:text-white leading-[1.05]"
                  style={{
                    fontSize: 'clamp(2.3rem, 4.4vw, 3.75rem)',
                    textWrap: 'balance',
                  }}
                >
                  Practical AI training built for real teams and schools.
                </h1>

                <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
                  Study through short video and reading lessons in five languages, join RTMP live
                  workshops, complete final quizzes, and earn verified certificates issued by
                  approved trainers and organizations.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    onClick={onEnterCampus}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#5045C8] hover:bg-[#4339B0] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Enter campus</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                  <button
                    onClick={() => scrollToSection('#programs')}
                    className="inline-flex items-center gap-1.5 px-2 py-2 text-sm font-semibold text-[#0F111A] dark:text-white hover:text-[#5045C8] dark:hover:text-[#BDC845] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Browse programs</span>
                  </button>
                </div>
              </div>

              {/* Institutional Secondary Path */}
              <div className="pt-6 border-t border-slate-200 dark:border-[#222536] flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  Registering a company, university, or training institute?
                </p>
                <button
                  onClick={onOpenOrgPortal}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F111A] dark:text-white hover:text-[#5045C8] dark:hover:text-[#BDC845] transition-colors whitespace-nowrap shrink-0"
                >
                  <Building2 className="w-4 h-4 shrink-0 text-[#5045C8] dark:text-[#BDC845]" />
                  <span>Company / Educational Institute</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>
            </div>

            {/* Right Visual Column */}
            <div className="lg:col-span-6 flex">
              <div className="relative w-full min-h-[320px] lg:min-h-[460px] rounded-2xl overflow-hidden border border-slate-200 dark:border-[#222536] bg-[#121420] flex items-end">
                <MediaThumb
                  src={IMAGES.hero}
                  alt="Forge Virtual Campus learning studio"
                  className="absolute inset-0 w-full h-full"
                  imgClassName="object-center object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C14]/90 via-[#0B0C14]/35 to-transparent" />
                {featuredProgram && (
                  <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div className="space-y-1.5 max-w-md">
                      <p className="text-xs font-medium text-[#BDC845]">
                        Featured program · {featuredProgram.level}
                      </p>
                      <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
                        {featuredProgram.title}
                      </h2>
                      <p className="text-xs text-slate-300">
                        {featuredProgram.instructor} · {featuredProgram.durationLabel}
                      </p>
                    </div>
                    <button
                      onClick={() => onOpenProgram(featuredProgram)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white text-[#0D0E14] text-xs font-semibold hover:bg-[#BDC845] transition-colors whitespace-nowrap shrink-0 self-start sm:self-end"
                    >
                      <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                      <span>Preview course</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Live Platform Snapshot Strip (Real Forge Values Only) */}
        <section className="border-y border-slate-200 dark:border-[#222536] bg-white dark:bg-[#11131D]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-[#222536]">
            <div className="py-7 pr-6 lg:px-6 lg:first:pl-0">
              <p className="font-display text-3xl sm:text-4xl font-bold text-[#0F111A] dark:text-white tabular-nums tracking-tight">
                {programs.length}
              </p>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Active programs live on campus
              </p>
            </div>
            <div className="py-7 pl-6 lg:px-6">
              <p className="font-display text-3xl sm:text-4xl font-bold text-[#0F111A] dark:text-white tabular-nums tracking-tight">
                {activeEventsCount}
              </p>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Upcoming & live workshop events
              </p>
            </div>
            <div className="py-7 pr-6 lg:px-6">
              <p className="font-display text-3xl sm:text-4xl font-bold text-[#0F111A] dark:text-white tabular-nums tracking-tight">
                5
              </p>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Languages (EN · UR · TR · PS · AR)
              </p>
            </div>
            <div className="py-7 pl-6 lg:px-6 lg:last:pr-0">
              <p className="font-display text-3xl sm:text-4xl font-bold text-[#0F111A] dark:text-white tabular-nums tracking-tight">
                10,000
              </p>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Words supported per reading lesson
              </p>
            </div>
          </div>
        </section>

        {/* Programs Showcase */}
        <section id="programs" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-24 scroll-mt-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5045C8] dark:text-[#BDC845]">
                Programs
              </p>
              <h2
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F111A] dark:text-white"
                style={{ textWrap: 'balance' }}
              >
                Courses published live by Forge, trainers, and partner institutions.
              </h2>
            </div>

            {tracks.length > 2 && (
              <div className="flex flex-wrap items-center gap-2">
                {tracks.map((track) => {
                  const active = selectedTrack === track;
                  return (
                    <button
                      key={track}
                      onClick={() => setSelectedTrack(track)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                        active
                          ? 'bg-[#0F111A] text-white border-[#0F111A] dark:bg-[#BDC845] dark:text-[#0D0E14] dark:border-[#BDC845]'
                          : 'bg-transparent border-slate-300 dark:border-[#2A2E42] text-slate-600 dark:text-slate-300 hover:border-[#5045C8]'
                      }`}
                    >
                      {track}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {filteredPrograms.length === 1 ? (
            <article
              onClick={() => onOpenProgram(filteredPrograms[0])}
              className="group cursor-pointer rounded-2xl overflow-hidden bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] hover:border-[#5045C8] dark:hover:border-[#5045C8] transition-colors grid grid-cols-1 lg:grid-cols-12"
            >
              <div className="lg:col-span-6 min-h-[260px] lg:min-h-[340px] relative">
                <MediaThumb
                  src={filteredPrograms[0].image || IMAGES.aiInnovation}
                  alt={filteredPrograms[0].title}
                  className="w-full h-full"
                />
              </div>
              <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {filteredPrograms[0].track} · {filteredPrograms[0].level} ·{' '}
                    {filteredPrograms[0].durationLabel}
                  </p>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F111A] dark:text-white group-hover:text-[#5045C8] dark:group-hover:text-[#BDC845] transition-colors">
                    {filteredPrograms[0].title}
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                    {filteredPrograms[0].description}
                  </p>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Outcome: {filteredPrograms[0].outcome}
                  </p>
                </div>
                <div className="pt-5 border-t border-slate-200 dark:border-[#222536] flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F111A] dark:text-white truncate">
                      {filteredPrograms[0].instructor}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {filteredPrograms[0].orgName || filteredPrograms[0].instructorRole}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5045C8] dark:text-[#BDC845] whitespace-nowrap shrink-0">
                    <span>Open program</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </div>
            </article>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPrograms.map((program) => (
                <article
                  key={program.id}
                  onClick={() => onOpenProgram(program)}
                  className="group cursor-pointer rounded-2xl overflow-hidden bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] hover:border-[#5045C8] dark:hover:border-[#5045C8] transition-colors flex flex-col"
                >
                  <div className="h-48 w-full relative overflow-hidden">
                    <MediaThumb
                      src={program.image || IMAGES.aiInnovation}
                      alt={program.title}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                    <div className="space-y-2.5">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {program.track} · {program.level} · {program.durationLabel}
                      </p>
                      <h3 className="font-display text-lg font-bold tracking-tight text-[#0F111A] dark:text-white group-hover:text-[#5045C8] dark:group-hover:text-[#BDC845] transition-colors line-clamp-2">
                        {program.title}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                        {program.description}
                      </p>
                    </div>
                    <div className="pt-4 border-t border-slate-200 dark:border-[#222536] flex items-center justify-between gap-3">
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                        {program.orgName || program.instructor}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5045C8] dark:text-[#BDC845] whitespace-nowrap shrink-0">
                        <span>Open</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* How Forge Works — Asymmetric Bento Capabilities */}
        <section
          id="how-it-works"
          className="border-y border-slate-200 dark:border-[#222536] bg-white dark:bg-[#11131D] py-16 lg:py-24 scroll-mt-20"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="max-w-2xl space-y-3 mb-12">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5045C8] dark:text-[#BDC845]">
                How it works
              </p>
              <h2
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F111A] dark:text-white"
                style={{ textWrap: 'balance' }}
              >
                One campus engineered for structured learning, live delivery, and verified credentials.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {CAPABILITIES.map((cap) => (
                <div
                  key={cap.index}
                  className={`${cap.span} rounded-2xl p-7 sm:p-8 bg-[#F6F7FB] dark:bg-[#141622] border border-slate-200 dark:border-[#222536] flex flex-col justify-between gap-6`}
                >
                  <div className="space-y-3">
                    <span className="font-mono text-xs font-semibold text-[#5045C8] dark:text-[#BDC845] tabular-nums">
                      {cap.index}
                    </span>
                    <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0F111A] dark:text-white">
                      {cap.title}
                    </h3>
                    <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                      {cap.body}
                    </p>
                  </div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {cap.meta}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Live Events Showcase (Real Firestore Events) */}
        <section id="events" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-24 scroll-mt-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5045C8] dark:text-[#BDC845]">
                Live Stage
              </p>
              <h2
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F111A] dark:text-white"
                style={{ textWrap: 'balance' }}
              >
                Upcoming workshops, masterclasses, and live Q&A sessions.
              </h2>
            </div>
            <button
              onClick={onOpenEvents}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F111A] dark:text-white hover:text-[#5045C8] dark:hover:text-[#BDC845] transition-colors whitespace-nowrap shrink-0 self-start sm:self-end"
            >
              <span>View live calendar</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {upcomingEvents.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-[#222536] bg-white dark:bg-[#141622] p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="flex items-start gap-4 max-w-xl">
                <Calendar className="w-5 h-5 text-[#5045C8] dark:text-[#BDC845] mt-0.5 shrink-0" />
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-semibold text-[#0F111A] dark:text-white">
                    No live sessions scheduled right now
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Approved trainers and partner organizations publish new RTMP workshops and live Q&A rooms directly inside the Live Events calendar.
                  </p>
                </div>
              </div>
              <button
                onClick={onOpenEvents}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5045C8] dark:text-[#BDC845] whitespace-nowrap shrink-0 self-start sm:self-center"
              >
                <span>Open events</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {upcomingEvents.map((event) => (
                <article
                  key={event.id}
                  onClick={() => onOpenLiveEvent(event)}
                  className="group cursor-pointer rounded-2xl overflow-hidden bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] hover:border-[#5045C8] transition-colors flex flex-col"
                >
                  <div className="h-40 w-full relative overflow-hidden">
                    <MediaThumb
                      src={event.image || IMAGES.aiAgents}
                      alt={event.title}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        <span
                          className={
                            event.status === 'live'
                              ? 'font-semibold text-rose-600 dark:text-rose-400'
                              : ''
                          }
                        >
                          {event.status === 'live' ? 'Live now' : 'Scheduled'}
                        </span>
                        {' · '}
                        {event.category} · {event.dateLabel}
                      </p>
                      <h3 className="font-display text-lg font-bold tracking-tight text-[#0F111A] dark:text-white group-hover:text-[#5045C8] dark:group-hover:text-[#BDC845] transition-colors line-clamp-2">
                        {event.title}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                        {event.summary}
                      </p>
                    </div>
                    <div className="pt-4 border-t border-slate-200 dark:border-[#222536] flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {event.orgName || event.host}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5045C8] dark:text-[#BDC845] whitespace-nowrap shrink-0">
                        <span>{event.status === 'live' ? 'Join stage' : 'View'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* For Companies & Educational Institutes (Founderz Frontierz-style high-contrast callout) */}
        <section id="organizations" className="max-w-7xl mx-auto px-5 sm:px-8 pb-20 lg:pb-28 scroll-mt-20">
          <div className="rounded-3xl overflow-hidden bg-[#10121C] text-white border border-[#222536] grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-8 sm:p-12 lg:p-14 flex flex-col justify-between gap-8">
              <div className="space-y-5">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#BDC845]">
                  For Teams & Institutions
                </p>
                <h2
                  className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white"
                  style={{ textWrap: 'balance' }}
                >
                  Run your own company academy or educational institute on Forge.
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                  Register with any company, university, or personal email and submit your
                  organization details for admin approval. Once verified, manage multiple trainers,
                  review student enrollments, upload custom certificates and badges, and broadcast
                  RTMP live sessions under your brand.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-5">
                  <button
                    onClick={onOpenOrgPortal}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#BDC845] hover:bg-[#CBD652] text-[#0D0E14] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Company / Educational Institute</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                  <button
                    onClick={onSignIn}
                    className="text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    Teaching independently? Open Trainer Studio →
                  </button>
                </div>
                <p className="text-xs text-slate-400">
                  Admin-approved access · Multiple trainer seats · Custom certificates & badges
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-full">
              <MediaThumb
                src={IMAGES.responsibleAi}
                alt="Partner organizations and educational institutes on Forge"
                className="w-full h-full"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#10121C]/60 via-transparent to-transparent hidden lg:block" />
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-[#222536] bg-white dark:bg-[#0D0E14]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-2.5 shrink-0">
            <img
              src="/assets/aistudio/Forge_icon_2b797827.png"
              alt="Forge"
              className="w-6 h-6 rounded object-cover"
            />
            <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
              © 2026 Forge
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(link.href);
                }}
                className="hover:text-[#0F111A] dark:hover:text-white transition-colors whitespace-nowrap"
              >
                {link.label}
              </a>
            ))}
            <button
              onClick={onEnterCampus}
              className="hover:text-[#0F111A] dark:hover:text-white transition-colors whitespace-nowrap"
            >
              Campus
            </button>
          </div>

          <button
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#222536] text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-[#5045C8] transition-colors whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" />
                <span>Dark</span>
              </>
            )}
          </button>
        </div>
      </footer>
    </div>
  );
};
