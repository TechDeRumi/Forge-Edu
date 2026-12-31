import { useCallback, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  BroadcastConfig,
  LiveChatMessage,
  LiveEvent,
  LiveEventStatus,
  ToolkitItem,
} from '../types/campus';
import { IMAGES } from '../data/curriculum';

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export interface StreamServerConfig {
  provider: 'manual' | 'livepeer' | 'mux' | 'cloudflare';
  providerConfigured: boolean;
  rtmpIngestBase: string;
  supportsHls: boolean;
}

export interface CreateLiveEventInput {
  title: string;
  host: string;
  hostRole: string;
  orgId?: string;
  orgName?: string;
  orgType?: 'school' | 'company';
  dateLabel: string;
  isoStart: string;
  durationMinutes: number;
  category: LiveEvent['category'];
  streamMode: 'rtmp' | 'external';
  playbackUrl?: string;
  summary: string;
  programId?: string;
  image?: string;
  rtmpIngestUrl?: string;
  streamKey?: string;
  provider?: BroadcastConfig['provider'];
}

export interface CreateToolkitInput {
  title: string;
  category: ToolkitItem['category'];
  roleFit: string;
  estimatedSaved: string;
  summary: string;
  content: string;
}

const EVENT_COVERS: Record<LiveEvent['category'], string> = {
  Masterclass: IMAGES.aiInnovation,
  Workshop: IMAGES.copilot,
  'Live Q&A': IMAGES.aiAgents,
  'Executive Briefing': IMAGES.responsibleAi,
};

export function useLiveEvents(
  authReady: boolean,
  user: User | null,
  showToast: (msg: string) => void
) {
  const [liveEvents, setLiveEvents] = useState<LiveEvent[]>([]);
  const [eventsLoaded, setEventsLoaded] = useState(false);
  const [toolkitItems, setToolkitItems] = useState<ToolkitItem[]>([]);
  const [toolkitLoaded, setToolkitLoaded] = useState(false);
  const [eventRsvps, setEventRsvps] = useState<Record<string, boolean>>({});
  const [streamConfig, setStreamConfig] = useState<StreamServerConfig>({
    provider: 'manual',
    providerConfigured: false,
    rtmpIngestBase: '',
    supportsHls: true,
  });

  // Fetch server RTMP streaming capability config once
  useEffect(() => {
    let cancelled = false;
    fetch('/api/stream/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: StreamServerConfig | null) => {
        if (!cancelled && data) setStreamConfig(data);
      })
      .catch(() => {
        // Keep manual defaults if endpoint is unreachable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Real-time public Live Events listener
  useEffect(() => {
    if (!authReady) return;
    const unsub = onSnapshot(
      collection(db, 'liveEvents'),
      (snap) => {
        const list: LiveEvent[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          list.push({
            id: docSnap.id,
            title: String(d.title || ''),
            host: String(d.host || ''),
            hostRole: String(d.hostRole || ''),
            hostUid: d.hostUid ? String(d.hostUid) : undefined,
            orgId: d.orgId ? String(d.orgId) : undefined,
            orgName: d.orgName ? String(d.orgName) : undefined,
            orgType: d.orgType === 'school' || d.orgType === 'company' ? d.orgType : undefined,
            dateLabel: String(d.dateLabel || ''),
            isoStart: String(d.isoStart || ''),
            durationMinutes: Number(d.durationMinutes || 60),
            category: (d.category || 'Masterclass') as LiveEvent['category'],
            status: (d.status || 'scheduled') as LiveEventStatus,
            streamMode: d.streamMode === 'external' ? 'external' : 'rtmp',
            playbackUrl: d.playbackUrl ? String(d.playbackUrl) : undefined,
            attendeesCount: Number(d.attendeesCount || 0),
            image: String(d.image || EVENT_COVERS[(d.category || 'Masterclass') as LiveEvent['category']] || IMAGES.hero),
            summary: String(d.summary || ''),
            programId: d.programId ? String(d.programId) : undefined,
            createdAtMs: toMs(d.createdAt),
          });
        });
        const orderRank: Record<LiveEventStatus, number> = {
          live: 0,
          scheduled: 1,
          ended: 2,
        };
        list.sort((a, b) => {
          const rDiff = orderRank[a.status] - orderRank[b.status];
          if (rDiff !== 0) return rDiff;
          return (b.createdAtMs || 0) - (a.createdAtMs || 0);
        });
        setLiveEvents(list);
        setEventsLoaded(true);
      },
      (err) => {
        console.warn('Live events listener notice:', err.message);
        setEventsLoaded(true);
      }
    );
    return unsub;
  }, [authReady]);

  // Real-time public Toolkit library listener
  useEffect(() => {
    if (!authReady) return;
    const unsub = onSnapshot(
      collection(db, 'toolkitItems'),
      (snap) => {
        const list: ToolkitItem[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          list.push({
            id: docSnap.id,
            authorUid: d.authorUid ? String(d.authorUid) : undefined,
            authorName: d.authorName ? String(d.authorName) : undefined,
            title: String(d.title || ''),
            category: (d.category || 'Prompt Framework') as ToolkitItem['category'],
            roleFit: String(d.roleFit || ''),
            estimatedSaved: String(d.estimatedSaved || ''),
            summary: String(d.summary || ''),
            content: String(d.content || ''),
            createdAtMs: toMs(d.createdAt),
          });
        });
        list.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        setToolkitItems(list);
        setToolkitLoaded(true);
      },
      (err) => {
        console.warn('Toolkit listener notice:', err.message);
        setToolkitLoaded(true);
      }
    );
    return unsub;
  }, [authReady]);

  // Check current user's RSVP status for each visible live event
  useEffect(() => {
    if (!user || !user.emailVerified || liveEvents.length === 0) {
      setEventRsvps({});
      return;
    }
    let cancelled = false;
    (async () => {
      const next: Record<string, boolean> = {};
      await Promise.all(
        liveEvents.map(async (evt) => {
          try {
            const snap = await getDoc(doc(db, 'liveEvents', evt.id, 'rsvps', user.uid));
            if (snap.exists()) next[evt.id] = true;
          } catch {
            // Skip silently
          }
        })
      );
      if (!cancelled) setEventRsvps(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.uid, user?.emailVerified, liveEvents.length]);

  const toggleLiveEventRsvp = useCallback(
    async (event: LiveEvent) => {
      if (!user || !user.emailVerified) {
        showToast('Sign in to reserve your seat');
        return;
      }
      const already = Boolean(eventRsvps[event.id]);
      const eventRef = doc(db, 'liveEvents', event.id);
      const rsvpRef = doc(db, 'liveEvents', event.id, 'rsvps', user.uid);
      try {
        const batch = writeBatch(db);
        if (already) {
          batch.delete(rsvpRef);
          batch.update(eventRef, {
            attendeesCount: Math.max(0, event.attendeesCount - 1),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
          setEventRsvps((prev) => {
            const copy = { ...prev };
            delete copy[event.id];
            return copy;
          });
          showToast('Seat reservation removed');
        } else {
          batch.set(rsvpRef, {
            userId: user.uid,
            createdAt: serverTimestamp(),
          });
          batch.update(eventRef, {
            attendeesCount: event.attendeesCount + 1,
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
          setEventRsvps((prev) => ({ ...prev, [event.id]: true }));
          showToast('Seat reserved in real time');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to update reservation';
        showToast(msg);
      }
    },
    [user, eventRsvps, showToast]
  );

  const provisionRtmpStream = useCallback(
    async (title: string): Promise<{
      provider: BroadcastConfig['provider'];
      providerConfigured: boolean;
      rtmpIngestUrl: string;
      streamKey: string;
      playbackUrl: string;
      note: string;
    } | null> => {
      try {
        const resp = await fetch('/api/stream/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          showToast(data?.error || 'Could not provision RTMP stream');
          return null;
        }
        return data;
      } catch {
        showToast('Streaming API unavailable right now');
        return null;
      }
    },
    [showToast]
  );

  const createLiveEvent = useCallback(
    async (input: CreateLiveEventInput): Promise<string | null> => {
      if (!user || !user.emailVerified) {
        showToast('Sign in to host a live event');
        return null;
      }
      const eventId = makeId('evt');
      try {
        const payload: Record<string, unknown> = {
          title: input.title.trim(),
          host: input.host.trim(),
          hostRole: input.hostRole.trim().slice(0, 100),
          hostUid: user.uid,
          dateLabel: input.dateLabel.trim(),
          isoStart: input.isoStart,
          durationMinutes: Math.max(5, Math.min(720, Math.round(input.durationMinutes || 60))),
          category: input.category,
          status: 'scheduled',
          streamMode: input.streamMode,
          playbackUrl: (input.playbackUrl || '').trim(),
          attendeesCount: 0,
          image: input.image || EVENT_COVERS[input.category] || IMAGES.hero,
          summary: input.summary.trim(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (input.orgId) payload.orgId = input.orgId;
        if (input.orgName) payload.orgName = input.orgName;
        if (input.orgType) payload.orgType = input.orgType;
        if (input.programId) payload.programId = input.programId;

        await setDoc(doc(db, 'liveEvents', eventId), payload);

        // Save private RTMP credentials ONLY in protected subcollection
        if (input.streamMode === 'rtmp' && (input.streamKey || input.rtmpIngestUrl)) {
          await setDoc(doc(db, 'liveEvents', eventId, 'broadcast', 'config'), {
            hostUid: user.uid,
            provider: input.provider || 'manual',
            rtmpIngestUrl: (input.rtmpIngestUrl || '').trim(),
            streamKey: (input.streamKey || '').trim(),
            playbackUrl: (input.playbackUrl || '').trim(),
            updatedAt: serverTimestamp(),
          });
        }

        showToast('Live event published in real time');
        return eventId;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to create live event';
        showToast(msg);
        return null;
      }
    },
    [user, showToast]
  );

  const updateLiveEventStatus = useCallback(
    async (eventId: string, status: LiveEventStatus): Promise<boolean> => {
      try {
        await updateDoc(doc(db, 'liveEvents', eventId), {
          status,
          updatedAt: serverTimestamp(),
        });
        showToast(
          status === 'live'
            ? 'You are now LIVE on Forge!'
            : status === 'ended'
            ? 'Stream marked as ended'
            : 'Event reset to scheduled'
        );
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to update event status');
        return false;
      }
    },
    [showToast]
  );

  const updateLiveEventPlayback = useCallback(
    async (
      eventId: string,
      playbackUrl: string,
      streamMode: 'rtmp' | 'external'
    ): Promise<boolean> => {
      try {
        await updateDoc(doc(db, 'liveEvents', eventId), {
          playbackUrl: playbackUrl.trim(),
          streamMode,
          updatedAt: serverTimestamp(),
        });
        showToast('Playback URL updated live');
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to update playback URL');
        return false;
      }
    },
    [showToast]
  );

  const loadBroadcastConfig = useCallback(
    async (eventId: string): Promise<BroadcastConfig | null> => {
      if (!user || !user.emailVerified) return null;
      try {
        const snap = await getDoc(doc(db, 'liveEvents', eventId, 'broadcast', 'config'));
        if (!snap.exists()) return null;
        const d = snap.data();
        return {
          hostUid: String(d.hostUid || ''),
          provider: (d.provider || 'manual') as BroadcastConfig['provider'],
          rtmpIngestUrl: String(d.rtmpIngestUrl || ''),
          streamKey: String(d.streamKey || ''),
          playbackUrl: d.playbackUrl ? String(d.playbackUrl) : '',
          updatedAtMs: toMs(d.updatedAt),
        };
      } catch {
        return null;
      }
    },
    [user]
  );

  const saveBroadcastConfig = useCallback(
    async (
      eventId: string,
      hostUid: string,
      config: {
        provider: BroadcastConfig['provider'];
        rtmpIngestUrl: string;
        streamKey: string;
        playbackUrl?: string;
      }
    ): Promise<boolean> => {
      try {
        await setDoc(doc(db, 'liveEvents', eventId, 'broadcast', 'config'), {
          hostUid,
          provider: config.provider,
          rtmpIngestUrl: config.rtmpIngestUrl.trim(),
          streamKey: config.streamKey.trim(),
          playbackUrl: (config.playbackUrl || '').trim(),
          updatedAt: serverTimestamp(),
        });
        if (config.playbackUrl !== undefined) {
          await updateDoc(doc(db, 'liveEvents', eventId), {
            playbackUrl: config.playbackUrl.trim(),
            streamMode: 'rtmp',
            updatedAt: serverTimestamp(),
          });
        }
        showToast('RTMP broadcast settings saved securely');
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to save RTMP settings');
        return false;
      }
    },
    [showToast]
  );

  const deleteLiveEvent = useCallback(
    async (eventId: string): Promise<boolean> => {
      try {
        try {
          await deleteDoc(doc(db, 'liveEvents', eventId, 'broadcast', 'config'));
        } catch {
          // Ignore if config doc never existed
        }
        await deleteDoc(doc(db, 'liveEvents', eventId));
        showToast('Live event deleted');
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to delete event');
        return false;
      }
    },
    [showToast]
  );

  const subscribeLiveChat = useCallback(
    (eventId: string, onMessages: (messages: LiveChatMessage[]) => void) => {
      const q = query(
        collection(db, 'liveEvents', eventId, 'chat'),
        orderBy('createdAt', 'asc')
      );
      return onSnapshot(
        q,
        (snap) => {
          const msgs: LiveChatMessage[] = [];
          snap.forEach((docSnap) => {
            const d = docSnap.data();
            msgs.push({
              id: docSnap.id,
              authorId: String(d.authorId || ''),
              authorName: String(d.authorName || 'Learner'),
              authorRole: d.authorRole ? String(d.authorRole) : undefined,
              body: String(d.body || ''),
              createdAtMs: toMs(d.createdAt),
            });
          });
          onMessages(msgs);
        },
        (err) => console.warn('Live chat listener notice:', err.message)
      );
    },
    []
  );

  const sendLiveChatMessage = useCallback(
    async (
      eventId: string,
      body: string,
      authorName: string,
      authorRole?: string
    ): Promise<boolean> => {
      if (!user || !user.emailVerified) {
        showToast('Sign in to join the live chat');
        return false;
      }
      const clean = body.trim().slice(0, 500);
      if (!clean) return false;
      try {
        const msgId = makeId('msg');
        await setDoc(doc(db, 'liveEvents', eventId, 'chat', msgId), {
          authorId: user.uid,
          authorName: authorName.trim().slice(0, 80) || 'Campus Member',
          authorRole: (authorRole || '').trim().slice(0, 80),
          body: clean,
          createdAt: serverTimestamp(),
        });
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to send message');
        return false;
      }
    },
    [user, showToast]
  );

  const createToolkitItem = useCallback(
    async (input: CreateToolkitInput, authorName: string): Promise<boolean> => {
      if (!user || !user.emailVerified) {
        showToast('Sign in to publish templates');
        return false;
      }
      try {
        const id = makeId('tk');
        await setDoc(doc(db, 'toolkitItems', id), {
          authorUid: user.uid,
          authorName: authorName.trim().slice(0, 100) || 'Forge Faculty',
          title: input.title.trim(),
          category: input.category,
          roleFit: input.roleFit.trim(),
          estimatedSaved: input.estimatedSaved.trim(),
          summary: input.summary.trim(),
          content: input.content.trim(),
          createdAt: serverTimestamp(),
        });
        showToast('Toolkit template published live');
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to publish template');
        return false;
      }
    },
    [user, showToast]
  );

  const deleteToolkitItem = useCallback(
    async (itemId: string): Promise<boolean> => {
      try {
        await deleteDoc(doc(db, 'toolkitItems', itemId));
        showToast('Template removed');
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to remove template');
        return false;
      }
    },
    [showToast]
  );

  const myHostedEvents = useMemo(() => {
    if (!user) return [];
    return liveEvents.filter((e) => e.hostUid === user.uid);
  }, [liveEvents, user?.uid]);

  return {
    liveEvents,
    myHostedEvents,
    eventsLoaded,
    toolkitItems,
    toolkitLoaded,
    eventRsvps,
    streamConfig,
    toggleLiveEventRsvp,
    provisionRtmpStream,
    createLiveEvent,
    updateLiveEventStatus,
    updateLiveEventPlayback,
    loadBroadcastConfig,
    saveBroadcastConfig,
    deleteLiveEvent,
    subscribeLiveChat,
    sendLiveChatMessage,
    createToolkitItem,
    deleteToolkitItem,
  };
}
