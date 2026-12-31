import { useCallback, useEffect, useMemo, useState } from 'react';
import { Menu, Play, ShieldCheck } from 'lucide-react';
import { PROGRAMS } from './data/curriculum';
import { BUILT_IN_QUIZZES, getDefaultCertificateTemplate } from './data/quizzes';
import { useCampusData } from './hooks/useCampusData';
import { useTrainerAdmin } from './hooks/useTrainerAdmin';
import { useLiveEvents } from './hooks/useLiveEvents';
import {
  CertificateTemplate,
  CourseQuiz,
  CourseVideo,
  Lesson,
  LiveEvent,
  NavSection,
  Program,
  TrainerCourse,
} from './types/campus';
import { mapTrainerCourseToProgram } from './utils/courseAdapter';
import { CampusSidebar } from './components/CampusSidebar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeView } from './components/HomeView';
import { ProgramsView } from './components/ProgramsView';
import { LessonPlayerView } from './components/LessonPlayerView';
import { EventsView } from './components/EventsView';
import { CommunityView } from './components/CommunityView';
import { ToolkitView } from './components/ToolkitView';
import { CertificatesView } from './components/CertificatesView';
import { TeamAnalyticsView } from './components/TeamAnalyticsView';
import { AdminPanelView } from './components/AdminPanelView';
import { TrainerStudioView } from './components/TrainerStudioView';
import { LoginView } from './components/LoginView';
import { OrgLoginView } from './components/OrgLoginView';
import { OrgPortalView } from './components/OrgPortalView';
import { OrgPendingView } from './components/OrgPendingView';
import { LiveStageModal } from './components/LiveStageModal';
import { LandingView } from './components/LandingView';
import { ProfileEditModal } from './components/ProfileEditModal';

const SECTION_TITLES: Record<NavSection, string> = {
  home: 'Virtual Campus',
  programs: 'Programs',
  events: 'Live Events',
  community: 'Community',
  toolkit: 'Toolkit',
  certificates: 'Certificates',
  trainer: 'Trainer Studio',
  admin: 'Admin Panel',
  team: 'Team Analytics',
};

function isOrgLoginRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.pathname === '/org-login' ||
    window.location.hash === '#/org-login' ||
    window.location.pathname === '/org'
  );
}

function isLoginRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname === '/login' || window.location.hash === '#/login';
}

function CampusShell() {
  const campus = useCampusData();
  const rbac = useTrainerAdmin(campus.authReady, campus.user, campus.showToast);
  const live = useLiveEvents(campus.authReady, campus.user, campus.showToast);
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showLogin, setShowLogin] = useState<boolean>(isLoginRoute);
  const [showOrgLogin, setShowOrgLogin] = useState<boolean>(isOrgLoginRoute);
  const [showLanding, setShowLanding] = useState<boolean>(true);
  const [portalPreviewCampus, setPortalPreviewCampus] = useState(false);
  const [activeStageEventId, setActiveStageEventId] = useState<string | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const activeStageEvent = useMemo(
    () => (activeStageEventId ? live.liveEvents.find((e) => e.id === activeStageEventId) || null : null),
    [activeStageEventId, live.liveEvents]
  );

  const canManageLiveEvents = Boolean(
    rbac.isAdmin || rbac.trainerStatus === 'approved' || rbac.isOrgOwner
  );

  const buildLiveEventsProps = useCallback(
    (eventsList: LiveEvent[]) => ({
      events: eventsList,
      streamConfig: live.streamConfig,
      onProvisionRtmp: live.provisionRtmpStream,
      onCreateEvent: live.createLiveEvent,
      onUpdateStatus: live.updateLiveEventStatus,
      onUpdatePlayback: live.updateLiveEventPlayback,
      onLoadBroadcastConfig: live.loadBroadcastConfig,
      onSaveBroadcastConfig: live.saveBroadcastConfig,
      onDeleteEvent: live.deleteLiveEvent,
      onOpenStage: (evt: LiveEvent) => setActiveStageEventId(evt.id),
    }),
    [live]
  );

  const [activePlayer, setActivePlayer] = useState<{
    program: Program;
    lesson: Lesson;
  } | null>(null);
  const [trainerVideosByCourse, setTrainerVideosByCourse] = useState<
    Record<string, CourseVideo[]>
  >({});
  const [trainerQuizzesByCourse, setTrainerQuizzesByCourse] = useState<
    Record<string, CourseQuiz | null>
  >({});
  const [trainerTemplatesByCourse, setTrainerTemplatesByCourse] = useState<
    Record<string, CertificateTemplate | null>
  >({});
  const [loadingTrainerVideos, setLoadingTrainerVideos] = useState(false);

  const enrichedBuiltInPrograms = useMemo<Program[]>(() => {
    return PROGRAMS.map((p) => ({
      ...p,
      quiz: BUILT_IN_QUIZZES[p.id],
      certificateTemplate: getDefaultCertificateTemplate(
        p.id,
        p.title,
        p.instructor,
        'Forge',
        'forge'
      ),
    }));
  }, []);

  const allPrograms = useMemo<Program[]>(() => {
    const mappedTrainerPrograms = rbac.publicCourses.map((course) =>
      mapTrainerCourseToProgram(
        course,
        trainerVideosByCourse[course.id] || [],
        trainerQuizzesByCourse[course.id] || null,
        trainerTemplatesByCourse[course.id] || null
      )
    );
    return [...enrichedBuiltInPrograms, ...mappedTrainerPrograms];
  }, [
    enrichedBuiltInPrograms,
    rbac.publicCourses,
    trainerVideosByCourse,
    trainerQuizzesByCourse,
    trainerTemplatesByCourse,
  ]);

  const getUnifiedProgramProgress = useCallback(
    (programId: string) => {
      const builtIn = PROGRAMS.some((p) => p.id === programId);
      if (builtIn) return campus.getProgramProgress(programId);
      const program = allPrograms.find((p) => p.id === programId);
      if (!program) return { completed: 0, total: 0, percent: 0 };
      const allLessons = program.modules.flatMap((m) => m.lessons);
      const completed = allLessons.filter(
        (l) => campus.progress[`${programId}_${l.id}`]?.completed
      ).length;
      const total = allLessons.length;
      return {
        completed,
        total,
        percent: total > 0 ? Math.round((completed / total) * 100) : 0,
      };
    },
    [allPrograms, campus]
  );

  const openLoginPage = () => {
    setShowOrgLogin(false);
    setShowLogin(true);
    if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
      window.history.pushState(null, '', '/login');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const closeLoginPage = () => {
    setShowLogin(false);
    if (typeof window !== 'undefined' && window.location.pathname === '/login') {
      window.history.pushState(null, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const openOrgLoginPage = () => {
    setShowLogin(false);
    setPortalPreviewCampus(false);
    setShowOrgLogin(true);
    if (typeof window !== 'undefined' && window.location.pathname !== '/org-login') {
      window.history.pushState(null, '', '/org-login');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const closeOrgLoginPage = () => {
    setShowOrgLogin(false);
    if (typeof window !== 'undefined' && isOrgLoginRoute()) {
      window.history.pushState(null, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  useEffect(() => {
    const onPopState = () => {
      setShowLogin(isLoginRoute());
      setShowOrgLogin(isOrgLoginRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Once signed in via /login, leave login page
  useEffect(() => {
    if (campus.isCloudActive && showLogin) {
      closeLoginPage();
    }
  }, [campus.isCloudActive, showLogin]);

  // Once an org owner signs in & profile loads, route straight into OrgPortalView or status screen (NO learner dashboard)
  useEffect(() => {
    if (campus.isCloudActive && rbac.orgLoaded && rbac.hasOrgProfile && showOrgLogin) {
      setShowOrgLogin(false);
      setPortalPreviewCampus(false);
      if (typeof window !== 'undefined' && window.location.pathname !== '/org') {
        window.history.pushState(null, '', '/org');
      }
    }
  }, [campus.isCloudActive, rbac.orgLoaded, rbac.hasOrgProfile, showOrgLogin]);

  const handleOpenLesson = (program: Program, lesson: Lesson) => {
    setActivePlayer({ program, lesson });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTrainerCourse = async (course: TrainerCourse) => {
    const cachedVideos = trainerVideosByCourse[course.id] || [];
    const cachedQuiz = trainerQuizzesByCourse[course.id] || null;
    const cachedTemplate = trainerTemplatesByCourse[course.id] || null;
    const initialProgram = mapTrainerCourseToProgram(
      course,
      cachedVideos,
      cachedQuiz,
      cachedTemplate
    );
    setActivePlayer({
      program: initialProgram,
      lesson: initialProgram.modules[0].lessons[0],
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });

    setLoadingTrainerVideos(true);
    try {
      const [freshVideos, freshQuiz, freshTemplate] = await Promise.all([
        rbac.loadCourseVideos(course.id),
        rbac.loadCourseQuiz(course.id),
        rbac.loadCertificateTemplate(course.id),
        rbac.refreshMyEnrollmentStatus(course.id),
      ]);
      setTrainerVideosByCourse((prev) => ({ ...prev, [course.id]: freshVideos }));
      setTrainerQuizzesByCourse((prev) => ({ ...prev, [course.id]: freshQuiz }));
      setTrainerTemplatesByCourse((prev) => ({ ...prev, [course.id]: freshTemplate }));

      const hydratedProgram = mapTrainerCourseToProgram(
        course,
        freshVideos,
        freshQuiz,
        freshTemplate
      );
      setActivePlayer((current) => {
        if (!current || current.program.id !== course.id) return current;
        return {
          program: hydratedProgram,
          lesson: hydratedProgram.modules[0].lessons[0],
        };
      });
    } finally {
      setLoadingTrainerVideos(false);
    }
  };

  const handleNavigate = (section: NavSection) => {
    setActivePlayer(null);
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const defaultResumeLesson = enrichedBuiltInPrograms[0].modules[0].lessons[0];

  const headerBreadcrumb = activePlayer
    ? `${activePlayer.program.shortTitle} / ${activePlayer.lesson.title}`
    : SECTION_TITLES[activeSection];

  useEffect(() => {
    const pushContext = () => {
      window.BouniCall?.setContext?.({
        page: activePlayer
          ? `${activePlayer.lesson.title} — ${activePlayer.program.title} | Forge`
          : `${SECTION_TITLES[activeSection]} | Forge`,
        activeSection,
        activeProgram: activePlayer
          ? {
              id: activePlayer.program.id,
              title: activePlayer.program.title,
              track: activePlayer.program.track,
              level: activePlayer.program.level,
              instructor: activePlayer.program.instructor,
            }
          : null,
        activeLesson: activePlayer
          ? {
              id: activePlayer.lesson.id,
              title: activePlayer.lesson.title,
              duration: activePlayer.lesson.durationLabel,
              type: activePlayer.lesson.type,
              summary: activePlayer.lesson.summary,
            }
          : null,
        catalog: allPrograms.map((p) => ({
          id: p.id,
          title: p.title,
          track: p.track,
          level: p.level,
          duration: p.durationLabel,
          instructor: p.instructor,
          description: p.description,
          isTrainerCourse: Boolean(p.isTrainerCourse),
          progressPercent: getUnifiedProgramProgress(p.id).percent,
        })),
        upcomingEvents: live.liveEvents
          .filter((e) => e.status === 'live' || e.status === 'scheduled')
          .map((e) => ({
            id: e.id,
            title: e.title,
            date: e.dateLabel,
            host: e.host,
            category: e.category,
            status: e.status,
          })),
        toolkit: live.toolkitItems.map((t) => ({
          id: t.id,
          title: t.title,
          category: t.category,
          roleFit: t.roleFit,
        })),
        learnerStats: {
          completedLessons: campus.completedLessonsCount,
          totalLessons: campus.totalLessonsCount,
          totalXp: campus.totalXp,
          streakDays: campus.profile.streakDays,
          certificatesEarned: campus.certificates.length,
        },
      });
    };

    pushContext();
    const timer = window.setTimeout(pushContext, 1200);
    return () => window.clearTimeout(timer);
  }, [
    activeSection,
    activePlayer,
    allPrograms,
    live.liveEvents,
    live.toolkitItems,
    campus.completedLessonsCount,
    campus.totalLessonsCount,
    campus.totalXp,
    campus.profile.streakDays,
    campus.certificates.length,
    getUnifiedProgramProgress,
  ]);

  // 0. Wait cleanly while an authenticated user's Company / Educational Institute profile loads
  // (prevents flashing the blank registration form before showing their saved request or portal)
  if (
    campus.isCloudActive &&
    !rbac.orgLoaded &&
    (showOrgLogin || isOrgLoginRoute())
  ) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F7FB] dark:bg-[#0D0E14] p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-8 h-8 rounded-full border-2 border-[#5045C8] border-t-transparent animate-spin" />
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Loading your Company / Educational Institute status...
          </p>
        </div>
      </div>
    );
  }

  // 1. Dedicated Company / Educational Institute Registration & Login Page
  if (showOrgLogin && !(campus.isCloudActive && rbac.hasOrgProfile)) {
    return (
      <OrgLoginView
        theme={campus.theme}
        onToggleTheme={campus.toggleTheme}
        isSignedIn={campus.isCloudActive}
        isEmailUnverified={campus.isEmailUnverified}
        userEmail={campus.user?.email || undefined}
        isSigningIn={campus.isSigningIn}
        authError={campus.authError}
        onGoogleSignIn={campus.handleSignIn}
        onEmailSignUp={campus.handleEmailSignUp}
        onEmailSignIn={campus.handleEmailSignIn}
        onResendVerification={campus.handleResendVerification}
        onRefreshVerification={campus.handleRefreshEmailVerification}
        onResetPassword={campus.handleResetPassword}
        onSignOut={campus.handleSignOut}
        onRegisterOrg={async (input) => {
          const ok = await rbac.registerOrganization(input);
          if (ok) {
            setShowOrgLogin(false);
            setPortalPreviewCampus(false);
            if (typeof window !== 'undefined') {
              window.history.pushState(null, '', '/org');
            }
          }
          return ok;
        }}
        onBackToLearnerLogin={openLoginPage}
        onBackToCampus={closeOrgLoginPage}
      />
    );
  }

  // 2a. Pending / Rejected / Suspended Company or Educational Institute Status & Edit View (NO portal or learner dashboard!)
  if (
    campus.isCloudActive &&
    rbac.hasOrgProfile &&
    rbac.organization &&
    !rbac.isOrgOwner &&
    !portalPreviewCampus
  ) {
    return (
      <>
        <OrgPendingView
          organization={rbac.organization}
          onUpdateOrganization={rbac.updateOrganization}
          onBrowseCampus={() => {
            setPortalPreviewCampus(true);
            if (typeof window !== 'undefined') {
              window.history.pushState(null, '', '/');
            }
          }}
          onSignOut={() => {
            setPortalPreviewCampus(false);
            void campus.handleSignOut();
          }}
        />
        {campus.toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-lg bg-[#0F111A] dark:bg-white text-white dark:text-[#0F111A] text-xs font-medium shadow-xl border border-white/10 dark:border-black/10"
          >
            {campus.toast}
          </div>
        )}
      </>
    );
  }

  // 2b. Dedicated School / Company Portal (NO learner dashboard!)
  if (campus.isCloudActive && rbac.isOrgOwner && rbac.organization && !portalPreviewCampus) {
    return (
      <>
        <OrgPortalView
          organization={rbac.organization}
          orgTrainers={rbac.orgTrainers}
          myCourses={rbac.myCourses}
          theme={campus.theme}
          onToggleTheme={campus.toggleTheme}
          onUpdateOrganization={rbac.updateOrganization}
          onAddOrgTrainer={rbac.addOrgTrainer}
          onUpdateOrgTrainerStatus={rbac.updateOrgTrainerStatus}
          onDeleteOrgTrainer={rbac.deleteOrgTrainer}
          onCreateCourse={rbac.createCourse}
          onUpdateCourse={rbac.updateCourse}
          onDeleteCourse={rbac.deleteCourse}
          onLoadVideos={rbac.loadCourseVideos}
          onAddVideo={rbac.addCourseVideo}
          onUpdateVideo={rbac.updateCourseVideo}
          onDeleteVideo={rbac.deleteCourseVideo}
          onLoadEnrollments={rbac.loadEnrollments}
          onRegisterStudent={rbac.registerStudent}
          onReviewEnrollment={rbac.reviewEnrollment}
          onRemoveEnrollment={rbac.removeEnrollment}
          onLoadAttendance={rbac.loadAttendance}
          onSaveAttendanceBatch={rbac.saveAttendanceBatch}
          onLoadQuiz={rbac.loadCourseQuiz}
          onSaveQuiz={rbac.saveCourseQuiz}
          onLoadCertTemplate={rbac.loadCertificateTemplate}
          onSaveCertTemplate={rbac.saveCertificateTemplate}
          onSignOut={() => {
            setPortalPreviewCampus(false);
            void campus.handleSignOut();
          }}
          onSwitchToCampus={() => {
            setPortalPreviewCampus(true);
            if (typeof window !== 'undefined') {
              window.history.pushState(null, '', '/');
            }
          }}
          profileDisplayName={campus.profile.displayName}
          profileEmail={campus.profile.email}
          onEditProfile={() => setProfileModalOpen(true)}
          liveEventsProps={buildLiveEventsProps(live.myHostedEvents)}
        />
        {activeStageEvent && (
          <LiveStageModal
            event={activeStageEvent}
            isSignedIn={campus.isCloudActive}
            authorName={rbac.organization.name}
            authorRole={rbac.organization.orgType === 'school' ? 'Partner School' : 'Partner Company'}
            onClose={() => setActiveStageEventId(null)}
            onSignIn={openLoginPage}
            subscribeLiveChat={live.subscribeLiveChat}
            onSendChatMessage={live.sendLiveChatMessage}
          />
        )}
        <ProfileEditModal
          open={profileModalOpen}
          profile={campus.profile}
          isCloudActive={campus.isCloudActive}
          accountRoleLabel={
            rbac.organization.orgType === 'school' ? 'Partner School' : 'Partner Company'
          }
          onClose={() => setProfileModalOpen(false)}
          onSave={campus.updateUserProfile}
        />
        {campus.toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-lg bg-[#0F111A] dark:bg-white text-white dark:text-[#0F111A] text-xs font-medium shadow-xl border border-white/10 dark:border-black/10"
          >
            {campus.toast}
          </div>
        )}
      </>
    );
  }

  // 3. Learner / Trainer Sign-In Page
  if (showLogin) {
    return (
      <LoginView
        theme={campus.theme}
        onToggleTheme={campus.toggleTheme}
        isSigningIn={campus.isSigningIn}
        authError={campus.authError}
        onGoogleSignIn={campus.handleSignIn}
        onEnterGuest={() => {
          setShowLanding(false);
          closeLoginPage();
        }}
        onOpenOrgPortal={openOrgLoginPage}
      />
    );
  }

  // 3b. First-Entry Founderz-Style Showcase for Unauthenticated Visitors
  if (!campus.isCloudActive && showLanding) {
    return (
      <LandingView
        programs={allPrograms}
        liveEvents={live.liveEvents}
        theme={campus.theme}
        onToggleTheme={campus.toggleTheme}
        onEnterCampus={() => {
          setShowLanding(false);
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        onOpenProgram={(program) => {
          setShowLanding(false);
          if (program.isTrainerCourse && program.trainerCourse) {
            void handleOpenTrainerCourse(program.trainerCourse);
          } else if (program.modules[0]?.lessons[0]) {
            handleOpenLesson(program, program.modules[0].lessons[0]);
          }
        }}
        onOpenEvents={() => {
          setShowLanding(false);
          setActivePlayer(null);
          setActiveSection('events');
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        onOpenLiveEvent={(event) => {
          setShowLanding(false);
          setActivePlayer(null);
          setActiveSection('events');
          setActiveStageEventId(event.id);
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        onSignIn={openLoginPage}
        onOpenOrgPortal={openOrgLoginPage}
      />
    );
  }

  const canBypassGateForActive = Boolean(
    activePlayer?.program.isTrainerCourse &&
      (rbac.isAdmin ||
        (campus.user?.uid &&
          activePlayer.program.trainerCourse?.trainerUid === campus.user.uid))
  );

  // 4. Learner / Trainer / Admin Virtual Campus
  return (
    <div className="min-h-screen flex bg-[#F6F7FB] dark:bg-[#0D0E14] text-[#0F111A] dark:text-[#F1F3F9]">
      <CampusSidebar
        activeSection={activeSection}
        onSelect={handleNavigate}
        profile={campus.profile}
        isCloudActive={campus.isCloudActive}
        isSigningIn={campus.isSigningIn}
        onSignIn={openLoginPage}
        onSignOut={campus.handleSignOut}
        theme={campus.theme}
        onToggleTheme={campus.toggleTheme}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        certificatesCount={campus.certificates.length}
        isAdmin={rbac.isAdmin}
        trainerStatus={rbac.trainerStatus}
        pendingApplicationsCount={rbac.pendingApprovalsCount}
        onOpenOrgPortal={() => {
          if (rbac.hasOrgProfile) {
            setPortalPreviewCampus(false);
            if (typeof window !== 'undefined') {
              window.history.pushState(null, '', '/org');
            }
          } else {
            openOrgLoginPage();
          }
        }}
        onEditProfile={() => setProfileModalOpen(true)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Single-Row Top Header */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-8 flex items-center justify-between gap-6 bg-[#F6F7FB]/85 dark:bg-[#0D0E14]/85 backdrop-blur-md border-b border-slate-200 dark:border-[#222536]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#191C2B] shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-sm font-medium text-[#0F111A] dark:text-white truncate">
              {headerBreadcrumb}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {rbac.isAdmin && (
              <button
                onClick={() => handleNavigate('admin')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                  activeSection === 'admin' && !activePlayer
                    ? 'bg-[#0F111A] text-white border-[#0F111A] dark:bg-[#BDC845] dark:text-[#0D0E14] dark:border-[#BDC845]'
                    : 'bg-white dark:bg-[#141622] border-slate-200 dark:border-[#2A2E42] text-[#0F111A] dark:text-white hover:border-[#5045C8]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Admin</span>
                {rbac.pendingApprovalsCount > 0 && (
                  <span
                    className={`ml-0.5 px-1.5 py-0.5 rounded font-mono text-[10px] leading-none tabular-nums ${
                      activeSection === 'admin' && !activePlayer
                        ? 'bg-[#BDC845] text-[#0D0E14] dark:bg-[#0D0E14] dark:text-[#BDC845]'
                        : 'bg-amber-500/20 text-amber-700 dark:bg-[#BDC845] dark:text-[#0D0E14]'
                    }`}
                  >
                    {rbac.pendingApprovalsCount}
                  </span>
                )}
              </button>
            )}
            {!activePlayer && (
              <button
                onClick={() =>
                  handleOpenLesson(enrichedBuiltInPrograms[0], defaultResumeLesson)
                }
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Resume lesson</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 pt-6 sm:pt-8">
          {activePlayer ? (
            <LessonPlayerView
              program={activePlayer.program}
              lesson={activePlayer.lesson}
              progress={campus.progress}
              notes={campus.notes}
              bookmarks={campus.bookmarks}
              enrollmentStatus={
                activePlayer.program.isTrainerCourse
                  ? rbac.myEnrollmentStatuses[activePlayer.program.id] || 'none'
                  : 'approved'
              }
              canBypassGate={canBypassGateForActive}
              quizAttempt={campus.quizAttempts[activePlayer.program.id]}
              onSubmitQuiz={campus.submitQuizAttempt}
              onGoToCertificates={() => handleNavigate('certificates')}
              onBack={() => setActivePlayer(null)}
              onSelectLesson={handleOpenLesson}
              onToggleComplete={campus.toggleLessonComplete}
              onSaveExercise={campus.saveExerciseResponse}
              onAddNote={campus.addNote}
              onDeleteNote={campus.deleteNote}
              onToggleBookmark={campus.toggleBookmark}
              onEnrollCourse={rbac.selfEnrollInCourse}
              isLoadingTrainerVideos={loadingTrainerVideos}
              showToast={campus.showToast}
            />
          ) : activeSection === 'home' ? (
            <HomeView
              profile={campus.profile}
              programs={allPrograms}
              liveEvents={live.liveEvents}
              progress={campus.progress}
              completedLessonsCount={campus.completedLessonsCount}
              totalLessonsCount={campus.totalLessonsCount}
              totalLearningMinutes={campus.totalLearningMinutes}
              certificatesCount={campus.certificates.length}
              totalXp={campus.totalXp}
              getProgramProgress={getUnifiedProgramProgress}
              onOpenLesson={handleOpenLesson}
              onOpenTrainerCourse={handleOpenTrainerCourse}
              onOpenStage={(evt) => setActiveStageEventId(evt.id)}
              onNavigate={handleNavigate}
              rsvps={live.eventRsvps}
              onToggleRsvp={live.toggleLiveEventRsvp}
              theme={campus.theme}
            />
          ) : activeSection === 'programs' ? (
            <ProgramsView
              programs={allPrograms}
              getProgramProgress={getUnifiedProgramProgress}
              bookmarks={campus.bookmarks}
              enrollmentStatuses={rbac.myEnrollmentStatuses}
              onToggleBookmark={campus.toggleBookmark}
              onOpenLesson={handleOpenLesson}
              onOpenTrainerCourse={handleOpenTrainerCourse}
              onEnrollCourse={rbac.selfEnrollInCourse}
            />
          ) : activeSection === 'events' ? (
            <EventsView
              events={live.liveEvents}
              loading={!live.eventsLoaded}
              rsvps={live.eventRsvps}
              onToggleRsvp={live.toggleLiveEventRsvp}
              onOpenStage={(evt) => setActiveStageEventId(evt.id)}
              showToast={campus.showToast}
            />
          ) : activeSection === 'community' ? (
            <CommunityView
              posts={campus.communityPosts}
              likedPostIds={campus.likedPostIds}
              isCloudActive={campus.isCloudActive}
              onSignIn={openLoginPage}
              onCreatePost={campus.createCommunityPost}
              onToggleLike={campus.togglePostLike}
              onLoadComments={campus.loadComments}
              onAddComment={campus.addComment}
            />
          ) : activeSection === 'toolkit' ? (
            <ToolkitView
              items={live.toolkitItems}
              loading={!live.toolkitLoaded}
              canPublish={canManageLiveEvents}
              currentUid={campus.user?.uid}
              isAdmin={rbac.isAdmin}
              authorName={campus.profile.displayName}
              bookmarks={campus.bookmarks}
              onToggleBookmark={campus.toggleBookmark}
              onCreateItem={live.createToolkitItem}
              onDeleteItem={live.deleteToolkitItem}
              showToast={campus.showToast}
            />
          ) : activeSection === 'certificates' ? (
            <CertificatesView
              programs={allPrograms}
              certificates={campus.certificates}
              quizAttempts={campus.quizAttempts}
              getProgramProgress={getUnifiedProgramProgress}
              onOpenLesson={handleOpenLesson}
              showToast={campus.showToast}
            />
          ) : activeSection === 'trainer' ? (
            <TrainerStudioView
              isSignedIn={campus.isCloudActive}
              onSignIn={openLoginPage}
              application={rbac.myApplication}
              myCourses={rbac.myCourses}
              assignedOrgs={rbac.assignedOrgs}
              onSubmitApplication={rbac.submitApplication}
              onCreateCourse={rbac.createCourse}
              onUpdateCourse={rbac.updateCourse}
              onAssignCourseToOrg={rbac.assignCourseToOrg}
              onDeleteCourse={rbac.deleteCourse}
              onLoadVideos={rbac.loadCourseVideos}
              onAddVideo={rbac.addCourseVideo}
              onUpdateVideo={rbac.updateCourseVideo}
              onDeleteVideo={rbac.deleteCourseVideo}
              onLoadEnrollments={rbac.loadEnrollments}
              onRegisterStudent={rbac.registerStudent}
              onReviewEnrollment={rbac.reviewEnrollment}
              onRemoveEnrollment={rbac.removeEnrollment}
              onLoadAttendance={rbac.loadAttendance}
              onSaveAttendanceBatch={rbac.saveAttendanceBatch}
              onLoadQuiz={rbac.loadCourseQuiz}
              onSaveQuiz={rbac.saveCourseQuiz}
              onLoadCertTemplate={rbac.loadCertificateTemplate}
              onSaveCertTemplate={rbac.saveCertificateTemplate}
              liveEventsProps={buildLiveEventsProps(live.myHostedEvents)}
            />
          ) : activeSection === 'admin' ? (
            <AdminPanelView
              isAdmin={rbac.isAdmin}
              applications={rbac.allApplications}
              organizations={rbac.allOrganizations}
              courses={rbac.adminAllCourses}
              onReviewApplication={rbac.reviewApplication}
              onReviewOrganization={rbac.reviewOrganizationStatus}
              onUpdateCourse={rbac.updateCourse}
              onDeleteCourse={rbac.deleteCourse}
              liveEventsProps={buildLiveEventsProps(live.liveEvents)}
            />
          ) : (
            <TeamAnalyticsView
              theme={campus.theme}
              programs={allPrograms}
              liveEvents={live.liveEvents}
              communityPosts={campus.communityPosts}
              organizations={rbac.allOrganizations}
              applications={rbac.allApplications}
              certificatesCount={campus.certificates.length}
              completedLessonsCount={campus.completedLessonsCount}
              getProgramProgress={getUnifiedProgramProgress}
            />
          )}
        </main>
      </div>

      {/* Real-time Forge Live Stage & Chat Modal */}
      {activeStageEvent && (
        <LiveStageModal
          event={activeStageEvent}
          isSignedIn={campus.isCloudActive}
          authorName={campus.profile.displayName}
          authorRole={campus.profile.roleTitle}
          onClose={() => setActiveStageEventId(null)}
          onSignIn={openLoginPage}
          subscribeLiveChat={live.subscribeLiveChat}
          onSendChatMessage={live.sendLiveChatMessage}
        />
      )}

      {/* Edit Profile Modal */}
      <ProfileEditModal
        open={profileModalOpen}
        profile={campus.profile}
        isCloudActive={campus.isCloudActive}
        accountRoleLabel={
          rbac.isAdmin
            ? 'Admin'
            : rbac.isOrgOwner
            ? 'Partner Organization'
            : rbac.trainerStatus === 'approved'
            ? 'Verified Trainer'
            : campus.isCloudActive
            ? 'Learner'
            : 'Guest Preview'
        }
        onClose={() => setProfileModalOpen(false)}
        onSave={campus.updateUserProfile}
      />

      {/* Transient Feedback Toast */}
      {campus.toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-lg bg-[#0F111A] dark:bg-white text-white dark:text-[#0F111A] text-xs font-medium shadow-xl border border-white/10 dark:border-black/10"
        >
          {campus.toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CampusShell />
    </ErrorBoundary>
  );
}
