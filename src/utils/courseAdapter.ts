import { IMAGES } from '../data/curriculum';
import { getDefaultCertificateTemplate } from '../data/quizzes';
import {
  CertificateTemplate,
  CourseQuiz,
  CourseVideo,
  Lesson,
  Program,
  TrackName,
  TrainerCourse,
} from '../types/campus';

const TRACK_IMAGES: Record<string, string> = {
  'AI Strategy': IMAGES.aiInnovation,
  'Copilot Productivity': IMAGES.copilot,
  'AI Agents': IMAGES.aiAgents,
  'Responsible AI': IMAGES.responsibleAi,
  'Creative GenAI': IMAGES.creativeGenAi,
};

const FALLBACK_COVERS = [
  IMAGES.aiInnovation,
  IMAGES.copilot,
  IMAGES.aiAgents,
  IMAGES.responsibleAi,
  IMAGES.creativeGenAi,
];

export function getTrackImage(track: TrackName): string {
  const exact = TRACK_IMAGES[track];
  if (exact) return exact;
  let hash = 0;
  for (let i = 0; i < track.length; i++) {
    hash = (hash * 31 + track.charCodeAt(i)) % FALLBACK_COVERS.length;
  }
  return FALLBACK_COVERS[Math.abs(hash) % FALLBACK_COVERS.length];
}

export function toYouTubeEmbed(url?: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('youtu.be')) {
      const id = parsed.pathname.slice(1).split('/')[0];
      return id ? `https://www.youtube.com/embed/${id}?rel=0` : null;
    }
    if (host.includes('youtube.com')) {
      if (parsed.pathname.startsWith('/embed/')) {
        const id = parsed.pathname.split('/embed/')[1]?.split('/')[0];
        return id ? `https://www.youtube.com/embed/${id}?rel=0` : null;
      }
      if (parsed.pathname.startsWith('/shorts/')) {
        const id = parsed.pathname.split('/shorts/')[1]?.split('/')[0];
        return id ? `https://www.youtube.com/embed/${id}?rel=0` : null;
      }
      const id = parsed.searchParams.get('v');
      return id ? `https://www.youtube.com/embed/${id}?rel=0` : null;
    }
    return null;
  } catch {
    return null;
  }
}

export function mapTrainerCourseToProgram(
  course: TrainerCourse,
  videos: CourseVideo[] = [],
  quiz?: CourseQuiz | null,
  certificateTemplate?: CertificateTemplate | null
): Program {
  const orderedVideos = [...videos].sort(
    (a, b) => a.sessionDate.localeCompare(b.sessionDate) || a.createdAtMs - b.createdAtMs
  );

  const shortTitle =
    course.title.length > 26 ? `${course.title.slice(0, 24).trim()}…` : course.title;

  const issuerName = course.orgName || course.trainerName;
  const issuerType = course.orgType || 'trainer';

  const lessons: Lesson[] =
    orderedVideos.length > 0
      ? orderedVideos.map((vid, idx) => {
          const isText = vid.contentType === 'text';
          const textBody = (vid.textContent || '').trim();
          const words = textBody ? textBody.split(/\s+/).length : 0;
          const readMin = Math.max(2, Math.ceil(words / 180));
          const paragraphs = textBody
            ? textBody
                .split(/\n+/)
                .map((l) => l.trim())
                .filter(Boolean)
            : [];

          return {
            id: vid.id,
            title: vid.title,
            durationSec: isText ? readMin * 60 : 600,
            durationLabel: isText
              ? `${readMin} min read`
              : vid.sessionDate || `Session ${idx + 1}`,
            type: isText ? 'reading' : 'video',
            instructor: course.trainerName,
            instructorRole: course.orgName
              ? `${course.orgName} · Verified Faculty`
              : 'Verified Forge Trainer',
            summary:
              vid.notes?.trim() ||
              (isText
                ? `Written reading lesson for ${course.title} (${vid.sessionDate}). Read carefully, translate into English, Urdu, Turkish, Pashto, or Arabic, and capture notes.`
                : `Recorded daily class session for ${course.title} (${vid.sessionDate}). Watch the video, translate word-for-word in Urdu, English, Turkish, Pashto, or Arabic, and capture notes.`),
            keyTakeaways: isText
              ? [
                  `Written lesson ${idx + 1} (${vid.sessionDate}) — approx. ${readMin} min read.`,
                  'Use the Translate & Summary tab to study this text in English, Urdu, Turkish, Pashto, or Arabic.',
                  'Complete all lessons and pass the final quiz to unlock your verified badge & certificate.',
                ]
              : [
                  `Complete session ${idx + 1} (${vid.sessionDate}) and log your key implementation notes.`,
                  'Use the Translate & Summary tab to study in English, Urdu, Turkish, Pashto, or Arabic.',
                  'Complete all sessions and pass the final quiz to unlock your verified badge & certificate.',
                ],
            exercisePrompt: `Summarize the single most practical takeaway from "${vid.title}" and describe how you will apply it in your workflow this week.`,
            exerciseExample:
              'Apply the workflow template demonstrated in class to one recurring task and document time saved.',
            transcript: isText
              ? (paragraphs.length > 0
                  ? paragraphs
                  : [vid.notes?.trim() || `Reading lesson: ${vid.title}`]
                )
                  .slice(0, 120)
                  .map((text, i) => ({
                    timeSec: i * 25,
                    label: `§${String(i + 1).padStart(2, '0')}`,
                    text,
                  }))
              : vid.transcript?.trim()
              ? vid.transcript
                  .split(/\n+/)
                  .map((l) => l.trim())
                  .filter(Boolean)
                  .slice(0, 30)
                  .map((text, i) => ({
                    timeSec: i * 25,
                    label: `${String(Math.floor((i * 25) / 60)).padStart(2, '0')}:${String((i * 25) % 60).padStart(2, '0')}`,
                    text,
                  }))
              : [
                  {
                    timeSec: 0,
                    label: '00:00',
                    text:
                      vid.notes?.trim() ||
                      `Welcome to ${vid.title}. Press play on the recorded class session above to follow along with ${course.trainerName}.`,
                  },
                ],
            resources: isText
              ? [
                  {
                    title: 'Lesson Reference',
                    kind: 'Framework',
                    content: `Lesson: ${vid.title}\nType: Text / Reading\nDate: ${vid.sessionDate}\nInstructor: ${course.trainerName}\nWords: ${words}`,
                  },
                ]
              : [
                  {
                    title: 'Daily Session Link',
                    kind: 'Case Brief',
                    content: `Session: ${vid.title}\nDate: ${vid.sessionDate}\nInstructor: ${course.trainerName}\nLink: ${vid.videoUrl || ''}`,
                  },
                ],
            xp: isText ? 45 : 60,
            videoUrl: isText ? undefined : vid.videoUrl || undefined,
            videoTranscript: isText ? textBody : vid.transcript || '',
            textContent: isText ? textBody : undefined,
          };
        })
      : [
          {
            id: `${course.id}_intro`,
            title: 'Course Overview & Cohort Schedule',
            durationSec: 300,
            durationLabel: '5:00',
            type: 'reading',
            instructor: course.trainerName,
            instructorRole: course.orgName
              ? `${course.orgName} · Verified Faculty`
              : 'Verified Forge Trainer',
            summary:
              course.description ||
              `Welcome to ${course.title}. Your trainer will publish recorded daily sessions here once approved.`,
            keyTakeaways: [
              `Cohort schedule: ${course.scheduleLabel || 'Live weekly cohort'}.`,
              'Enrollment requires trainer approval before accessing recorded daily sessions.',
              'Pass the final quiz after completing sessions to earn your verified certificate & badge.',
            ],
            exercisePrompt:
              'Write down your primary goal for joining this cohort and one skill you want to ship by completion.',
            exerciseExample:
              'Build and test one end-to-end automated workflow before the final cohort review.',
            transcript: [
              {
                timeSec: 0,
                label: '00:00',
                text: `Welcome to ${course.title}, led by ${course.trainerName}. Recorded daily classes will appear in the syllabus as soon as they are published.`,
              },
            ],
            resources: [
              {
                title: 'Cohort Briefing',
                kind: 'Framework',
                content: `Program: ${course.title}\nTrack: ${course.track}\nLevel: ${course.level}\nSchedule: ${course.scheduleLabel || 'TBD'}\nInstructor: ${course.trainerName}`,
              },
            ],
            xp: 25,
          },
        ];

  const countLabel =
    orderedVideos.length > 0
      ? `${orderedVideos.length} session${orderedVideos.length === 1 ? '' : 's'} · ${course.scheduleLabel || 'Cohort'}`
      : `Cohort · ${course.scheduleLabel || 'Upcoming'}`;

  const cover = getTrackImage(course.track);
  const partnerLabel = course.orgName
    ? `${course.orgName} · ${course.orgType === 'school' ? 'School' : 'Company'}`
    : 'Verified Trainer Cohort';

  return {
    id: course.id,
    title: course.title,
    shortTitle,
    track: course.track,
    partnerLabel,
    level: course.level,
    durationLabel: countLabel,
    instructor: course.trainerName,
    instructorRole: course.orgName
      ? `${course.orgName} Faculty`
      : 'Verified Forge Trainer',
    image: cover,
    heroImage: cover,
    description: course.description,
    outcome: `Complete all sessions with ${course.trainerName}, pass the final quiz, and earn a verified ${issuerName} badge & certificate.`,
    modules: [
      {
        id: `${course.id}_sessions`,
        index: '01',
        title: orderedVideos.length > 0 ? 'Daily Recorded Sessions' : 'Cohort Onboarding',
        description: course.scheduleLabel
          ? `Cohort schedule: ${course.scheduleLabel}`
          : 'Sessions published by your trainer or organization.',
        lessons,
      },
    ],
    isTrainerCourse: true,
    trainerCourse: course,
    scheduleLabel: course.scheduleLabel,
    orgName: course.orgName,
    orgType: course.orgType,
    quiz: quiz || undefined,
    certificateTemplate:
      certificateTemplate ||
      getDefaultCertificateTemplate(
        course.id,
        course.title,
        course.trainerName,
        issuerName,
        issuerType
      ),
  };
}
