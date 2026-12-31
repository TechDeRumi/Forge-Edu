import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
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
    status: 'active' | 'verified' | 'suspended'
  ) => Promise<boolean | void>;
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

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  isAdmin,
  applications,
  organizations,
  courses,
  onReviewApplication,
  onReviewOrganization,
  onDeleteCourse,
  liveEventsProps,
}) => {
  const [tab, setTab] = useState<AdminTab>('pending');
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [busyUid, setBusyUid] = useState<string | null>(null);

  const counts = useMemo(() => {
    return {
      pending: applications.filter((a) => a.status === 'pending').length,
      approved: applications.filter((a) => a.status === 'approved').length,
      rejected: applications.filter((a) => a.status === 'rejected').length,
    };
  }, [applications]);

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
          Verify trainer applications and oversee courses published across Forge.
        </p>
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-[#222536] rounded-xl bg-white dark:bg-[#141622] divide-y lg:divide-y-0 divide-x divide-slate-200 dark:divide-[#222536]">
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Pending verification</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F111A] dark:text-white">
            {counts.pending}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Verified trainers</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F111A] dark:text-white">
            {counts.approved}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Trainer courses</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F111A] dark:text-white">
            {courses.length}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Schools & Companies</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F111A] dark:text-white">
            {organizations.length}
          </p>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'pending', label: `Pending (${counts.pending})` },
            { id: 'approved', label: `Verified (${counts.approved})` },
            { id: 'rejected', label: `Rejected (${counts.rejected})` },
            { id: 'organizations', label: `Organizations (${organizations.length})` },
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
        organizations.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-[#222536] bg-white dark:bg-[#141622] p-12 text-center">
            <p className="font-display text-base font-semibold text-[#0F111A] dark:text-white mb-1">
              No schools or companies registered yet
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Institutions registered via the School & Company portal will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {organizations.map((org) => (
              <article
                key={org.ownerUid}
                className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                    {org.orgType} · {org.contactEmail}
                  </p>
                  <h2 className="font-display text-lg font-semibold text-[#0F111A] dark:text-white mt-0.5">
                    {org.name}
                  </h2>
                  {org.tagline && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{org.tagline}</p>
                  )}
                  <p className="text-xs font-medium mt-2 capitalize text-[#4338CA] dark:text-[#BDC845]">
                    Status: {org.status}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {org.status !== 'verified' && (
                    <button
                      onClick={() => void onReviewOrganization(org.ownerUid, 'verified')}
                      className="px-3.5 py-2 rounded-lg bg-[#BDC845] text-[#0D0E14] text-xs font-semibold"
                    >
                      Verify partner
                    </button>
                  )}
                  {org.status === 'suspended' ? (
                    <button
                      onClick={() => void onReviewOrganization(org.ownerUid, 'active')}
                      className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-[#2A2E42] text-xs font-medium"
                    >
                      Activate
                    </button>
                  ) : (
                    <button
                      onClick={() => void onReviewOrganization(org.ownerUid, 'suspended')}
                      className="px-3.5 py-2 rounded-lg border border-rose-500/40 text-rose-600 dark:text-rose-400 text-xs font-medium"
                    >
                      Suspend
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )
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

                  {app.portfolioUrl && (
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
                    <button
                      onClick={() => onDeleteCourse(c.id)}
                      aria-label={`Remove ${c.title}`}
                      className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
