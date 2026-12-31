import React, { useMemo, useState } from 'react';
import { Calendar, Download, Play, Radio, Users } from 'lucide-react';
import { LiveEvent } from '../types/campus';
import { MediaThumb } from './MediaThumb';

interface EventsViewProps {
  events: LiveEvent[];
  loading: boolean;
  rsvps: Record<string, boolean>;
  onToggleRsvp: (event: LiveEvent) => void;
  onOpenStage: (event: LiveEvent) => void;
  showToast: (msg: string) => void;
}

function downloadIcs(event: LiveEvent) {
  const startDt = new Date(event.isoStart);
  const validStart = Number.isNaN(startDt.getTime()) ? new Date() : startDt;
  const start = validStart.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const endDate = new Date(validStart.getTime() + event.durationMinutes * 60000);
  const end = endDate.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Forge//Live Events//EN',
    'BEGIN:VEVENT',
    `UID:${event.id}@forge-campus`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${event.title}`,
    `DESCRIPTION:${event.summary.replace(/\n/g, ' ')} Hosted by ${event.host}.`,
    'LOCATION:Forge Virtual Campus Live Stage',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${event.id}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const EventsView: React.FC<EventsViewProps> = ({
  events,
  loading,
  rsvps,
  onToggleRsvp,
  onOpenStage,
  showToast,
}) => {
  const [filter, setFilter] = useState<'all' | 'live' | 'scheduled' | 'ended'>('all');

  const visible = useMemo(() => {
    if (filter === 'all') return events;
    return events.filter((e) => e.status === filter);
  }, [events, filter]);

  const liveCount = useMemo(() => events.filter((e) => e.status === 'live').length, [events]);

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F111A] dark:text-white">
            Live events & RTMP stage
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
            Real-time workshops and streams hosted by verified trainers, schools, and companies.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/80 dark:bg-[#141622] border border-slate-200 dark:border-[#222536] shrink-0 self-start sm:self-auto overflow-x-auto">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'live', label: liveCount > 0 ? `Live (${liveCount})` : 'Live' },
              { id: 'scheduled', label: 'Upcoming' },
              { id: 'ended', label: 'Ended' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white dark:bg-[#5045C8] text-[#0F111A] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-[#0F111A] dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 dark:border-[#222536] bg-white dark:bg-[#141622] p-12 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Syncing live campus events...
          </p>
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-[#222536] bg-white dark:bg-[#141622] p-12 text-center">
          <Radio className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <p className="font-display text-base font-semibold text-[#0F111A] dark:text-white mb-1.5">
            No live events {filter !== 'all' ? `in “${filter}”` : 'scheduled yet'}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Verified trainers, schools, and companies can schedule live workshops and broadcast via OBS/RTMP directly from their studio.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {visible.map((event) => {
            const reserved = Boolean(rsvps[event.id]);

            return (
              <article
                key={event.id}
                className="flex flex-col rounded-xl overflow-hidden bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536]"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden">
                  <MediaThumb src={event.image} alt={event.title} className="w-full h-full" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                  <div className="absolute bottom-3.5 left-5 right-5 flex items-center justify-between text-xs text-white/95">
                    <span className="inline-flex items-center gap-1.5">
                      {event.status === 'live' && (
                        <span className="w-2 h-2 rounded-full bg-[#FF5A5F] animate-pulse" />
                      )}
                      {event.status === 'live'
                        ? 'LIVE NOW'
                        : event.status === 'ended'
                        ? 'Ended'
                        : 'Upcoming'}{' '}
                      · {event.category} · {event.streamMode === 'rtmp' ? 'RTMP/HLS' : 'External'}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Users className="w-3.5 h-3.5" />
                      {event.attendeesCount}
                    </span>
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col">
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-2 tabular-nums">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {event.dateLabel} · {event.durationMinutes} min
                    </span>
                  </p>

                  <h2 className="font-display text-lg font-semibold text-[#0F111A] dark:text-white leading-snug mb-2">
                    {event.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4 flex-1">
                    {event.summary}
                  </p>

                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                    Hosted by{' '}
                    <span className="text-[#0F111A] dark:text-slate-200 font-medium">
                      {event.host}
                    </span>
                    {event.orgName ? ` · ${event.orgName}` : event.hostRole ? ` · ${event.hostRole}` : ''}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100 dark:border-[#222536]">
                    {event.status === 'live' ? (
                      <button
                        onClick={() => onOpenStage(event)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#E53E3E] hover:bg-[#C53030] text-white whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Join live stage</span>
                      </button>
                    ) : event.status === 'scheduled' ? (
                      <>
                        <button
                          onClick={() => onToggleRsvp(event)}
                          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                            reserved
                              ? 'bg-[#BDC845] text-[#0D0E14] hover:bg-[#b0ba3f]'
                              : 'bg-[#5045C8] hover:bg-[#4338B8] text-white'
                          }`}
                        >
                          {reserved ? 'Seat reserved' : 'Reserve seat'}
                        </button>
                        <button
                          onClick={() => onOpenStage(event)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-[#2A2E42] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#191C2B] whitespace-nowrap"
                        >
                          <Radio className="w-3.5 h-3.5" />
                          <span>Stage & chat</span>
                        </button>
                        <button
                          onClick={() => {
                            downloadIcs(event);
                            showToast('Calendar invite (.ics) downloaded');
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-[#2A2E42] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#191C2B] whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Add to calendar</span>
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => onOpenStage(event)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-[#2A2E42] text-[#0F111A] dark:text-white hover:bg-slate-100 dark:hover:bg-[#191C2B] whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>View stage & chat</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
