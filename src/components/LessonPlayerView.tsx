import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  HelpCircle,
  Loader2,
  Lock,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Send,
  SkipBack,
  SkipForward,
  Sparkles,
  Subtitles,
  Trash2,
  UserPlus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BookmarkRecord,
  CertificateTemplate,
  EnrollmentStatus,
  Lesson,
  LessonNoteRecord,
  LessonProgressRecord,
  Program,
  QuizAttemptRecord,
  TrainerCourse,
  TranslationLanguage,
} from '../types/campus';
import { IMAGES } from '../data/curriculum';
import { toYouTubeEmbed } from '../utils/courseAdapter';
import { CourseQuiz } from '../types/campus';
import { QuizRunner } from './CourseQuizPanel';
import { MediaThumb } from './MediaThumb';

interface TranslationResult {
  language: TranslationLanguage;
  rtl: boolean;
  sourceUsed: 'captions' | 'transcript' | 'notes';
  summary: string;
  keyPoints: string[];
  vocabulary: Array<{ term: string; meaning: string }>;
  segments: Array<{ timeLabel: string; original: string; translated: string }>;
}

const TRANSLATION_LANGUAGES: Array<{ id: TranslationLanguage; label: string; native: string }> = [
  { id: 'English', label: 'English', native: 'English' },
  { id: 'Urdu', label: 'Urdu', native: 'اردو' },
  { id: 'Turkish', label: 'Turkish', native: 'Türkçe' },
  { id: 'Pashto', label: 'Pashto', native: 'پښتو' },
  { id: 'Arabic', label: 'Arabic', native: 'العربية' },
];

interface LessonPlayerViewProps {
  program: Program;
  lesson: Lesson;
  progress: Record<string, LessonProgressRecord>;
  notes: LessonNoteRecord[];
  bookmarks: Record<string, BookmarkRecord>;
  enrollmentStatus?: EnrollmentStatus | 'none';
  canBypassGate?: boolean;
  quizAttempt?: QuizAttemptRecord;
  onSubmitQuiz?: (opts: {
    programId: string;
    programTitle: string;
    shortTitle?: string;
    instructor?: string;
    template?: CertificateTemplate;
    correctCount: number;
    totalCount: number;
    passingScore: number;
    allLessonsCompleted: boolean;
  }) => Promise<{ scorePercent: number; passed: boolean }>;
  onGoToCertificates?: () => void;
  onBack: () => void;
  onSelectLesson: (program: Program, lesson: Lesson) => void;
  onToggleComplete: (
    programId: string,
    lessonId: string,
    durationSec: number,
    xp: number,
    forceComplete?: boolean
  ) => void;
  onSaveExercise: (programId: string, lessonId: string, text: string, xp: number) => void;
  onAddNote: (programId: string, lessonId: string, timestampLabel: string, content: string) => void;
  onDeleteNote: (noteId: string) => void;
  onToggleBookmark: (itemType: 'lesson' | 'toolkit' | 'program', itemId: string, title: string) => void;
  onEnrollCourse?: (course: TrainerCourse) => Promise<boolean | void>;
  isLoadingTrainerVideos?: boolean;
  showToast: (msg: string) => void;
}

type PlayerTab =
  | 'ai-trainer'
  | 'translate'
  | 'overview'
  | 'exercise'
  | 'notes'
  | 'transcript'
  | 'resources'
  | 'quiz';

interface TrainerMessage {
  id: string;
  role: 'user' | 'trainer';
  text: string;
  isError?: boolean;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const LessonPlayerView: React.FC<LessonPlayerViewProps> = ({
  program,
  lesson,
  progress,
  notes,
  bookmarks,
  enrollmentStatus = 'none',
  canBypassGate = false,
  quizAttempt,
  onSubmitQuiz,
  onGoToCertificates,
  onBack,
  onSelectLesson,
  onToggleComplete,
  onSaveExercise,
  onAddNote,
  onDeleteNote,
  onToggleBookmark,
  onEnrollCourse,
  isLoadingTrainerVideos = false,
  showToast,
}) => {
  const allLessons = useMemo(() => program.modules.flatMap((m) => m.lessons), [program]);
  const lessonIndex = allLessons.findIndex((l) => l.id === lesson.id);
  const prevLesson = lessonIndex > 0 ? allLessons[lessonIndex - 1] : null;
  const nextLesson = lessonIndex < allLessons.length - 1 ? allLessons[lessonIndex + 1] : null;

  const progressKey = `${program.id}_${lesson.id}`;
  const lessonRecord = progress[progressKey];
  const isCompleted = Boolean(lessonRecord?.completed);
  const isBookmarked = Boolean(bookmarks[lesson.id]);
  const externalEmbedUrl = useMemo(() => toYouTubeEmbed(lesson.videoUrl), [lesson.videoUrl]);
  const hasExternalVideo = Boolean(lesson.videoUrl);
  const isAccessLocked = Boolean(
    program.isTrainerCourse && !canBypassGate && enrollmentStatus !== 'approved'
  );
  const activeQuiz: CourseQuiz | undefined = program.quiz;

  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [muted, setMuted] = useState(false);
  const [aiStageMode, setAiStageMode] = useState<boolean>(
    Boolean(lesson.isAiTrainerLesson && !hasExternalVideo)
  );
  const [activeTab, setActiveTab] = useState<PlayerTab>(
    lesson.isAiTrainerLesson ? 'ai-trainer' : 'overview'
  );
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(program.modules.map((m) => [m.id, true]))
  );
  const [exerciseDraft, setExerciseDraft] = useState(lessonRecord?.exerciseResponse || '');
  const [noteDraft, setNoteDraft] = useState('');

  // Audio narration state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const isPlayingRef = useRef(false);
  const [activeCueIndex, setActiveCueIndex] = useState(0);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioSpeaking, setAudioSpeaking] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);

  // AI Trainer Q&A state
  const [questionDraft, setQuestionDraft] = useState('');
  const [askingTrainer, setAskingTrainer] = useState(false);
  const [trainerMessages, setTrainerMessages] = useState<TrainerMessage[]>([]);

  // Multilingual Video Translation & Summary state
  const translationCacheRef = useRef<Map<string, TranslationResult>>(new Map());
  const [selectedLang, setSelectedLang] = useState<TranslationLanguage>('Urdu');
  const [translating, setTranslating] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [translationResult, setTranslationResult] = useState<TranslationResult | null>(null);

  isPlayingRef.current = isPlaying;

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current = null;
    }
    setAudioSpeaking(false);
    setAudioLoading(false);
    setSpeakingMessageId(null);
  }, []);

  // Reset player state when switching lessons
  useEffect(() => {
    stopAudio();
    setIsPlaying(false);
    setElapsedSec(0);
    setActiveCueIndex(0);
    setAudioError(null);
    setAiStageMode(Boolean(lesson.isAiTrainerLesson && !lesson.videoUrl));
    setActiveTab(lesson.isAiTrainerLesson ? 'ai-trainer' : 'overview');
    setTrainerMessages([]);
    setQuestionDraft('');
    setTranslateError(null);
    setTranslationResult(translationCacheRef.current.get(`${lesson.id}_${selectedLang}`) || null);
    setExerciseDraft(progress[`${program.id}_${lesson.id}`]?.exerciseResponse || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [program.id, lesson.id, lesson.isAiTrainerLesson, lesson.videoUrl, stopAudio]);

  // Keep expandedModules in sync when trainer course videos finish loading
  useEffect(() => {
    setExpandedModules((prev) => {
      const next = { ...prev };
      program.modules.forEach((m) => {
        if (next[m.id] === undefined) next[m.id] = true;
      });
      return next;
    });
  }, [program.modules]);

  // Clean up audio on unmount
  useEffect(() => () => stopAudio(), [stopAudio]);

  // Update playback rate & mute on active audio element
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed;
      audioRef.current.muted = muted;
    }
  }, [playbackSpeed, muted]);

  // Timer playback for standard non-AI-audio mode (or when AI audio isn't active)
  useEffect(() => {
    if (!isPlaying || aiStageMode) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + playbackSpeed;
        if (next >= lesson.durationSec) {
          setIsPlaying(false);
          return lesson.durationSec;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, aiStageMode, playbackSpeed, lesson.durationSec]);

  const activeCue = useMemo(() => {
    if (!lesson.transcript.length) return null;
    if (aiStageMode) {
      return lesson.transcript[Math.min(activeCueIndex, lesson.transcript.length - 1)];
    }
    let found = lesson.transcript[0];
    for (const cue of lesson.transcript) {
      if (elapsedSec >= cue.timeSec) found = cue;
    }
    return found;
  }, [lesson.transcript, elapsedSec, aiStageMode, activeCueIndex]);

  const fetchSpeechDataUrl = useCallback(async (text: string, cacheKey: string): Promise<string> => {
    const cached = audioCacheRef.current.get(cacheKey);
    if (cached) return cached;

    const resp = await fetch('/api/ai-trainer/speak', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    const payload = (await resp.json().catch(() => ({}))) as {
      audioBase64?: string;
      mimeType?: string;
      error?: string;
    };
    if (!resp.ok || !payload.audioBase64) {
      throw new Error(payload.error || 'Voice narration is temporarily unavailable.');
    }
    const url = `data:${payload.mimeType || 'audio/wav'};base64,${payload.audioBase64}`;
    audioCacheRef.current.set(cacheKey, url);
    return url;
  }, []);

  const playCueWithVoice = useCallback(
    async (index: number) => {
      const cue = lesson.transcript[index];
      if (!cue) {
        setIsPlaying(false);
        setAudioSpeaking(false);
        return;
      }

      stopAudio();
      setActiveCueIndex(index);
      setElapsedSec(cue.timeSec);
      setAudioError(null);
      setAudioLoading(true);
      setIsPlaying(true);

      try {
        const dataUrl = await fetchSpeechDataUrl(cue.text, `${lesson.id}_${cue.timeSec}`);
        if (!isPlayingRef.current) {
          setAudioLoading(false);
          return;
        }
        const audio = new Audio(dataUrl);
        audio.playbackRate = playbackSpeed;
        audio.muted = muted;
        audioRef.current = audio;

        audio.onended = () => {
          setAudioSpeaking(false);
          if (!isPlayingRef.current) return;
          if (index + 1 < lesson.transcript.length) {
            void playCueWithVoice(index + 1);
          } else {
            setElapsedSec(lesson.durationSec);
            setIsPlaying(false);
          }
        };

        audio.onerror = () => {
          setAudioSpeaking(false);
          setIsPlaying(false);
          setAudioError('Unable to play synthesized audio in this browser.');
        };

        setAudioLoading(false);
        setAudioSpeaking(true);
        await audio.play();
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to generate trainer voice.';
        setAudioLoading(false);
        setAudioSpeaking(false);
        setIsPlaying(false);
        setAudioError(msg);
      }
    },
    [lesson.id, lesson.transcript, lesson.durationSec, playbackSpeed, muted, stopAudio, fetchSpeechDataUrl]
  );

  const toggleAiPlayback = () => {
    if (audioSpeaking || audioLoading) {
      stopAudio();
      setIsPlaying(false);
      return;
    }
    const startIdx =
      activeCueIndex >= lesson.transcript.length ? 0 : Math.max(0, activeCueIndex);
    void playCueWithVoice(startIdx);
  };

  const handleTogglePlay = () => {
    if (aiStageMode && lesson.transcript.length > 0) {
      toggleAiPlayback();
      return;
    }
    setIsPlaying((p) => !p);
  };

  const handleJumpCue = (index: number) => {
    const cue = lesson.transcript[index];
    if (!cue) return;
    setActiveCueIndex(index);
    setElapsedSec(cue.timeSec);
    if (aiStageMode) {
      void playCueWithVoice(index);
    } else {
      setIsPlaying(true);
    }
  };

  const handleSpeakAnswer = async (message: TrainerMessage) => {
    if (speakingMessageId === message.id) {
      stopAudio();
      return;
    }
    stopAudio();
    setIsPlaying(false);
    setAudioError(null);
    setSpeakingMessageId(message.id);
    setAudioLoading(true);
    try {
      const url = await fetchSpeechDataUrl(message.text, `qa_${message.id}`);
      const audio = new Audio(url);
      audio.playbackRate = playbackSpeed;
      audio.muted = muted;
      audioRef.current = audio;
      audio.onended = () => {
        setAudioSpeaking(false);
        setSpeakingMessageId(null);
      };
      audio.onerror = () => {
        setAudioSpeaking(false);
        setSpeakingMessageId(null);
        setAudioError('Unable to play voice reply.');
      };
      setAudioLoading(false);
      setAudioSpeaking(true);
      await audio.play();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Voice reply failed.';
      setAudioLoading(false);
      setAudioSpeaking(false);
      setSpeakingMessageId(null);
      setAudioError(msg);
    }
  };

  const handleAskTrainer = async (promptOverride?: string) => {
    const clean = (promptOverride ?? questionDraft).trim();
    if (clean.length < 2 || askingTrainer) return;
    setQuestionDraft('');

    const userMsg: TrainerMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: clean,
    };
    setTrainerMessages((prev) => [...prev, userMsg]);
    setAskingTrainer(true);

    try {
      const resp = await fetch('/api/ai-trainer/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: clean,
          programTitle: program.title,
          lessonTitle: lesson.title,
          lessonSummary: lesson.summary,
          keyTakeaways: lesson.keyTakeaways,
          transcriptText: lesson.transcript.map((c) => `${c.label}: ${c.text}`).join('\n'),
        }),
      });
      const payload = (await resp.json().catch(() => ({}))) as {
        answer?: string;
        error?: string;
      };
      if (!resp.ok || !payload.answer) {
        throw new Error(payload.error || 'AI trainer could not respond right now.');
      }
      setTrainerMessages((prev) => [
        ...prev,
        { id: `t_${Date.now()}`, role: 'trainer', text: payload.answer! },
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI trainer request failed.';
      setTrainerMessages((prev) => [
        ...prev,
        { id: `e_${Date.now()}`, role: 'trainer', text: msg, isError: true },
      ]);
    } finally {
      setAskingTrainer(false);
    }
  };

  const lessonNotes = useMemo(
    () => notes.filter((n) => n.programId === program.id && n.lessonId === lesson.id),
    [notes, program.id, lesson.id]
  );

  const completedInProgram = allLessons.filter(
    (l) => progress[`${program.id}_${l.id}`]?.completed
  ).length;
  const allLessonsDone = allLessons.length > 0 && completedInProgram >= allLessons.length;
  const programPct = Math.round((completedInProgram / Math.max(allLessons.length, 1)) * 100);
  const scrubPercent = Math.min(100, (elapsedSec / Math.max(lesson.durationSec, 1)) * 100);

  const handleTranslate = useCallback(
    async (lang: TranslationLanguage) => {
      setSelectedLang(lang);
      const cacheKey = `${lesson.id}_${lang}`;
      const cached = translationCacheRef.current.get(cacheKey);
      if (cached) {
        setTranslationResult(cached);
        setTranslateError(null);
        return;
      }

      setTranslating(true);
      setTranslateError(null);
      try {
        const transcriptJoined =
          lesson.videoTranscript?.trim() ||
          lesson.transcript.map((c) => `${c.label} ${c.text}`).join('\n');
        const resp = await fetch('/api/video/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: lesson.title,
            videoUrl: lesson.videoUrl || '',
            notes: lesson.summary,
            summary: lesson.summary,
            transcript: transcriptJoined,
            targetLanguage: lang,
          }),
        });
        const payload = (await resp.json().catch(() => ({}))) as Partial<TranslationResult> & {
          error?: string;
        };
        if (!resp.ok || !payload.summary || !Array.isArray(payload.segments)) {
          throw new Error(payload.error || 'Could not translate this lesson right now.');
        }
        const normalized: TranslationResult = {
          language: payload.language || lang,
          rtl: Boolean(payload.rtl),
          sourceUsed: payload.sourceUsed || 'notes',
          summary: payload.summary,
          keyPoints: Array.isArray(payload.keyPoints) ? payload.keyPoints : [],
          vocabulary: Array.isArray(payload.vocabulary) ? payload.vocabulary : [],
          segments: payload.segments,
        };
        translationCacheRef.current.set(cacheKey, normalized);
        setTranslationResult(normalized);
      } catch (err) {
        setTranslateError(err instanceof Error ? err.message : 'Translation failed.');
      } finally {
        setTranslating(false);
      }
    },
    [lesson.id, lesson.title, lesson.videoUrl, lesson.summary, lesson.videoTranscript, lesson.transcript]
  );

  const handleCopyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied to clipboard');
    } catch {
      showToast('Unable to copy automatically');
    }
  };

  const starterQuestions = [
    'Give me one practical example I can run today',
    'Explain this lesson in simple terms',
    'What is the biggest mistake teams make here?',
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#0F111A] dark:hover:text-white transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {program.shortTitle}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {!hasExternalVideo && (
            <button
              onClick={() => {
                stopAudio();
                setIsPlaying(false);
                setAiStageMode((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                aiStageMode
                  ? 'border-[#BDC845]/50 bg-[#BDC845]/15 text-[#5C6400] dark:text-[#BDC845]'
                  : 'border-slate-200 dark:border-[#2A2E42] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#191C2B]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{aiStageMode ? 'AI trainer active' : 'Switch to AI trainer'}</span>
            </button>
          )}

          {program.isTrainerCourse && program.trainerCourse && onEnrollCourse && !canBypassGate && (
            <button
              disabled={enrollmentStatus === 'pending' || enrollmentStatus === 'approved'}
              onClick={() => onEnrollCourse(program.trainerCourse!)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                enrollmentStatus === 'approved'
                  ? 'border-[#BDC845]/50 bg-[#BDC845]/15 text-[#5C6400] dark:text-[#BDC845]'
                  : enrollmentStatus === 'pending'
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                  : 'border-slate-200 dark:border-[#2A2E42] text-[#0F111A] dark:text-white hover:bg-slate-100 dark:hover:bg-[#191C2B]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>
                {enrollmentStatus === 'approved'
                  ? 'Approved'
                  : enrollmentStatus === 'pending'
                  ? 'Pending approval'
                  : enrollmentStatus === 'rejected'
                  ? 'Request again'
                  : 'Request enrollment'}
              </span>
            </button>
          )}

          <button
            onClick={() => onToggleBookmark('lesson', lesson.id, lesson.title)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
              isBookmarked
                ? 'border-[#5045C8]/40 bg-[#5045C8]/10 text-[#4338CA] dark:text-[#BDC845]'
                : 'border-slate-200 dark:border-[#2A2E42] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#191C2B]'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
            <span>{isBookmarked ? 'Saved' : 'Save lesson'}</span>
          </button>

          <button
            onClick={() =>
              onToggleComplete(program.id, lesson.id, lesson.durationSec, lesson.xp)
            }
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              isCompleted
                ? 'bg-[#BDC845] text-[#0D0E14] hover:bg-[#b0ba3f]'
                : 'bg-[#5045C8] hover:bg-[#4338B8] text-white'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isCompleted ? 'Completed' : 'Mark complete'}</span>
          </button>
        </div>
      </div>

      {/* Main Split Stage: 70% Video & Workspace / 30% Syllabus */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-6">
          {/* Interactive Video Stage */}
          <div className="rounded-2xl overflow-hidden bg-[#090A10] border border-slate-200/60 dark:border-[#222536]">
            {isAccessLocked ? (
              <div className="relative aspect-[16/9] w-full overflow-hidden flex items-center justify-center p-8 text-center">
                <MediaThumb
                  src={program.heroImage || program.image}
                  alt={program.title}
                  className="absolute inset-0 w-full h-full"
                  imgClassName="opacity-25 blur-[2px]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/75 to-black/70" />
                <div className="relative z-10 max-w-md space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center mx-auto">
                    <Lock className="w-5 h-5 text-[#BDC845]" />
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                    {enrollmentStatus === 'pending'
                      ? 'Waiting for trainer approval'
                      : enrollmentStatus === 'rejected'
                      ? 'Enrollment request declined'
                      : 'Approval required to watch'}
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {enrollmentStatus === 'pending'
                      ? `Your request has been sent to ${program.trainerCourse?.trainerName || program.instructor}. Videos and the final quiz unlock immediately once approved.`
                      : enrollmentStatus === 'rejected'
                      ? 'This request was declined. You can send a new enrollment request below.'
                      : `Enrollment in ${program.title} is curated by ${program.trainerCourse?.trainerName || program.instructor}. Request access to unlock daily recorded videos, multilingual translation, and the final quiz.`}
                  </p>
                  {program.trainerCourse && onEnrollCourse && (
                    <button
                      disabled={enrollmentStatus === 'pending'}
                      onClick={() => void onEnrollCourse(program.trainerCourse!)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] disabled:bg-amber-600/80 text-white text-sm font-semibold transition-colors"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>
                        {enrollmentStatus === 'pending'
                          ? 'Request pending trainer approval'
                          : enrollmentStatus === 'rejected'
                          ? 'Request enrollment again'
                          : 'Request enrollment'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            ) : hasExternalVideo ? (
              externalEmbedUrl ? (
                <div className="aspect-[16/9] w-full bg-black">
                  <iframe
                    src={externalEmbedUrl}
                    title={lesson.title}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="relative aspect-[16/9] w-full overflow-hidden flex items-center justify-center p-8 text-center">
                  <MediaThumb
                    src={program.heroImage || program.image}
                    alt={lesson.title}
                    className="absolute inset-0 w-full h-full"
                    imgClassName="opacity-35"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/65 to-black/50" />
                  <div className="relative z-10 max-w-lg space-y-4">
                    <p className="text-xs font-mono text-[#BDC845]">{lesson.durationLabel}</p>
                    <h2 className="font-display text-2xl font-bold text-white leading-snug">
                      {lesson.title}
                    </h2>
                    <p className="text-sm text-slate-300">
                      This recorded session is hosted externally by {lesson.instructor}. Open the video session directly to watch.
                    </p>
                    <a
                      href={lesson.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] text-white text-sm font-semibold transition-colors"
                    >
                      <span>Open video session</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              )
            ) : !aiStageMode && lesson.textContent ? (
              /* Rich Text / Reading Lesson Stage */
              <div className="bg-white dark:bg-[#141622] text-[#0F111A] dark:text-slate-100 p-6 sm:p-8 min-h-[360px] max-h-[680px] overflow-y-auto">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-200 dark:border-[#222536]">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <FileText className="w-4 h-4 text-[#5045C8] dark:text-[#BDC845]" />
                    <span>
                      Reading lesson ·{' '}
                      <span className="tabular-nums">
                        {lesson.textContent.trim().split(/\s+/).filter(Boolean).length.toLocaleString()} words
                      </span>{' '}
                      · {lesson.durationLabel} · {lesson.instructor}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyText(lesson.textContent || '')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4338CA] dark:text-[#BDC845] hover:underline"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy text</span>
                  </button>
                </div>

                <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0F111A] dark:text-white mb-4">
                  {lesson.title}
                </h2>

                <div className="space-y-4 text-sm sm:text-[15px] text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                  {lesson.textContent}
                </div>
              </div>
            ) : aiStageMode ? (
              /* AI Video Trainer Studio Stage — zero overlap, clean AI-made teaching points */
              <div className="w-full bg-[#0B0D16] flex flex-col">
                {/* 1. Full-width 16:9 AI Trainer Video Frame */}
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0A0C14] group">
                  <MediaThumb
                    src={IMAGES.aiTrainer}
                    alt={`AI Trainer ${lesson.instructor}`}
                    className="w-full h-full"
                    imgClassName={`object-cover object-top transition-transform duration-700 ${
                      audioSpeaking ? 'scale-[1.035]' : 'scale-100'
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D16]/85 via-transparent to-black/25 pointer-events-none" />

                  {/* Minimal Top Label */}
                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-3 pointer-events-none">
                    <span className="text-xs font-medium text-white/90 bg-black/50 backdrop-blur-sm px-2.5 py-1 rounded-md">
                      AI Video Trainer · {lesson.instructor}
                    </span>
                    <span className="font-mono text-xs text-white/85 bg-black/50 backdrop-blur-sm px-2.5 py-1 rounded-md tabular-nums">
                      Point {String(Math.min(activeCueIndex + 1, Math.max(lesson.transcript.length, 1))).padStart(2, '0')} /{' '}
                      {String(lesson.transcript.length).padStart(2, '0')}
                    </span>
                  </div>

                  {/* Center Play / Pause Hit Target */}
                  <button
                    onClick={handleTogglePlay}
                    aria-label={audioSpeaking || audioLoading ? 'Pause AI trainer' : 'Play AI trainer'}
                    className="absolute inset-0 flex items-center justify-center focus:outline-none"
                  >
                    <span
                      className={`w-16 h-16 rounded-full bg-[#5045C8]/95 hover:bg-[#5045C8] text-white flex items-center justify-center shadow-2xl transition-all duration-200 ${
                        audioSpeaking
                          ? 'opacity-0 group-hover:opacity-100 scale-95'
                          : 'opacity-100 scale-100'
                      }`}
                    >
                      {audioLoading ? (
                        <Loader2 className="w-7 h-7 animate-spin" />
                      ) : audioSpeaking ? (
                        <Pause className="w-7 h-7 fill-current" />
                      ) : (
                        <Play className="w-7 h-7 fill-current ml-0.5" />
                      )}
                    </span>
                  </button>

                  {/* Minimal Bottom Voice Bar inside video frame */}
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-3 pointer-events-none">
                    <p className="text-xs text-white/90 font-medium truncate">
                      {audioLoading
                        ? 'Generating trainer voice…'
                        : audioSpeaking
                        ? `Speaking point ${Math.min(activeCueIndex + 1, lesson.transcript.length)}`
                        : audioError
                        ? 'Voice paused — review notice below'
                        : 'Press play to start lesson'}
                    </p>
                    <div className="flex items-end gap-0.5 h-4 shrink-0" aria-hidden="true">
                      {[0.4, 0.9, 0.6, 1, 0.5].map((scale, i) => (
                        <span
                          key={i}
                          className={`w-1 rounded-full transition-all duration-150 ${
                            audioSpeaking ? 'bg-[#BDC845]' : 'bg-white/35'
                          }`}
                          style={{
                            height: audioSpeaking ? `${Math.round(scale * 16)}px` : '4px',
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* 2. Dedicated Active Caption Band (Normal flow — zero overlap) */}
                {captionsOn && activeCue && (
                  <div className="px-5 py-3.5 bg-[#101322] border-t border-white/10">
                    <p className="text-sm sm:text-[15px] text-white leading-relaxed">
                      <span className="font-mono text-xs text-[#BDC845] mr-2.5 tabular-nums">
                        {activeCue.label}
                      </span>
                      {activeCue.text}
                    </p>
                  </div>
                )}

                {/* 3. Dedicated Transport Bar (Normal flow — zero overlap) */}
                <div className="px-4 sm:px-5 py-3 bg-[#0B0D16] border-t border-white/10 space-y-2.5">
                  <div className="flex items-center gap-1.5">
                    {lesson.transcript.map((cue, idx) => {
                      const active = idx === activeCueIndex;
                      const past = idx < activeCueIndex;
                      return (
                        <button
                          key={cue.timeSec}
                          onClick={() => handleJumpCue(idx)}
                          title={`${cue.label}: ${cue.text}`}
                          aria-label={`Jump to point ${idx + 1}`}
                          className={`h-1.5 flex-1 rounded-full transition-colors ${
                            active
                              ? 'bg-[#BDC845]'
                              : past
                              ? 'bg-[#5045C8]'
                              : 'bg-white/20 hover:bg-white/40'
                          }`}
                        />
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-3 text-white text-xs">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <button
                        onClick={handleTogglePlay}
                        aria-label={audioSpeaking || audioLoading ? 'Pause trainer' : 'Play trainer'}
                        className="p-1.5 rounded hover:bg-white/10 hover:text-[#BDC845] transition-colors"
                      >
                        {audioLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : audioSpeaking ? (
                          <Pause className="w-4 h-4 fill-current" />
                        ) : (
                          <Play className="w-4 h-4 fill-current" />
                        )}
                      </button>
                      <button
                        onClick={() => handleJumpCue(Math.max(0, activeCueIndex - 1))}
                        aria-label="Previous point"
                        className="p-1.5 rounded hover:bg-white/10 hover:text-[#BDC845] transition-colors"
                      >
                        <SkipBack className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() =>
                          handleJumpCue(Math.min(lesson.transcript.length - 1, activeCueIndex + 1))
                        }
                        aria-label="Next point"
                        className="p-1.5 rounded hover:bg-white/10 hover:text-[#BDC845] transition-colors"
                      >
                        <SkipForward className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          stopAudio();
                          setIsPlaying(false);
                          setActiveCueIndex(0);
                          setElapsedSec(0);
                        }}
                        aria-label="Restart lesson"
                        className="p-1.5 rounded hover:bg-white/10 hover:text-[#BDC845] transition-colors hidden sm:inline-flex"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono tabular-nums text-slate-300 ml-1 whitespace-nowrap">
                        {activeCue?.label || '00:00'} / {lesson.durationLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                      <button
                        onClick={() => setMuted((m) => !m)}
                        aria-label={muted ? 'Unmute' : 'Mute'}
                        className="p-1.5 rounded text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
                      >
                        {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() =>
                          setPlaybackSpeed((s) =>
                            s === 1 ? 1.25 : s === 1.25 ? 1.5 : s === 1.5 ? 2 : 1
                          )
                        }
                        className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 font-mono text-[11px] tabular-nums transition-colors"
                      >
                        {playbackSpeed}x
                      </button>
                      <button
                        onClick={() => setCaptionsOn((c) => !c)}
                        aria-label="Toggle captions"
                        className={`p-1.5 rounded transition-colors ${
                          captionsOn
                            ? 'text-[#BDC845] bg-white/10'
                            : 'text-slate-400 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <Subtitles className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* 4. Clean AI-Made Teaching Points (replaces presentation slides) */}
                <div className="p-4 sm:p-5 bg-[#111424] border-t border-white/10 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#BDC845]">
                      AI Teaching Points
                    </p>
                    <span className="text-xs text-slate-400 tabular-nums">
                      Click any point to listen
                    </span>
                  </div>

                  <ol className="space-y-2">
                    {lesson.transcript.map((cue, idx) => {
                      const isCurrent = idx === activeCueIndex;
                      return (
                        <li key={`${cue.timeSec}-${idx}`}>
                          <button
                            onClick={() => handleJumpCue(idx)}
                            className={`w-full text-left flex items-start gap-3 px-3.5 py-2.5 rounded-lg border transition-colors ${
                              isCurrent
                                ? 'bg-[#5045C8]/20 border-[#5045C8]/60 text-white'
                                : 'bg-white/[0.03] border-white/[0.07] text-slate-300 hover:bg-white/[0.07] hover:text-white'
                            }`}
                          >
                            <span
                              className={`font-mono text-xs font-semibold tabular-nums mt-0.5 shrink-0 ${
                                isCurrent ? 'text-[#BDC845]' : 'text-slate-500'
                              }`}
                            >
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="flex-1 text-xs sm:text-sm leading-relaxed">
                              {cue.text}
                            </span>
                            <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0 mt-0.5">
                              {cue.label}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </div>
            ) : (
              /* Classic Simulated Lesson Video Stage */
              <div className="relative aspect-[16/9] w-full overflow-hidden group">
                <MediaThumb
                  src={program.heroImage || program.image}
                  alt={lesson.title}
                  className="w-full h-full"
                  imgClassName={`transition-transform duration-700 ${isPlaying ? 'scale-[1.03]' : 'scale-100'}`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/20" />

                <button
                  onClick={handleTogglePlay}
                  aria-label={isPlaying ? 'Pause lesson' : 'Play lesson'}
                  className="absolute inset-0 flex items-center justify-center focus:outline-none"
                >
                  <span
                    className={`w-16 h-16 rounded-full bg-[#5045C8]/90 hover:bg-[#5045C8] text-white flex items-center justify-center shadow-2xl transition-all duration-200 ${
                      isPlaying ? 'opacity-0 group-hover:opacity-100 scale-95' : 'opacity-100 scale-100'
                    }`}
                  >
                    {isPlaying ? (
                      <Pause className="w-7 h-7 fill-current" />
                    ) : (
                      <Play className="w-7 h-7 fill-current ml-0.5" />
                    )}
                  </span>
                </button>

                <div className="absolute top-4 left-5 right-5 flex items-center justify-between text-xs text-white/80 pointer-events-none">
                  <span>
                    {program.shortTitle} ·{' '}
                    {lesson.type === 'video'
                      ? 'Video lesson'
                      : lesson.type === 'exercise'
                      ? 'Applied exercise'
                      : 'Executive brief'}
                  </span>
                  <span className="font-mono tabular-nums">{lesson.xp} XP</span>
                </div>

                {captionsOn && activeCue && (
                  <div className="absolute bottom-16 left-6 right-6 flex justify-center pointer-events-none">
                    <p className="max-w-2xl text-center text-sm sm:text-base font-medium text-white bg-black/75 px-4 py-2 rounded-lg leading-snug backdrop-blur-sm">
                      {activeCue.text}
                    </p>
                  </div>
                )}

                <div className="absolute bottom-0 inset-x-0 px-4 sm:px-5 pb-3.5 pt-8 bg-gradient-to-t from-black/95 to-transparent space-y-2">
                  <input
                    type="range"
                    min={0}
                    max={lesson.durationSec}
                    value={elapsedSec}
                    aria-label="Lesson timeline"
                    onChange={(e) => setElapsedSec(Number(e.target.value))}
                    className="w-full h-1.5 rounded-full accent-[#BDC845] cursor-pointer bg-white/25"
                    style={{
                      background: `linear-gradient(to right, #BDC845 ${scrubPercent}%, rgba(255,255,255,0.22) ${scrubPercent}%)`,
                    }}
                  />

                  <div className="flex items-center justify-between gap-3 text-white text-xs">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <button
                        onClick={handleTogglePlay}
                        aria-label={isPlaying ? 'Pause' : 'Play'}
                        className="p-1.5 hover:text-[#BDC845] transition-colors"
                      >
                        {isPlaying ? (
                          <Pause className="w-4 h-4 fill-current" />
                        ) : (
                          <Play className="w-4 h-4 fill-current" />
                        )}
                      </button>
                      <button
                        onClick={() => setElapsedSec((s) => Math.max(0, s - 15))}
                        aria-label="Rewind 15 seconds"
                        className="p-1.5 hover:text-[#BDC845] transition-colors"
                      >
                        <SkipBack className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setElapsedSec((s) => Math.min(lesson.durationSec, s + 15))}
                        aria-label="Forward 15 seconds"
                        className="p-1.5 hover:text-[#BDC845] transition-colors"
                      >
                        <SkipForward className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          setElapsedSec(0);
                          setIsPlaying(false);
                        }}
                        aria-label="Restart lesson"
                        className="p-1.5 hover:text-[#BDC845] transition-colors hidden sm:inline-flex"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono tabular-nums text-slate-200 ml-1">
                        {formatTime(elapsedSec)} / {lesson.durationLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          setPlaybackSpeed((s) =>
                            s === 1 ? 1.25 : s === 1.25 ? 1.5 : s === 1.5 ? 2 : 1
                          )
                        }
                        className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 font-mono text-[11px] tabular-nums transition-colors"
                      >
                        {playbackSpeed}x
                      </button>
                      <button
                        onClick={() => setCaptionsOn((c) => !c)}
                        aria-label="Toggle captions"
                        className={`p-1.5 rounded transition-colors ${
                          captionsOn ? 'text-[#BDC845]' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <Subtitles className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Inline AI voice notice if API returns an error */}
            {audioError && (
              <div className="px-5 py-2.5 bg-rose-500/15 border-t border-rose-500/30 text-xs text-rose-700 dark:text-rose-200">
                Voice playback error: {audioError}
              </div>
            )}

            {/* Lesson Title Strip */}
            <div className="p-5 sm:p-6 bg-white dark:bg-[#141622] border-t border-slate-200 dark:border-[#222536] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F111A] dark:text-white leading-snug">
                  {lesson.title}
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {lesson.instructor} · {lesson.instructorRole} · {lesson.durationLabel}
                  {lesson.isAiTrainerLesson ? ' · AI Video Trainer' : ''}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  disabled={!prevLesson}
                  onClick={() => prevLesson && onSelectLesson(program, prevLesson)}
                  className="px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-[#2A2E42] text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-[#191C2B] whitespace-nowrap"
                >
                  Previous
                </button>
                <button
                  disabled={!nextLesson}
                  onClick={() => nextLesson && onSelectLesson(program, nextLesson)}
                  className="px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-[#2A2E42] text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-[#191C2B] whitespace-nowrap"
                >
                  Next lesson
                </button>
              </div>
            </div>
          </div>

          {/* Lower Tabbed Learning Workspace */}
          <div className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] overflow-hidden">
            <div className="flex items-center gap-1 px-4 pt-3 border-b border-slate-200 dark:border-[#222536] overflow-x-auto">
              {(
                [
                  { id: 'ai-trainer', label: 'Ask AI trainer' },
                  { id: 'translate', label: 'Translate & Summary' },
                  { id: 'overview', label: 'Overview' },
                  { id: 'exercise', label: 'Practice exercise' },
                  { id: 'notes', label: `Notes (${lessonNotes.length})` },
                  { id: 'transcript', label: 'Transcript' },
                  { id: 'resources', label: `Resources (${lesson.resources.length})` },
                  ...(activeQuiz ? [{ id: 'quiz' as const, label: 'Final quiz' }] : []),
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'border-[#5045C8] dark:border-[#BDC845] text-[#0F111A] dark:text-white'
                        : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-[#0F111A] dark:hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="p-6">
              {activeTab === 'translate' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-base font-semibold text-[#0F111A] dark:text-white flex items-center gap-2">
                        <Globe className="w-4 h-4 text-[#5045C8] dark:text-[#BDC845]" />
                        <span>Translate video word-for-word & summary</span>
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Choose a language to generate a faithful translation, key takeaways, and vocabulary glossary.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {TRANSLATION_LANGUAGES.map((lang) => {
                      const active = selectedLang === lang.id && translationResult?.language === lang.id;
                      return (
                        <button
                          key={lang.id}
                          disabled={translating}
                          onClick={() => void handleTranslate(lang.id)}
                          className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-[#5045C8] text-white border-[#5045C8]'
                              : 'bg-slate-50 dark:bg-[#0D0E14] border-slate-200 dark:border-[#2A2E42] text-[#0F111A] dark:text-slate-200 hover:border-[#5045C8]'
                          }`}
                        >
                          {lang.label} ({lang.native})
                        </button>
                      );
                    })}
                  </div>

                  {translating && (
                    <div className="flex items-center gap-2.5 text-sm text-slate-500 dark:text-slate-400 py-6">
                      <Loader2 className="w-4 h-4 animate-spin text-[#5045C8] dark:text-[#BDC845]" />
                      <span>Translating into {selectedLang} and building summary...</span>
                    </div>
                  )}

                  {translateError && (
                    <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-200">
                      {translateError}
                    </div>
                  )}

                  {!translating && !translationResult && !translateError && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Select English, Urdu, Turkish, Pashto, or Arabic above to translate this session line-by-line.
                    </p>
                  )}

                  {!translating && translationResult && (
                    <div
                      dir={translationResult.rtl ? 'rtl' : 'ltr'}
                      className="space-y-6"
                    >
                      <div className="rounded-xl bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#222536] p-5 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400" dir="ltr">
                          <span className="font-semibold uppercase tracking-wide text-[#4338CA] dark:text-[#BDC845]">
                            {translationResult.language} Summary
                          </span>
                          <span>
                            Source:{' '}
                            {translationResult.sourceUsed === 'captions'
                              ? 'Video captions'
                              : translationResult.sourceUsed === 'transcript'
                              ? 'Lesson transcript'
                              : 'Notes & overview'}
                          </span>
                        </div>
                        <p className="text-sm text-[#0F111A] dark:text-slate-100 leading-relaxed">
                          {translationResult.summary}
                        </p>
                      </div>

                      {translationResult.keyPoints.length > 0 && (
                        <div className="space-y-2.5">
                          <h3 className="font-display text-sm font-semibold text-[#0F111A] dark:text-white">
                            Key takeaways ({translationResult.language})
                          </h3>
                          <ul className="space-y-2">
                            {translationResult.keyPoints.map((pt, i) => (
                              <li
                                key={i}
                                className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200"
                              >
                                <span className="font-mono text-xs text-[#5045C8] dark:text-[#BDC845] mt-0.5 tabular-nums">
                                  0{i + 1}
                                </span>
                                <span>{pt}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {translationResult.vocabulary.length > 0 && (
                        <div className="space-y-2.5">
                          <h3 className="font-display text-sm font-semibold text-[#0F111A] dark:text-white">
                            Key glossary
                          </h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {translationResult.vocabulary.map((v, i) => (
                              <div
                                key={i}
                                className="rounded-lg border border-slate-200 dark:border-[#222536] bg-slate-50 dark:bg-[#0D0E14] px-3.5 py-2.5 text-xs"
                              >
                                <span className="font-semibold text-[#0F111A] dark:text-white" dir="ltr">
                                  {v.term}
                                </span>
                                <span className="text-slate-400 mx-1.5">—</span>
                                <span className="text-slate-600 dark:text-slate-300">{v.meaning}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="space-y-2.5">
                        <h3 className="font-display text-sm font-semibold text-[#0F111A] dark:text-white">
                          Word-for-word line translation
                        </h3>
                        <div className="rounded-xl border border-slate-200 dark:border-[#222536] divide-y divide-slate-200 dark:divide-[#222536] overflow-hidden">
                          {translationResult.segments.map((seg, i) => (
                            <div
                              key={i}
                              className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3 bg-white dark:bg-[#141622]"
                            >
                              <div dir="ltr" className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                <span className="font-mono text-[#4338CA] dark:text-[#BDC845] mr-2 tabular-nums">
                                  {seg.timeLabel}
                                </span>
                                {seg.original}
                              </div>
                              <div className="text-sm text-[#0F111A] dark:text-white leading-relaxed font-medium">
                                {seg.translated}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'quiz' && activeQuiz && onSubmitQuiz && (
                <QuizRunner
                  quiz={activeQuiz}
                  attempt={quizAttempt}
                  allLessonsCompleted={allLessonsDone}
                  certificateTemplate={program.certificateTemplate}
                  onGoToCertificates={onGoToCertificates}
                  onSubmitResult={(correctCount, totalCount) =>
                    onSubmitQuiz({
                      programId: program.id,
                      programTitle: program.title,
                      shortTitle: program.shortTitle,
                      instructor: program.instructor,
                      template: program.certificateTemplate,
                      correctCount,
                      totalCount,
                      passingScore: activeQuiz.passingScore,
                      allLessonsCompleted: allLessonsDone,
                    })
                  }
                />
              )}

              {activeTab === 'ai-trainer' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-base font-semibold text-[#0F111A] dark:text-white flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-[#5045C8] dark:text-[#BDC845]" />
                        <span>Live lesson coaching</span>
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Ask anything about this lesson, request a practical example, or listen to the explanation aloud.
                      </p>
                    </div>
                  </div>

                  {trainerMessages.length === 0 && (
                    <div className="flex flex-wrap gap-2">
                      {starterQuestions.map((q) => (
                        <button
                          key={q}
                          onClick={() => void handleAskTrainer(q)}
                          className="px-3 py-2 rounded-lg text-xs font-medium bg-slate-50 dark:bg-[#191C2B] border border-slate-200 dark:border-[#2A2E42] text-slate-700 dark:text-slate-200 hover:border-[#5045C8] transition-colors"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  )}

                  {trainerMessages.length > 0 && (
                    <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
                      {trainerMessages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`rounded-lg p-3.5 text-sm leading-relaxed ${
                            msg.role === 'user'
                              ? 'bg-[#5045C8]/10 dark:bg-[#5045C8]/20 text-[#0F111A] dark:text-white ml-8'
                              : msg.isError
                              ? 'bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-200 mr-8'
                              : 'bg-slate-50 dark:bg-[#191C2B] border border-slate-200 dark:border-[#2A2E42] text-slate-700 dark:text-slate-200 mr-8'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                              {msg.role === 'user' ? 'You' : 'AI Trainer'}
                            </span>
                            {msg.role === 'trainer' && !msg.isError && (
                              <button
                                onClick={() => void handleSpeakAnswer(msg)}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4338CA] dark:text-[#BDC845] hover:underline"
                              >
                                {speakingMessageId === msg.id && (audioLoading || audioSpeaking) ? (
                                  <>
                                    <Pause className="w-3 h-3" />
                                    <span>Stop</span>
                                  </>
                                ) : (
                                  <>
                                    <Volume2 className="w-3 h-3" />
                                    <span>Listen</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                          <p className="whitespace-pre-wrap">{msg.text}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleAskTrainer();
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={questionDraft}
                      onChange={(e) => setQuestionDraft(e.target.value)}
                      maxLength={600}
                      placeholder="Ask the AI trainer a question about this lesson..."
                      className="flex-1 rounded-lg px-3.5 py-2.5 text-sm bg-white dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-[#0F111A] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5045C8]"
                    />
                    <button
                      type="submit"
                      disabled={askingTrainer || questionDraft.trim().length < 2}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                    >
                      {askingTrainer ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>{askingTrainer ? 'Thinking' : 'Ask'}</span>
                    </button>
                  </form>
                </div>
              )}

              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-display text-base font-semibold text-[#0F111A] dark:text-white mb-2">
                      Lesson summary
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                      {lesson.summary}
                    </p>
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-semibold text-[#0F111A] dark:text-white mb-3">
                      Key takeaways
                    </h3>
                    <ul className="space-y-2.5">
                      {lesson.keyTakeaways.map((point, idx) => (
                        <li key={idx} className="flex items-start gap-3 text-sm text-slate-600 dark:text-slate-300">
                          <span className="font-mono text-xs text-[#5045C8] dark:text-[#BDC845] mt-0.5 tabular-nums">
                            0{idx + 1}
                          </span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {activeTab === 'exercise' && (
                <div className="space-y-5">
                  <div>
                    <h2 className="font-display text-base font-semibold text-[#0F111A] dark:text-white mb-2">
                      Applied challenge (no exam required)
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {lesson.exercisePrompt}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 bg-slate-50 dark:bg-[#191C2B] p-3.5 rounded-lg border border-slate-200 dark:border-[#2A2E42]">
                      <span className="font-medium text-[#0F111A] dark:text-slate-200">Example approach: </span>
                      {lesson.exerciseExample}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="exercise-input"
                      className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2"
                    >
                      Your workflow response
                    </label>
                    <textarea
                      id="exercise-input"
                      rows={5}
                      maxLength={2500}
                      value={exerciseDraft}
                      onChange={(e) => setExerciseDraft(e.target.value)}
                      placeholder="Write your practical workflow answer here..."
                      className="w-full rounded-lg p-3.5 text-sm bg-white dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-[#0F111A] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5045C8]"
                    />
                    <div className="flex items-center justify-between mt-3">
                      <span className="text-xs font-mono text-slate-400 tabular-nums">
                        {exerciseDraft.length} / 2500
                      </span>
                      <button
                        onClick={() =>
                          onSaveExercise(program.id, lesson.id, exerciseDraft, lesson.xp)
                        }
                        disabled={!exerciseDraft.trim()}
                        className="px-4 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-50 text-white text-xs font-semibold transition-colors"
                      >
                        Save & complete lesson
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'notes' && (
                <div className="space-y-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>Capture note at current timestamp</span>
                      <span className="font-mono tabular-nums text-[#4338CA] dark:text-[#BDC845]">
                        {formatTime(elapsedSec)}
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      maxLength={2000}
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Jot down an insight, workflow idea, or quote from this lesson..."
                      className="w-full rounded-lg p-3.5 text-sm bg-white dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-[#0F111A] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5045C8]"
                    />
                    <button
                      onClick={() => {
                        if (!noteDraft.trim()) return;
                        onAddNote(program.id, lesson.id, formatTime(elapsedSec), noteDraft);
                        setNoteDraft('');
                      }}
                      disabled={!noteDraft.trim()}
                      className="px-4 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-50 text-white text-xs font-semibold transition-colors"
                    >
                      Save note
                    </button>
                  </div>

                  <div className="divide-y divide-slate-200 dark:divide-[#222536]">
                    {lessonNotes.length === 0 ? (
                      <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
                        No notes yet for this lesson. Save a timestamped insight above.
                      </p>
                    ) : (
                      lessonNotes.map((n) => (
                        <div key={n.id} className="py-4 flex items-start justify-between gap-4">
                          <div>
                            <span className="font-mono text-xs tabular-nums text-[#4338CA] dark:text-[#BDC845]">
                              {n.timestampLabel}
                            </span>
                            <p className="text-sm text-[#0F111A] dark:text-slate-200 mt-1 leading-relaxed">
                              {n.content}
                            </p>
                          </div>
                          <button
                            onClick={() => onDeleteNote(n.id)}
                            aria-label="Delete note"
                            className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'transcript' && (
                <div className="space-y-1">
                  {lesson.transcript.map((cue, idx) => {
                    const isCurrent = activeCue?.timeSec === cue.timeSec;
                    return (
                      <button
                        key={`${cue.timeSec}-${idx}`}
                        onClick={() => handleJumpCue(idx)}
                        className={`w-full text-left flex items-start gap-4 px-3 py-2.5 rounded-lg transition-colors ${
                          isCurrent
                            ? 'bg-[#5045C8]/12 dark:bg-[#5045C8]/20 text-[#0F111A] dark:text-white'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#191C2B]'
                        }`}
                      >
                        <span className="font-mono text-xs tabular-nums text-[#4338CA] dark:text-[#BDC845] mt-0.5 shrink-0">
                          {cue.label}
                        </span>
                        <span className="text-sm leading-relaxed">{cue.text}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {activeTab === 'resources' && (
                <div className="space-y-4">
                  {lesson.resources.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      No downloadable templates attached to this lesson. Explore the Toolkit tab for reusable prompt packs.
                    </p>
                  ) : (
                    lesson.resources.map((res, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-slate-200 dark:border-[#2A2E42] bg-slate-50 dark:bg-[#0D0E14] p-4"
                      >
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{res.kind}</p>
                            <h3 className="text-sm font-semibold text-[#0F111A] dark:text-white mt-0.5 flex items-center gap-2">
                              <FileText className="w-4 h-4 text-[#5045C8] dark:text-[#BDC845]" />
                              {res.title}
                            </h3>
                          </div>
                          <button
                            onClick={() => handleCopyText(res.content)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-[#2A2E42] hover:bg-white dark:hover:bg-[#191C2B] transition-colors whitespace-nowrap shrink-0"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </button>
                        </div>
                        <pre className="font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed mt-2">
                          {res.content}
                        </pre>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Collapsible Syllabus Rail */}
        <aside className="xl:col-span-4 rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] overflow-hidden xl:sticky xl:top-20">
          <div className="p-5 border-b border-slate-200 dark:border-[#222536]">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-display text-sm font-semibold text-[#0F111A] dark:text-white">
                {program.isTrainerCourse ? 'Cohort syllabus' : 'Program syllabus'}
              </h2>
              <span className="font-mono text-xs tabular-nums text-[#4338CA] dark:text-[#BDC845]">
                {programPct}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#222536] overflow-hidden mb-2">
              <div
                className="h-full bg-[#5045C8] dark:bg-[#BDC845] transition-all duration-300"
                style={{ width: `${programPct}%` }}
              />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {isLoadingTrainerVideos
                ? 'Loading daily recorded sessions…'
                : `${completedInProgram} of ${allLessons.length} ${program.isTrainerCourse ? 'sessions' : 'lessons'} completed`}
            </p>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-[#222536] max-h-[600px] overflow-y-auto">
            {program.modules.map((mod) => {
              const isOpen = expandedModules[mod.id] !== false;
              return (
                <div key={mod.id}>
                  <button
                    onClick={() =>
                      setExpandedModules((prev) => ({ ...prev, [mod.id]: !isOpen }))
                    }
                    className="w-full flex items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-slate-50 dark:hover:bg-[#191C2B] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Module {mod.index}
                      </p>
                      <p className="text-sm font-semibold text-[#0F111A] dark:text-white truncate">
                        {mod.title}
                      </p>
                    </div>
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="pb-2">
                      {mod.lessons.map((item) => {
                        const active = item.id === lesson.id;
                        const done = Boolean(progress[`${program.id}_${item.id}`]?.completed);
                        return (
                          <button
                            key={item.id}
                            onClick={() => onSelectLesson(program, item)}
                            className={`w-full flex items-start gap-3 px-5 py-2.5 text-left transition-colors ${
                              active
                                ? 'bg-[#5045C8]/12 dark:bg-[#5045C8]/20'
                                : 'hover:bg-slate-50 dark:hover:bg-[#191C2B]'
                            }`}
                          >
                            <span
                              className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0 border ${
                                done
                                  ? 'bg-[#BDC845] border-[#BDC845] text-[#0D0E14]'
                                  : active
                                  ? 'border-[#5045C8] dark:border-[#BDC845]'
                                  : 'border-slate-300 dark:border-slate-600'
                              }`}
                            >
                              {done && <Check className="w-3 h-3 stroke-[3]" />}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p
                                className={`text-xs font-medium leading-snug ${
                                  active
                                    ? 'text-[#4338CA] dark:text-white'
                                    : 'text-[#0F111A] dark:text-slate-300'
                                }`}
                              >
                                {item.title}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                                {item.isAiTrainerLesson
                                  ? 'AI Video Trainer'
                                  : item.type === 'video'
                                  ? 'Video'
                                  : item.type === 'exercise'
                                  ? 'Exercise'
                                  : 'Reading'}{' '}
                                · {item.durationLabel}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {activeQuiz && (
              <div className="p-4 bg-slate-50/70 dark:bg-[#0D0E14]">
                <button
                  onClick={() => setActiveTab('quiz')}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-left transition-colors ${
                    activeTab === 'quiz'
                      ? 'border-[#5045C8] bg-[#5045C8]/12 dark:bg-[#5045C8]/25'
                      : quizAttempt?.passed
                      ? 'border-[#BDC845]/60 bg-[#BDC845]/10'
                      : 'border-slate-200 dark:border-[#2A2E42] bg-white dark:bg-[#141622] hover:border-[#5045C8]/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <HelpCircle
                      className={`w-4 h-4 shrink-0 ${
                        quizAttempt?.passed
                          ? 'text-[#5C6400] dark:text-[#BDC845]'
                          : 'text-[#5045C8] dark:text-[#BDC845]'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F111A] dark:text-white truncate">
                        Final Verification Quiz
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {quizAttempt?.passed
                          ? `Passed · ${quizAttempt.scorePercent}% · Badge unlocked`
                          : `${activeQuiz.questions.length} questions · Need ${activeQuiz.passingScore}%`}
                      </p>
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
