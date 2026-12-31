import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Pencil,
  Plus,
  Radio,
  Settings,
  Sun,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { CAMPUS_TRACKS } from '../data/curriculum';
import {
  AttendanceRecord,
  AttendanceStatus,
  BroadcastConfig,
  CertificateTemplate,
  CourseEnrollment,
  CourseQuiz,
  CourseVideo,
  EnrollmentStatus,
  LiveEvent,
  LiveEventStatus,
  OrganizationProfile,
  OrganizationTrainer,
  QuizQuestion,
  TrackName,
  TrainerCourse,
} from '../types/campus';
import { CreateLiveEventInput, StreamServerConfig } from '../hooks/useLiveEvents';
import { CertificateDesigner } from './CertificateDesigner';
import { QuizBuilder } from './CourseQuizPanel';
import { LiveEventsManager } from './LiveEventsManager';
import { CourseDetailsUpdate, EditCourseModal } from './EditCourseModal';
import { EditLessonModal, LessonDetailsUpdate } from './EditLessonModal';

interface OrgPortalViewProps {
  organization: OrganizationProfile;
  orgTrainers: OrganizationTrainer[];
  myCourses: TrainerCourse[];
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onUpdateOrganization: (
    patch: Partial<{
      name: string;
      orgType: 'school' | 'company';
      tagline: string;
      websiteUrl: string;
      accentColor: string;
      certificateTitle: string;
      badgeLabel: string;
      sealText: string;
      signerName: string;
      signerTitle: string;
      passingScore: number;
    }>
  ) => Promise<boolean | void>;
  onAddOrgTrainer: (input: {
    name: string;
    email: string;
    title?: string;
    specialtyTrack: TrackName;
  }) => Promise<boolean | void>;
  onUpdateOrgTrainerStatus: (
    trainerId: string,
    status: 'active' | 'inactive'
  ) => Promise<boolean | void>;
  onDeleteOrgTrainer: (trainerId: string) => Promise<boolean | void>;
  onCreateCourse: (input: {
    title: string;
    track: TrackName;
    level: TrainerCourse['level'];
    description: string;
    scheduleLabel: string;
    status: 'active' | 'draft';
    trainerNameOverride?: string;
    useOrgBrand?: boolean;
  }) => Promise<string | null | void>;
  onUpdateCourse?: (courseId: string, input: CourseDetailsUpdate) => Promise<boolean | void>;
  onDeleteCourse: (courseId: string) => Promise<boolean | void>;
  onLoadVideos: (courseId: string) => Promise<CourseVideo[]>;
  onAddVideo: (
    courseId: string,
    input: {
      sessionDate: string;
      title: string;
      contentType?: 'video' | 'text';
      videoUrl?: string;
      textContent?: string;
      notes?: string;
      transcript?: string;
    }
  ) => Promise<boolean | void>;
  onUpdateVideo?: (
    courseId: string,
    videoId: string,
    input: LessonDetailsUpdate
  ) => Promise<boolean | void>;
  onDeleteVideo: (courseId: string, videoId: string) => Promise<boolean | void>;
  onLoadEnrollments: (course: TrainerCourse) => Promise<CourseEnrollment[]>;
  onRegisterStudent: (
    courseId: string,
    input: { studentName: string; studentEmail: string; cohortNote?: string }
  ) => Promise<boolean | void>;
  onReviewEnrollment: (
    courseId: string,
    enrollmentId: string,
    status: EnrollmentStatus
  ) => Promise<boolean | void>;
  onRemoveEnrollment: (courseId: string, enrollmentId: string) => Promise<boolean | void>;
  onLoadAttendance: (course: TrainerCourse) => Promise<AttendanceRecord[]>;
  onSaveAttendanceBatch: (
    courseId: string,
    date: string,
    entries: Array<{ enrollmentId: string; studentName: string; status: AttendanceStatus }>
  ) => Promise<boolean | void>;
  onLoadQuiz: (courseId: string) => Promise<CourseQuiz | null>;
  onSaveQuiz: (
    courseId: string,
    input: { title: string; passingScore: number; questions: QuizQuestion[] }
  ) => Promise<boolean | void>;
  onLoadCertTemplate: (courseId: string) => Promise<CertificateTemplate | null>;
  onSaveCertTemplate: (
    courseId: string,
    template: Omit<CertificateTemplate, 'courseId' | 'updatedAtMs'>
  ) => Promise<boolean | void>;
  onSignOut: () => void;
  onSwitchToCampus: () => void;
  profileDisplayName?: string;
  profileEmail?: string;
  onEditProfile?: () => void;
  liveEventsProps?: {
    events: LiveEvent[];
    streamConfig: StreamServerConfig;
    onProvisionRtmp: (title: string) => Promise<{
      provider: BroadcastConfig['provider'];
      providerConfigured: boolean;
      rtmpIngestUrl: string;
      streamKey: string;
      playbackUrl: string;
      note: string;
    } | null>;
    onCreateEvent: (input: CreateLiveEventInput) => Promise<string | null>;
    onUpdateStatus: (eventId: string, status: LiveEventStatus) => Promise<boolean>;
    onUpdatePlayback: (
      eventId: string,
      playbackUrl: string,
      streamMode: 'rtmp' | 'external'
    ) => Promise<boolean>;
    onLoadBroadcastConfig: (eventId: string) => Promise<BroadcastConfig | null>;
    onSaveBroadcastConfig: (
      eventId: string,
      hostUid: string,
      config: {
        provider: BroadcastConfig['provider'];
        rtmpIngestUrl: string;
        streamKey: string;
        playbackUrl?: string;
      }
    ) => Promise<boolean>;
    onDeleteEvent: (eventId: string) => Promise<boolean>;
    onOpenStage?: (event: LiveEvent) => void;
  };
}

type OrgNav = 'overview' | 'trainers' | 'courses' | 'live' | 'credentials' | 'settings';
type CourseSubTab = 'videos' | 'students' | 'attendance' | 'quiz' | 'certificate';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export const OrgPortalView: React.FC<OrgPortalViewProps> = ({
  organization,
  orgTrainers,
  myCourses,
  theme,
  onToggleTheme,
  onUpdateOrganization,
  onAddOrgTrainer,
  onUpdateOrgTrainerStatus,
  onDeleteOrgTrainer,
  onCreateCourse,
  onUpdateCourse,
  onDeleteCourse,
  onLoadVideos,
  onAddVideo,
  onUpdateVideo,
  onDeleteVideo,
  onLoadEnrollments,
  onRegisterStudent,
  onReviewEnrollment,
  onRemoveEnrollment,
  onLoadAttendance,
  onSaveAttendanceBatch,
  onLoadQuiz,
  onSaveQuiz,
  onLoadCertTemplate,
  onSaveCertTemplate,
  onSignOut,
  onSwitchToCampus,
  profileDisplayName,
  profileEmail,
  onEditProfile,
  liveEventsProps,
}) => {
  const [nav, setNav] = useState<OrgNav>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Add Trainer form state
  const [trName, setTrName] = useState('');
  const [trEmail, setTrEmail] = useState('');
  const [trTitle, setTrTitle] = useState('Faculty Trainer');
  const [trTrack, setTrTrack] = useState('AI Strategy');
  const [addingTrainer, setAddingTrainer] = useState(false);

  // Settings form state
  const [setName, setSetName] = useState(organization.name);
  const [setType, setSetType] = useState<'school' | 'company'>(organization.orgType);
  const [setTagline, setSetTagline] = useState(organization.tagline);
  const [setWebsite, setSetWebsite] = useState(organization.websiteUrl || '');
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSetName(organization.name);
    setSetType(organization.orgType);
    setSetTagline(organization.tagline);
    setSetWebsite(organization.websiteUrl || '');
  }, [organization.name, organization.orgType, organization.tagline, organization.websiteUrl]);

  // Course studio state
  const [showNewCourse, setShowNewCourse] = useState(false);
  const [courseTitle, setCourseTitle] = useState('');
  const [courseTrack, setCourseTrack] = useState('AI Strategy');
  const [courseLevel, setCourseLevel] = useState<TrainerCourse['level']>('Applied');
  const [courseSchedule, setCourseSchedule] = useState('Mon / Wed · 18:00');
  const [courseTrainer, setCourseTrainer] = useState('');
  const [courseDesc, setCourseDesc] = useState('');

  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [courseTab, setCourseTab] = useState<CourseSubTab>('videos');
  const [editingCourse, setEditingCourse] = useState<TrainerCourse | null>(null);
  const [editingLesson, setEditingLesson] = useState<CourseVideo | null>(null);

  const [videos, setVideos] = useState<CourseVideo[]>([]);
  const [enrollments, setEnrollments] = useState<CourseEnrollment[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [courseQuiz, setCourseQuiz] = useState<CourseQuiz | null>(null);
  const [courseCertTemplate, setCourseCertTemplate] = useState<CertificateTemplate | null>(null);
  const [loadingCourse, setLoadingCourse] = useState(false);

  // Lesson form (mixed video link or text/reading)
  const [vidType, setVidType] = useState<'video' | 'text'>('video');
  const [vidDate, setVidDate] = useState(todayIso());
  const [vidTitle, setVidTitle] = useState('');
  const [vidUrl, setVidUrl] = useState('');
  const [vidText, setVidText] = useState('');
  const [vidNotes, setVidNotes] = useState('');
  const [vidTranscript, setVidTranscript] = useState('');

  // Student form
  const [stuName, setStuName] = useState('');
  const [stuEmail, setStuEmail] = useState('');
  const [stuCohort, setStuCohort] = useState('');

  // Attendance form
  const [attDate, setAttDate] = useState(todayIso());
  const [attDraft, setAttDraft] = useState<Record<string, AttendanceStatus>>({});
  const [savingAtt, setSavingAtt] = useState(false);

  useEffect(() => {
    if (!selectedCourseId && myCourses.length > 0) {
      setSelectedCourseId(myCourses[0].id);
    } else if (
      selectedCourseId &&
      myCourses.length > 0 &&
      !myCourses.some((c) => c.id === selectedCourseId)
    ) {
      setSelectedCourseId(myCourses[0].id);
    }
  }, [myCourses, selectedCourseId]);

  const activeCourse = useMemo(
    () => myCourses.find((c) => c.id === selectedCourseId) || null,
    [myCourses, selectedCourseId]
  );

  useEffect(() => {
    if (!activeCourse) {
      setVideos([]);
      setEnrollments([]);
      setAttendanceRecords([]);
      setCourseQuiz(null);
      setCourseCertTemplate(null);
      return;
    }
    let cancelled = false;
    setLoadingCourse(true);
    Promise.all([
      onLoadVideos(activeCourse.id),
      onLoadEnrollments(activeCourse),
      onLoadAttendance(activeCourse),
      onLoadQuiz(activeCourse.id),
      onLoadCertTemplate(activeCourse.id),
    ])
      .then(([v, e, a, q, t]) => {
        if (cancelled) return;
        setVideos(v);
        setEnrollments(e);
        setAttendanceRecords(a);
        setCourseQuiz(q);
        setCourseCertTemplate(t);
      })
      .finally(() => {
        if (!cancelled) setLoadingCourse(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    activeCourse?.id,
    onLoadVideos,
    onLoadEnrollments,
    onLoadAttendance,
    onLoadQuiz,
    onLoadCertTemplate,
  ]);

  const pendingEnrollments = useMemo(
    () => enrollments.filter((e) => e.status === 'pending'),
    [enrollments]
  );
  const approvedEnrollments = useMemo(
    () => enrollments.filter((e) => e.status === 'approved'),
    [enrollments]
  );
  const declinedEnrollments = useMemo(
    () => enrollments.filter((e) => e.status === 'rejected'),
    [enrollments]
  );

  useEffect(() => {
    const next: Record<string, AttendanceStatus> = {};
    approvedEnrollments.forEach((stu) => {
      const existing = attendanceRecords.find(
        (r) => r.date === attDate && r.enrollmentId === stu.id
      );
      next[stu.id] = existing?.status || 'present';
    });
    setAttDraft(next);
  }, [attDate, approvedEnrollments, attendanceRecords]);

  const studentAttendanceRate = useMemo(() => {
    const map: Record<string, { present: number; total: number }> = {};
    attendanceRecords.forEach((rec) => {
      if (!map[rec.enrollmentId]) map[rec.enrollmentId] = { present: 0, total: 0 };
      map[rec.enrollmentId].total += 1;
      if (rec.status === 'present' || rec.status === 'late') {
        map[rec.enrollmentId].present += 1;
      }
    });
    return map;
  }, [attendanceRecords]);

  const activeTrainersCount = orgTrainers.filter((t) => t.status === 'active').length;

  const handleAddTrainerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingTrainer(true);
    try {
      const ok = await onAddOrgTrainer({
        name: trName,
        email: trEmail,
        title: trTitle,
        specialtyTrack: trTrack,
      });
      if (ok) {
        setTrName('');
        setTrEmail('');
        setTrTitle('Faculty Trainer');
      }
    } finally {
      setAddingTrainer(false);
    }
  };

  const handleCreateCourseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = await onCreateCourse({
      title: courseTitle,
      track: courseTrack,
      level: courseLevel,
      description: courseDesc,
      scheduleLabel: courseSchedule,
      status: 'active',
      trainerNameOverride: courseTrainer || orgTrainers[0]?.name || organization.name,
      useOrgBrand: true,
    });
    if (id) {
      setSelectedCourseId(id);
      setCourseTitle('');
      setCourseDesc('');
      setShowNewCourse(false);
      setNav('courses');
    }
  };

  const handleAddVideoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse) return;
    const ok = await onAddVideo(activeCourse.id, {
      sessionDate: vidDate,
      title: vidTitle,
      contentType: vidType,
      videoUrl: vidType === 'video' ? vidUrl : undefined,
      textContent: vidType === 'text' ? vidText : undefined,
      notes: vidNotes,
      transcript: vidType === 'video' ? vidTranscript : undefined,
    });
    if (ok) {
      setVidTitle('');
      setVidUrl('');
      setVidText('');
      setVidNotes('');
      setVidTranscript('');
      setVideos(await onLoadVideos(activeCourse.id));
    }
  };

  const handleRegisterStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse) return;
    const ok = await onRegisterStudent(activeCourse.id, {
      studentName: stuName,
      studentEmail: stuEmail,
      cohortNote: stuCohort,
    });
    if (ok) {
      setStuName('');
      setStuEmail('');
      setStuCohort('');
      setEnrollments(await onLoadEnrollments(activeCourse));
    }
  };

  const handleReviewEnrollment = async (enrollmentId: string, status: EnrollmentStatus) => {
    if (!activeCourse) return;
    const ok = await onReviewEnrollment(activeCourse.id, enrollmentId, status);
    if (ok) {
      setEnrollments(await onLoadEnrollments(activeCourse));
    }
  };

  const handleSaveAttendance = async () => {
    if (!activeCourse || approvedEnrollments.length === 0) return;
    setSavingAtt(true);
    try {
      const entries = approvedEnrollments.map((s) => ({
        enrollmentId: s.id,
        studentName: s.studentName,
        status: attDraft[s.id] || 'present',
      }));
      const ok = await onSaveAttendanceBatch(activeCourse.id, attDate, entries);
      if (ok) {
        setAttendanceRecords(await onLoadAttendance(activeCourse));
      }
    } finally {
      setSavingAtt(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await onUpdateOrganization({
        name: setName,
        orgType: setType,
        tagline: setTagline,
        websiteUrl: setWebsite,
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const navItems: Array<{
    id: OrgNav;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'trainers', label: 'Trainers Team', icon: Users },
    { id: 'courses', label: 'Courses & Cohorts', icon: BookOpen },
    { id: 'live', label: 'Live Events & RTMP', icon: Radio },
    { id: 'credentials', label: 'Certificates & Badges', icon: Award },
    { id: 'settings', label: 'Organization', icon: Settings },
  ];

  const OrgIcon = organization.orgType === 'school' ? GraduationCap : Building2;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#11131D] border-r border-slate-200 dark:border-[#222536] w-[260px] shrink-0 select-none">
      {/* Brand header */}
      <div className="flex items-center justify-between h-16 px-5 border-b border-slate-200 dark:border-[#222536]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
            style={{ backgroundColor: organization.accentColor || '#5045C8' }}
          >
            <OrgIcon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-[#0F111A] dark:text-white truncate">
              {organization.name}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
              {organization.orgType} portal
            </p>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded-lg text-slate-500"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Portal Nav */}
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Organization navigation">
        {navItems.map(({ id, label, icon: Icon }) => {
          const active = nav === id;
          return (
            <button
              key={id}
              onClick={() => {
                setNav(id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#5045C8]/12 dark:bg-[#5045C8]/20 text-[#4338CA] dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#191C2B] hover:text-[#0F111A] dark:hover:text-slate-200'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-[#5045C8] dark:text-[#BDC845]' : 'text-slate-400'
                  }`}
                />
                <span>{label}</span>
              </span>
              {id === 'trainers' && orgTrainers.length > 0 && (
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {orgTrainers.length}
                </span>
              )}
              {id === 'courses' && myCourses.length > 0 && (
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {myCourses.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer Actions */}
      <div className="p-4 border-t border-slate-200 dark:border-[#222536] space-y-2.5">
        {onEditProfile && (
          <button
            type="button"
            onClick={() => {
              onEditProfile();
              setMobileMenuOpen(false);
            }}
            aria-label="Edit profile"
            className="group w-full flex items-center gap-2.5 p-2 -mx-1 rounded-lg hover:bg-slate-100 dark:hover:bg-[#191C2B] transition-colors text-left"
          >
            <div className="w-8 h-8 rounded-full bg-[#5045C8] text-white flex items-center justify-center text-xs font-semibold shrink-0">
              {(profileDisplayName || organization.name)
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((p) => p[0] || '')
                .join('')
                .toUpperCase() || 'FR'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#0F111A] dark:text-white truncate">
                {profileDisplayName || organization.name}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {profileEmail || organization.contactEmail}
              </p>
            </div>
            <Pencil className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#5045C8] dark:group-hover:text-[#BDC845] shrink-0" />
          </button>
        )}
        <button
          onClick={onSwitchToCampus}
          className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#2A2E42] hover:bg-slate-100 dark:hover:bg-[#191C2B]"
        >
          <span>Preview public campus</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={onToggleTheme}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#191C2B]"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-[#BDC845]" />
          ) : (
            <Moon className="w-4 h-4 text-[#5045C8]" />
          )}
          <span>{theme === 'dark' ? 'Switch to light' : 'Switch to dark'}</span>
        </button>
        <button
          onClick={onSignOut}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 border border-rose-500/30 hover:bg-rose-500/10"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F7FB] dark:bg-[#0D0E14] text-[#0F111A] dark:text-[#F1F3F9]">
      {/* Desktop Rail */}
      <aside className="hidden lg:flex h-screen sticky top-0 shrink-0">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-8 flex items-center justify-between gap-4 bg-[#F6F7FB]/85 dark:bg-[#0D0E14]/85 backdrop-blur-md border-b border-slate-200 dark:border-[#222536]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-sm font-medium text-[#0F111A] dark:text-white truncate">
              {organization.name} ·{' '}
              <span className="capitalize text-slate-500 dark:text-slate-400">
                {organization.orgType} Management Console
              </span>
            </p>
          </div>
          <button
            onClick={() => {
              setNav('courses');
              setShowNewCourse(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] text-white text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New course</span>
          </button>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 pt-6 sm:pt-8 pb-14 space-y-8">
          {/* OVERVIEW */}
          {nav === 'overview' && (
            <div className="space-y-8">
              <div>
                <p className="text-xs font-medium text-[#5045C8] dark:text-[#BDC845] mb-1">
                  {organization.orgType === 'school' ? 'School / University Portal' : 'Company Academy Portal'}
                  {organization.status === 'verified' ? ' · Verified Partner' : ''}
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F111A] dark:text-white">
                  {organization.name}
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
                  {organization.tagline ||
                    'Dedicated institutional console — manage multiple trainers, custom-track courses, enrollment approvals, quizzes, and branded certificates.'}
                </p>
              </div>

              <section className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-[#222536] rounded-xl bg-white dark:bg-[#141622] divide-y lg:divide-y-0 divide-x divide-slate-200 dark:divide-[#222536]">
                <div className="p-5 sm:p-6">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Faculty trainers</p>
                  <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums">
                    {activeTrainersCount}
                  </p>
                  <p className="text-xs text-slate-400 mt-1 tabular-nums">
                    {orgTrainers.length} total added
                  </p>
                </div>
                <div className="p-5 sm:p-6">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Published courses</p>
                  <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums">
                    {myCourses.length}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">Branded to your org</p>
                </div>
                <div className="p-5 sm:p-6">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Pending requests</p>
                  <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
                    {pendingEnrollments.length}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">Active course queue</p>
                </div>
                <div className="p-5 sm:p-6">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Quiz pass mark</p>
                  <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums">
                    {organization.passingScore}%
                  </p>
                  <p className="text-xs text-slate-400 mt-1">Required for badge</p>
                </div>
              </section>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <button
                  onClick={() => setNav('trainers')}
                  className="text-left rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] hover:border-[#5045C8]/60 p-6 space-y-2 transition-colors"
                >
                  <Users className="w-5 h-5 text-[#5045C8] dark:text-[#BDC845]" />
                  <h2 className="font-display text-base font-semibold">Manage multiple trainers</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Add faculty members and assign them to any custom track or cohort.
                  </p>
                </button>
                <button
                  onClick={() => setNav('courses')}
                  className="text-left rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] hover:border-[#5045C8]/60 p-6 space-y-2 transition-colors"
                >
                  <BookOpen className="w-5 h-5 text-[#5045C8] dark:text-[#BDC845]" />
                  <h2 className="font-display text-base font-semibold">Approve enrollments & quizzes</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Review student requests, paste daily video links with transcripts, and attach final quizzes.
                  </p>
                </button>
                <button
                  onClick={() => setNav('credentials')}
                  className="text-left rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] hover:border-[#5045C8]/60 p-6 space-y-2 transition-colors"
                >
                  <Award className="w-5 h-5 text-[#5045C8] dark:text-[#BDC845]" />
                  <h2 className="font-display text-base font-semibold">Custom certificates & badges</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Design your own institutional seal, badge label, signer title, and brand color.
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* TRAINERS TEAM */}
          {nav === 'trainers' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight">Trainers team</h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Add multiple trainers under {organization.name}. You can assign any trainer when creating a course.
                </p>
              </div>

              <form
                onSubmit={handleAddTrainerSubmit}
                className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6 space-y-4"
              >
                <h2 className="font-display text-sm font-semibold">Add a trainer seat</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={trName}
                    onChange={(e) => setTrName(e.target.value)}
                    placeholder="Trainer full name"
                    className="px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                  />
                  <input
                    required
                    type="email"
                    maxLength={200}
                    value={trEmail}
                    onChange={(e) => setTrEmail(e.target.value)}
                    placeholder="trainer@org.edu"
                    className="px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                  />
                  <input
                    maxLength={100}
                    value={trTitle}
                    onChange={(e) => setTrTitle(e.target.value)}
                    placeholder="Role / title"
                    className="px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                  />
                  <div>
                    <input
                      list="org-track-suggestions"
                      required
                      minLength={2}
                      maxLength={60}
                      value={trTrack}
                      onChange={(e) => setTrTrack(e.target.value)}
                      placeholder="Custom track..."
                      className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                    />
                    <datalist id="org-track-suggestions">
                      {CAMPUS_TRACKS.map((tr) => (
                        <option key={tr} value={tr} />
                      ))}
                    </datalist>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={addingTrainer}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-60 text-white text-xs font-semibold"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{addingTrainer ? 'Adding...' : 'Add trainer'}</span>
                </button>
              </form>

              <div className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] overflow-x-auto">
                {orgTrainers.length === 0 ? (
                  <p className="p-8 text-sm text-slate-500 dark:text-slate-400">
                    No trainers added yet. Add your first faculty member above.
                  </p>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-[#222536] text-xs font-medium text-slate-500 dark:text-slate-400">
                        <th className="py-3 px-6">Trainer</th>
                        <th className="py-3 px-4">Email</th>
                        <th className="py-3 px-4">Custom track</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-[#222536] text-sm">
                      {orgTrainers.map((t) => (
                        <tr key={t.id}>
                          <td className="py-3.5 px-6">
                            <p className="font-medium text-[#0F111A] dark:text-white">{t.name}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{t.title}</p>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-slate-500 dark:text-slate-400">
                            {t.email}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                            {t.specialtyTrack}
                          </td>
                          <td className="py-3.5 px-4 text-xs">
                            <button
                              onClick={() =>
                                void onUpdateOrgTrainerStatus(
                                  t.id,
                                  t.status === 'active' ? 'inactive' : 'active'
                                )
                              }
                              className={`font-medium capitalize ${
                                t.status === 'active'
                                  ? 'text-[#5C6400] dark:text-[#BDC845]'
                                  : 'text-slate-400'
                              }`}
                            >
                              {t.status}
                            </button>
                          </td>
                          <td className="py-3.5 px-6 text-right">
                            <button
                              onClick={() => void onDeleteOrgTrainer(t.id)}
                              aria-label={`Remove ${t.name}`}
                              className="p-1.5 text-slate-400 hover:text-rose-500"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* COURSES & COHORTS */}
          {nav === 'courses' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold tracking-tight">
                    Courses & cohorts
                  </h1>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Custom tracks, gated student approvals, daily video links with translation transcripts, final quizzes, and branded certificates.
                  </p>
                </div>
                <button
                  onClick={() => setShowNewCourse(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] text-white text-xs font-semibold self-start sm:self-auto"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create course</span>
                </button>
              </div>

              {showNewCourse && (
                <form
                  onSubmit={handleCreateCourseSubmit}
                  className="rounded-xl bg-white dark:bg-[#141622] border border-[#5045C8]/40 p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold">
                      New {organization.name} course
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowNewCourse(false)}
                      className="p-1 text-slate-400 hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-xs text-slate-500 mb-1">Course title</label>
                      <input
                        required
                        minLength={3}
                        maxLength={140}
                        value={courseTitle}
                        onChange={(e) => setCourseTitle(e.target.value)}
                        placeholder="e.g., Enterprise Prompt Engineering Cohort"
                        className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">Schedule</label>
                      <input
                        required
                        minLength={2}
                        maxLength={80}
                        value={courseSchedule}
                        onChange={(e) => setCourseSchedule(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">
                        Custom track (type any track)
                      </label>
                      <input
                        list="org-course-tracks"
                        required
                        minLength={2}
                        maxLength={60}
                        value={courseTrack}
                        onChange={(e) => setCourseTrack(e.target.value)}
                        placeholder="e.g., Computer Science, Nursing AI"
                        className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                      />
                      <datalist id="org-course-tracks">
                        {CAMPUS_TRACKS.map((tr) => (
                          <option key={tr} value={tr} />
                        ))}
                      </datalist>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">Assigned trainer</label>
                      <select
                        value={courseTrainer}
                        onChange={(e) => setCourseTrainer(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                      >
                        <option value="">
                          {orgTrainers[0]?.name ? `Lead: ${orgTrainers[0].name}` : organization.name}
                        </option>
                        {orgTrainers.map((t) => (
                          <option key={t.id} value={t.name}>
                            {t.name} ({t.specialtyTrack})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">Level</label>
                      <select
                        value={courseLevel}
                        onChange={(e) => setCourseLevel(e.target.value as TrainerCourse['level'])}
                        className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                      >
                        <option value="Foundation">Foundation</option>
                        <option value="Applied">Applied</option>
                        <option value="Leadership">Leadership</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Description</label>
                    <textarea
                      required
                      minLength={10}
                      maxLength={1500}
                      rows={3}
                      value={courseDesc}
                      onChange={(e) => setCourseDesc(e.target.value)}
                      placeholder="Describe cohort outcomes, sessions, and final verification quiz..."
                      className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNewCourse(false)}
                      className="px-4 py-2 rounded-lg text-xs text-slate-500"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] text-white text-xs font-semibold"
                    >
                      Publish course
                    </button>
                  </div>
                </form>
              )}

              {myCourses.length === 0 ? (
                <div className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-12 text-center space-y-3">
                  <p className="font-display text-base font-semibold">No courses published yet</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Publish your first branded course with a custom track and approval-gated enrollment.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {myCourses.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => setSelectedCourseId(c.id)}
                        className={`px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 ${
                          c.id === activeCourse?.id
                            ? 'bg-[#5045C8] text-white'
                            : 'bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {c.title}
                      </button>
                    ))}
                  </div>

                  {activeCourse && (
                    <div className="space-y-6">
                      <div className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {activeCourse.track} · {activeCourse.level} · {activeCourse.scheduleLabel} · Trainer: {activeCourse.trainerName}
                            {activeCourse.trainerUid !== organization.ownerUid ? ' (Synced from Trainer Studio)' : ''}
                          </p>
                          <h2 className="font-display text-xl font-bold mt-0.5">{activeCourse.title}</h2>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                          {onUpdateCourse && (
                            <button
                              onClick={() => setEditingCourse(activeCourse)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2A2E42] text-xs font-medium text-[#0F111A] dark:text-white hover:border-[#5045C8] whitespace-nowrap"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit details</span>
                            </button>
                          )}
                          <button
                            onClick={() => void onDeleteCourse(activeCourse.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2A2E42] text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 border-b border-slate-200 dark:border-[#222536] overflow-x-auto">
                        {(
                          [
                            { id: 'videos', label: `Lessons (${videos.length})`, icon: Video },
                            {
                              id: 'students',
                              label: `Students (${approvedEnrollments.length}${
                                pendingEnrollments.length ? ` · ${pendingEnrollments.length} pending` : ''
                              })`,
                              icon: UserCheck,
                            },
                            { id: 'attendance', label: 'Attendance', icon: ClipboardCheck },
                            {
                              id: 'quiz',
                              label: `Final Quiz${courseQuiz ? ` (${courseQuiz.questions.length})` : ''}`,
                              icon: HelpCircle,
                            },
                            { id: 'certificate', label: 'Certificate & Badge', icon: Award },
                          ] as const
                        ).map(({ id, label, icon: Icon }) => (
                          <button
                            key={id}
                            onClick={() => setCourseTab(id)}
                            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap shrink-0 ${
                              courseTab === id
                                ? 'border-[#5045C8] dark:border-[#BDC845] text-[#0F111A] dark:text-white'
                                : 'border-transparent text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                            <span>{label}</span>
                          </button>
                        ))}
                      </div>

                      {loadingCourse ? (
                        <p className="text-sm text-slate-500 py-6">Loading course workspace...</p>
                      ) : courseTab === 'videos' ? (
                        <div className="space-y-5">
                          <form
                            onSubmit={handleAddVideoSubmit}
                            className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6 space-y-3.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <h3 className="font-display text-sm font-semibold">
                                Add course lesson
                              </h3>
                              <div
                                role="tablist"
                                aria-label="Lesson type"
                                className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#222536]"
                              >
                                <button
                                  type="button"
                                  role="tab"
                                  aria-selected={vidType === 'video'}
                                  onClick={() => setVidType('video')}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                                    vidType === 'video'
                                      ? 'bg-[#5045C8] text-white'
                                      : 'text-slate-600 dark:text-slate-400 hover:text-[#0F111A] dark:hover:text-white'
                                  }`}
                                >
                                  <Video className="w-3.5 h-3.5" />
                                  <span>Video link</span>
                                </button>
                                <button
                                  type="button"
                                  role="tab"
                                  aria-selected={vidType === 'text'}
                                  onClick={() => setVidType('text')}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                                    vidType === 'text'
                                      ? 'bg-[#5045C8] text-white'
                                      : 'text-slate-600 dark:text-slate-400 hover:text-[#0F111A] dark:hover:text-white'
                                  }`}
                                >
                                  <FileText className="w-3.5 h-3.5" />
                                  <span>Text / Reading</span>
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                              <input
                                type="date"
                                required
                                value={vidDate}
                                onChange={(e) => setVidDate(e.target.value)}
                                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm font-mono tabular-nums"
                              />
                              <input
                                required
                                minLength={2}
                                maxLength={140}
                                value={vidTitle}
                                onChange={(e) => setVidTitle(e.target.value)}
                                placeholder={
                                  vidType === 'text' ? 'Reading / text lesson title' : 'Session title'
                                }
                                className="sm:col-span-3 px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                              />
                            </div>

                            {vidType === 'video' ? (
                              <>
                                <input
                                  type="url"
                                  required
                                  value={vidUrl}
                                  onChange={(e) => setVidUrl(e.target.value)}
                                  placeholder="https://youtube.com/watch?v=... or Zoom / Drive video link"
                                  className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                                />
                                <input
                                  maxLength={1000}
                                  value={vidNotes}
                                  onChange={(e) => setVidNotes(e.target.value)}
                                  placeholder="Lesson summary or homework note (optional)"
                                  className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                                />
                                <textarea
                                  rows={3}
                                  maxLength={12000}
                                  value={vidTranscript}
                                  onChange={(e) => setVidTranscript(e.target.value)}
                                  placeholder="Optional transcript / script for word-for-word translation into English, Urdu, Turkish, Pashto & Arabic..."
                                  className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-xs"
                                />
                              </>
                            ) : (
                              <>
                                {(() => {
                                  const words = vidText.trim()
                                    ? vidText.trim().split(/\s+/).filter(Boolean).length
                                    : 0;
                                  const overLimit = words > 10000;
                                  return (
                                    <div className="space-y-1.5">
                                      <textarea
                                        rows={9}
                                        required
                                        minLength={5}
                                        maxLength={120000}
                                        value={vidText}
                                        onChange={(e) => setVidText(e.target.value)}
                                        placeholder="Write or paste up to 10,000 words of reading lesson, instructions, notes, or study material here. Learners can read it in the player, copy it, translate it into English, Urdu, Turkish, Pashto, or Arabic, or switch to the AI Trainer..."
                                        className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm leading-relaxed"
                                      />
                                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                                        <span
                                          className={
                                            overLimit
                                              ? 'text-rose-500 font-semibold'
                                              : words >= 9000
                                              ? 'text-amber-600 dark:text-amber-400'
                                              : 'text-slate-500 dark:text-slate-400'
                                          }
                                        >
                                          {words.toLocaleString()} / 10,000 words
                                        </span>
                                        {overLimit && (
                                          <span className="text-rose-500 font-sans font-medium">
                                            Trim to 10,000 words or fewer to publish
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })()}
                                <input
                                  maxLength={1000}
                                  value={vidNotes}
                                  onChange={(e) => setVidNotes(e.target.value)}
                                  placeholder="Short summary or homework note (optional)"
                                  className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                                />
                              </>
                            )}

                            <button
                              type="submit"
                              disabled={
                                vidType === 'text' &&
                                vidText.trim().split(/\s+/).filter(Boolean).length > 10000
                              }
                              className="px-4 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-50 text-white text-xs font-semibold"
                            >
                              {vidType === 'text' ? 'Publish text lesson' : 'Publish video link'}
                            </button>
                          </form>

                          <div className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] divide-y divide-slate-200 dark:divide-[#222536]">
                            {videos.length === 0 ? (
                              <p className="p-6 text-sm text-slate-500">
                                No lessons yet. Mix video links and text/reading lessons inside this course.
                              </p>
                            ) : (
                              videos.map((v) => {
                                const isText = v.contentType === 'text';
                                return (
                                  <div key={v.id} className="p-5 flex items-start justify-between gap-4">
                                    <div className="min-w-0">
                                      <p className="inline-flex items-center gap-1.5 text-xs font-mono text-[#4338CA] dark:text-[#BDC845] tabular-nums">
                                        {isText ? (
                                          <FileText className="w-3.5 h-3.5 shrink-0" />
                                        ) : (
                                          <Video className="w-3.5 h-3.5 shrink-0" />
                                        )}
                                        <span>{v.sessionDate}</span>
                                        <span className="text-slate-400">·</span>
                                        <span>{isText ? 'Text lesson' : 'Video link'}</span>
                                        {!isText && v.transcript && (
                                          <>
                                            <span className="text-slate-400">·</span>
                                            <span>Transcript attached</span>
                                          </>
                                        )}
                                      </p>
                                      <h4 className="text-sm font-semibold mt-0.5">{v.title}</h4>
                                      {v.notes && <p className="text-xs text-slate-500 mt-1">{v.notes}</p>}
                                      {isText && v.textContent && (
                                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 line-clamp-2 whitespace-pre-line">
                                          {v.textContent}
                                        </p>
                                      )}
                                      {!isText && v.videoUrl && (
                                        <a
                                          href={v.videoUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-1.5 text-xs text-[#4338CA] dark:text-[#A5B4FC] hover:underline mt-2 break-all"
                                        >
                                          <span>Open video</span>
                                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                        </a>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0">
                                      {onUpdateVideo && (
                                        <button
                                          onClick={() => setEditingLesson(v)}
                                          aria-label={isText ? 'Edit text lesson' : 'Edit video lesson'}
                                          className="p-1.5 text-slate-400 hover:text-[#5045C8] dark:hover:text-[#BDC845]"
                                        >
                                          <Pencil className="w-4 h-4" />
                                        </button>
                                      )}
                                      <button
                                        onClick={async () => {
                                          await onDeleteVideo(activeCourse.id, v.id);
                                          setVideos((prev) => prev.filter((item) => item.id !== v.id));
                                        }}
                                        aria-label={isText ? 'Delete text lesson' : 'Delete video lesson'}
                                        className="p-1.5 text-slate-400 hover:text-rose-500"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      ) : courseTab === 'students' ? (
                        <div className="space-y-6">
                          {/* Pending Approval Queue */}
                          {pendingEnrollments.length > 0 && (
                            <section className="rounded-xl bg-amber-500/8 border border-amber-500/30 p-5 space-y-3">
                              <h3 className="font-display text-sm font-semibold text-amber-700 dark:text-amber-300">
                                Pending enrollment requests ({pendingEnrollments.length})
                              </h3>
                              <div className="divide-y divide-amber-500/20">
                                {pendingEnrollments.map((s) => (
                                  <div
                                    key={s.id}
                                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                  >
                                    <div>
                                      <p className="text-sm font-medium">{s.studentName}</p>
                                      <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                                        {s.studentEmail}
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                      <button
                                        onClick={() => void handleReviewEnrollment(s.id, 'approved')}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#BDC845] text-[#0D0E14] text-xs font-semibold"
                                      >
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>Approve</span>
                                      </button>
                                      <button
                                        onClick={() => void handleReviewEnrollment(s.id, 'rejected')}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-500/40 text-rose-600 dark:text-rose-400 text-xs font-medium"
                                      >
                                        <XCircle className="w-3.5 h-3.5" />
                                        <span>Decline</span>
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </section>
                          )}

                          <form
                            onSubmit={handleRegisterStudentSubmit}
                            className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6 space-y-3"
                          >
                            <h3 className="font-display text-sm font-semibold">
                              Manually enroll student (pre-approved)
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                              <input
                                required
                                maxLength={100}
                                value={stuName}
                                onChange={(e) => setStuName(e.target.value)}
                                placeholder="Full name"
                                className="px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                              />
                              <input
                                required
                                type="email"
                                maxLength={200}
                                value={stuEmail}
                                onChange={(e) => setStuEmail(e.target.value)}
                                placeholder="student@email.com"
                                className="px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                              />
                              <input
                                maxLength={200}
                                value={stuCohort}
                                onChange={(e) => setStuCohort(e.target.value)}
                                placeholder="Batch / department (optional)"
                                className="px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                              />
                            </div>
                            <button
                              type="submit"
                              className="px-4 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] text-white text-xs font-semibold"
                            >
                              Add approved student
                            </button>
                          </form>

                          <div className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] overflow-x-auto">
                            {approvedEnrollments.length === 0 ? (
                              <p className="p-6 text-sm text-slate-500">
                                No approved students yet.
                              </p>
                            ) : (
                              <table className="w-full text-left border-collapse">
                                <thead>
                                  <tr className="border-b border-slate-200 dark:border-[#222536] text-xs font-medium text-slate-500">
                                    <th className="py-3 px-6">Student</th>
                                    <th className="py-3 px-4">Email</th>
                                    <th className="py-3 px-4 text-right">Attendance</th>
                                    <th className="py-3 px-6 text-right">Action</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 dark:divide-[#222536] text-sm">
                                  {approvedEnrollments.map((s) => {
                                    const stat = studentAttendanceRate[s.id];
                                    const pct =
                                      stat && stat.total > 0
                                        ? `${Math.round((stat.present / stat.total) * 100)}%`
                                        : '—';
                                    return (
                                      <tr key={s.id}>
                                        <td className="py-3 px-6 font-medium">{s.studentName}</td>
                                        <td className="py-3 px-4 font-mono text-xs text-slate-500">
                                          {s.studentEmail}
                                        </td>
                                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#4338CA] dark:text-[#BDC845]">
                                          {pct}
                                        </td>
                                        <td className="py-3 px-6 text-right">
                                          <button
                                            onClick={async () => {
                                              await onRemoveEnrollment(activeCourse.id, s.id);
                                              setEnrollments((prev) =>
                                                prev.filter((item) => item.id !== s.id)
                                              );
                                            }}
                                            aria-label={`Remove ${s.studentName}`}
                                            className="p-1.5 text-slate-400 hover:text-rose-500"
                                          >
                                            <Trash2 className="w-4 h-4" />
                                          </button>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            )}
                          </div>

                          {declinedEnrollments.length > 0 && (
                            <p className="text-xs text-slate-400">
                              {declinedEnrollments.length} declined request
                              {declinedEnrollments.length === 1 ? '' : 's'} hidden.
                            </p>
                          )}
                        </div>
                      ) : courseTab === 'attendance' ? (
                        <div className="space-y-5">
                          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-5">
                            <div className="flex items-center gap-3">
                              <label className="text-xs font-medium text-slate-500">Date</label>
                              <input
                                type="date"
                                value={attDate}
                                onChange={(e) => setAttDate(e.target.value)}
                                className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm font-mono tabular-nums"
                              />
                            </div>
                            <button
                              disabled={savingAtt || approvedEnrollments.length === 0}
                              onClick={() => void handleSaveAttendance()}
                              className="px-4 py-2 rounded-lg bg-[#5045C8] disabled:opacity-50 text-white text-xs font-semibold"
                            >
                              {savingAtt ? 'Saving...' : 'Save attendance'}
                            </button>
                          </div>

                          <div className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] divide-y divide-slate-200 dark:divide-[#222536]">
                            {approvedEnrollments.length === 0 ? (
                              <p className="p-6 text-sm text-slate-500">
                                Approve students first before marking attendance.
                              </p>
                            ) : (
                              approvedEnrollments.map((s) => {
                                const status = attDraft[s.id] || 'present';
                                return (
                                  <div
                                    key={s.id}
                                    className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                  >
                                    <div>
                                      <p className="text-sm font-medium">{s.studentName}</p>
                                      <p className="text-xs text-slate-500">{s.studentEmail}</p>
                                    </div>
                                    <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#222536]">
                                      {(['present', 'late', 'absent'] as const).map((opt) => (
                                        <button
                                          key={opt}
                                          type="button"
                                          onClick={() =>
                                            setAttDraft((prev) => ({ ...prev, [s.id]: opt }))
                                          }
                                          className={`px-3 py-1 rounded-md text-xs font-medium capitalize ${
                                            status === opt
                                              ? opt === 'present'
                                                ? 'bg-[#BDC845] text-[#0D0E14]'
                                                : opt === 'late'
                                                ? 'bg-amber-500 text-[#0D0E14]'
                                                : 'bg-rose-600 text-white'
                                              : 'text-slate-500'
                                          }`}
                                        >
                                          {opt}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      ) : courseTab === 'quiz' ? (
                        <QuizBuilder
                          courseTitle={activeCourse.title}
                          track={activeCourse.track}
                          description={activeCourse.description}
                          initialQuiz={courseQuiz}
                          onSaveQuiz={async (payload) => {
                            const ok = await onSaveQuiz(activeCourse.id, payload);
                            if (ok) {
                              setCourseQuiz(await onLoadQuiz(activeCourse.id));
                            }
                          }}
                        />
                      ) : (
                        <CertificateDesigner
                          courseTitlePreview={activeCourse.title}
                          initial={{
                            issuerName: courseCertTemplate?.issuerName || organization.name,
                            issuerType: courseCertTemplate?.issuerType || organization.orgType,
                            certificateTitle:
                              courseCertTemplate?.certificateTitle || organization.certificateTitle,
                            badgeLabel: courseCertTemplate?.badgeLabel || organization.badgeLabel,
                            subtitle:
                              courseCertTemplate?.subtitle ||
                              `Awarded by ${organization.name} for completing all cohort sessions and passing the final quiz.`,
                            accentColor:
                              courseCertTemplate?.accentColor || organization.accentColor,
                            sealText: courseCertTemplate?.sealText || organization.sealText,
                            signerName:
                              courseCertTemplate?.signerName ||
                              organization.signerName ||
                              activeCourse.trainerName,
                            signerTitle:
                              courseCertTemplate?.signerTitle || organization.signerTitle,
                            passingScore:
                              courseCertTemplate?.passingScore || organization.passingScore,
                          }}
                          onSave={async (tpl) => {
                            const ok = await onSaveCertTemplate(activeCourse.id, tpl);
                            if (ok) {
                              setCourseCertTemplate(await onLoadCertTemplate(activeCourse.id));
                            }
                          }}
                        />
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* DEFAULT ORG CERTIFICATES & BADGES */}
          {nav === 'credentials' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight">
                  Default certificate & badge
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Set your school or company branding used across all new certificates and verified digital badges.
                </p>
              </div>
              <CertificateDesigner
                courseTitlePreview="Sample Cohort Program"
                saveLabel="Save organization defaults"
                initial={{
                  issuerName: organization.name,
                  issuerType: organization.orgType,
                  certificateTitle: organization.certificateTitle,
                  badgeLabel: organization.badgeLabel,
                  subtitle: `Issued by ${organization.name} for mastering course skills and passing the final verification quiz.`,
                  accentColor: organization.accentColor,
                  sealText: organization.sealText,
                  signerName: organization.signerName,
                  signerTitle: organization.signerTitle,
                  passingScore: organization.passingScore,
                }}
                onSave={async (tpl) => {
                  await onUpdateOrganization({
                    name: tpl.issuerName,
                    orgType: tpl.issuerType === 'school' ? 'school' : 'company',
                    certificateTitle: tpl.certificateTitle,
                    badgeLabel: tpl.badgeLabel,
                    sealText: tpl.sealText,
                    accentColor: tpl.accentColor,
                    signerName: tpl.signerName,
                    signerTitle: tpl.signerTitle,
                    passingScore: tpl.passingScore,
                  });
                }}
              />
            </div>
          )}

          {/* LIVE EVENTS & RTMP */}
          {nav === 'live' && liveEventsProps && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight">
                  Live events & RTMP broadcasts
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Host live cohorts, town halls, and workshops directly on Forge or stream via OBS / StreamYard / vMix.
                </p>
              </div>
              <LiveEventsManager
                events={liveEventsProps.events}
                hostName={organization.name}
                hostRole={
                  organization.orgType === 'school'
                    ? 'Partner School'
                    : 'Partner Company'
                }
                orgId={organization.ownerUid}
                orgName={organization.name}
                orgType={organization.orgType}
                streamConfig={liveEventsProps.streamConfig}
                onProvisionRtmp={liveEventsProps.onProvisionRtmp}
                onCreateEvent={liveEventsProps.onCreateEvent}
                onUpdateStatus={liveEventsProps.onUpdateStatus}
                onUpdatePlayback={liveEventsProps.onUpdatePlayback}
                onLoadBroadcastConfig={liveEventsProps.onLoadBroadcastConfig}
                onSaveBroadcastConfig={liveEventsProps.onSaveBroadcastConfig}
                onDeleteEvent={liveEventsProps.onDeleteEvent}
                onOpenStage={liveEventsProps.onOpenStage}
              />
            </div>
          )}

          {/* SETTINGS */}
          {nav === 'settings' && (
            <div className="max-w-xl space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight">
                  Organization settings
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Signed in as {organization.contactEmail}
                </p>
              </div>

              <form
                onSubmit={handleSaveSettings}
                className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6 space-y-4"
              >
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Organization name</label>
                  <input
                    required
                    minLength={2}
                    maxLength={120}
                    value={setName}
                    onChange={(e) => setSetName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Institution type</label>
                  <select
                    value={setType}
                    onChange={(e) => setSetType(e.target.value as 'school' | 'company')}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                  >
                    <option value="school">School / University / Academy</option>
                    <option value="company">Company / Corporate Team</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Mission / tagline</label>
                  <input
                    maxLength={240}
                    value={setTagline}
                    onChange={(e) => setSetTagline(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Website URL</label>
                  <input
                    type="url"
                    maxLength={300}
                    value={setWebsite}
                    onChange={(e) => setSetWebsite(e.target.value)}
                    placeholder="https://"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-4 py-2.5 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-60 text-white text-xs font-semibold"
                >
                  {savingSettings ? 'Saving...' : 'Save changes'}
                </button>
              </form>
            </div>
          )}
        </main>
      </div>

      {onUpdateCourse && (
        <EditCourseModal
          course={editingCourse}
          onClose={() => setEditingCourse(null)}
          onSave={onUpdateCourse}
        />
      )}

      {onUpdateVideo && activeCourse && (
        <EditLessonModal
          lesson={editingLesson}
          onClose={() => setEditingLesson(null)}
          onSave={async (videoId, input) => {
            const ok = await onUpdateVideo(activeCourse.id, videoId, input);
            if (ok !== false) {
              setVideos(await onLoadVideos(activeCourse.id));
            }
            return ok;
          }}
        />
      )}
    </div>
  );
};
