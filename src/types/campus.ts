export type TrackName = string;

export type NavSection =
  | 'home'
  | 'programs'
  | 'events'
  | 'community'
  | 'toolkit'
  | 'certificates'
  | 'trainer'
  | 'admin'
  | 'team';

export type LessonType = 'video' | 'exercise' | 'reading';

export interface TranscriptCue {
  timeSec: number;
  label: string;
  text: string;
}

export interface LessonResource {
  title: string;
  kind: 'Prompt Template' | 'Checklist' | 'Framework' | 'Case Brief';
  content: string;
}

export interface LessonSlide {
  timeSec: number;
  heading: string;
  bullets: string[];
  framework?: string;
}

export interface Lesson {
  id: string;
  title: string;
  durationSec: number;
  durationLabel: string;
  type: LessonType;
  instructor: string;
  instructorRole: string;
  summary: string;
  keyTakeaways: string[];
  exercisePrompt: string;
  exerciseExample: string;
  transcript: TranscriptCue[];
  resources: LessonResource[];
  xp: number;
  videoUrl?: string;
  videoTranscript?: string;
  textContent?: string;
  isAiTrainerLesson?: boolean;
  slides?: LessonSlide[];
}

export interface ProgramModule {
  id: string;
  index: string;
  title: string;
  description: string;
  lessons: Lesson[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface CourseQuiz {
  courseId: string;
  title: string;
  passingScore: number;
  questions: QuizQuestion[];
  updatedAtMs: number;
}

export interface QuizAttemptRecord {
  programId: string;
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  passed: boolean;
  updatedAtMs: number;
}

export type IssuerType = 'forge' | 'trainer' | 'school' | 'company';

export interface CertificateTemplate {
  courseId: string;
  issuerName: string;
  issuerType: IssuerType;
  certificateTitle: string;
  badgeLabel: string;
  subtitle: string;
  accentColor: string;
  sealText: string;
  signerName: string;
  signerTitle: string;
  passingScore: number;
  updatedAtMs: number;
}

export interface Program {
  id: string;
  title: string;
  shortTitle: string;
  track: TrackName;
  partnerLabel: string;
  level: 'Foundation' | 'Applied' | 'Leadership';
  durationLabel: string;
  instructor: string;
  instructorRole: string;
  image: string;
  heroImage?: string;
  description: string;
  outcome: string;
  modules: ProgramModule[];
  isTrainerCourse?: boolean;
  trainerCourse?: TrainerCourse;
  scheduleLabel?: string;
  orgName?: string;
  orgType?: 'school' | 'company';
  quiz?: CourseQuiz;
  certificateTemplate?: CertificateTemplate;
}

export type LiveEventStatus = 'scheduled' | 'live' | 'ended';

export interface LiveEvent {
  id: string;
  title: string;
  host: string;
  hostRole: string;
  hostUid?: string;
  orgId?: string;
  orgName?: string;
  orgType?: 'school' | 'company';
  dateLabel: string;
  isoStart: string;
  durationMinutes: number;
  category: 'Masterclass' | 'Workshop' | 'Live Q&A' | 'Executive Briefing';
  status: LiveEventStatus;
  streamMode: 'rtmp' | 'external';
  playbackUrl?: string;
  attendeesCount: number;
  image: string;
  summary: string;
  programId?: string;
  createdAtMs?: number;
}

export interface BroadcastConfig {
  hostUid: string;
  provider: 'manual' | 'livepeer' | 'mux' | 'cloudflare';
  rtmpIngestUrl: string;
  streamKey: string;
  playbackUrl?: string;
  updatedAtMs?: number;
}

export interface LiveChatMessage {
  id: string;
  authorId: string;
  authorName: string;
  authorRole?: string;
  body: string;
  createdAtMs: number;
}

export interface ToolkitItem {
  id: string;
  authorUid?: string;
  authorName?: string;
  title: string;
  category: 'Prompt Framework' | 'Workflow Automation' | 'Governance Checklist' | 'Strategy Template';
  roleFit: string;
  estimatedSaved: string;
  summary: string;
  content: string;
  createdAtMs?: number;
}

export type PostTopic =
  | 'Workflows'
  | 'Prompt Engineering'
  | 'AI Strategy'
  | 'Showcase'
  | 'Q&A';

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorInitials: string;
  authorRole?: string;
  topic: PostTopic;
  title: string;
  body: string;
  visibility: 'public';
  likesCount: number;
  commentsCount: number;
  createdAtMs: number;
  isFeatured?: boolean;
}

export interface PostComment {
  id: string;
  authorId: string;
  authorName: string;
  body: string;
  createdAtMs: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  roleTitle?: string;
  track: TrackName;
  weeklyGoalMinutes: number;
  streakDays: number;
  totalXp: number;
  theme: 'dark' | 'light';
}

export interface LessonProgressRecord {
  programId: string;
  lessonId: string;
  completed: boolean;
  watchedSeconds: number;
  exerciseResponse?: string;
  updatedAtMs: number;
}

export interface LessonNoteRecord {
  id: string;
  programId: string;
  lessonId: string;
  timestampLabel: string;
  content: string;
  createdAtMs: number;
}

export interface BookmarkRecord {
  itemType: 'lesson' | 'toolkit' | 'program';
  itemId: string;
  title: string;
  createdAtMs: number;
}

export interface CertificateRecord {
  id: string;
  programId: string;
  programTitle: string;
  recipientName: string;
  verificationCode: string;
  issuerName?: string;
  issuerType?: IssuerType;
  certificateTitle?: string;
  badgeLabel?: string;
  subtitle?: string;
  accentColor?: string;
  sealText?: string;
  signerName?: string;
  signerTitle?: string;
  quizScore?: number;
  issuedAtMs: number;
}

export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export interface OrganizationProfile {
  ownerUid: string;
  name: string;
  orgType: 'school' | 'company';
  contactEmail: string;
  tagline: string;
  websiteUrl?: string;
  status: 'pending' | 'active' | 'verified' | 'suspended' | 'rejected';
  accentColor: string;
  certificateTitle: string;
  badgeLabel: string;
  sealText: string;
  signerName: string;
  signerTitle: string;
  passingScore: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface OrganizationTrainer {
  id: string;
  orgId: string;
  ownerUid: string;
  name: string;
  email: string;
  title: string;
  specialtyTrack: TrackName;
  status: 'active' | 'inactive';
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AssignedOrgMembership {
  id: string;
  orgId: string;
  orgName: string;
  orgType: 'school' | 'company';
  trainerId: string;
  trainerName: string;
  trainerEmail: string;
  title: string;
  specialtyTrack: TrackName;
  status: 'active' | 'inactive';
  updatedAtMs: number;
}

export interface TrainerApplication {
  applicantUid: string;
  displayName: string;
  email: string;
  specialty: TrackName;
  experienceYears: number;
  bio: string;
  portfolioUrl?: string;
  status: ApplicationStatus;
  reviewNote?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface TrainerCourse {
  id: string;
  trainerUid: string;
  trainerName: string;
  title: string;
  track: TrackName;
  level: 'Foundation' | 'Applied' | 'Leadership';
  description: string;
  scheduleLabel: string;
  status: 'active' | 'draft';
  orgId?: string;
  orgName?: string;
  orgType?: 'school' | 'company';
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CourseVideo {
  id: string;
  courseId: string;
  trainerUid: string;
  sessionDate: string;
  title: string;
  contentType?: 'video' | 'text';
  videoUrl?: string;
  textContent?: string;
  notes?: string;
  transcript?: string;
  createdAtMs: number;
}

export type EnrollmentStatus = 'pending' | 'approved' | 'rejected';

export interface CourseEnrollment {
  id: string;
  courseId: string;
  trainerUid: string;
  studentName: string;
  studentEmail: string;
  studentUid?: string;
  cohortNote?: string;
  status: EnrollmentStatus;
  enrolledAtMs: number;
  updatedAtMs?: number;
}

export type AttendanceStatus = 'present' | 'absent' | 'late';

export interface AttendanceRecord {
  id: string;
  courseId: string;
  trainerUid: string;
  enrollmentId: string;
  studentName: string;
  date: string;
  status: AttendanceStatus;
  updatedAtMs: number;
}

export type TranslationLanguage = 'English' | 'Urdu' | 'Turkish' | 'Pashto' | 'Arabic';
