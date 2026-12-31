import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  CertificateTemplate,
  CourseQuiz,
  QuizAttemptRecord,
  QuizQuestion,
} from '../types/campus';

/* ==================================================================
   1. QUIZ BUILDER (for Trainers / Schools / Companies)
   ================================================================== */

interface QuizBuilderProps {
  courseTitle: string;
  track: string;
  description: string;
  initialQuiz: CourseQuiz | null;
  onSaveQuiz: (input: {
    title: string;
    passingScore: number;
    questions: QuizQuestion[];
  }) => Promise<boolean | void>;
}

function emptyQuestion(): QuizQuestion {
  return {
    id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    question: '',
    options: ['', '', '', ''],
    correctIndex: 0,
    explanation: '',
  };
}

export const QuizBuilder: React.FC<QuizBuilderProps> = ({
  courseTitle,
  track,
  description,
  initialQuiz,
  onSaveQuiz,
}) => {
  const [title, setTitle] = useState(
    initialQuiz?.title || `${courseTitle} Verification Quiz`
  );
  const [passingScore, setPassingScore] = useState(initialQuiz?.passingScore || 75);
  const [questions, setQuestions] = useState<QuizQuestion[]>(
    initialQuiz?.questions?.length ? initialQuiz.questions : [emptyQuestion()]
  );
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [genSuccess, setGenSuccess] = useState<string | null>(null);
  const [aiNotes, setAiNotes] = useState('');

  useEffect(() => {
    setTitle(initialQuiz?.title || `${courseTitle} Verification Quiz`);
    setPassingScore(initialQuiz?.passingScore || 75);
    setQuestions(
      initialQuiz?.questions?.length ? initialQuiz.questions : [emptyQuestion()]
    );
  }, [initialQuiz, courseTitle]);

  const handleGenerateAiQuiz = async () => {
    setGenerating(true);
    setGenError(null);
    setGenSuccess(null);
    try {
      const resp = await fetch('/api/quiz/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseTitle,
          track,
          description,
          notes: aiNotes.trim() || undefined,
        }),
      });
      const payload = (await resp.json().catch(() => ({}))) as {
        questions?: QuizQuestion[];
        error?: string;
      };
      if (!resp.ok || !Array.isArray(payload.questions) || payload.questions.length === 0) {
        throw new Error(payload.error || 'Could not generate quiz draft.');
      }
      setQuestions(payload.questions);
      setGenSuccess(
        `Drafted ${payload.questions.length} questions. Review them below and click Save quiz.`
      );
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Quiz generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const updateQuestion = (idx: number, patch: Partial<QuizQuestion>) => {
    setQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  };

  const updateOption = (qIdx: number, optIdx: number, value: string) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const nextOpts = [...q.options];
        nextOpts[optIdx] = value;
        return { ...q, options: nextOpts };
      })
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveQuiz({ title, passingScore, questions });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-[#0F111A] dark:text-white">
              Final verification quiz
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Learners must pass this quiz to unlock their verified badge and certificate.
            </p>
          </div>
          <button
            type="button"
            disabled={generating}
            onClick={() => void handleGenerateAiQuiz()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#5045C8]/40 bg-[#5045C8]/10 text-[#4338CA] dark:text-[#BDC845] text-xs font-semibold hover:bg-[#5045C8]/20 disabled:opacity-60 whitespace-nowrap self-start sm:self-auto"
          >
            {generating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>{generating ? 'Drafting quiz...' : 'Auto-draft with AI'}</span>
          </button>
        </div>

        <div>
          <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
            Optional lesson notes or key topics for AI quiz
          </label>
          <textarea
            rows={2}
            maxLength={3000}
            value={aiNotes}
            onChange={(e) => setAiNotes(e.target.value)}
            placeholder="Paste key topics, rules, or summary text so the AI creates targeted questions..."
            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-xs focus:outline-none focus:border-[#5045C8]"
          />
        </div>

        {genError && (
          <p className="text-xs text-rose-600 dark:text-rose-400">{genError}</p>
        )}
        {genSuccess && (
          <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
            {genSuccess}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
          <div className="sm:col-span-3">
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Quiz title
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm focus:outline-none focus:border-[#5045C8]"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Passing score (%)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              required
              value={passingScore}
              onChange={(e) => setPassingScore(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm font-mono tabular-nums focus:outline-none focus:border-[#5045C8]"
            />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {questions.map((q, qIdx) => (
          <div
            key={q.id}
            className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-5 space-y-3.5"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="font-mono text-xs text-[#4338CA] dark:text-[#BDC845] tabular-nums mt-2">
                Q{qIdx + 1}
              </span>
              <input
                type="text"
                required
                maxLength={300}
                value={q.question}
                onChange={(e) => updateQuestion(qIdx, { question: e.target.value })}
                placeholder="Write a clear multiple-choice question..."
                className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm focus:outline-none focus:border-[#5045C8]"
              />
              {questions.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setQuestions((prev) => prev.filter((_, i) => i !== qIdx))
                  }
                  aria-label="Remove question"
                  className="p-2 text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pl-6">
              {q.options.map((opt, optIdx) => {
                const isCorrect = q.correctIndex === optIdx;
                return (
                  <div key={optIdx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`correct_${q.id}`}
                      checked={isCorrect}
                      onChange={() => updateQuestion(qIdx, { correctIndex: optIdx })}
                      aria-label={`Mark option ${optIdx + 1} as correct`}
                      className="accent-[#5045C8] dark:accent-[#BDC845]"
                    />
                    <input
                      type="text"
                      required
                      maxLength={180}
                      value={opt}
                      onChange={(e) => updateOption(qIdx, optIdx, e.target.value)}
                      placeholder={`Option ${optIdx + 1}${isCorrect ? ' (Correct)' : ''}`}
                      className={`flex-1 px-3 py-1.5 rounded-lg text-xs border focus:outline-none focus:border-[#5045C8] ${
                        isCorrect
                          ? 'bg-[#BDC845]/10 border-[#BDC845]/50'
                          : 'bg-slate-50 dark:bg-[#0D0E14] border-slate-200 dark:border-[#2A2E42]'
                      }`}
                    />
                  </div>
                );
              })}
            </div>

            <div className="pl-6">
              <input
                type="text"
                maxLength={300}
                value={q.explanation || ''}
                onChange={(e) => updateQuestion(qIdx, { explanation: e.target.value })}
                placeholder="Optional explanation shown after the learner submits..."
                className="w-full px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-xs focus:outline-none focus:border-[#5045C8]"
              />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setQuestions((prev) => [...prev, emptyQuestion()])}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-[#2A2E42] text-xs font-medium text-[#0F111A] dark:text-white hover:bg-slate-100 dark:hover:bg-[#191C2B]"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add question</span>
        </button>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-60 text-white text-xs font-semibold"
        >
          {saving ? 'Saving quiz...' : 'Save quiz'}
        </button>
      </div>
    </form>
  );
};

/* ==================================================================
   2. INTERACTIVE QUIZ RUNNER (for Learners in LessonPlayerView)
   ================================================================== */

interface QuizRunnerProps {
  quiz: CourseQuiz;
  attempt?: QuizAttemptRecord;
  allLessonsCompleted: boolean;
  certificateTemplate?: CertificateTemplate;
  onSubmitResult: (correctCount: number, totalCount: number) => Promise<{
    scorePercent: number;
    passed: boolean;
  }>;
  onGoToCertificates?: () => void;
}

export const QuizRunner: React.FC<QuizRunnerProps> = ({
  quiz,
  attempt,
  allLessonsCompleted,
  certificateTemplate,
  onSubmitResult,
  onGoToCertificates,
}) => {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<{ scorePercent: number; passed: boolean } | null>(
    null
  );

  const answeredCount = quiz.questions.filter((q) => answers[q.id] !== undefined).length;
  const allAnswered = answeredCount === quiz.questions.length;

  const handleSubmit = async () => {
    if (!allAnswered || submitting) return;
    setSubmitting(true);
    try {
      const correct = quiz.questions.filter((q) => answers[q.id] === q.correctIndex).length;
      const res = await onSubmitResult(correct, quiz.questions.length);
      setLastResult(res);
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetry = () => {
    setAnswers({});
    setSubmitted(false);
    setLastResult(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-[#222536]">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F111A] dark:text-white">
            {quiz.title}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {quiz.questions.length} questions · Pass mark {quiz.passingScore}% ·{' '}
            {allLessonsCompleted
              ? 'All sessions completed'
              : 'Complete all sessions + pass quiz to unlock certificate'}
          </p>
        </div>
        {attempt && (
          <div className="text-xs font-mono tabular-nums">
            {attempt.passed ? (
              <span className="text-[#5C6400] dark:text-[#BDC845] font-semibold">
                Passed · Best {attempt.scorePercent}%
              </span>
            ) : (
              <span className="text-amber-600 dark:text-amber-400">
                Best {attempt.scorePercent}% (need {quiz.passingScore}%)
              </span>
            )}
          </div>
        )}
      </div>

      {submitted && lastResult && (
        <div
          className={`rounded-xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            lastResult.passed
              ? 'bg-[#BDC845]/12 border-[#BDC845]/50 text-[#0F111A] dark:text-white'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-200'
          }`}
        >
          <div className="flex items-start gap-3">
            {lastResult.passed ? (
              <CheckCircle2 className="w-5 h-5 text-[#5C6400] dark:text-[#BDC845] shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="text-sm font-semibold tabular-nums">
                {lastResult.passed
                  ? `Quiz Passed — ${lastResult.scorePercent}%`
                  : `Score: ${lastResult.scorePercent}% — Need ${quiz.passingScore}% to pass`}
              </p>
              <p className="text-xs opacity-80 mt-0.5">
                {lastResult.passed
                  ? allLessonsCompleted
                    ? `Your verified ${certificateTemplate?.badgeLabel || 'badge'} & certificate from ${certificateTemplate?.issuerName || 'Forge'} are now unlocked.`
                    : 'Quiz passed! Finish marking the remaining lessons complete to mint your verified certificate.'
                  : 'Review the explanations below and try again to unlock your verified badge.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {lastResult.passed && allLessonsCompleted && onGoToCertificates && (
              <button
                onClick={onGoToCertificates}
                className="px-4 py-2 rounded-lg bg-[#5045C8] text-white text-xs font-semibold hover:bg-[#4338B8]"
              >
                View certificate
              </button>
            )}
            {!lastResult.passed && (
              <button
                onClick={handleRetry}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white dark:bg-[#191C2B] border border-slate-200 dark:border-[#2A2E42] text-xs font-medium text-[#0F111A] dark:text-white"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Try again</span>
              </button>
            )}
          </div>
        </div>
      )}

      <div className="space-y-4">
        {quiz.questions.map((q, qIdx) => {
          const picked = answers[q.id];
          return (
            <div
              key={q.id}
              className="rounded-xl border border-slate-200 dark:border-[#222536] bg-slate-50/70 dark:bg-[#0D0E14] p-5 space-y-3"
            >
              <p className="text-sm font-semibold text-[#0F111A] dark:text-white leading-snug">
                <span className="font-mono text-xs text-[#4338CA] dark:text-[#BDC845] mr-2 tabular-nums">
                  0{qIdx + 1}
                </span>
                {q.question}
              </p>

              <div className="space-y-2">
                {q.options.map((opt, optIdx) => {
                  const isSelected = picked === optIdx;
                  const isCorrect = optIdx === q.correctIndex;
                  let style =
                    'bg-white dark:bg-[#141622] border-slate-200 dark:border-[#2A2E42] text-slate-700 dark:text-slate-200 hover:border-[#5045C8]/60';
                  if (submitted) {
                    if (isCorrect) {
                      style =
                        'bg-[#BDC845]/15 border-[#BDC845] text-[#0F111A] dark:text-white';
                    } else if (isSelected && !isCorrect) {
                      style =
                        'bg-rose-500/12 border-rose-500 text-rose-700 dark:text-rose-200';
                    }
                  } else if (isSelected) {
                    style =
                      'bg-[#5045C8]/12 dark:bg-[#5045C8]/25 border-[#5045C8] text-[#0F111A] dark:text-white';
                  }
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={submitted}
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                      }
                      className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm transition-colors ${style}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {submitted && q.explanation && (
                <p className="text-xs text-slate-500 dark:text-slate-400 pt-1 leading-relaxed">
                  {q.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {!submitted && (
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {answeredCount} / {quiz.questions.length} answered
          </span>
          <button
            disabled={!allAnswered || submitting}
            onClick={() => void handleSubmit()}
            className="px-5 py-2.5 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-50 text-white text-xs font-semibold transition-colors"
          >
            {submitting ? 'Grading...' : 'Submit quiz'}
          </button>
        </div>
      )}
    </div>
  );
};
