import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Globe,
  HelpCircle,
  Mail,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { IMAGES } from '../data/curriculum';

interface LoginViewProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  isSigningIn: boolean;
  authError: string | null;
  onGoogleSignIn: () => Promise<void>;
  onEnterGuest: () => void;
  onOpenOrgPortal?: () => void;
}

const COPY = {
  en: {
    campusLabel: 'Virtual Campus',
    title: 'Welcome back',
    subtitle: 'Sign in to access your programs, live masterclasses, notes, and certificates.',
    googleBtn: 'Continue with Google',
    signingIn: 'Connecting to Google...',
    divider: 'or use work email',
    emailLabel: 'Email address',
    emailPlaceholder: 'you@company.com',
    emailBtn: 'Continue with email',
    emailNotice:
      'Email sign-in is not yet enabled on this workspace. Use Continue with Google above for instant access, or enable Email/Password sign-in inside the Firebase Console.',
    guestBtn: 'Explore campus in guest preview',
    backToCampus: 'Back to campus',
    helpLink: 'Having trouble signing in?',
    heroTitle: 'Build real AI skills in minutes a day.',
    heroBody:
      'Short studio lessons, hands-on workplace workflows, weekly live build clinics, and verifiable digital credentials.',
    heroQuote:
      '“The bite-sized format let our entire operations team adopt AI workflows inside two weeks without pausing client delivery.”',
    heroQuoteAuthor: 'Nadia Benali',
    heroQuoteRole: 'Head of Product Ops, Meridian Digital',
    helpTitle: 'Access & sign-in help',
    helpBody:
      'Forge uses your verified Google account to sync lesson progress, timestamped notes, event RSVPs, and earned certificates across devices. If a popup is blocked, allow popups for this site and click Continue with Google again.',
    terms: 'Terms',
    privacy: 'Privacy',
    close: 'Close',
  },
  es: {
    campusLabel: 'Campus Virtual',
    title: 'Bienvenido de nuevo',
    subtitle: 'Inicia sesión para acceder a tus programas, sesiones en directo, notas y certificados.',
    googleBtn: 'Continuar con Google',
    signingIn: 'Conectando con Google...',
    divider: 'o usa tu correo',
    emailLabel: 'Correo electrónico',
    emailPlaceholder: 'tu@empresa.com',
    emailBtn: 'Continuar con correo',
    emailNotice:
      'El acceso por correo aún no está habilitado en este entorno. Usa Continuar con Google arriba para entrar al instante o activa Email/Password en la consola de Firebase.',
    guestBtn: 'Explorar el campus como invitado',
    backToCampus: 'Volver al campus',
    helpLink: '¿Problemas para iniciar sesión?',
    heroTitle: 'Domina la IA aplicada en minutos al día.',
    heroBody:
      'Microlecciones de estudio, ejercicios prácticos reales, sesiones semanales en vivo y certificados verificables.',
    heroQuote:
      '“El formato breve permitió que todo nuestro equipo de operaciones adoptara flujos con IA en dos semanas sin frenar entregas.”',
    heroQuoteAuthor: 'Nadia Benali',
    heroQuoteRole: 'Head of Product Ops, Meridian Digital',
    helpTitle: 'Ayuda de acceso',
    helpBody:
      'Forge utiliza tu cuenta verificada de Google para sincronizar tu progreso, notas, reservas y certificados entre dispositivos. Si tu navegador bloquea la ventana emergente, permítela e inténtalo de nuevo.',
    terms: 'Términos',
    privacy: 'Privacidad',
    close: 'Cerrar',
  },
};

function GoogleMark() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export const LoginView: React.FC<LoginViewProps> = ({
  theme,
  onToggleTheme,
  isSigningIn,
  authError,
  onGoogleSignIn,
  onEnterGuest,
  onOpenOrgPortal,
}) => {
  const [lang, setLang] = useState<'en' | 'es'>('en');
  const [email, setEmail] = useState('');
  const [showEmailNotice, setShowEmailNotice] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null);

  const t = COPY[lang];

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setShowEmailNotice(true);
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-[#0D0E14] text-[#0F111A] dark:text-[#F1F3F9]">
      {/* Left Brand & Editorial Visual Panel */}
      <section className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between p-10 xl:p-14 overflow-hidden bg-[#0F0B24] text-white">
        <img
          src={IMAGES.hero}
          alt="Forge studio faculty session"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A071A] via-[#17113B]/70 to-[#0A071A]/55" />
        <div className="absolute inset-0 bg-gradient-to-tr from-[#5045C8]/30 via-transparent to-transparent" />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center gap-3">
          <img
            src="/assets/aistudio/Forge_icon_2b797827.png"
            alt="Forge icon"
            className="w-8 h-8 object-contain"
          />
          <span className="font-display text-2xl font-bold tracking-tight text-white">
            Forge
          </span>
        </div>

        {/* Center / Bottom Editorial Narrative */}
        <div className="relative z-10 max-w-xl space-y-8">
          <div>
            <p className="text-xs font-medium text-[#BDC845] mb-3">
              {t.campusLabel} · AI & Business
            </p>
            <h1
              className="font-display text-4xl xl:text-[46px] font-bold tracking-tight leading-[1.1] text-white mb-4"
              style={{ textWrap: 'balance' }}
            >
              {t.heroTitle}
            </h1>
            <p className="text-base text-slate-200/90 leading-relaxed max-w-lg">
              {t.heroBody}
            </p>
          </div>

          <figure className="pt-6 border-t border-white/15">
            <blockquote className="text-sm text-slate-200 leading-relaxed mb-3">
              {t.heroQuote}
            </blockquote>
            <figcaption className="text-xs text-slate-400">
              <span className="text-white font-medium">{t.heroQuoteAuthor}</span> · {t.heroQuoteRole}
            </figcaption>
          </figure>
        </div>

        {/* Footer */}
        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400">
          <span>© 2026 Forge</span>
          <span>5–15 min micro-lessons · Live workshops · Credentials</span>
        </div>
      </section>

      {/* Right Authentication Form Panel */}
      <main className="lg:col-span-6 xl:col-span-5 flex flex-col justify-between p-6 sm:p-10 xl:p-12 bg-white dark:bg-[#0D0E14]">
        {/* Top Utility Strip */}
        <div className="flex items-center justify-between gap-4">
          <button
            onClick={onEnterGuest}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-[#0F111A] dark:hover:text-white transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.backToCampus}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setLang((l) => (l === 'en' ? 'es' : 'en'))}
              aria-label="Toggle language"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#222536] hover:bg-slate-100 dark:hover:bg-[#191C2B] transition-colors whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang.toUpperCase()}</span>
            </button>
            <button
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#222536] hover:bg-slate-100 dark:hover:bg-[#191C2B] transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5 text-[#BDC845]" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-[#5045C8]" />
              )}
            </button>
          </div>
        </div>

        {/* Centered Login Card Area */}
        <div className="w-full max-w-[400px] mx-auto my-10">
          {/* Mobile Brand Mark */}
          <div className="flex lg:hidden items-center gap-2.5 mb-8">
            <img
              src="/assets/aistudio/Forge_icon_2b797827.png"
              alt="Forge icon"
              className="w-8 h-8 object-contain"
            />
            <span className="font-display text-2xl font-bold tracking-tight text-[#0F111A] dark:text-white">
              Forge
            </span>
          </div>

          <p className="text-xs font-medium text-[#5045C8] dark:text-[#BDC845] mb-2">
            {t.campusLabel}
          </p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-[#0F111A] dark:text-white mb-2">
            {t.title}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-8">
            {t.subtitle}
          </p>

          {/* Primary Google Sign-In CTA */}
          <button
            type="button"
            onClick={onGoogleSignIn}
            disabled={isSigningIn}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl border border-slate-300 dark:border-[#2A2E42] bg-white dark:bg-[#151724] hover:bg-slate-50 dark:hover:bg-[#1B1E2E] text-sm font-semibold text-[#0F111A] dark:text-white transition-colors disabled:opacity-60"
          >
            <GoogleMark />
            <span>{isSigningIn ? t.signingIn : t.googleBtn}</span>
          </button>

          {authError && (
            <p className="mt-3 text-xs text-rose-600 dark:text-rose-400 leading-relaxed">
              {authError}
            </p>
          )}

          {/* Hairline Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-[#222536]" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-3 bg-white dark:bg-[#0D0E14] text-slate-400 dark:text-slate-500">
                {t.divider}
              </span>
            </div>
          </div>

          {/* Passwordless Email Form */}
          <form onSubmit={handleEmailSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="forge-login-email"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
              >
                {t.emailLabel}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="forge-login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (showEmailNotice) setShowEmailNotice(false);
                  }}
                  placeholder={t.emailPlaceholder}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 dark:bg-[#141622] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5045C8] transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#5045C8] hover:bg-[#4338B8] text-white text-sm font-semibold transition-colors"
            >
              <span>{t.emailBtn}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {showEmailNotice && (
            <div className="mt-4 rounded-xl border border-[#5045C8]/30 bg-[#5045C8]/8 dark:bg-[#5045C8]/15 p-3.5 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
              {t.emailNotice}
            </div>
          )}

          {/* Guest Preview & Support */}
          <div className="mt-6 pt-6 border-t border-slate-200 dark:border-[#222536] space-y-3 text-center">
            <button
              type="button"
              onClick={onEnterGuest}
              className="w-full py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#5045C8] dark:hover:text-[#BDC845] transition-colors"
            >
              {t.guestBtn}
            </button>

            {onOpenOrgPortal && (
              <button
                type="button"
                onClick={onOpenOrgPortal}
                className="w-full py-2 text-xs font-semibold text-[#4338CA] dark:text-[#BDC845] hover:underline transition-colors"
              >
                Company / Educational Institute →
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowHelp(true)}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{t.helpLink}</span>
            </button>
          </div>
        </div>

        {/* Bottom Legal Footer */}
        <footer className="flex items-center justify-between text-xs text-slate-400 dark:text-slate-500">
          <span>Forge Campus</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setLegalModal('terms')}
              className="hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
            >
              {t.terms}
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('privacy')}
              className="hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
            >
              {t.privacy}
            </button>
          </div>
        </footer>
      </main>

      {/* Help Modal */}
      {showHelp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#2A2E42] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#0F111A] dark:text-white">
                {t.helpTitle}
              </h3>
              <button
                onClick={() => setShowHelp(false)}
                aria-label={t.close}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {t.helpBody}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowHelp(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-[#2A2E42]"
              >
                {t.close}
              </button>
              <button
                onClick={() => {
                  setShowHelp(false);
                  onGoogleSignIn();
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#5045C8] hover:bg-[#4338B8] text-white"
              >
                {t.googleBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Legal Notice Modal */}
      {legalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#2A2E42] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#0F111A] dark:text-white">
                {legalModal === 'terms' ? t.terms : t.privacy}
              </h3>
              <button
                onClick={() => setLegalModal(null)}
                aria-label={t.close}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {legalModal === 'terms'
                ? 'Forge Virtual Campus provides educational programs, applied exercises, and digital completion certificates for personal and team upskilling.'
                : 'Your Google email and personal learning data (lesson progress, notes, bookmarks, RSVPs, and certificates) are stored privately under your account UID and never shared publicly in the community feed.'}
            </p>
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setLegalModal(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#5045C8] text-white"
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
