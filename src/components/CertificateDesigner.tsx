import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  FileUp,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CertificateTemplate, IssuerType } from '../types/campus';

const ACCENT_SWATCHES = [
  { hex: '#5045C8', label: 'Indigo' },
  { hex: '#0F766E', label: 'Teal' },
  { hex: '#B45309', label: 'Amber' },
  { hex: '#1D4ED8', label: 'Royal Blue' },
  { hex: '#9D174D', label: 'Crimson' },
  { hex: '#4D7C0F', label: 'Olive' },
];

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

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

  // Upload certificate / badge for AI analysis
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadMode, setUploadMode] = useState<'certificate' | 'badge'>('certificate');
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadedMimeType, setUploadedMimeType] = useState<string | null>(null);
  const [uploadedBase64, setUploadedBase64] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisNote, setAnalysisNote] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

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

  useEffect(() => {
    return () => {
      if (uploadedPreviewUrl) {
        URL.revokeObjectURL(uploadedPreviewUrl);
      }
    };
  }, [uploadedPreviewUrl]);

  const runAiAnalyze = async (base64: string, mimeType: string, mode: 'certificate' | 'badge') => {
    setAnalyzing(true);
    setAnalysisError(null);
    setAnalysisNote(null);
    try {
      const resp = await fetch('/api/certificate/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileBase64: base64,
          mimeType,
          mode,
          courseTitle: courseTitlePreview,
        }),
      });
      const payload = (await resp.json().catch(() => ({}))) as {
        extracted?: Partial<Omit<CertificateTemplate, 'courseId' | 'updatedAtMs'>>;
        summaryNote?: string;
        error?: string;
      };
      if (!resp.ok || !payload.extracted) {
        throw new Error(payload.error || 'AI could not analyze the uploaded file.');
      }

      const ex = payload.extracted;
      if (ex.issuerName) setIssuerName(ex.issuerName);
      if (
        ex.issuerType === 'trainer' ||
        ex.issuerType === 'school' ||
        ex.issuerType === 'company' ||
        ex.issuerType === 'forge'
      ) {
        setIssuerType(ex.issuerType);
      }
      if (ex.certificateTitle) setCertificateTitle(ex.certificateTitle);
      if (ex.badgeLabel) setBadgeLabel(ex.badgeLabel);
      if (ex.subtitle) setSubtitle(ex.subtitle);
      if (ex.accentColor && /^#[0-9a-fA-F]{6}$/.test(ex.accentColor)) {
        setAccentColor(ex.accentColor);
      }
      if (ex.sealText) setSealText(ex.sealText);
      if (ex.signerName !== undefined) setSignerName(ex.signerName);
      if (ex.signerTitle !== undefined) setSignerTitle(ex.signerTitle);

      setAnalysisNote(
        payload.summaryNote ||
          `AI analyzed your ${mode} and updated the form fields. Review and click Save.`
      );
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Unable to analyze upload.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalysisError(null);
    setAnalysisNote(null);

    if (!ALLOWED_TYPES.includes(file.type)) {
      setAnalysisError('Please upload a PNG, JPG, WebP image, or PDF document.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setAnalysisError('File must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }

    if (uploadedPreviewUrl) {
      URL.revokeObjectURL(uploadedPreviewUrl);
    }
    setUploadedPreviewUrl(file.type.startsWith('image/') ? URL.createObjectURL(file) : null);
    setUploadedFileName(file.name);
    setUploadedMimeType(file.type);

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      setUploadedBase64(base64);
      void runAiAnalyze(base64, file.type, uploadMode);
    };
    reader.onerror = () => {
      setAnalysisError('Could not read the selected file.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const clearUpload = () => {
    if (uploadedPreviewUrl) URL.revokeObjectURL(uploadedPreviewUrl);
    setUploadedPreviewUrl(null);
    setUploadedFileName(null);
    setUploadedMimeType(null);
    setUploadedBase64(null);
    setAnalysisNote(null);
    setAnalysisError(null);
  };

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
            Upload your existing certificate or badge for AI auto-fill, or customize every field below.
          </p>
        </div>

        {/* Upload Certificate or Badge for AI Analysis */}
        <div className="rounded-xl border border-dashed border-[#5045C8]/45 bg-[#5045C8]/6 dark:bg-[#5045C8]/10 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4338CA] dark:text-[#BDC845]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Certificate / Badge Importer</span>
            </span>
            <div className="inline-flex items-center p-0.5 rounded-lg bg-white dark:bg-[#0D0E14] border border-slate-200 dark:border-[#222536] text-[11px]">
              <button
                type="button"
                onClick={() => setUploadMode('certificate')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  uploadMode === 'certificate'
                    ? 'bg-[#5045C8] text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Certificate
              </button>
              <button
                type="button"
                onClick={() => setUploadMode('badge')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  uploadMode === 'badge'
                    ? 'bg-[#5045C8] text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Badge
              </button>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,application/pdf"
            onChange={handleFileChange}
            className="sr-only"
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={analyzing}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-60 text-white text-xs font-semibold transition-colors"
            >
              {analyzing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileUp className="w-3.5 h-3.5" />
              )}
              <span>
                {analyzing
                  ? `Analyzing ${uploadMode}...`
                  : `Upload ${uploadMode} (PNG, JPG, WebP, PDF)`}
              </span>
            </button>

            {uploadedBase64 && uploadedMimeType && !analyzing && (
              <button
                type="button"
                onClick={() => void runAiAnalyze(uploadedBase64, uploadedMimeType, uploadMode)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2A2E42] bg-white dark:bg-[#141622] text-xs font-medium text-[#0F111A] dark:text-white"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#5045C8] dark:text-[#BDC845]" />
                <span>Re-analyze</span>
              </button>
            )}

            {uploadedFileName && (
              <button
                type="button"
                onClick={clearUpload}
                aria-label="Remove uploaded file"
                className="p-1.5 text-slate-400 hover:text-rose-500"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {uploadedFileName && (
            <div className="flex items-center gap-3 pt-1">
              {uploadedPreviewUrl && (
                <img
                  src={uploadedPreviewUrl}
                  alt="Uploaded credential reference"
                  className="w-16 h-12 rounded-md object-cover border border-slate-200 dark:border-[#2A2E42] shrink-0"
                />
              )}
              <div className="min-w-0 text-[11px] text-slate-600 dark:text-slate-300">
                <p className="font-medium truncate">{uploadedFileName}</p>
                {analysisNote && (
                  <p className="text-emerald-600 dark:text-emerald-400 mt-0.5 leading-snug">
                    {analysisNote}
                  </p>
                )}
              </div>
            </div>
          )}

          {analysisError && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{analysisError}</p>
          )}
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
              <input
                type="color"
                aria-label="Custom accent color"
                value={/^#[0-9a-fA-F]{6}$/.test(accentColor) ? accentColor : '#5045C8'}
                onChange={(e) => setAccentColor(e.target.value)}
                className="w-7 h-7 rounded-full cursor-pointer border border-slate-300 dark:border-[#2A2E42] bg-transparent p-0"
              />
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
