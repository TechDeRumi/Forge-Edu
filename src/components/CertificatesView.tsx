import React, { useState } from 'react';
import { Award, Copy, Printer, ShieldCheck, X } from 'lucide-react';
import { CertificateRecord, Lesson, Program, QuizAttemptRecord } from '../types/campus';

interface CertificatesViewProps {
  programs: Program[];
  certificates: CertificateRecord[];
  quizAttempts: Record<string, QuizAttemptRecord>;
  getProgramProgress: (programId: string) => {
    completed: number;
    total: number;
    percent: number;
  };
  onOpenLesson: (program: Program, lesson: Lesson) => void;
  showToast: (msg: string) => void;
}

export const CertificatesView: React.FC<CertificatesViewProps> = ({
  programs,
  certificates,
  quizAttempts,
  getProgramProgress,
  onOpenLesson,
  showToast,
}) => {
  const [selectedCert, setSelectedCert] = useState<CertificateRecord | null>(null);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast('Verification code copied');
    } catch {
      showToast('Unable to copy code');
    }
  };

  const starterProgram = programs[2] || programs[0];

  return (
    <div className="space-y-10 pb-12">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F111A] dark:text-white">
          Verified badges & certificates
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
          Complete all sessions and pass the final verification quiz inside any program, school, or company course to unlock its custom verified badge and certificate.
        </p>
      </div>

      {/* Earned Verified Badges */}
      {certificates.length > 0 && (
        <section>
          <h2 className="font-display text-lg font-semibold text-[#0F111A] dark:text-white mb-4">
            Verified digital badges ({certificates.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {certificates.map((cert) => {
              const accent = cert.accentColor || '#5045C8';
              return (
                <button
                  key={`badge_${cert.id}`}
                  onClick={() => setSelectedCert(cert)}
                  className="text-left rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] hover:border-[#5045C8]/60 p-4 flex items-center gap-4 transition-colors"
                >
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-md"
                    style={{ backgroundColor: accent }}
                  >
                    <Award className="w-7 h-7" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
                      <span className="truncate">
                        {cert.issuerName || 'Forge'}
                        {cert.quizScore !== undefined ? ` · Quiz ${cert.quizScore}%` : ''}
                      </span>
                    </p>
                    <h3 className="font-display text-sm font-bold text-[#0F111A] dark:text-white truncate mt-0.5">
                      {cert.badgeLabel || 'Verified Graduate'}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {cert.programTitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Earned Certificates */}
      <section>
        <h2 className="font-display text-lg font-semibold text-[#0F111A] dark:text-white mb-4">
          Earned certificates ({certificates.length})
        </h2>

        {certificates.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-[#222536] bg-white dark:bg-[#141622] p-10 text-center">
            <Award className="w-8 h-8 text-[#5045C8] dark:text-[#BDC845] mx-auto mb-3" />
            <p className="font-display text-base font-semibold text-[#0F111A] dark:text-white mb-1.5">
              Pass your first final quiz to unlock a badge & certificate
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-5">
              Finish all lessons in any track and pass the final verification quiz to earn a verified credential from Forge, your trainer, school, or company.
            </p>
            {starterProgram && starterProgram.modules[0]?.lessons[0] && (
              <button
                onClick={() =>
                  onOpenLesson(starterProgram, starterProgram.modules[0].lessons[0])
                }
                className="px-4 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] text-white text-xs font-semibold transition-colors"
              >
                Start {starterProgram.shortTitle}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {certificates.map((cert) => {
              const accent = cert.accentColor || '#BDC845';
              return (
                <article
                  key={cert.id}
                  className="rounded-xl bg-white dark:bg-[#141622] border p-6 flex flex-col justify-between gap-5"
                  style={{ borderColor: accent }}
                >
                  <div>
                    <p
                      className="text-xs font-medium mb-2 tabular-nums"
                      style={{ color: accent }}
                    >
                      {cert.certificateTitle || 'Verified Certificate'} ·{' '}
                      {cert.issuerName || 'Forge'} ·{' '}
                      {new Date(cert.issuedAtMs).toLocaleDateString()}
                    </p>
                    <h3 className="font-display text-xl font-bold text-[#0F111A] dark:text-white mb-1">
                      {cert.programTitle}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Awarded to {cert.recipientName}
                      {cert.quizScore !== undefined ? ` · Quiz score ${cert.quizScore}%` : ''}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 dark:border-[#222536] flex flex-wrap items-center justify-between gap-3">
                    <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      {cert.verificationCode}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleCopyCode(cert.verificationCode)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-[#2A2E42] hover:bg-slate-100 dark:hover:bg-[#191C2B]"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy ID</span>
                      </button>
                      <button
                        onClick={() => setSelectedCert(cert)}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#5045C8] hover:bg-[#4338B8] text-white"
                      >
                        View certificate
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Progress Towards Remaining Credentials */}
      <section>
        <h2 className="font-display text-lg font-semibold text-[#0F111A] dark:text-white mb-4">
          Progress toward credentials
        </h2>
        <div className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] divide-y divide-slate-200 dark:divide-[#222536]">
          {programs.map((program) => {
            const prog = getProgramProgress(program.id);
            const firstLesson = program.modules[0]?.lessons[0];
            const attempt = quizAttempts[program.id];
            const hasCert = certificates.some((c) => c.programId === program.id);
            if (!firstLesson) return null;

            return (
              <div
                key={program.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {program.track} · {program.partnerLabel}
                    {program.quiz ? (
                      <span
                        className={
                          attempt?.passed
                            ? ' text-[#5C6400] dark:text-[#BDC845] font-medium'
                            : ''
                        }
                      >
                        {' '}
                        ·{' '}
                        {attempt?.passed
                          ? `Quiz passed (${attempt.scorePercent}%)`
                          : 'Pass quiz to unlock'}
                      </span>
                    ) : null}
                  </p>
                  <h3 className="text-sm font-semibold text-[#0F111A] dark:text-white mt-0.5">
                    {program.title}
                  </h3>
                  <div className="mt-2.5 flex items-center gap-3 max-w-md">
                    <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-[#222536] overflow-hidden">
                      <div
                        className="h-full bg-[#5045C8] dark:bg-[#BDC845]"
                        style={{ width: `${prog.percent}%` }}
                      />
                    </div>
                    <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                      {prog.completed}/{prog.total}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => onOpenLesson(program, firstLesson)}
                  className="px-4 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-[#2A2E42] text-[#0F111A] dark:text-white hover:bg-slate-100 dark:hover:bg-[#191C2B] whitespace-nowrap shrink-0 self-start sm:self-auto"
                >
                  {hasCert
                    ? 'Review course'
                    : prog.percent === 100 && program.quiz && !attempt?.passed
                    ? 'Take final quiz'
                    : 'Continue'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Custom Branded Certificate Modal */}
      {selectedCert && (() => {
        const accent = selectedCert.accentColor || '#BDC845';
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <div
              className="relative max-w-2xl w-full rounded-2xl bg-[#0D0E14] text-white border-2 p-8 sm:p-12 shadow-2xl"
              style={{ borderColor: accent }}
            >
              <button
                onClick={() => setSelectedCert(null)}
                aria-label="Close certificate"
                className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-7 text-center">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="inline-flex items-center gap-2 font-semibold uppercase tracking-wide">
                    <img
                      src="/assets/aistudio/Forge_icon_2b797827.png"
                      alt="Issuer mark"
                      className="w-6 h-6 object-contain"
                    />
                    <span>{selectedCert.issuerName || 'Forge'}</span>
                  </span>
                  <span className="font-mono" style={{ color: accent }}>
                    {selectedCert.sealText || 'VERIFIED 2026'}
                  </span>
                </div>

                <div className="space-y-2 pt-2">
                  <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: accent }}>
                    {selectedCert.certificateTitle || 'Certificate of Completion'}
                  </p>
                  <h3 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                    {selectedCert.recipientName}
                  </h3>
                  <p className="text-sm text-slate-400 max-w-lg mx-auto">
                    {selectedCert.subtitle ||
                      'has successfully completed all sessions and passed the final verification quiz in'}
                  </p>
                  <p className="font-display text-xl sm:text-2xl font-semibold text-white pt-1">
                    {selectedCert.programTitle}
                  </p>
                  {selectedCert.badgeLabel && (
                    <p className="text-xs font-medium pt-1" style={{ color: accent }}>
                      Verified Badge: {selectedCert.badgeLabel}
                      {selectedCert.quizScore !== undefined
                        ? ` · Quiz Score ${selectedCert.quizScore}%`
                        : ''}
                    </p>
                  )}
                </div>

                <div className="pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
                  <div className="text-center sm:text-left">
                    <p className="text-white font-medium">
                      {selectedCert.signerName || selectedCert.issuerName || 'Forge Faculty'}
                    </p>
                    <p className="text-[11px]">
                      {selectedCert.signerTitle || selectedCert.issuerType || 'Verified Issuer'}
                    </p>
                  </div>
                  <div className="text-center sm:text-right font-mono tabular-nums">
                    <p>Issued {new Date(selectedCert.issuedAtMs).toLocaleDateString()}</p>
                    <p style={{ color: accent }}>ID: {selectedCert.verificationCode}</p>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] text-white text-xs font-semibold"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print / Save PDF</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
