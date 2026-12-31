import React, { useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  Calendar,
  ExternalLink,
  MessageSquare,
  Radio,
  Send,
  Users,
  X,
} from 'lucide-react';
import { LiveChatMessage, LiveEvent } from '../types/campus';

interface LiveStageModalProps {
  event: LiveEvent;
  isSignedIn: boolean;
  authorName: string;
  authorRole?: string;
  onClose: () => void;
  onSignIn: () => void;
  subscribeLiveChat: (
    eventId: string,
    onMessages: (messages: LiveChatMessage[]) => void
  ) => () => void;
  onSendChatMessage: (
    eventId: string,
    body: string,
    authorName: string,
    authorRole?: string
  ) => Promise<boolean>;
}

function getStreamEmbedInfo(rawUrl?: string): {
  kind: 'hls' | 'iframe' | 'none';
  src: string;
  original: string;
} {
  const clean = (rawUrl || '').trim();
  if (!clean) return { kind: 'none', src: '', original: '' };

  if (/\.m3u8(\?.*)?$/i.test(clean)) {
    return { kind: 'hls', src: clean, original: clean };
  }

  try {
    const u = new URL(clean);
    const host = u.hostname.toLowerCase();

    if (host.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return { kind: 'iframe', src: `https://www.youtube.com/embed/${v}?autoplay=1`, original: clean };
      if (u.pathname.startsWith('/live/')) {
        const id = u.pathname.split('/live/')[1]?.split('/')[0];
        if (id) return { kind: 'iframe', src: `https://www.youtube.com/embed/${id}?autoplay=1`, original: clean };
      }
      if (u.pathname.startsWith('/embed/')) return { kind: 'iframe', src: clean, original: clean };
    }
    if (host === 'youtu.be') {
      const id = u.pathname.slice(1).split('/')[0];
      if (id) return { kind: 'iframe', src: `https://www.youtube.com/embed/${id}?autoplay=1`, original: clean };
    }
    if (host.includes('vimeo.com')) {
      const match = u.pathname.match(/(\d+)/);
      if (match) return { kind: 'iframe', src: `https://player.vimeo.com/video/${match[1]}?autoplay=1`, original: clean };
      if (host === 'player.vimeo.com') return { kind: 'iframe', src: clean, original: clean };
    }
    if (host.includes('twitch.tv')) {
      const channel = u.pathname.replace(/^\//, '').split('/')[0];
      const parent = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
      if (channel) {
        return {
          kind: 'iframe',
          src: `https://player.twitch.tv/?channel=${channel}&parent=${parent}&autoplay=true`,
          original: clean,
        };
      }
    }
    if (
      host.includes('cloudflarestream.com') ||
      host.includes('videodelivery.net') ||
      host.includes('iframe.videodelivery.net') ||
      host.includes('mux.com') ||
      host.includes('livepeer')
    ) {
      return { kind: 'iframe', src: clean, original: clean };
    }
  } catch {
    return { kind: 'none', src: '', original: clean };
  }

  return { kind: 'iframe', src: clean, original: clean };
}

export const LiveStageModal: React.FC<LiveStageModalProps> = ({
  event,
  isSignedIn,
  authorName,
  authorRole,
  onClose,
  onSignIn,
  subscribeLiveChat,
  onSendChatMessage,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const [messages, setMessages] = useState<LiveChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [hlsError, setHlsError] = useState<string | null>(null);

  const streamInfo = useMemo(() => getStreamEmbedInfo(event.playbackUrl), [event.playbackUrl]);

  // Attach HLS.js for real-time RTMP -> HLS (.m3u8) streams
  useEffect(() => {
    setHlsError(null);
    if (streamInfo.kind !== 'hls' || !videoRef.current) return;
    const video = videoRef.current;

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = streamInfo.src;
      video.play().catch(() => {});
      return;
    }

    if (Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true, lowLatencyMode: true });
      hls.loadSource(streamInfo.src);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal) {
          setHlsError(
            'Stream manifest is not reachable yet. Confirm OBS / encoder is broadcasting to your RTMP ingest URL.'
          );
        }
      });
      return () => hls.destroy();
    } else {
      setHlsError('Your browser does not support HLS playback.');
    }
  }, [streamInfo.kind, streamInfo.src]);

  // Subscribe to real-time live chat
  useEffect(() => {
    const unsub = subscribeLiveChat(event.id, setMessages);
    return () => unsub();
  }, [event.id, subscribeLiveChat]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setSending(true);
    try {
      const ok = await onSendChatMessage(event.id, draft, authorName, authorRole);
      if (ok) setDraft('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-6">
      <div className="w-full max-w-[1280px] h-[92vh] sm:h-[86vh] rounded-2xl overflow-hidden bg-[#0D0E14] border border-[#222536] flex flex-col shadow-2xl">
        {/* Top bar */}
        <div className="h-14 px-4 sm:px-6 border-b border-[#222536] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {event.status === 'live' ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF5A5F] shrink-0">
                <span className="w-2 h-2 rounded-full bg-[#FF5A5F] animate-pulse" />
                LIVE
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 shrink-0">
                <Radio className="w-3.5 h-3.5" />
                {event.status === 'ended' ? 'Ended' : 'Scheduled'}
              </span>
            )}
            <span className="text-slate-600">·</span>
            <h2 className="font-display text-sm sm:text-base font-semibold text-white truncate">
              {event.title}
            </h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-400 tabular-nums">
              <Users className="w-3.5 h-3.5" />
              {event.attendeesCount}
            </span>
            {streamInfo.original && (
              <a
                href={streamInfo.original}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open stream</span>
              </a>
            )}
            <button
              onClick={onClose}
              aria-label="Close live stage"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#191C2B] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Split: Video Stage + Real-time Live Chat */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
          {/* Player column */}
          <div className="lg:col-span-8 flex flex-col min-h-0 bg-black">
            <div className="relative flex-1 min-h-[240px] flex items-center justify-center bg-black">
              {streamInfo.kind === 'hls' ? (
                <>
                  <video
                    ref={videoRef}
                    controls
                    playsInline
                    className="w-full h-full object-contain bg-black"
                  />
                  {hlsError && (
                    <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center">
                      <Radio className="w-8 h-8 text-[#BDC845] mb-3" />
                      <p className="text-sm font-medium text-white max-w-md mb-1">
                        Waiting for RTMP broadcast signal
                      </p>
                      <p className="text-xs text-slate-400 max-w-md leading-relaxed">
                        {hlsError}
                      </p>
                    </div>
                  )}
                </>
              ) : streamInfo.kind === 'iframe' ? (
                <iframe
                  src={streamInfo.src}
                  title={event.title}
                  allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              ) : (
                <div className="p-8 text-center max-w-md">
                  <Radio className="w-10 h-10 text-slate-500 mx-auto mb-4" />
                  <h3 className="font-display text-lg font-semibold text-white mb-2">
                    {event.status === 'live'
                      ? 'Broadcast URL not attached yet'
                      : event.status === 'ended'
                      ? 'This live session has ended'
                      : 'Standing by for broadcast start'}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {event.streamMode === 'rtmp'
                      ? 'The host is configured for external RTMP streaming (OBS / StreamYard / vMix). Once the HLS (.m3u8) or live embed link is active, video will play here automatically.'
                      : 'The host has not attached a live video stream link yet. Check back at the scheduled time.'}
                  </p>
                </div>
              )}
            </div>

            {/* Event details bar under video */}
            <div className="p-4 sm:p-5 bg-[#11131D] border-t border-[#222536]">
              <p className="text-xs text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1 mb-1">
                <span>Hosted by {event.host}</span>
                {event.orgName && (
                  <>
                    <span>·</span>
                    <span className="text-[#BDC845]">{event.orgName}</span>
                  </>
                )}
                <span>·</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Calendar className="w-3 h-3" />
                  {event.dateLabel}
                </span>
                <span>·</span>
                <span>{event.streamMode === 'rtmp' ? 'RTMP / HLS Stage' : 'External Live Stream'}</span>
              </p>
              <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                {event.summary}
              </p>
            </div>
          </div>

          {/* Live Chat sidebar */}
          <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#222536] bg-[#11131D] flex flex-col min-h-[260px] max-h-[38vh] lg:max-h-none">
            <div className="px-4 py-3 border-b border-[#222536] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <MessageSquare className="w-4 h-4 text-[#BDC845]" />
                <span>Live chat</span>
              </div>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {messages.length} messages
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">
                  No messages yet. Say hello or drop a question for the host!
                </p>
              ) : (
                messages.map((m) => (
                  <div key={m.id} className="space-y-0.5">
                    <p className="text-[11px] text-slate-400">
                      <span className="font-semibold text-slate-200">{m.authorName}</span>
                      {m.authorRole ? ` · ${m.authorRole}` : ''}
                    </p>
                    <p className="text-xs text-slate-300 leading-relaxed break-words">
                      {m.body}
                    </p>
                  </div>
                ))
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="p-3 border-t border-[#222536] shrink-0">
              {isSignedIn ? (
                <form onSubmit={handleSend} className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={500}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Ask a question live..."
                    className="flex-1 px-3 py-2 rounded-lg bg-[#0D0E14] border border-[#2A2E42] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5045C8]"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    aria-label="Send message"
                    className="p-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-50 text-white"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <button
                  onClick={onSignIn}
                  className="w-full py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] text-white text-xs font-semibold"
                >
                  Sign in to chat live
                </button>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
