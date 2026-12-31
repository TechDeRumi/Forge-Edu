import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  GraduationCap,
  Pencil,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { OrganizationProfile } from '../types/campus';
import { ADMIN_EMAIL } from '../hooks/useTrainerAdmin';

interface OrgPendingViewProps {
  organization: OrganizationProfile;
  onUpdateOrganization: (patch: {
    name: string;
    orgType: 'school' | 'company';
    tagline: string;
    websiteUrl: string;
    resubmitForApproval?: boolean;
  }) => Promise<boolean | void>;
  onBrowseCampus: () => void;
  onSignOut: () => void;
}

function isSafeHttpsUrl(raw?: string): boolean {
  if (!raw) return false;
  try {
    return new URL(raw).protocol === 'https:';
  } catch {
    return false;
  }
}

export const OrgPendingView: React.FC<OrgPendingViewProps> = ({
  organization,
  onUpdateOrganization,
  onBrowseCampus,
  onSignOut,
}) => {
  const [editing, setEditing] = useState(false);
  const [orgType, setOrgType] = useState<'school' | 'company'>(organization.orgType);
  const [name, setName] = useState(organization.name);
  const [tagline, setTagline] = useState(organization.tagline || '');
  const [websiteUrl, setWebsiteUrl] = useState(organization.websiteUrl || '');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Keep form synced whenever live Firestore updates arrive while not actively editing
  useEffect(() => {
    if (!editing) {
      setOrgType(organization.orgType);
      setName(organization.name);
      setTagline(organization.tagline || '');
      setWebsiteUrl(organization.websiteUrl || '');
    }
  }, [organization, editing]);

  const isRejected = organization.status === 'rejected';
  const isSuspended = organization.status === 'suspended';
  const typeLabel =
    organization.orgType === 'school' ? 'Educational Institute' : 'Company';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmedName = name.trim();
    const trimmedUrl = websiteUrl.trim();
    if (trimmedName.length < 2) {
      setFormError('Enter your company or educational institute name (at least 2 characters).');
      return;
    }
    if (trimmedUrl && !/^https:\/\/[^\s]+$/i.test(trimmedUrl)) {
      setFormError('Website URL must start with https:// (or leave it blank).');
      return;
    }
    setSaving(true);
    try {
      const ok = await onUpdateOrganization({
        name: trimmedName,
        orgType,
        tagline: tagline.trim(),
        websiteUrl: trimmedUrl,
        resubmitForApproval: isRejected,
      });
      if (ok) {
        setEditing(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const statusMeta = isRejected
    ? {
        icon: ShieldAlert,
        badge: 'Not Approved',
        colorClass: 'text-rose-600 dark:text-rose-400',
        iconBg: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
        message: `Your registration request was not approved by the Forge administrator. You can update your details below and resubmit for review, or contact ${ADMIN_EMAIL}.`,
      }
    : isSuspended
    ? {
        icon: ShieldAlert,
        badge: 'Suspended',
        colorClass: 'text-rose-600 dark:text-rose-400',
        iconBg: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
        message: `Your portal access is currently suspended. Contact ${ADMIN_EMAIL} for assistance. You can still keep your saved details accurate below.`,
      }
    : {
        icon: Clock,
        badge: 'Pending Admin Approval',
        colorClass: 'text-amber-600 dark:text-amber-400',
        iconBg: 'bg-[#5045C8]/12 dark:bg-[#5045C8]/20 text-[#5045C8] dark:text-[#BDC845]',
        message: `Your official registration request has been sent to the Forge administrator (${ADMIN_EMAIL}). Portal access unlocks automatically once your request is accepted.`,
      };

  const StatusIcon = statusMeta.icon;

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F6F7FB] dark:bg-[#0D0E14] p-4 sm:p-6">
      <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6 sm:p-9 space-y-6">
        {/* Header Status */}
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${statusMeta.iconBg}`}
          >
            <StatusIcon className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 min-w-0">
            <p className={`text-xs font-semibold ${statusMeta.colorClass}`}>
              {typeLabel} · {statusMeta.badge}
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F111A] dark:text-white break-words">
              {organization.name}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              {statusMeta.message}
            </p>
          </div>
        </div>

        {/* Saved Details View OR Edit Form */}
        {!editing ? (
          <div className="rounded-xl bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#222536] p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-[#0F111A] dark:text-white">
                Submitted registration details
              </p>
              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  setEditing(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A2E42] bg-white dark:bg-[#141622] text-xs font-medium text-[#0F111A] dark:text-white hover:border-[#5045C8] transition-colors whitespace-nowrap"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit details</span>
              </button>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <dt className="text-slate-400 mb-0.5">Organization type</dt>
                <dd className="font-medium text-[#0F111A] dark:text-white">{typeLabel}</dd>
              </div>
              <div>
                <dt className="text-slate-400 mb-0.5">Account email</dt>
                <dd className="font-mono text-[#0F111A] dark:text-white break-all">
                  {organization.contactEmail}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-400 mb-0.5">Mission / tagline</dt>
                <dd className="text-slate-700 dark:text-slate-200">
                  {organization.tagline || 'Not provided yet'}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-400 mb-0.5">Website</dt>
                <dd>
                  {isSafeHttpsUrl(organization.websiteUrl) ? (
                    <a
                      href={organization.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#4338CA] dark:text-[#A5B4FC] hover:underline break-all"
                    >
                      <span>{organization.websiteUrl}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ) : (
                    <span className="text-slate-500 dark:text-slate-400">Not provided</span>
                  )}
                </dd>
              </div>
            </dl>
          </div>
        ) : (
          <form
            onSubmit={handleSave}
            className="rounded-xl bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#222536] p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-[#0F111A] dark:text-white">
                Edit registration details
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setFormError(null);
                  setOrgType(organization.orgType);
                  setName(organization.name);
                  setTagline(organization.tagline || '');
                  setWebsiteUrl(organization.websiteUrl || '');
                }}
                aria-label="Cancel editing"
                className="p-1 text-slate-400 hover:text-[#0F111A] dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setOrgType('company')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-colors ${
                  orgType === 'company'
                    ? 'border-[#0F766E] bg-[#0F766E]/12 text-[#0F766E] dark:text-teal-300'
                    : 'border-slate-200 dark:border-[#2A2E42] bg-white dark:bg-[#141622] text-slate-500 dark:text-slate-400'
                }`}
              >
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                <span>Company</span>
              </button>
              <button
                type="button"
                onClick={() => setOrgType('school')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-colors ${
                  orgType === 'school'
                    ? 'border-[#5045C8] bg-[#5045C8]/12 text-[#4338CA] dark:text-white'
                    : 'border-slate-200 dark:border-[#2A2E42] bg-white dark:bg-[#141622] text-slate-500 dark:text-slate-400'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                <span>Educational Institute</span>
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
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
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
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Website (optional, must start with https://)
              </label>
              <input
                type="url"
                maxLength={300}
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://your-organization.edu"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
              />
            </div>

            {formError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{formError}</p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setFormError(null);
                }}
                className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-[#2A2E42] text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-[#191C2B]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-60 text-white text-xs font-semibold"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {saving
                    ? 'Saving...'
                    : isRejected
                    ? 'Save & resubmit'
                    : 'Save changes'}
                </span>
              </button>
            </div>
          </form>
        )}

        {/* Approval notice */}
        <div className="flex items-start gap-2.5 text-xs text-slate-500 dark:text-slate-400">
          <ShieldCheck className="w-4 h-4 text-[#5045C8] dark:text-[#BDC845] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            No need to re-enter your details on future visits—clicking{' '}
            <span className="font-medium text-[#0F111A] dark:text-white">
              Company / Educational Institute
            </span>{' '}
            brings you straight back here until your request is approved.
          </p>
        </div>

        {/* Bottom Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-[#222536]">
          <button
            type="button"
            onClick={onBrowseCampus}
            className="w-full sm:w-auto px-4 py-2.5 rounded-lg border border-slate-200 dark:border-[#2A2E42] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#191C2B]"
          >
            Browse public campus
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-[#0F111A] dark:bg-white text-white dark:text-[#0F111A] text-xs font-semibold"
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
};
