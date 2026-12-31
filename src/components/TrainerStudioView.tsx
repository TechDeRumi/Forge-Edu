import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  GraduationCap,
  HelpCircle,
  Pencil,
  Plus,
  Radio,
  Trash2,
  UserPlus,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { CAMPUS_TRACKS } from '../data/curriculum';
import {
  AssignedOrgMembership,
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
  QuizQuestion,
  TrackName,
  TrainerApplication,
  TrainerCourse,
} from '../types/campus';
import { CreateLiveEventInput, StreamServerConfig } from '../hooks/useLiveEvents';
import { CertificateDesigner } from './CertificateDesigner';
import { QuizBuilder } from './CourseQuizPanel';
import { LiveEventsManager } from './LiveEventsManager';
import { CourseDetailsUpdate, EditCourseModal } from './EditCourseModal';
import { EditLessonModal, LessonDetailsUpdate } from './EditLessonModal';

interface TrainerStudioViewProps {
  isSignedIn: boolean;
  onSignIn: () => void;
  application: TrainerApplication | null;
  myCourses: TrainerCourse[];
  assignedOrgs?: AssignedOrgMembership[];
  onSubmitApplication: (input: {
    specialty: TrackName;
    experienceYears: number;
    bio: string;
    portfolioUrl?: string;
  }) => Promise<boolean | void>;
  onCreateCourse: (input: {
    title: string;
    track: TrackName;
    level: TrainerCourse['level'];
    description: string;
    scheduleLabel: string;
    status: 'active' | 'draft';
    targetOrgId?: string;
  }) => Promise<string | null | void>;
  onAssignCourseToOrg?: (
    courseId: string,
    targetOrg: { orgId: string; orgName: string; orgType: 'school' | 'company' } | null
  ) => Promise<boolean | void>;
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

type StudioTab = 'videos' | 'students' | 'attendance' | 'quiz' | 'certificate';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export const TrainerStudioView: React.FC<TrainerStudioViewProps> = ({
  isSignedIn,
  onSignIn,
  application,
  myCourses,
  assignedOrgs = [],
  onSubmitApplication,
  onCreateCourse,
  onAssignCourseToOrg,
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
  liveEventsProps,
}) => {
  // Application form state
  const [specialty, setSpecialty] = useState<TrackName>(application?.specialty || 'AI Strategy');
  const [experienceYears, setExperienceYears] = useState<number>(application?.experienceYears || 3);
  const [bio, setBio] = useState(application?.bio || '');
  const [portfolioUrl, setPortfolioUrl] = useState(application?.portfolioUrl || '');
  const [applying, setApplying] = useState(false);

  // Verified studio state
  const [studioMode, setStudioMode] = useState<'courses' | 'live'>('courses');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [studioTab, setStudioTab] = useState<StudioTab>('videos');
  const [showNewCourse, setShowNewCourse] = useState(false);

  // New course fields
  const [courseTitle, setCourseTitle] = useState('');
  const [courseTrack, setCourseTrack] = useState<TrackName>('AI Strategy');
  const [courseLevel, setCourseLevel] = useState<TrainerCourse['level']>('Applied');
  const [courseSchedule, setCourseSchedule] = useState('Mon / Wed · 18:00');
  const [courseDesc, setCourseDesc] = useState('');
  const [courseTargetOrgId, setCourseTargetOrgId] = useState<string>('');
  const [linkingOrg, setLinkingOrg] = useState(false);
  const [editingCourse, setEditingCourse] = useState<TrainerCourse | null>(null);
  const [editingLesson, setEditingLesson] = useState<CourseVideo | null>(null);

  // Default new course to first assigned organization so courses appear in company/institute portal automatically
  useEffect(() => {
    if (!courseTargetOrgId && assignedOrgs.length > 0) {
      setCourseTargetOrgId(assignedOrgs[0].orgId);
    }
  }, [assignedOrgs, courseTargetOrgId]);

  // Selected course subcollections
  const [videos, setVideos] = useState<CourseVideo[]>([]);
  const [enrollments, setEnrollments] = useState<CourseEnrollment[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [courseQuiz, setCourseQuiz] = useState<CourseQuiz | null>(null);
  const [courseCertTemplate, setCourseCertTemplate] = useState<CertificateTemplate | null>(null);
  const [loadingCourseData, setLoadingCourseData] = useState(false);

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

  // Auto-select first course when courses load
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

  // Load subcollections when active course changes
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
    setLoadingCourseData(true);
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
        if (!cancelled) setLoadingCourseData(false);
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

  // Seed attendance draft when date or approved students change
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

  // Compute overall attendance rate per student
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

  // 1. Not Signed In
  if (!isSignedIn) {
    return (
      <div className="max-w-xl mx-auto my-12 rounded-2xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-10 text-center space-y-4">
        <GraduationCap className="w-9 h-9 text-[#5045C8] dark:text-[#BDC845] mx-auto" />
        <h1 className="font-display text-2xl font-bold text-[#0F111A] dark:text-white">
          Trainer Studio
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
          Sign in with Google to apply as a verified Forge trainer. Once verified by admin, you can launch courses, register students, record daily attendance, and publish daily video links.
        </p>
        <button
          onClick={onSignIn}
          className="px-5 py-2.5 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] text-white text-sm font-semibold transition-colors"
        >
          Sign in to apply
        </button>
      </div>
    );
  }

  const hasOrgTrainerAccess = assignedOrgs.length > 0;
  const isApprovedIndependent = application?.status === 'approved';

  // 2. Not Applied or Rejected (and not assigned to any organization) → Application Form
  if (!hasOrgTrainerAccess && (!application || application.status === 'rejected')) {
    const handleApply = async (e: React.FormEvent) => {
      e.preventDefault();
      setApplying(true);
      try {
        await onSubmitApplication({ specialty, experienceYears, bio, portfolioUrl });
      } finally {
        setApplying(false);
      }
    };

    return (
      <div className="max-w-2xl space-y-6 pb-12">
        <div>
          <p className="text-xs font-medium text-[#5045C8] dark:text-[#BDC845] mb-1.5">
            Trainer Studio
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F111A] dark:text-white">
            Apply to become a trainer
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
            Submit your teaching profile for admin verification. Once approved, you can publish courses, register students, track daily attendance, and upload daily video links.
          </p>
        </div>

        {application?.status === 'rejected' && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/8 p-4 text-sm text-rose-700 dark:text-rose-300">
            Your previous application was not approved.
            {application.reviewNote ? ` Admin note: ${application.reviewNote}` : ''} You can update your details and re-submit below.
          </div>
        )}

        <form
          onSubmit={handleApply}
          className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Primary specialty track (custom or suggested)
              </label>
              <input
                list="trainer-specialty-tracks"
                required
                minLength={2}
                maxLength={60}
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                placeholder="e.g., Web Development, AI Strategy"
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
              />
              <datalist id="trainer-specialty-tracks">
                {CAMPUS_TRACKS.map((tr) => (
                  <option key={tr} value={tr} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Years of experience
              </label>
              <input
                type="number"
                min={0}
                max={60}
                required
                value={experienceYears}
                onChange={(e) => setExperienceYears(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Teaching background & topics you will teach
            </label>
            <textarea
              required
              minLength={10}
              maxLength={1200}
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Summarize your real-world experience, courses you plan to run, and student outcomes..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Portfolio or LinkedIn URL (optional)
            </label>
            <input
              type="url"
              maxLength={300}
              value={portfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
              placeholder="https://linkedin.com/in/yourprofile"
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
            />
          </div>

          <button
            type="submit"
            disabled={applying}
            className="px-5 py-2.5 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
          >
            {applying
              ? 'Submitting...'
              : application?.status === 'rejected'
              ? 'Re-submit application'
              : 'Submit trainer application'}
          </button>
        </form>
      </div>
    );
  }

  // 3. Pending Admin Verification (only if not already assigned by an approved organization)
  if (!hasOrgTrainerAccess && application?.status === 'pending') {
    return (
      <div className="max-w-2xl space-y-6 pb-12">
        <div>
          <p className="text-xs font-medium text-amber-600 dark:text-amber-400 mb-1.5">
            Verification pending
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F111A] dark:text-white">
            Application under admin review
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
            Your trainer application has been sent to the Forge administrator. As soon as it is verified, you will unlock full course creation, student registration, attendance, and daily video publishing here.
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6 space-y-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {application.specialty} · {application.experienceYears} yrs experience · Submitted{' '}
            {new Date(application.createdAtMs).toLocaleDateString()}
          </p>
          <p className="text-sm text-[#0F111A] dark:text-slate-200 leading-relaxed">
            {application.bio}
          </p>
          {application.portfolioUrl && (
            <a
              href={application.portfolioUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4338CA] dark:text-[#A5B4FC] hover:underline"
            >
              <span>{application.portfolioUrl}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    );
  }

  // 4. Verified Trainer OR Assigned Organization Trainer Studio Workspace
  const handleCreateCourseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = await onCreateCourse({
      title: courseTitle,
      track: courseTrack,
      level: courseLevel,
      description: courseDesc,
      scheduleLabel: courseSchedule,
      status: 'active',
      targetOrgId: courseTargetOrgId && courseTargetOrgId !== 'personal' ? courseTargetOrgId : undefined,
    });
    if (id) {
      setSelectedCourseId(id);
      setCourseTitle('');
      setCourseDesc('');
      setShowNewCourse(false);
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
      const refreshed = await onLoadVideos(activeCourse.id);
      setVideos(refreshed);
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
      const refreshed = await onLoadEnrollments(activeCourse);
      setEnrollments(refreshed);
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
        const refreshed = await onLoadAttendance(activeCourse);
        setAttendanceRecords(refreshed);
      }
    } finally {
      setSavingAtt(false);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#5C6400] dark:text-[#BDC845] mb-1 flex items-center gap-1.5 flex-wrap">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>
              {isApprovedIndependent && application
                ? `Verified trainer · ${application.specialty}`
                : `Assigned trainer · ${assignedOrgs.map((o) => o.orgName).join(', ')}`}
            </span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F111A] dark:text-white">
            Trainer Studio
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Create courses, register students, record daily attendance, and publish daily lesson video or reading lessons.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto flex-wrap">
          {liveEventsProps && (
            <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/80 dark:bg-[#141622] border border-slate-200 dark:border-[#222536]">
              <button
                onClick={() => setStudioMode('courses')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  studioMode === 'courses'
                    ? 'bg-white dark:bg-[#5045C8] text-[#0F111A] dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Courses
              </button>
              <button
                onClick={() => setStudioMode('live')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  studioMode === 'live'
                    ? 'bg-white dark:bg-[#5045C8] text-[#0F111A] dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                <span>Live & RTMP</span>
              </button>
            </div>
          )}

          {studioMode === 'courses' && (
            <button
              onClick={() => setShowNewCourse(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>New course</span>
            </button>
          )}
        </div>
      </div>

      {assignedOrgs.length > 0 && (
        <div className="rounded-xl bg-[#5045C8]/8 dark:bg-[#5045C8]/15 border border-[#5045C8]/25 px-4 py-3 text-xs text-slate-700 dark:text-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>
            Assigned faculty at{' '}
            <strong className="font-semibold text-[#0F111A] dark:text-white">
              {assignedOrgs.map((o) => o.orgName).join(', ')}
            </strong>
            . Courses linked to an organization automatically appear inside its portal.
          </span>
        </div>
      )}

      {studioMode === 'live' && liveEventsProps ? (
        <LiveEventsManager
          events={liveEventsProps.events}
          hostName={application?.displayName || assignedOrgs[0]?.trainerName || 'Trainer'}
          hostRole={
            application
              ? `Verified Trainer · ${application.specialty}`
              : `Assigned Trainer · ${assignedOrgs[0]?.orgName || 'Organization'}`
          }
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
      ) : (
      <>
      {/* New Course Drawer / Panel */}
      {showNewCourse && (
        <form
          onSubmit={handleCreateCourseSubmit}
          className="rounded-xl bg-white dark:bg-[#141622] border border-[#5045C8]/40 p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#0F111A] dark:text-white">
              Create a trainer course
            </h2>
            <button
              type="button"
              onClick={() => setShowNewCourse(false)}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                Course title
              </label>
              <input
                required
                minLength={3}
                maxLength={140}
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                placeholder="e.g., Applied AI Workflows Cohort 2026"
                className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm focus:outline-none focus:border-[#5045C8]"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                Schedule
              </label>
              <input
                required
                minLength={2}
                maxLength={80}
                value={courseSchedule}
                onChange={(e) => setCourseSchedule(e.target.value)}
                placeholder="Mon / Wed · 18:00"
                className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm focus:outline-none focus:border-[#5045C8]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                Custom track (type any track)
              </label>
              <input
                list="course-custom-tracks"
                required
                minLength={2}
                maxLength={60}
                value={courseTrack}
                onChange={(e) => setCourseTrack(e.target.value)}
                placeholder="e.g., Data Engineering, Digital Marketing"
                className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm focus:outline-none focus:border-[#5045C8]"
              />
              <datalist id="course-custom-tracks">
                {CAMPUS_TRACKS.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                Level
              </label>
              <select
                value={courseLevel}
                onChange={(e) => setCourseLevel(e.target.value as TrainerCourse['level'])}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm focus:outline-none focus:border-[#5045C8]"
              >
                <option value="Foundation">Foundation</option>
                <option value="Applied">Applied</option>
                <option value="Leadership">Leadership</option>
              </select>
            </div>
          </div>

          {assignedOrgs.length > 0 && (
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                Publish under organization (shows inside their portal)
              </label>
              <select
                value={courseTargetOrgId}
                onChange={(e) => setCourseTargetOrgId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm focus:outline-none focus:border-[#5045C8]"
              >
                {assignedOrgs.map((org) => (
                  <option key={org.orgId} value={org.orgId}>
                    {org.orgName} ({org.orgType === 'school' ? 'Educational Institute' : 'Company'})
                  </option>
                ))}
                <option value="personal">Personal / Independent course</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
              Description
            </label>
            <textarea
              required
              minLength={10}
              maxLength={1500}
              rows={3}
              value={courseDesc}
              onChange={(e) => setCourseDesc(e.target.value)}
              placeholder="Outline what students will build, live session cadence, and outcomes..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm focus:outline-none focus:border-[#5045C8]"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewCourse(false)}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300"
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

      {/* Courses Picker */}
      {myCourses.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-12 text-center">
          <p className="font-display text-base font-semibold text-[#0F111A] dark:text-white mb-1.5">
            Create your first course
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
            Once published, learners can enroll and you can manage daily video links, students, and attendance.
          </p>
          <button
            onClick={() => setShowNewCourse(true)}
            className="px-4 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] text-white text-xs font-semibold"
          >
            New course
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Course Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {myCourses.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCourseId(c.id)}
                className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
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
              {/* Active Course Header */}
              <div className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {activeCourse.track} · {activeCourse.level} · {activeCourse.scheduleLabel}
                    {activeCourse.orgName ? ` · ${activeCourse.orgName}` : ''}
                  </p>
                  <h2 className="font-display text-xl font-bold text-[#0F111A] dark:text-white mt-0.5">
                    {activeCourse.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
                    {activeCourse.description}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 flex-wrap shrink-0">
                  {assignedOrgs.length > 0 && onAssignCourseToOrg && (
                    <select
                      aria-label="Link course to organization"
                      disabled={linkingOrg}
                      value={activeCourse.orgId || 'personal'}
                      onChange={async (e) => {
                        const val = e.target.value;
                        setLinkingOrg(true);
                        try {
                          if (val === 'personal') {
                            await onAssignCourseToOrg(activeCourse.id, null);
                          } else {
                            const match = assignedOrgs.find((o) => o.orgId === val);
                            if (match) {
                              await onAssignCourseToOrg(activeCourse.id, {
                                orgId: match.orgId,
                                orgName: match.orgName,
                                orgType: match.orgType,
                              });
                            }
                          }
                        } finally {
                          setLinkingOrg(false);
                        }
                      }}
                      className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-xs font-medium text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8] disabled:opacity-60"
                    >
                      <option value="personal">Personal / Unlinked</option>
                      {assignedOrgs.map((org) => (
                        <option key={org.orgId} value={org.orgId}>
                          Org: {org.orgName}
                        </option>
                      ))}
                    </select>
                  )}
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
                    onClick={() => onDeleteCourse(activeCourse.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2A2E42] text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete course</span>
                  </button>
                </div>
              </div>

              {/* Studio Sub-tabs */}
              <div className="flex items-center gap-1 border-b border-slate-200 dark:border-[#222536] overflow-x-auto">
                {(
                  [
                    { id: 'videos', label: `Lessons (${videos.length})`, icon: Video },
                    {
                      id: 'students',
                      label: `Students (${approvedEnrollments.length}${
                        pendingEnrollments.length ? ` · ${pendingEnrollments.length} pending` : ''
                      })`,
                      icon: UserPlus,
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
                    onClick={() => setStudioTab(id)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                      studioTab === id
                        ? 'border-[#5045C8] dark:border-[#BDC845] text-[#0F111A] dark:text-white'
                        : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-[#0F111A] dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {loadingCourseData ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-6">
                  Loading course workspace...
                </p>
              ) : studioTab === 'videos' ? (
                <div className="space-y-6">
                  <form
                    onSubmit={handleAddVideoSubmit}
                    className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-display text-sm font-semibold text-[#0F111A] dark:text-white">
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
                        type="text"
                        required
                        minLength={2}
                        maxLength={140}
                        value={vidTitle}
                        onChange={(e) => setVidTitle(e.target.value)}
                        placeholder={
                          vidType === 'text' ? 'Reading / text lesson title' : 'Day session title'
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
                          type="text"
                          maxLength={1000}
                          value={vidNotes}
                          onChange={(e) => setVidNotes(e.target.value)}
                          placeholder="Optional lesson summary or homework note"
                          className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                        />
                        <textarea
                          rows={3}
                          maxLength={12000}
                          value={vidTranscript}
                          onChange={(e) => setVidTranscript(e.target.value)}
                          placeholder="Optional video transcript / script for accurate word-for-word translation (English, Urdu, Turkish, Pashto, Arabic)..."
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
                          type="text"
                          maxLength={1000}
                          value={vidNotes}
                          onChange={(e) => setVidNotes(e.target.value)}
                          placeholder="Optional short summary or homework note"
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
                      <p className="p-6 text-sm text-slate-500 dark:text-slate-400">
                        No lessons added yet. Mix video links and text/reading lessons inside this course.
                      </p>
                    ) : (
                      videos.map((v) => {
                        const isText = v.contentType === 'text';
                        return (
                          <div key={v.id} className="p-5 flex items-start justify-between gap-4">
                            <div className="min-w-0">
                              <p className="inline-flex items-center gap-1.5 text-xs font-mono tabular-nums text-[#4338CA] dark:text-[#BDC845]">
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
                              <h4 className="text-sm font-semibold text-[#0F111A] dark:text-white mt-0.5">
                                {v.title}
                              </h4>
                              {v.notes && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                  {v.notes}
                                </p>
                              )}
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
              ) : studioTab === 'students' ? (
                <div className="space-y-6">
                  {pendingEnrollments.length > 0 && (
                    <section className="rounded-xl bg-amber-500/8 border border-amber-500/30 p-5 space-y-3">
                      <h3 className="font-display text-sm font-semibold text-amber-700 dark:text-amber-300">
                        Pending approval requests ({pendingEnrollments.length})
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Students cannot watch your course videos until you approve them here.
                      </p>
                      <div className="divide-y divide-amber-500/20">
                        {pendingEnrollments.map((s) => (
                          <div
                            key={s.id}
                            className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div>
                              <p className="text-sm font-medium text-[#0F111A] dark:text-white">
                                {s.studentName}
                              </p>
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
                    className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6 space-y-4"
                  >
                    <h3 className="font-display text-sm font-semibold text-[#0F111A] dark:text-white">
                      Register a student (pre-approved)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={stuName}
                        onChange={(e) => setStuName(e.target.value)}
                        placeholder="Full name"
                        className="px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                      />
                      <input
                        type="email"
                        required
                        maxLength={200}
                        value={stuEmail}
                        onChange={(e) => setStuEmail(e.target.value)}
                        placeholder="student@email.com"
                        className="px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm"
                      />
                      <input
                        type="text"
                        maxLength={200}
                        value={stuCohort}
                        onChange={(e) => setStuCohort(e.target.value)}
                        placeholder="Batch / note (optional)"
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
                      <p className="p-6 text-sm text-slate-500 dark:text-slate-400">
                        No approved students in this course yet.
                      </p>
                    ) : (
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-[#222536] text-xs font-medium text-slate-500 dark:text-slate-400">
                            <th className="py-3 px-6">Student</th>
                            <th className="py-3 px-4">Email</th>
                            <th className="py-3 px-4">Cohort / Note</th>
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
                                <td className="py-3.5 px-6 font-medium text-[#0F111A] dark:text-white">
                                  {s.studentName}
                                </td>
                                <td className="py-3.5 px-4 font-mono text-xs text-slate-500 dark:text-slate-400">
                                  {s.studentEmail}
                                </td>
                                <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400">
                                  {s.cohortNote || '—'}
                                </td>
                                <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-[#4338CA] dark:text-[#BDC845]">
                                  {pct}
                                </td>
                                <td className="py-3.5 px-6 text-right">
                                  <button
                                    onClick={async () => {
                                      await onRemoveEnrollment(activeCourse.id, s.id);
                                      setEnrollments((prev) => prev.filter((item) => item.id !== s.id));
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
                </div>
              ) : studioTab === 'attendance' ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-5">
                    <div className="flex items-center gap-3">
                      <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Attendance date
                      </label>
                      <input
                        type="date"
                        value={attDate}
                        onChange={(e) => setAttDate(e.target.value)}
                        className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm font-mono tabular-nums"
                      />
                    </div>
                    <button
                      disabled={savingAtt || approvedEnrollments.length === 0}
                      onClick={handleSaveAttendance}
                      className="px-4 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-50 text-white text-xs font-semibold"
                    >
                      {savingAtt ? 'Saving...' : 'Save attendance'}
                    </button>
                  </div>

                  <div className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] divide-y divide-slate-200 dark:divide-[#222536]">
                    {approvedEnrollments.length === 0 ? (
                      <p className="p-6 text-sm text-slate-500 dark:text-slate-400">
                        Approve students first in the Students tab before marking daily attendance.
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
                              <p className="text-sm font-medium text-[#0F111A] dark:text-white">
                                {s.studentName}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {s.studentEmail}
                              </p>
                            </div>

                            <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#222536] self-start sm:self-auto">
                              {(['present', 'late', 'absent'] as const).map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() =>
                                    setAttDraft((prev) => ({ ...prev, [s.id]: opt }))
                                  }
                                  className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition-colors ${
                                    status === opt
                                      ? opt === 'present'
                                        ? 'bg-[#BDC845] text-[#0D0E14]'
                                        : opt === 'late'
                                        ? 'bg-amber-500 text-[#0D0E14]'
                                        : 'bg-rose-600 text-white'
                                      : 'text-slate-500 dark:text-slate-400'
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
              ) : studioTab === 'quiz' ? (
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
                    issuerName: courseCertTemplate?.issuerName || activeCourse.trainerName,
                    issuerType: courseCertTemplate?.issuerType || 'trainer',
                    certificateTitle:
                      courseCertTemplate?.certificateTitle || 'Certificate of Mastery',
                    badgeLabel: courseCertTemplate?.badgeLabel || 'Verified Graduate',
                    subtitle:
                      courseCertTemplate?.subtitle ||
                      `Awarded by ${activeCourse.trainerName} for completing all sessions and passing the final quiz.`,
                    accentColor: courseCertTemplate?.accentColor || '#5045C8',
                    sealText: courseCertTemplate?.sealText || 'VERIFIED 2026',
                    signerName: courseCertTemplate?.signerName || activeCourse.trainerName,
                    signerTitle: courseCertTemplate?.signerTitle || 'Lead Trainer',
                    passingScore: courseCertTemplate?.passingScore || courseQuiz?.passingScore || 75,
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
      </>
      )}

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
