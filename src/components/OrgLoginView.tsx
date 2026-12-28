import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  GraduationCap,
  Moon,
  Sun,
} from 'lucide-react';
import { IMAGES } from '../data/curriculum';

interface OrgLoginViewProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  isSignedIn: boolean;
  userEmail?: string;
  isSigningIn: boolean;
  authError: string | null;
  onGoogleSignIn: () => Promise<void>;
  onRegisterOrg: (input: {
    name: string;
    orgType: 'school' | 'company';
    tagline: string;
    websiteUrl?: string;
  }) => Promise<boolean | void>;
  onBackToLearnerLogin: () => void;
  onBackToCampus: () => void;
}

export const OrgLoginView: React.FC<OrgLoginViewProps> = ({
  theme,
  onToggleTheme,
  isSignedIn,
  userEmail,
  isSigningIn,
  authError,
  onGoogleSignIn,
  onRegisterOrg,
  onBackToLearnerLogin,
  onBackToCampus,
}) => {
  const [orgType, setOrgType] = useState<'school' | 'company'>('school');
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onRegisterOrg({ name, orgType, tagline, websiteUrl });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-[#0D0E14] text-[#0F111A] dark:text-[#F1F3F9]">
      {/* Left Institutional Panel */}
      <section className="relative hidden lg:flex lg:col-span-6 flex-col justify-between p-12 overflow-hidden bg-[#0A1320] text-white">
        <img
          src={IMAGES.responsibleAi}
          alt="School and company academy portal"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070E18] via-[#0B1728]/80 to-[#070E18]/60" />

        <div className="relative z-10 flex items-center gap-3">
          <img
            src="/assets/aistudio/Forge_icon_2b797827.png"
            alt="Forge icon"
            className="w-8 h-8 object-contain"
          />
          <span className="font-display text-2xl font-bold tracking-tight">
            Forge Partners
          </span>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <p className="text-xs font-medium text-[#BDC845]">
            Schools · Universities · Companies
          </p>
          <h1
            className="font-display text-4xl font-bold tracking-tight leading-[1.12]"
            style={{ textWrap: 'balance' }}
          >
            Run your own academy with multiple trainers and branded credentials.
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            This portal is separate from the learner dashboard. Register your school or company once to manage faculty seats, publish custom tracks, approve student enrollments, build quizzes, and issue your own verified badges and certificates.
          </p>
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/15 text-xs">
            <div>
              <p className="font-display text-lg font-bold text-white">Multi</p>
              <p className="text-slate-400">Trainer seats</p>
            </div>
            <div>
              <p className="font-display text-lg font-bold text-white">Approval</p>
              <p className="text-slate-400">Gated enrollment</p>
            </div>
            <div>
              <p className="font-display text-lg font-bold text-white">Custom</p>
              <p className="text-slate-400">Certificates & badges</p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          © 2026 Forge Institutional Portal
        </p>
      </section>

      {/* Right Registration / Sign-In Panel */}
      <main className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-12">
        <div className="flex items-center justify-between gap-4">
          <button
            onClick={onBackToLearnerLogin}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-[#0F111A] dark:hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Learner login</span>
          </button>

          <button
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            className="p-2 rounded-lg border border-slate-200 dark:border-[#222536] hover:bg-slate-100 dark:hover:bg-[#191C2B]"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#BDC845]" />
            ) : (
              <Moon className="w-4 h-4 text-[#5045C8]" />
            )}
          </button>
        </div>

        <div className="w-full max-w-[440px] mx-auto my-8 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#5045C8] dark:text-[#BDC845] mb-2">
              School & Company Portal
            </p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#0F111A] dark:text-white">
              {isSignedIn ? 'Register your organization' : 'Partner sign in'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
              {isSignedIn
                ? `Signed in as ${userEmail}. Complete your school or company profile to open your dedicated management console (no learner dashboard).`
                : 'Sign in with your school or company Google account to open or create your multi-trainer portal.'}
            </p>
          </div>

          {!isSignedIn ? (
            <div className="space-y-4">
              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => void onGoogleSignIn()}
                className="w-full flex items-center justify-center gap-2.5 px-4 py-3.5 rounded-xl bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
              >
                <span>{isSigningIn ? 'Connecting...' : 'Continue with Google'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              {authError && (
                <p className="text-xs text-rose-600 dark:text-rose-400">{authError}</p>
              )}
              <button
                type="button"
                onClick={onBackToCampus}
                className="w-full py-2 text-xs text-slate-500 dark:text-slate-400 hover:text-[#0F111A] dark:hover:text-white"
              >
                Return to public campus
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setOrgType('school')}
                  className={`flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-semibold transition-colors ${
                    orgType === 'school'
                      ? 'border-[#5045C8] bg-[#5045C8]/12 text-[#4338CA] dark:text-white'
                      : 'border-slate-200 dark:border-[#2A2E42] text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>School</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOrgType('company')}
                  className={`flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-semibold transition-colors ${
                    orgType === 'company'
                      ? 'border-[#0F766E] bg-[#0F766E]/12 text-[#0F766E] dark:text-teal-300'
                      : 'border-slate-200 dark:border-[#2A2E42] text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Building2 className="w-4 h-4" />
                  <span>Company</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  {orgType === 'school' ? 'School / University name' : 'Company name'}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={orgType === 'school' ? 'e.g., Horizon Digital Academy' : 'e.g., Meridian Technologies'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#141622] border border-slate-200 dark:border-[#2A2E42] text-sm focus:outline-none focus:border-[#5045C8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Short mission / tagline
                </label>
                <input
                  type="text"
                  maxLength={240}
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Practical training cohorts for modern teams and students"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#141622] border border-slate-200 dark:border-[#2A2E42] text-sm focus:outline-none focus:border-[#5045C8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Website (optional)
                </label>
                <input
                  type="url"
                  maxLength={300}
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://your-organization.edu"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#141622] border border-slate-200 dark:border-[#2A2E42] text-sm focus:outline-none focus:border-[#5045C8]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
              >
                {submitting ? 'Creating portal...' : `Launch ${orgType} portal`}
              </button>
            </form>
          )}
        </div>

        <footer className="flex items-center justify-between text-xs text-slate-400">
          <span>Dedicated institutional workspace</span>
          <button
            type="button"
            onClick={onBackToCampus}
            className="hover:text-slate-700 dark:hover:text-slate-200"
          >
            Back to campus
          </button>
        </footer>
      </main>
    </div>
  );
};
