import React, { useEffect, useState } from 'react';
import { Award, ShieldCheck } from 'lucide-react';
import { CertificateTemplate, IssuerType } from '../types/campus';

const ACCENT_SWATCHES = [
  { hex: '#5045C8', label: 'Indigo' },
  { hex: '#0F766E', label: 'Teal' },
  { hex: '#B45309', label: 'Amber' },
  { hex: '#1D4ED8', label: 'Royal Blue' },
  { hex: '#9D174D', label: 'Crimson' },
  { hex: '#4D7C0F', label: 'Olive' },
];

interface CertificateDesignerProps {
  initial: Omit<CertificateTemplate, 'courseId' | 'updatedAtMs'>;
  courseTitlePreview: string;
  onSave: (template: Omit<CertificateTemplate, 'courseId' | 'updatedAtMs'>) => Promise<boolean | void>;
  saveLabel?: string;
}

export const CertificateDesigner: React.FC<CertificateDesignerProps> = ({
  initial,
  courseTitlePreview,
  onSave,
  saveLabel = 'Save certificate & badge',
}) => {
  const [issuerName, setIssuerName] = useState(initial.issuerName);
  const [issuerType, setIssuerType] = useState<IssuerType>(initial.issuerType);
  const [certificateTitle, setCertificateTitle] = useState(initial.certificateTitle);
  const [badgeLabel, setBadgeLabel] = useState(initial.badgeLabel);
  const [subtitle, setSubtitle] = useState(initial.subtitle);
  const [accentColor, setAccentColor] = useState(initial.accentColor || '#5045C8');
  const [sealText, setSealText] = useState(initial.sealText || 'VERIFIED 2026');
  const [signerName, setSignerName] = useState(initial.signerName || '');
  const [signerTitle, setSignerTitle] = useState(initial.signerTitle || '');
  const [passingScore, setPassingScore] = useState(initial.passingScore || 75);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setIssuerName(initial.issuerName);
    setIssuerType(initial.issuerType);
    setCertificateTitle(initial.certificateTitle);
    setBadgeLabel(initial.badgeLabel);
    setSubtitle(initial.subtitle);
    setAccentColor(initial.accentColor || '#5045C8');
    setSealText(initial.sealText || 'VERIFIED 2026');
    setSignerName(initial.signerName || '');
    setSignerTitle(initial.signerTitle || '');
    setPassingScore(initial.passingScore || 75);
  }, [
    initial.issuerName,
    initial.issuerType,
    initial.certificateTitle,
    initial.badgeLabel,
    initial.subtitle,
    initial.accentColor,
    initial.sealText,
    initial.signerName,
    initial.signerTitle,
    initial.passingScore,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        issuerName,
        issuerType,
        certificateTitle,
        badgeLabel,
        subtitle,
        accentColor,
        sealText,
        signerName,
        signerTitle,
        passingScore,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Editor Form */}
      <form
        onSubmit={handleSubmit}
        className="xl:col-span-6 rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6 space-y-4"
      >
        <div>
          <h3 className="font-display text-base font-semibold text-[#0F111A] dark:text-white">
            Custom certificate & badge designer
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Awarded automatically after learners complete all sessions and pass the final quiz.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Issuer name (trainer / school / company)
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={issuerName}
              onChange={(e) => setIssuerName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm focus:outline-none focus:border-[#5045C8]"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Issuer type
            </label>
            <select
              value={issuerType}
              onChange={(e) => setIssuerType(e.target.value as IssuerType)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm focus:outline-none focus:border-[#5045C8]"
            >
              <option value="trainer">Independent Trainer</option>
              <option value="school">School / Academy</option>
              <option value="company">Company / Enterprise</option>
              <option value="forge">Forge Official</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Certificate title
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={certificateTitle}
              onChange={(e) => setCertificateTitle(e.target.value)}
              placeholder="Certificate of Mastery"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm focus:outline-none focus:border-[#5045C8]"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Verified badge label
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={60}
              value={badgeLabel}
              onChange={(e) => setBadgeLabel(e.target.value)}
              placeholder="Verified Specialist"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm focus:outline-none focus:border-[#5045C8]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
            Award citation text
          </label>
          <textarea
            rows={2}
            maxLength={220}
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="Awarded for completing all sessions and passing the final verification quiz."
            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm focus:outline-none focus:border-[#5045C8]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Signer name
            </label>
            <input
              type="text"
              maxLength={80}
              value={signerName}
              onChange={(e) => setSignerName(e.target.value)}
              placeholder="Dr. Amina Tariq"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm focus:outline-none focus:border-[#5045C8]"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Signer title
            </label>
            <input
              type="text"
              maxLength={80}
              value={signerTitle}
              onChange={(e) => setSignerTitle(e.target.value)}
              placeholder="Program Director"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm focus:outline-none focus:border-[#5045C8]"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Quiz pass %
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-end">
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
              Accent color
            </label>
            <div className="flex items-center gap-2 flex-wrap">
              {ACCENT_SWATCHES.map((sw) => (
                <button
                  key={sw.hex}
                  type="button"
                  onClick={() => setAccentColor(sw.hex)}
                  aria-label={sw.label}
                  className={`w-7 h-7 rounded-full border-2 transition-transform ${
                    accentColor.toLowerCase() === sw.hex.toLowerCase()
                      ? 'border-[#0F111A] dark:border-white scale-110'
                      : 'border-transparent'
                  }`}
                  style={{ backgroundColor: sw.hex }}
                />
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Seal text
            </label>
            <input
              type="text"
              maxLength={40}
              value={sealText}
              onChange={(e) => setSealText(e.target.value)}
              placeholder="VERIFIED 2026"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm font-mono focus:outline-none focus:border-[#5045C8]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2.5 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-60 text-white text-xs font-semibold transition-colors"
        >
          {saving ? 'Saving...' : saveLabel}
        </button>
      </form>

      {/* Live Preview */}
      <div className="xl:col-span-6 space-y-5">
        {/* Certificate Preview */}
        <div
          className="rounded-2xl bg-[#0D0E14] text-white p-7 sm:p-9 border shadow-xl text-center space-y-5"
          style={{ borderColor: accentColor }}
        >
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span className="font-semibold tracking-wide uppercase">
              {issuerName || 'Your Organization'}
            </span>
            <span className="font-mono" style={{ color: accentColor }}>
              {sealText || 'VERIFIED 2026'}
            </span>
          </div>

          <div className="space-y-1.5 pt-2">
            <p className="text-xs font-medium uppercase tracking-widest" style={{ color: accentColor }}>
              {certificateTitle || 'Certificate of Mastery'}
            </p>
            <h4 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Amina Rahman
            </h4>
            <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
              {subtitle ||
                'Awarded for completing all sessions and passing the final verification quiz.'}
            </p>
            <p className="font-display text-lg font-semibold text-white pt-1">
              {courseTitlePreview}
            </p>
          </div>

          <div className="pt-5 border-t border-white/15 flex items-end justify-between text-left text-xs text-slate-400">
            <div>
              <p className="text-white font-medium">{signerName || issuerName || 'Director'}</p>
              <p className="text-[11px]">{signerTitle || issuerType}</p>
            </div>
            <div className="text-right font-mono tabular-nums">
              <p className="text-[11px]">Min. Quiz Score: {passingScore}%</p>
              <p style={{ color: accentColor }}>FRG-VER-2026</p>
            </div>
          </div>
        </div>

        {/* Verified Badge Preview */}
        <div className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-5 flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-2xl flex flex-col items-center justify-center text-white shrink-0 shadow-md"
            style={{ backgroundColor: accentColor }}
          >
            <Award className="w-7 h-7" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" style={{ color: accentColor }} />
              <span>Digital Badge · {issuerName || 'Issuer'}</span>
            </p>
            <h5 className="font-display text-base font-bold text-[#0F111A] dark:text-white truncate mt-0.5">
              {badgeLabel || 'Verified Graduate'}
            </h5>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {courseTitlePreview} · Requires {passingScore}% quiz pass
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
