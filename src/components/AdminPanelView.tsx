import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Pencil,
  RotateCcw,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  ApplicationStatus,
  BroadcastConfig,
  LiveEvent,
  LiveEventStatus,
  OrganizationProfile,
  TrainerApplication,
  TrainerCourse,
} from '../types/campus';
import { ADMIN_EMAIL } from '../hooks/useTrainerAdmin';
import { CreateLiveEventInput, StreamServerConfig } from '../hooks/useLiveEvents';
import { LiveEventsManager } from './LiveEventsManager';
import { CourseDetailsUpdate, EditCourseModal } from './EditCourseModal';

interface AdminPanelViewProps {
  isAdmin: boolean;
  applications: TrainerApplication[];
  organizations: OrganizationProfile[];
  courses: TrainerCourse[];
  onReviewApplication: (
    applicantUid: string,
    status: ApplicationStatus,
    reviewNote?: string
  ) => Promise<boolean | void>;
  onReviewOrganization: (
    orgId: string,
    status: 'pending' | 'active' | 'verified' | 'suspended' | 'rejected'
  ) => Promise<boolean | void>;
  onUpdateCourse?: (courseId: string, input: CourseDetailsUpdate) => Promise<boolean | void>;
  onDeleteCourse: (courseId: string) => Promise<boolean | void>;
  liveEventsProps?: {
    events: LiveEvent[];
    streamConfig: StreamServerConfig;
    onProvisionRtmp: (title: string) => Promise<{
      provider: BroadcastConfig['provider'];
      providerConfigured: boolean;
      rtmpIngestUrl: string;
      streamKey: string;
      playbackUrl: string;
      note: string;
    } | null>;
    onCreateEvent: (input: CreateLiveEventInput) => Promise<string | null>;
    onUpdateStatus: (eventId: string, status: LiveEventStatus) => Promise<boolean>;
    onUpdatePlayback: (
      eventId: string,
      playbackUrl: string,
      streamMode: 'rtmp' | 'external'
    ) => Promise<boolean>;
    onLoadBroadcastConfig: (eventId: string) => Promise<BroadcastConfig | null>;
    onSaveBroadcastConfig: (
      eventId: string,
      hostUid: string,
      config: {
        provider: BroadcastConfig['provider'];
        rtmpIngestUrl: string;
        streamKey: string;
        playbackUrl?: string;
      }
    ) => Promise<boolean>;
    onDeleteEvent: (eventId: string) => Promise<boolean>;
    onOpenStage?: (event: LiveEvent) => void;
  };
}

type AdminTab = 'pending' | 'approved' | 'rejected' | 'organizations' | 'courses' | 'live';
type OrgFilter = 'all' | 'pending' | 'verified' | 'suspended' | 'rejected';

function isSafeHttpsUrl(raw?: string): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  isAdmin,
  applications,
  organizations,
  courses,
  onReviewApplication,
  onReviewOrganization,
  onUpdateCourse,
  onDeleteCourse,
  liveEventsProps,
}) => {
  const [tab, setTab] = useState<AdminTab>('pending');
  const [orgFilter, setOrgFilter] = useState<OrgFilter>('all');
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [editingCourse, setEditingCourse] = useState<TrainerCourse | null>(null);

  const counts = useMemo(() => {
    return {
      pending: applications.filter((a) => a.status === 'pending').length,
      approved: applications.filter((a) => a.status === 'approved').length,
      rejected: applications.filter((a) => a.status === 'rejected').length,
      pendingOrgs: organizations.filter((o) => o.status === 'pending').length,
      verifiedOrgs: organizations.filter(
        (o) => o.status === 'verified' || o.status === 'active'
      ).length,
      suspendedOrgs: organizations.filter((o) => o.status === 'suspended').length,
      rejectedOrgs: organizations.filter((o) => o.status === 'rejected').length,
    };
  }, [applications, organizations]);

  const filteredOrgs = useMemo(() => {
    if (orgFilter === 'all') return organizations;
    if (orgFilter === 'verified') {
      return organizations.filter((o) => o.status === 'verified' || o.status === 'active');
    }
    return organizations.filter((o) => o.status === orgFilter);
  }, [organizations, orgFilter]);

  const filteredApps = useMemo(() => {
    if (tab === 'courses' || tab === 'organizations' || tab === 'live') return [];
    return applications.filter((a) => a.status === tab);
  }, [applications, tab]);

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto my-16 rounded-2xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-10 text-center">
        <ShieldCheck className="w-8 h-8 text-slate-400 mx-auto mb-3" />
        <h1 className="font-display text-xl font-bold text-[#0F111A] dark:text-white mb-2">
          Admin access restricted
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
          Only the verified administrator account ({ADMIN_EMAIL}) can access the Admin Panel and verify trainer applications.
        </p>
      </div>
    );
  }

  const handleAction = async (uid: string, status: ApplicationStatus) => {
    setBusyUid(uid);
    try {
      await onReviewApplication(uid, status, reviewNotes[uid] || '');
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div>
        <p className="text-xs font-medium text-[#5045C8] dark:text-[#BDC845] mb-1.5">
          Administrator · {ADMIN_EMAIL}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F111A] dark:text-white">
          Admin panel
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Approve trainers, companies, schools, and institutions, and oversee courses & live events across Forge.
        </p>
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-[#222536] rounded-xl bg-white dark:bg-[#141622] divide-y lg:divide-y-0 divide-x divide-slate-200 dark:divide-[#222536]">
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Pending trainers</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F111A] dark:text-white">
            {counts.pending}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Pending orgs</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F111A] dark:text-white">
            {counts.pendingOrgs}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Verified trainers</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F111A] dark:text-white">
            {counts.approved}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Active courses</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F111A] dark:text-white">
            {courses.length}
          </p>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'pending', label: `Pending Trainers (${counts.pending})` },
            {
              id: 'organizations',
              label: `Companies & Institutes (${counts.pendingOrgs > 0 ? `${counts.pendingOrgs} pending` : organizations.length})`,
            },
            { id: 'approved', label: `Verified Trainers (${counts.approved})` },
            { id: 'rejected', label: `Rejected (${counts.rejected})` },
            { id: 'courses', label: `All Courses (${courses.length})` },
            { id: 'live', label: `Live Events (${liveEventsProps?.events.length ?? 0})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
              tab === item.id
                ? 'bg-[#5045C8] text-white'
                : 'bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] text-slate-600 dark:text-slate-300 hover:text-[#0F111A] dark:hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Applications Queue / Organizations / Courses */}
      {tab === 'live' && liveEventsProps ? (
        <LiveEventsManager
          events={liveEventsProps.events}
          hostName="Forge Admin"
          hostRole="Campus Administrator"
          streamConfig={liveEventsProps.streamConfig}
          isAdminView
          onProvisionRtmp={liveEventsProps.onProvisionRtmp}
          onCreateEvent={liveEventsProps.onCreateEvent}
          onUpdateStatus={liveEventsProps.onUpdateStatus}
          onUpdatePlayback={liveEventsProps.onUpdatePlayback}
          onLoadBroadcastConfig={liveEventsProps.onLoadBroadcastConfig}
          onSaveBroadcastConfig={liveEventsProps.onSaveBroadcastConfig}
          onDeleteEvent={liveEventsProps.onDeleteEvent}
          onOpenStage={liveEventsProps.onOpenStage}
        />
      ) : tab === 'organizations' ? (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'all', label: `All (${organizations.length})` },
                { id: 'pending', label: `Pending (${counts.pendingOrgs})` },
                { id: 'verified', label: `Verified (${counts.verifiedOrgs})` },
                { id: 'suspended', label: `Suspended (${counts.suspendedOrgs})` },
                { id: 'rejected', label: `Rejected (${counts.rejectedOrgs})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setOrgFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors tabular-nums ${
                  orgFilter === f.id
                    ? 'bg-[#0F111A] text-white dark:bg-white dark:text-[#0F111A]'
                    : 'bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] text-slate-600 dark:text-slate-300 hover:text-[#0F111A] dark:hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredOrgs.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-[#222536] bg-white dark:bg-[#141622] p-12 text-center">
              <p className="font-display text-base font-semibold text-[#0F111A] dark:text-white mb-1">
                {orgFilter === 'all'
                  ? 'No schools, companies, or institutions registered yet'
                  : `No ${orgFilter} organizations`}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Requests submitted via Company / Educational Institute appear here for your approval.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrgs.map((org) => {
                const busy = busyUid === org.ownerUid;
                const handleOrgAction = async (
                  status: 'pending' | 'active' | 'verified' | 'suspended' | 'rejected'
                ) => {
                  setBusyUid(org.ownerUid);
                  try {
                    await onReviewOrganization(org.ownerUid, status);
                  } finally {
                    setBusyUid(null);
                  }
                };
                return (
                  <article
                    key={org.ownerUid}
                    className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                        {org.orgType} · <span className="font-mono normal-case">{org.contactEmail}</span>
                      </p>
                      <h2 className="font-display text-lg font-semibold text-[#0F111A] dark:text-white mt-0.5">
                        {org.name}
                      </h2>
                      {org.tagline && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{org.tagline}</p>
                      )}
                      <div className="flex items-center gap-3 mt-2 flex-wrap">
                        <span
                          className={`text-xs font-medium capitalize ${
                            org.status === 'verified' || org.status === 'active'
                              ? 'text-[#5C6400] dark:text-[#BDC845]'
                              : org.status === 'pending'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {org.status === 'pending'
                            ? 'Pending approval'
                            : org.status === 'verified'
                            ? 'Verified partner'
                            : org.status === 'active'
                            ? 'Active partner'
                            : org.status === 'rejected'
                            ? 'Rejected'
                            : 'Suspended'}
                        </span>
                        {isSafeHttpsUrl(org.websiteUrl) && (
                          <a
                            href={org.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#4338CA] dark:text-[#A5B4FC] hover:underline"
                          >
                            <span>Website</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      {org.status !== 'verified' && (
                        <button
                          disabled={busy}
                          onClick={() => void handleOrgAction('verified')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#BDC845] hover:bg-[#b0ba3f] text-[#0D0E14] text-xs font-semibold disabled:opacity-50 whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve & verify</span>
                        </button>
                      )}
                      {org.status === 'pending' && (
                        <button
                          disabled={busy}
                          onClick={() => void handleOrgAction('rejected')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-medium disabled:opacity-50 whitespace-nowrap"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      )}
                      {(org.status === 'verified' || org.status === 'active') && (
                        <button
                          disabled={busy}
                          onClick={() => void handleOrgAction('suspended')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-medium disabled:opacity-50 whitespace-nowrap"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Suspend</span>
                        </button>
                      )}
                      {(org.status === 'rejected' || org.status === 'suspended') && (
                        <button
                          disabled={busy}
                          onClick={() => void handleOrgAction('pending')}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2A2E42] text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#191C2B] disabled:opacity-50 whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Re-open</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : tab !== 'courses' ? (
        filteredApps.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-[#222536] bg-white dark:bg-[#141622] p-12 text-center">
            <p className="font-display text-base font-semibold text-[#0F111A] dark:text-white mb-1">
              No {tab} applications
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Trainer applications submitted from Trainer Studio will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredApps.map((app) => {
              const busy = busyUid === app.applicantUid;
              return (
                <article
                  key={app.applicantUid}
                  className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                        {app.specialty} · {app.experienceYears} yrs experience · Applied{' '}
                        {new Date(app.createdAtMs).toLocaleDateString()}
                      </p>
                      <h2 className="font-display text-lg font-semibold text-[#0F111A] dark:text-white">
                        {app.displayName}
                      </h2>
                      <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                        {app.email}
                      </p>
                    </div>

                    <span
                      className={`text-xs font-medium self-start ${
                        app.status === 'approved'
                          ? 'text-[#5C6400] dark:text-[#BDC845]'
                          : app.status === 'rejected'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {app.status === 'approved'
                        ? 'Verified trainer'
                        : app.status === 'rejected'
                        ? 'Rejected'
                        : 'Pending review'}
                    </span>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {app.bio}
                  </p>

                  {isSafeHttpsUrl(app.portfolioUrl) && (
                    <a
                      href={app.portfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4338CA] dark:text-[#A5B4FC] hover:underline"
                    >
                      <span>View portfolio / profile</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}

                  {app.reviewNote && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#0D0E14] p-3 rounded-lg border border-slate-200 dark:border-[#222536]">
                      Note: {app.reviewNote}
                    </p>
                  )}

                  <div className="pt-4 border-t border-slate-100 dark:border-[#222536] flex flex-col sm:flex-row sm:items-center gap-3">
                    <input
                      type="text"
                      maxLength={500}
                      value={reviewNotes[app.applicantUid] ?? ''}
                      onChange={(e) =>
                        setReviewNotes((prev) => ({
                          ...prev,
                          [app.applicantUid]: e.target.value,
                        }))
                      }
                      placeholder="Optional note for applicant..."
                      className="flex-1 px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-xs text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
                    />

                    <div className="flex items-center gap-2 shrink-0">
                      {app.status !== 'approved' && (
                        <button
                          disabled={busy}
                          onClick={() => handleAction(app.applicantUid, 'approved')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#BDC845] hover:bg-[#b0ba3f] text-[#0D0E14] text-xs font-semibold disabled:opacity-50 whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Verify trainer</span>
                        </button>
                      )}
                      {app.status !== 'rejected' && (
                        <button
                          disabled={busy}
                          onClick={() => handleAction(app.applicantUid, 'rejected')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-medium disabled:opacity-50 whitespace-nowrap"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{app.status === 'approved' ? 'Revoke' : 'Reject'}</span>
                        </button>
                      )}
                      {app.status === 'rejected' && (
                        <button
                          disabled={busy}
                          onClick={() => handleAction(app.applicantUid, 'pending')}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2A2E42] text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#191C2B] disabled:opacity-50 whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Re-open</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : courses.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-[#222536] bg-white dark:bg-[#141622] p-12 text-center">
          <p className="font-display text-base font-semibold text-[#0F111A] dark:text-white mb-1">
            No trainer courses yet
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Once verified trainers publish courses, they will appear in this directory.
          </p>
        </div>
      ) : (
        <div className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#222536] text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-6">Course</th>
                <th className="py-3 px-4">Trainer</th>
                <th className="py-3 px-4">Track</th>
                <th className="py-3 px-4">Schedule</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#222536] text-sm">
              {courses.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-[#191C2B]">
                  <td className="py-3.5 px-6 font-medium text-[#0F111A] dark:text-white">
                    {c.title}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                    {c.trainerName}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">{c.track}</td>
                  <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 text-xs">
                    {c.scheduleLabel}
                  </td>
                  <td className="py-3.5 px-4 text-xs capitalize text-slate-600 dark:text-slate-300">
                    {c.status}
                  </td>
                  <td className="py-3.5 px-6 text-right">
                    <div className="inline-flex items-center gap-1">
                      {onUpdateCourse && (
                        <button
                          onClick={() => setEditingCourse(c)}
                          aria-label={`Edit ${c.title}`}
                          className="p-1.5 text-slate-400 hover:text-[#5045C8] dark:hover:text-[#BDC845] transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => onDeleteCourse(c.id)}
                        aria-label={`Remove ${c.title}`}
                        className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {onUpdateCourse && (
        <EditCourseModal
          course={editingCourse}
          onClose={() => setEditingCourse(null)}
          onSave={onUpdateCourse}
        />
      )}
    </div>
  );
};
