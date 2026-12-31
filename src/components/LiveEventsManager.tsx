import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { BroadcastConfig, LiveEvent, LiveEventStatus } from '../types/campus';
import { CreateLiveEventInput, StreamServerConfig } from '../hooks/useLiveEvents';

interface LiveEventsManagerProps {
  events: LiveEvent[];
  hostName: string;
  hostRole: string;
  orgId?: string;
  orgName?: string;
  orgType?: 'school' | 'company';
  streamConfig: StreamServerConfig;
  isAdminView?: boolean;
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
}

const CATEGORIES: LiveEvent['category'][] = [
  'Masterclass',
  'Workshop',
  'Live Q&A',
  'Executive Briefing',
];

function formatDateLabel(isoLocal: string): string {
  const dt = new Date(isoLocal);
  if (Number.isNaN(dt.getTime())) return isoLocal;
  return dt.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const LiveEventsManager: React.FC<LiveEventsManagerProps> = ({
  events,
  hostName,
  hostRole,
  orgId,
  orgName,
  orgType,
  streamConfig,
  isAdminView = false,
  onProvisionRtmp,
  onCreateEvent,
  onUpdateStatus,
  onUpdatePlayback,
  onLoadBroadcastConfig,
  onSaveBroadcastConfig,
  onDeleteEvent,
  onOpenStage,
}) => {
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<LiveEvent['category']>('Workshop');
  const [dateTimeLocal, setDateTimeLocal] = useState(() => {
    const d = new Date(Date.now() + 2 * 60 * 60 * 1000);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  });
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [streamMode, setStreamMode] = useState<'rtmp' | 'external'>('rtmp');
  const [playbackUrl, setPlaybackUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [creating, setCreating] = useState(false);

  // Selected event RTMP Broadcast Studio drawer state
  const [studioEvent, setStudioEvent] = useState<LiveEvent | null>(null);
  const [rtmpIngestUrl, setRtmpIngestUrl] = useState('');
  const [streamKey, setStreamKey] = useState('');
  const [studioPlayback, setStudioPlayback] = useState('');
  const [studioProvider, setStudioProvider] = useState<BroadcastConfig['provider']>('manual');
  const [showKey, setShowKey] = useState(false);
  const [loadingStudio, setLoadingStudio] = useState(false);
  const [provisioning, setProvisioning] = useState(false);
  const [savingStudio, setSavingStudio] = useState(false);
  const [providerNote, setProviderNote] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<'url' | 'key' | null>(null);

  useEffect(() => {
    if (!studioEvent) return;
    let cancelled = false;
    setLoadingStudio(true);
    setProviderNote(null);
    setStudioPlayback(studioEvent.playbackUrl || '');
    onLoadBroadcastConfig(studioEvent.id)
      .then((cfg) => {
        if (cancelled) return;
        if (cfg) {
          setRtmpIngestUrl(cfg.rtmpIngestUrl);
          setStreamKey(cfg.streamKey);
          setStudioProvider(cfg.provider);
          if (!studioEvent.playbackUrl && cfg.playbackUrl) {
            setStudioPlayback(cfg.playbackUrl);
          }
        } else {
          setRtmpIngestUrl(streamConfig.rtmpIngestBase || '');
          setStreamKey('');
          setStudioProvider(streamConfig.provider);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingStudio(false);
      });
    return () => {
      cancelled = true;
    };
  }, [studioEvent?.id]);

  const handleCopy = async (field: 'url' | 'key', value: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;
    setCreating(true);
    try {
      let generatedRtmp = streamConfig.rtmpIngestBase || '';
      let generatedKey = '';
      let generatedPlayback = playbackUrl.trim();
      let provider: BroadcastConfig['provider'] = streamConfig.provider;

      if (streamMode === 'rtmp') {
        const prov = await onProvisionRtmp(title.trim());
        if (prov) {
          generatedRtmp = prov.rtmpIngestUrl;
          generatedKey = prov.streamKey;
          provider = prov.provider;
          if (!generatedPlayback && prov.playbackUrl) {
            generatedPlayback = prov.playbackUrl;
          }
          setProviderNote(prov.note);
        }
      }

      const isoStart = new Date(dateTimeLocal).toISOString();
      const id = await onCreateEvent({
        title: title.trim(),
        host: hostName,
        hostRole,
        orgId,
        orgName,
        orgType,
        dateLabel: formatDateLabel(dateTimeLocal),
        isoStart,
        durationMinutes,
        category,
        streamMode,
        playbackUrl: generatedPlayback,
        summary: summary.trim(),
        rtmpIngestUrl: generatedRtmp,
        streamKey: generatedKey,
        provider,
      });

      if (id) {
        setTitle('');
        setSummary('');
        setPlaybackUrl('');
        setShowCreate(false);
      }
    } finally {
      setCreating(false);
    }
  };

  const handleProvisionInsideStudio = async () => {
    if (!studioEvent) return;
    setProvisioning(true);
    try {
      const prov = await onProvisionRtmp(studioEvent.title);
      if (prov) {
        setRtmpIngestUrl(prov.rtmpIngestUrl);
        setStreamKey(prov.streamKey);
        setStudioProvider(prov.provider);
        if (prov.playbackUrl) setStudioPlayback(prov.playbackUrl);
        setProviderNote(prov.note);
      }
    } finally {
      setProvisioning(false);
    }
  };

  const handleSaveStudio = async () => {
    if (!studioEvent || !studioEvent.hostUid) return;
    setSavingStudio(true);
    try {
      if (studioEvent.streamMode === 'rtmp') {
        await onSaveBroadcastConfig(studioEvent.id, studioEvent.hostUid, {
          provider: studioProvider,
          rtmpIngestUrl,
          streamKey,
          playbackUrl: studioPlayback,
        });
      } else {
        await onUpdatePlayback(studioEvent.id, studioPlayback, 'external');
      }
    } finally {
      setSavingStudio(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#0F111A] dark:text-white">
            {isAdminView ? 'All platform live events' : 'Live events & RTMP studio'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Schedule real-time workshops or broadcast externally from OBS Studio, StreamYard, or vMix via RTMP/HLS.
          </p>
        </div>

        <button
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Host live event</span>
        </button>
      </div>

      {/* Create Live Event Form */}
      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl bg-white dark:bg-[#141622] border border-[#5045C8]/40 p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-[#0F111A] dark:text-white">
              Schedule new live event
            </h3>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                Event title
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Live AI Agents Workshop"
                className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as LiveEvent['category'])}
                className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                Date & time
              </label>
              <input
                type="datetime-local"
                required
                value={dateTimeLocal}
                onChange={(e) => setDateTimeLocal(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                Duration (minutes)
              </label>
              <input
                type="number"
                min={5}
                max={720}
                required
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value) || 60)}
                className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                Streaming mode
              </label>
              <div className="inline-flex w-full p-1 rounded-lg bg-slate-100 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42]">
                <button
                  type="button"
                  onClick={() => setStreamMode('rtmp')}
                  className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    streamMode === 'rtmp'
                      ? 'bg-[#5045C8] text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  RTMP / OBS Stream
                </button>
                <button
                  type="button"
                  onClick={() => setStreamMode('external')}
                  className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    streamMode === 'external'
                      ? 'bg-[#5045C8] text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  YouTube / Vimeo / Twitch
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                {streamMode === 'rtmp'
                  ? 'Playback HLS (.m3u8) URL (optional now)'
                  : 'Live stream URL (YouTube Live / Vimeo / Twitch)'}
              </label>
              <input
                type="url"
                value={playbackUrl}
                onChange={(e) => setPlaybackUrl(e.target.value)}
                placeholder={
                  streamMode === 'rtmp'
                    ? 'https://.../manifest/video.m3u8'
                    : 'https://www.youtube.com/watch?v=...'
                }
                className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
              Session summary
            </label>
            <textarea
              required
              minLength={5}
              maxLength={1500}
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Explain what learners will build or ask during this live session..."
              className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
            />
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {streamConfig.providerConfigured
              ? `1-click RTMP provisioning active via ${streamConfig.provider}. Your private Stream Key will be stored securely under host-only rules.`
              : 'Tip: After creating an RTMP event, open its Broadcast Studio to copy your Stream Key and connect OBS / StreamYard / Cloudflare / Mux / Livepeer.'}
          </p>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#191C2B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="px-4 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-60 text-white text-xs font-semibold"
            >
              {creating ? 'Publishing...' : 'Publish live event'}
            </button>
          </div>
        </form>
      )}

      {/* Event list */}
      {events.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-[#222536] bg-white dark:bg-[#141622] p-10 text-center">
          <Radio className="w-7 h-7 text-slate-400 mx-auto mb-2.5" />
          <p className="font-display text-base font-semibold text-[#0F111A] dark:text-white mb-1">
            No live events scheduled yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Click “Host live event” above to publish a real-time workshop with optional OBS / RTMP streaming.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {events.map((evt) => (
            <div
              key={evt.id}
              className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1">
                <p className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                  {evt.status === 'live' ? (
                    <span className="font-semibold text-[#E53E3E] inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#E53E3E] animate-pulse" />
                      LIVE NOW
                    </span>
                  ) : (
                    <span className="capitalize">{evt.status}</span>
                  )}
                  <span>·</span>
                  <span>{evt.category}</span>
                  <span>·</span>
                  <span>{evt.dateLabel}</span>
                  <span>·</span>
                  <span>{evt.streamMode === 'rtmp' ? 'RTMP / HLS' : 'External Stream'}</span>
                  <span>·</span>
                  <span>{evt.attendeesCount} reserved</span>
                </p>
                <h3 className="font-display text-base font-semibold text-[#0F111A] dark:text-white truncate">
                  {evt.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                  {evt.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  onClick={() => setStudioEvent(evt)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2A2E42] text-xs font-medium text-[#0F111A] dark:text-white hover:bg-slate-100 dark:hover:bg-[#191C2B] whitespace-nowrap"
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>RTMP Studio</span>
                </button>

                {evt.status !== 'live' ? (
                  <button
                    onClick={() => void onUpdateStatus(evt.id, 'live')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#BDC845] hover:bg-[#b0ba3f] text-[#0D0E14] text-xs font-semibold whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Go live</span>
                  </button>
                ) : (
                  <button
                    onClick={() => void onUpdateStatus(evt.id, 'ended')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#E53E3E] hover:bg-[#C53030] text-white text-xs font-semibold whitespace-nowrap"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    <span>End stream</span>
                  </button>
                )}

                {onOpenStage && (
                  <button
                    onClick={() => onOpenStage(evt)}
                    className="px-3 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] text-white text-xs font-semibold whitespace-nowrap"
                  >
                    Open stage
                  </button>
                )}

                <button
                  onClick={() => void onDeleteEvent(evt.id)}
                  aria-label="Delete event"
                  className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* RTMP Broadcast Studio Panel */}
      {studioEvent && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#5045C8] dark:text-[#BDC845] mb-1">
                  Broadcast Studio · Private Host Credentials
                </p>
                <h3 className="font-display text-lg font-bold text-[#0F111A] dark:text-white">
                  {studioEvent.title}
                </h3>
              </div>
              <button
                onClick={() => setStudioEvent(null)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingStudio ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Loading encrypted broadcast settings...
              </p>
            ) : (
              <>
                {studioEvent.streamMode === 'rtmp' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Provider: <span className="font-medium text-[#0F111A] dark:text-white capitalize">{studioProvider}</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleProvisionInsideStudio()}
                        disabled={provisioning}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4338CA] dark:text-[#BDC845] hover:underline disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${provisioning ? 'animate-spin' : ''}`} />
                        <span>
                          {streamConfig.providerConfigured
                            ? 'Generate new RTMP stream'
                            : 'Generate stream key'}
                        </span>
                      </button>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                        RTMP Ingest URL (paste into OBS Server field)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={rtmpIngestUrl}
                          onChange={(e) => setRtmpIngestUrl(e.target.value)}
                          placeholder="rtmps://global-live.mux.com:443/app"
                          className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] font-mono text-xs text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
                        />
                        <button
                          type="button"
                          onClick={() => void handleCopy('url', rtmpIngestUrl)}
                          className="p-2 rounded-lg border border-slate-200 dark:border-[#2A2E42] text-slate-600 dark:text-slate-300"
                          title="Copy RTMP URL"
                        >
                          {copiedField === 'url' ? (
                            <Check className="w-4 h-4 text-emerald-500" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                        Private Stream Key (keep secret — never visible to learners)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type={showKey ? 'text' : 'password'}
                          value={streamKey}
                          onChange={(e) => setStreamKey(e.target.value)}
                          placeholder="frg_live_..."
                          className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] font-mono text-xs text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowKey((v) => !v)}
                          className="p-2 rounded-lg border border-slate-200 dark:border-[#2A2E42] text-slate-600 dark:text-slate-300"
                          title={showKey ? 'Hide key' : 'Reveal key'}
                        >
                          {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCopy('key', streamKey)}
                          className="p-2 rounded-lg border border-slate-200 dark:border-[#2A2E42] text-slate-600 dark:text-slate-300"
                          title="Copy Stream Key"
                        >
                          {copiedField === 'key' ? (
                            <Check className="w-4 h-4 text-emerald-500" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                    Public Playback URL (HLS `.m3u8`, YouTube Live, Vimeo Live, or Twitch)
                  </label>
                  <input
                    type="url"
                    value={studioPlayback}
                    onChange={(e) => setStudioPlayback(e.target.value)}
                    placeholder="https://stream.mux.com/PLAYBACK_ID.m3u8"
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] font-mono text-xs text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
                  />
                </div>

                {providerNote && (
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#222536] rounded-lg p-3 leading-relaxed">
                    {providerNote}
                  </p>
                )}

                <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1 border-t border-slate-200 dark:border-[#222536] pt-4">
                  <p className="font-medium text-[#0F111A] dark:text-slate-200">
                    How to stream from OBS Studio / StreamYard / vMix:
                  </p>
                  <p>1. In OBS → Settings → Stream → select Custom.</p>
                  <p>2. Paste the RTMP Ingest URL as Server and your private Stream Key.</p>
                  <p>3. Ensure the Playback HLS (.m3u8) or live embed URL above is saved, then click Go live.</p>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setStudioEvent(null)}
                    className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#191C2B]"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveStudio()}
                    disabled={savingStudio}
                    className="px-4 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-60 text-white text-xs font-semibold"
                  >
                    {savingStudio ? 'Saving...' : 'Save broadcast settings'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
