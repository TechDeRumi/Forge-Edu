import React, { useEffect, useState } from 'react';
import { Check, Loader2, Moon, Sun, User, X } from 'lucide-react';
import { CAMPUS_TRACKS } from '../data/curriculum';
import { UserProfile } from '../types/campus';

export interface ProfileUpdateInput {
  displayName: string;
  roleTitle: string;
  track: string;
  weeklyGoalMinutes: number;
  theme: 'dark' | 'light';
}

interface ProfileEditModalProps {
  open: boolean;
  profile: UserProfile;
  isCloudActive: boolean;
  accountRoleLabel?: string;
  onClose: () => void;
  onSave: (input: ProfileUpdateInput) => Promise<boolean>;
}

const GOAL_PRESETS = [60, 120, 180, 300];

export const ProfileEditModal: React.FC<ProfileEditModalProps> = ({
  open,
  profile,
  isCloudActive,
  accountRoleLabel,
  onClose,
  onSave,
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [roleTitle, setRoleTitle] = useState(profile.roleTitle || '');
  const [track, setTrack] = useState(profile.track || 'AI Strategy');
  const [weeklyGoalMinutes, setWeeklyGoalMinutes] = useState<number>(
    profile.weeklyGoalMinutes || 120
  );
  const [themeChoice, setThemeChoice] = useState<'dark' | 'light'>(profile.theme || 'dark');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setDisplayName(profile.displayName || '');
    setRoleTitle(profile.roleTitle || '');
    setTrack(profile.track || 'AI Strategy');
    setWeeklyGoalMinutes(profile.weeklyGoalMinutes || 120);
    setThemeChoice(profile.theme || 'dark');
    setError(null);
  }, [open, profile]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, saving, onClose]);

  if (!open) return null;

  const initials = (displayName || profile.displayName || 'FR')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] || '')
    .join('')
    .toUpperCase();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = displayName.trim();
    const cleanRole = roleTitle.trim();
    const cleanTrack = track.trim();
    const goalNum = Math.round(Number(weeklyGoalMinutes));

    if (cleanName.length < 1 || cleanName.length > 100) {
      setError('Display name must be between 1 and 100 characters.');
      return;
    }
    if (cleanRole.length > 80) {
      setError('Role or title must be 80 characters or fewer.');
      return;
    }
    if (cleanTrack.length < 2 || cleanTrack.length > 60) {
      setError('Primary track must be between 2 and 60 characters.');
      return;
    }
    if (!Number.isFinite(goalNum) || goalNum < 15 || goalNum > 1200) {
      setError('Weekly learning goal must be between 15 and 1,200 minutes.');
      return;
    }

    setSaving(true);
    try {
      const ok = await onSave({
        displayName: cleanName,
        roleTitle: cleanRole,
        track: cleanTrack,
        weeklyGoalMinutes: goalNum,
        theme: themeChoice,
      });
      if (ok) {
        onClose();
      } else {
        setError('Could not save your profile. Please check your connection and try again.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 dark:border-[#222536] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-full bg-[#5045C8] text-white flex items-center justify-center text-sm font-bold shrink-0">
              {initials || <User className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h2
                id="profile-modal-title"
                className="font-display text-lg font-bold text-[#0F111A] dark:text-white truncate"
              >
                Edit profile
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {profile.email}
                {accountRoleLabel ? ` · ${accountRoleLabel}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close profile editor"
            className="p-1.5 rounded-lg text-slate-500 hover:text-[#0F111A] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1E2235] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {!isCloudActive && (
            <div className="px-3.5 py-2.5 rounded-lg bg-[#5045C8]/10 border border-[#5045C8]/25 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
              Changes are saved on this device in guest preview. Sign in to sync your profile across devices and on issued certificates.
            </div>
          )}

          {error && (
            <div className="px-3.5 py-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="profile-display-name"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Display name
            </label>
            <input
              id="profile-display-name"
              type="text"
              required
              maxLength={100}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your full name"
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Shown on community posts, live chat, and newly earned certificates.
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="profile-role-title"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Role or headline
            </label>
            <input
              id="profile-role-title"
              type="text"
              maxLength={80}
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="e.g., Product Manager, Student, Faculty Trainer"
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="profile-track"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Focus track
              </label>
              <select
                id="profile-track"
                value={CAMPUS_TRACKS.includes(track) ? track : '__custom__'}
                onChange={(e) => {
                  if (e.target.value !== '__custom__') {
                    setTrack(e.target.value);
                  }
                }}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
              >
                {CAMPUS_TRACKS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
                {!CAMPUS_TRACKS.includes(track) && (
                  <option value="__custom__">{track}</option>
                )}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-goal"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Weekly goal (minutes)
              </label>
              <input
                id="profile-goal"
                type="number"
                min={15}
                max={1200}
                step={5}
                value={weeklyGoalMinutes}
                onChange={(e) => setWeeklyGoalMinutes(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white tabular-nums focus:outline-none focus:border-[#5045C8]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mr-1">
              Quick goal:
            </span>
            {GOAL_PRESETS.map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setWeeklyGoalMinutes(mins)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium tabular-nums border transition-colors ${
                  Number(weeklyGoalMinutes) === mins
                    ? 'bg-[#0F111A] text-white border-[#0F111A] dark:bg-[#BDC845] dark:text-[#0D0E14] dark:border-[#BDC845]'
                    : 'border-slate-200 dark:border-[#2A2E42] text-slate-600 dark:text-slate-300 hover:border-[#5045C8]'
                }`}
              >
                {mins}m
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Appearance
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setThemeChoice('dark')}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold border transition-colors ${
                  themeChoice === 'dark'
                    ? 'bg-[#0D0E14] text-white border-[#5045C8]'
                    : 'border-slate-200 dark:border-[#2A2E42] text-slate-600 dark:text-slate-300 hover:border-[#5045C8]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Dark</span>
              </button>
              <button
                type="button"
                onClick={() => setThemeChoice('light')}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold border transition-colors ${
                  themeChoice === 'light'
                    ? 'bg-[#F6F7FB] text-[#0F111A] border-[#5045C8]'
                    : 'border-slate-200 dark:border-[#2A2E42] text-slate-600 dark:text-slate-300 hover:border-[#5045C8]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Light</span>
              </button>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200 dark:border-[#222536] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#2A2E42] hover:bg-slate-100 dark:hover:bg-[#191C2B] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-60 text-white transition-colors"
            >
              {saving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Save profile</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
