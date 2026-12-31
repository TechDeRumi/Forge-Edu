import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  GraduationCap,
  Lock,
  Mail,
  Moon,
  RefreshCw,
  Sun,
} from 'lucide-react';
import { IMAGES } from '../data/curriculum';

interface OrgLoginViewProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  isSignedIn: boolean;
  isEmailUnverified?: boolean;
  userEmail?: string;
  isSigningIn: boolean;
  authError: string | null;
  onGoogleSignIn: () => Promise<void>;
  onEmailSignUp: (email: string, password: string, displayName?: string) => Promise<boolean>;
  onEmailSignIn: (email: string, password: string) => Promise<boolean>;
  onResendVerification: () => Promise<boolean>;
  onRefreshVerification: () => Promise<boolean>;
  onResetPassword: (email: string) => Promise<boolean>;
  onSignOut: () => Promise<void>;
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
  isEmailUnverified = false,
  userEmail,
  isSigningIn,
  authError,
  onGoogleSignIn,
  onEmailSignUp,
  onEmailSignIn,
  onResendVerification,
  onRefreshVerification,
  onResetPassword,
  onSignOut,
  onRegisterOrg,
  onBackToLearnerLogin,
  onBackToCampus,
}) => {
  // Auth mode when not yet signed in
  const [authMode, setAuthMode] = useState<'signup' | 'signin'>('signup');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [contactName, setContactName] = useState('');
  const [resetSent, setResetSent] = useState(false);

  // Org registration form when signed in & verified
  const [orgType, setOrgType] = useState<'school' | 'company'>('company');
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetSent(false);
    if (authMode === 'signup') {
      await onEmailSignUp(authEmail, authPassword, contactName);
    } else {
      await onEmailSignIn(authEmail, authPassword);
    }
  };

  const handleForgotPassword = async () => {
    setResetSent(false);
    const ok = await onResetPassword(authEmail);
    if (ok) setResetSent(true);
  };

  const handleResend = async () => {
    setResending(true);
    try {
      await onResendVerification();
    } finally {
      setResending(false);
    }
  };

  const handleOrgSubmit = async (e: React.FormEvent) => {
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
            Register with any email address—your company domain, .edu school email, or a simple @gmail.com account. Manage faculty seats, publish mixed video and reading lessons, approve student enrollments, build quizzes, and issue your own verified badges and certificates.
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
              Company / Educational Institute
            </p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#0F111A] dark:text-white">
              {isSignedIn
                ? 'Submit registration request'
                : isEmailUnverified
                ? 'Verify your email'
                : authMode === 'signup'
                ? 'Create partner account'
                : 'Partner sign in'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
              {isSignedIn
                ? `Signed in as ${userEmail}. Enter your company or educational institute details below. Your portal unlocks once the Forge admin approves your request.`
                : isEmailUnverified
                ? `We sent a verification link to ${userEmail || 'your inbox'}. Open it, then click the button below to continue your registration.`
                : 'Use any valid email—company mail, .edu school mail, or @gmail.com—or continue with Google.'}
            </p>
          </div>

          {isEmailUnverified ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#5045C8]/8 border border-[#5045C8]/25 p-4 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#5045C8] dark:text-[#BDC845] shrink-0 mt-0.5" />
                <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Check your inbox (and spam/junk folder) for the Firebase verification email addressed to{' '}
                  <span className="font-semibold text-[#0F111A] dark:text-white">{userEmail}</span>.
                </div>
              </div>

              {authError && (
                <p className="text-xs text-rose-600 dark:text-rose-400 leading-relaxed">
                  {authError}
                </p>
              )}

              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => void onRefreshVerification()}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${isSigningIn ? 'animate-spin' : ''}`} />
                <span>{isSigningIn ? 'Checking...' : "I've verified my email"}</span>
              </button>

              <button
                type="button"
                disabled={resending}
                onClick={() => void handleResend()}
                className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-[#2A2E42] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#191C2B] disabled:opacity-60"
              >
                {resending ? 'Sending...' : 'Resend verification email'}
              </button>

              <button
                type="button"
                onClick={() => void onSignOut()}
                className="w-full py-2 text-xs text-slate-500 dark:text-slate-400 hover:text-[#0F111A] dark:hover:text-white"
              >
                Use a different email
              </button>
            </div>
          ) : !isSignedIn ? (
            <div className="space-y-5">
              {/* Sign up / Sign in tabs */}
              <div
                role="tablist"
                aria-label="Partner account mode"
                className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-[#141622] border border-slate-200 dark:border-[#222536]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'signup'}
                  onClick={() => {
                    setAuthMode('signup');
                    setResetSent(false);
                  }}
                  className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                    authMode === 'signup'
                      ? 'bg-white dark:bg-[#222536] text-[#0F111A] dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-[#0F111A] dark:hover:text-white'
                  }`}
                >
                  Create account
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'signin'}
                  onClick={() => {
                    setAuthMode('signin');
                    setResetSent(false);
                  }}
                  className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                    authMode === 'signin'
                      ? 'bg-white dark:bg-[#222536] text-[#0F111A] dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-[#0F111A] dark:hover:text-white'
                  }`}
                >
                  Sign in
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                {authMode === 'signup' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                      Contact / admin name (optional)
                    </label>
                    <input
                      type="text"
                      maxLength={100}
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="e.g., Ayesha Khan"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#141622] border border-slate-200 dark:border-[#2A2E42] text-sm focus:outline-none focus:border-[#5045C8]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Email address (company, .edu, or @gmail.com)
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="you@company.com, admin@school.edu, or name@gmail.com"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#141622] border border-slate-200 dark:border-[#2A2E42] text-sm focus:outline-none focus:border-[#5045C8]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                      Password
                    </label>
                    {authMode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => void handleForgotPassword()}
                        className="text-[11px] font-medium text-[#5045C8] dark:text-[#BDC845] hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder={authMode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#141622] border border-slate-200 dark:border-[#2A2E42] text-sm focus:outline-none focus:border-[#5045C8]"
                    />
                  </div>
                </div>

                {authError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400 leading-relaxed">
                    {authError}
                  </p>
                )}

                {resetSent && (
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 leading-relaxed">
                    Password reset email sent. Check your inbox and spam folder.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSigningIn}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                >
                  <span>
                    {isSigningIn
                      ? 'Please wait...'
                      : authMode === 'signup'
                      ? 'Register with email'
                      : 'Sign in with email'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="flex items-center gap-3 text-[11px] text-slate-400">
                <span className="h-px flex-1 bg-slate-200 dark:bg-[#222536]" />
                <span>or</span>
                <span className="h-px flex-1 bg-slate-200 dark:bg-[#222536]" />
              </div>

              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => void onGoogleSignIn()}
                className="w-full flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl border border-slate-200 dark:border-[#2A2E42] bg-white dark:bg-[#141622] hover:bg-slate-50 dark:hover:bg-[#191C2B] disabled:opacity-60 text-[#0F111A] dark:text-white text-sm font-semibold transition-colors"
              >
                <span>Continue with Google</span>
              </button>

              <button
                type="button"
                onClick={onBackToCampus}
                className="w-full py-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-[#0F111A] dark:hover:text-white"
              >
                Return to public campus
              </button>
            </div>
          ) : (
            <form onSubmit={handleOrgSubmit} className="space-y-4">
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
                  <GraduationCap className="w-4 h-4 shrink-0" />
                  <span>Educational Institute</span>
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
                  <Building2 className="w-4 h-4 shrink-0" />
                  <span>Company</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  {orgType === 'school' ? 'Educational institute name' : 'Company name'}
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
                {submitting ? 'Submitting request...' : 'Submit registration request'}
              </button>
              <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 leading-relaxed">
                Admin review is required before portal access opens. You can edit your submitted details anytime while waiting.
              </p>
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
