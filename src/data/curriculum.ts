import { Program, TrackName } from '../types/campus';

export const CAMPUS_TRACKS: TrackName[] = [
  'AI Strategy',
  'Copilot Productivity',
  'AI Agents',
  'Responsible AI',
  'Creative GenAI',
];

export const IMAGES = {
  hero: '/src/assets/images/hero_ai_business_campus_1798368622234.jpg',
  aiInnovation: '/src/assets/images/course_ai_innovation_1798368621934.jpg',
  copilot: '/src/assets/images/course_copilot_productivity_1798368622713.jpg',
  aiAgents: '/src/assets/images/course_ai_agents_1798368623013.jpg',
  responsibleAi: '/src/assets/images/course_responsible_ai_1798368623260.jpg',
  creativeGenAi: '/src/assets/images/course_creative_genai_1798368627575.jpg',
  aiTrainer: '/src/assets/images/ai_trainer_studio_1798736888316.jpg',
};

/**
 * Single machine-side showcase program (includes the AI Video Trainer lesson).
 * All other courses, live events, community posts, toolkit templates, and analytics
 * are synced live from Firebase Firestore.
 */
export const PROGRAMS: Program[] = [
  {
    id: 'ai-innovation',
    title: 'AI & Innovation Master Program',
    shortTitle: 'AI & Innovation',
    track: 'AI Strategy',
    partnerLabel: 'Joint Tech Credential Track',
    level: 'Leadership',
    durationLabel: '6 AI lessons · 26m',
    instructor: 'Elena Morales',
    instructorRole: 'Co-Founder & AI Strategy Director',
    image: IMAGES.aiInnovation,
    heroImage: IMAGES.hero,
    description:
      'Build practical AI judgment around generative AI, clear prompting, workflow redesign, and team adoption through short 4–5 minute AI trainer videos.',
    outcome: 'Ship an actionable 90-day AI transformation roadmap for your team.',
    modules: [
      {
        id: 'm1',
        index: '01',
        title: 'Welcome to the Era of Applied AI',
        description: 'Short, simple lessons on realistic AI habits, prompting, and verification.',
        lessons: [
          {
            id: 'ai-1-1',
            title: 'Strategic Fundamentals of Generative AI',
            durationSec: 270,
            durationLabel: '4:30',
            type: 'video',
            instructor: 'Elena Morales',
            instructorRole: 'Co-Founder & AI Strategy Director',
            summary:
              'Understand where AI helps most, why clear context beats clever prompts, and how to pick one simple first workflow.',
            keyTakeaways: [
              'Start with tasks that are slow to draft but fast to check.',
              'Give AI clear context, audience, and constraints like a junior analyst.',
              'Run one small weekly pilot before scaling across a team.',
            ],
            exercisePrompt:
              'List two recurring weekly workflows on your team that take over 90 minutes. Classify each by verification difficulty (Low / Medium / High) and define the single highest-value draft step AI could prepare.',
            exerciseExample:
              'Weekly client status brief (120 min, Low verification risk): AI summarizes CRM notes and highlights stalled milestones before my 15-minute review.',
            xp: 60,
            isAiTrainerLesson: true,
            transcript: [
              { timeSec: 0, label: '00:00', text: 'Most teams stall with AI because they pick flashy demos instead of one simple weekly task.' },
              { timeSec: 70, label: '01:10', text: 'Start with work that takes a long time to write, but only a couple minutes to review.' },
              { timeSec: 145, label: '02:25', text: 'Clear context beats clever prompts. Always tell the AI who the reader is and what facts to use.' },
              { timeSec: 215, label: '03:35', text: 'Pick one low-risk draft step to test this week and check the output before sharing it.' },
            ],
            resources: [
              {
                title: 'AI Opportunity Triage Matrix',
                kind: 'Framework',
                content: 'Score each candidate workflow 1–5 on: Time Saved Weekly, Error Tolerance, Data Readiness, and Review Speed. Prioritize totals of 15+.',
              },
              {
                title: 'Executive Brief Prompt',
                kind: 'Prompt Template',
                content: 'Role: Operations Strategy Advisor. Context: [Paste weekly notes]. Task: Produce a 5-bullet executive brief with risks, decisions needed, and owners. Constraints: Max 180 words, no filler.',
              },
            ],
          },
          {
            id: 'ai-1-2',
            title: 'Structured Prompt Architecture for Business',
            durationSec: 285,
            durationLabel: '4:45',
            type: 'video',
            instructor: 'Elena Morales',
            instructorRole: 'Co-Founder & AI Strategy Director',
            summary:
              'Use a simple five-part prompt structure—Role, Goal, Context, Rules, and Format—to get reliable answers on the first try.',
            keyTakeaways: [
              'Always include Role, Goal, Context, Rules, and Output Format.',
              'Paste one short example whenever tone or layout matters.',
              'Save working prompts in a shared team list so everyone improves faster.',
            ],
            exercisePrompt:
              'Rewrite one prompt you regularly use using the 5-part blueprint (Role, Objective, Context, Constraints, Schema) and note the biggest quality jump you observed.',
            exerciseExample:
              'Added exact JSON-free table columns and restricted tone to concise board memo prose; cut editing time from 20 min to 3 min.',
            xp: 60,
            isAiTrainerLesson: true,
            transcript: [
              { timeSec: 0, label: '00:00', text: 'Think of a prompt as a short brief for a fast new teammate.' },
              { timeSec: 75, label: '01:15', text: 'Include five simple parts: role, goal, context, rules, and the exact output format you want.' },
              { timeSec: 150, label: '02:30', text: 'When answers feel generic, add one real example from your own past work.' },
              { timeSec: 225, label: '03:45', text: 'Save your best prompts in one shared document so the whole team benefits.' },
            ],
            resources: [
              {
                title: '5-Part Blueprint Card',
                kind: 'Checklist',
                content: '1. Role & Perspective\n2. Specific Goal\n3. Verified Source Context\n4. Hard Constraints & Exclusions\n5. Exact Output Layout',
              },
            ],
          },
          {
            id: 'ai-1-3',
            title: 'Avoiding Over-Reliance & Hallucination Traps',
            durationSec: 240,
            durationLabel: '4:00',
            type: 'video',
            instructor: 'Elena Morales',
            instructorRole: 'Co-Founder & AI Strategy Director',
            summary:
              'A fast two-minute check to verify numbers, names, and claims before sending any AI-assisted work to clients or managers.',
            keyTakeaways: [
              'Confident writing does not guarantee accurate facts.',
              'Double-check numbers, dates, and quotes against original sources.',
              'Keep one human owner responsible for every final output.',
            ],
            exercisePrompt:
              'Draft a 3-point verification checklist your department can run in under two minutes before sending AI-assisted reports to stakeholders.',
            exerciseExample:
              '1. Cross-check every numeric KPI against source sheet. 2. Confirm named entities and dates. 3. Remove unverified external benchmark claims.',
            xp: 75,
            isAiTrainerLesson: true,
            transcript: [
              { timeSec: 0, label: '00:00', text: 'AI writes smoothly even when it guesses, so always build a quick review step.' },
              { timeSec: 85, label: '01:25', text: 'Check every number, date, and name against your real source document before sharing.' },
              { timeSec: 170, label: '02:50', text: 'Ask the AI to list any weak assumptions, then have a human approve the final draft.' },
            ],
            resources: [
              {
                title: 'Two-Minute QA Gate',
                kind: 'Checklist',
                content: 'Verify: Numbers vs Source · Dates & Names · Regulatory Claims · Tone Fit · Confidential Data Redacted.',
              },
            ],
          },
        ],
      },
      {
        id: 'm2',
        index: '02',
        title: 'Redesigning Business Workflows',
        description: 'Quick guides to remove team handoff delays and stress-test decisions.',
        lessons: [
          {
            id: 'ai-2-1',
            title: 'From Individual Speed to Team Process Redesign',
            durationSec: 270,
            durationLabel: '4:30',
            type: 'video',
            instructor: 'Elena Morales',
            instructorRole: 'Co-Founder & AI Strategy Director',
            summary:
              'Move past solo shortcuts by fixing slow handoffs between teams using one shared AI summary template.',
            keyTakeaways: [
              'Look for wait time between teams before automating single steps.',
              'Use one simple summary format so every handoff stays clean.',
              'Track hours saved and fewer revisions instead of prompt counts.',
            ],
            exercisePrompt:
              'Describe one handoff bottleneck between two teams (e.g., Sales to Delivery) and outline how a shared AI summary template eliminates back-and-forth.',
            exerciseExample:
              'Sales call transcript converts into standardized kickoff brief covering scope, stakeholders, risks, and SLA deadlines.',
            xp: 65,
            isAiTrainerLesson: true,
            transcript: [
              { timeSec: 0, label: '00:00', text: 'Saving ten minutes on one email is nice, but removing a two-day handoff delay changes a whole team.' },
              { timeSec: 95, label: '01:35', text: 'Capture notes in one simple template so the next team gets everything they need right away.' },
              { timeSec: 190, label: '03:10', text: 'Measure real time saved over two weeks with three teammates before rolling it out wider.' },
            ],
            resources: [
              {
                title: 'Handoff Redesign Brief',
                kind: 'Case Brief',
                content: 'Document: Current Cycle Time · Missing Inputs · Proposed Draft Step · Human Approval Owner · Target Cycle Time.',
              },
            ],
          },
          {
            id: 'ai-2-2',
            title: 'Decision Intelligence & Scenario Modeling',
            durationSec: 255,
            durationLabel: '4:15',
            type: 'video',
            instructor: 'Elena Morales',
            instructorRole: 'Co-Founder & AI Strategy Director',
            summary:
              'Use AI as a quick sparring partner to test pricing, hiring, or launch plans for blind spots before deciding.',
            keyTakeaways: [
              'Ask AI to argue against your plan to spot risks early.',
              'Compare best-case, normal, and downside outcomes simply.',
              'Write down your final decision criteria before debating options.',
            ],
            exercisePrompt:
              'Submit a real upcoming business decision and list three counter-arguments you want to test before finalizing.',
            exerciseExample:
              'Moving enterprise plans to annual billing: test churn spike risk, sales cycle elongation, and cash-flow sensitivity.',
            xp: 65,
            isAiTrainerLesson: true,
            transcript: [
              { timeSec: 0, label: '00:00', text: 'Use AI to challenge your idea, not just agree with it.' },
              { timeSec: 85, label: '01:25', text: 'Ask for the top three risks a skeptical customer, finance lead, or lawyer would raise.' },
              { timeSec: 175, label: '02:55', text: 'Compare a simple best case, base case, and downside case before committing budget.' },
            ],
            resources: [
              {
                title: 'Pre-Mortem Sparring Prompt',
                kind: 'Prompt Template',
                content: 'Assume this initiative failed 9 months after launch: [Decision Summary]. List the 5 most probable root causes, early warning metrics, and preventive mitigations.',
              },
            ],
          },
        ],
      },
      {
        id: 'm3',
        index: '03',
        title: '90-Day Roadmap & Capstone',
        description: 'Turn small pilots into a clear 90-day plan and complete your course.',
        lessons: [
          {
            id: 'ai-3-1',
            title: 'Building Your 90-Day AI Rollout Plan',
            durationSec: 270,
            durationLabel: '4:30',
            type: 'video',
            instructor: 'Elena Morales',
            instructorRole: 'Co-Founder & AI Strategy Director',
            summary:
              'A straightforward 3-step roadmap: test two small pilots (Days 1–30), document templates (Days 31–60), and roll out with simple checks (Days 61–90).',
            keyTakeaways: [
              'Days 1–30: Test two simple low-risk workflows with a small group.',
              'Days 31–60: Save the best prompts and a two-minute check list.',
              'Days 61–90: Train the rest of the team and track monthly hours saved.',
            ],
            exercisePrompt:
              'Outline your Day 30, Day 60, and Day 90 milestone in one sentence each to complete your AI & Innovation Capstone.',
            exerciseExample:
              'Day 30: Launch 2 pilot workflows with 6 managers. Day 60: Publish shared prompt kit & QA gate. Day 90: Roll out to 40 staff with monthly ROI tracking.',
            xp: 120,
            isAiTrainerLesson: true,
            transcript: [
              { timeSec: 0, label: '00:00', text: 'Real adoption grows from small wins shared by teammates, not big slide decks.' },
              { timeSec: 95, label: '01:35', text: 'In your first thirty days, run two simple pilots and collect honest feedback.' },
              { timeSec: 190, label: '03:10', text: 'By day sixty share your templates, and by day ninety track hours saved every month.' },
            ],
            resources: [
              {
                title: '90-Day Executive Rollout Canvas',
                kind: 'Framework',
                content: 'Phase 1 (Days 1–30): Pick 2 low-risk high-volume workflows.\nPhase 2 (Days 31–60): Standardize templates & QA.\nPhase 3 (Days 61–90): Embed into onboarding & KPI reviews.',
              },
            ],
          },
        ],
      },
    ],
  },
];
