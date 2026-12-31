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
    durationLabel: '6 micro-lessons · 50m',
    instructor: 'Elena Morales',
    instructorRole: 'Co-Founder & AI Strategy Director',
    image: IMAGES.aiInnovation,
    heroImage: IMAGES.hero,
    description:
      'Build practical executive judgment around generative AI, workflow redesign, prompt architecture, and organization-wide adoption without heavy theory.',
    outcome: 'Ship an actionable 90-day AI transformation roadmap for your team.',
    modules: [
      {
        id: 'm1',
        index: '01',
        title: 'Welcome to the Era of Applied AI',
        description: 'Establish realistic mental models, capability boundaries, and rapid adoption habits.',
        lessons: [
          {
            id: 'ai-1-1',
            title: 'Strategic Fundamentals of Generative AI',
            durationSec: 465,
            durationLabel: '7:45',
            type: 'video',
            instructor: 'Elena Morales',
            instructorRole: 'Co-Founder & AI Strategy Director',
            summary:
              'Understand where foundation models excel, why context beats model size in everyday operations, and how to separate high-ROI workflows from hype.',
            keyTakeaways: [
              'Evaluate every task across three axes: ambiguity, verification speed, and repetition volume.',
              'Treat generative models as junior analysts that require structured briefs and review gates.',
              'Replace vague policy bans with small, audited sandbox pilots inside one business unit.',
            ],
            exercisePrompt:
              'List two recurring weekly workflows on your team that take over 90 minutes. Classify each by verification difficulty (Low / Medium / High) and define the single highest-value draft step AI could prepare.',
            exerciseExample:
              'Weekly client status brief (120 min, Low verification risk): AI summarizes CRM notes and highlights stalled milestones before my 15-minute review.',
            xp: 60,
            isAiTrainerLesson: true,
            slides: [
              {
                timeSec: 0,
                heading: 'Why AI Pilots Stall Early',
                bullets: [
                  'Most teams choose impressive demos instead of repetitive bottlenecks.',
                  'High ROI starts inside workflows you already run every single week.',
                  'Model capability is rarely the constraint — workflow clarity is.',
                ],
                framework: 'Focus Rule: Workflow > Model Hype',
              },
              {
                timeSec: 75,
                heading: 'The 5× Verification Speed Test',
                bullets: [
                  'Start with tasks that are slow to draft but fast to verify.',
                  'Ideal ratio: reviewing an AI output takes 20% of drafting time.',
                  'Avoid blind automation on high-stakes, irreversible decisions.',
                ],
                framework: 'Draft Time vs. Review Time',
              },
              {
                timeSec: 180,
                heading: 'Context Engineering Beats Clever Prompts',
                bullets: [
                  'Supply exact audience, hard constraints, and verified source data.',
                  'Define the output layout before asking the model to write prose.',
                  'Treat the AI like a sharp junior analyst receiving a clear brief.',
                ],
                framework: 'Audience · Data · Constraints · Schema',
              },
              {
                timeSec: 310,
                heading: 'Scale Through a Quality Rubric',
                bullets: [
                  'Test every workflow against a 3-point QA check before team rollout.',
                  'Verify facts, tone consistency, and data privacy boundaries.',
                  'Share validated blueprints inside one searchable team library.',
                ],
                framework: 'Pilot -> Audit -> Standardize',
              },
              {
                timeSec: 410,
                heading: 'Your Friday Pilot Assignment',
                bullets: [
                  'List two recurring weekly workflows taking 90+ minutes.',
                  'Rate each Low / Medium / High on verification difficulty.',
                  'Select one Low-risk draft step to pilot before Friday.',
                ],
                framework: 'Action: 1 Pilot This Week',
              },
            ],
            transcript: [
              { timeSec: 0, label: '00:00', text: 'Most organizations stall not because the technology is weak, but because they pick the wrong first workflow.' },
              { timeSec: 75, label: '01:15', text: 'Start by auditing tasks where reviewing an answer takes one-fifth the time of producing it from scratch.' },
              { timeSec: 180, label: '03:00', text: 'Context engineering matters more than clever wording. Supply audience, constraints, source data, and output structure.' },
              { timeSec: 310, label: '05:10', text: 'Build a lightweight quality rubric before scaling any prompt to ten colleagues.' },
              { timeSec: 410, label: '06:50', text: 'Your assignment this lesson: map two weekly bottlenecks and mark one as your pilot for Friday.' },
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
            durationSec: 540,
            durationLabel: '9:00',
            type: 'video',
            instructor: 'Elena Morales',
            instructorRole: 'Co-Founder & AI Strategy Director',
            summary:
              'Move beyond one-line queries with repeatable five-part prompt blueprints designed for analytical consistency and clean formatting.',
            keyTakeaways: [
              'Always anchor Role, Objective, Context, Constraints, and Output Schema.',
              'Include one concrete gold-standard example whenever tone or formatting matters.',
              'Use chained reasoning steps for pricing comparisons, risk reviews, and executive memos.',
            ],
            exercisePrompt:
              'Rewrite one prompt you regularly use using the 5-part blueprint (Role, Objective, Context, Constraints, Schema) and note the biggest quality jump you observed.',
            exerciseExample:
              'Added exact JSON-free table columns and restricted tone to concise board memo prose; cut editing time from 20 min to 3 min.',
            xp: 60,
            transcript: [
              { timeSec: 0, label: '00:00', text: 'A prompt is simply a miniature specification document written for a fast collaborator.' },
              { timeSec: 120, label: '02:00', text: 'When outputs feel generic, check whether you omitted negative constraints or target reader context.' },
              { timeSec: 280, label: '04:40', text: 'One real example from your own archive outperforms three paragraphs of abstract style instructions.' },
              { timeSec: 420, label: '07:00', text: 'Save validated prompts in a shared team library so improvements compound across the company.' },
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
            durationSec: 420,
            durationLabel: '7:00',
            type: 'exercise',
            instructor: 'David Lindholm',
            instructorRole: 'Principal AI Risk Advisor',
            summary:
              'Practical verification protocols for checking figures, citations, legal clauses, and strategic assumptions before anything reaches a client.',
            keyTakeaways: [
              'Separate creative synthesis from factual lookup tasks inside every workflow.',
              'Ask models to cite exact quoted passages and flag uncertainty explicitly.',
              'Assign a named human owner to every customer-facing output.',
            ],
            exercisePrompt:
              'Draft a 3-point verification checklist your department can run in under two minutes before sending AI-assisted reports to stakeholders.',
            exerciseExample:
              '1. Cross-check every numeric KPI against source sheet. 2. Confirm named entities and dates. 3. Remove unverified external benchmark claims.',
            xp: 75,
            transcript: [
              { timeSec: 0, label: '00:00', text: 'Fluent prose creates an illusion of certainty. Build verification into the workflow, not as an afterthought.' },
              { timeSec: 140, label: '02:20', text: 'Whenever numbers or regulatory language appear, require grounded source excerpts.' },
              { timeSec: 300, label: '05:00', text: 'Red-team your own draft by asking the model to identify unsupported assumptions.' },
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
        description: 'Map cross-functional processes across marketing, sales, HR, and finance.',
        lessons: [
          {
            id: 'ai-2-1',
            title: 'From Individual Speed to Team Process Redesign',
            durationSec: 600,
            durationLabel: '10:00',
            type: 'video',
            instructor: 'Marc Serra',
            instructorRole: 'Operations Transformation Lead',
            summary:
              'Why individual productivity hacks rarely move P&L metrics until teams remove handoff bottlenecks end to end.',
            keyTakeaways: [
              'Map wait time between handoffs before automating execution steps.',
              'Standardize input templates so downstream AI steps receive clean structured notes.',
              'Measure cycle-time reduction and rework rate, not prompt counts.',
            ],
            exercisePrompt:
              'Describe one handoff bottleneck between two teams (e.g., Sales to Delivery) and outline how a shared AI summary template eliminates back-and-forth.',
            exerciseExample:
              'Sales call transcript converts into standardized kickoff brief covering scope, stakeholders, risks, and SLA deadlines.',
            xp: 65,
            transcript: [
              { timeSec: 0, label: '00:00', text: 'Saving ten minutes writing an email helps one person. Removing a two-day handoff delay transforms a quarter.' },
              { timeSec: 210, label: '03:30', text: 'Standardize the data structure captured at the very first customer touchpoint.' },
              { timeSec: 450, label: '07:30', text: 'Run a 14-day before-and-after cycle time audit with three team champions.' },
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
            durationSec: 495,
            durationLabel: '8:15',
            type: 'video',
            instructor: 'Marc Serra',
            instructorRole: 'Operations Transformation Lead',
            summary:
              'Use structured sparring prompts to stress-test pricing updates, hiring plans, and market expansion hypotheses.',
            keyTakeaways: [
              'Assign adversarial reviewer personas to surface blind spots early.',
              'Compare base, upside, and downside assumptions side by side.',
              'Document the core decision trigger before running scenario debates.',
            ],
            exercisePrompt:
              'Submit a real upcoming business decision and list three counter-arguments you want to test before finalizing.',
            exerciseExample:
              'Moving enterprise plans to annual billing: test churn spike risk, sales cycle elongation, and cash-flow sensitivity.',
            xp: 65,
            transcript: [
              { timeSec: 0, label: '00:00', text: 'Great executives use AI not to agree with their thesis, but to break it before the market does.' },
              { timeSec: 220, label: '03:40', text: 'Ask for the three strongest operational objections from a skeptical CFO, Head of Legal, and Customer.' },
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
        description: 'Translate pilots into measurable executive outcomes and earn your credential.',
        lessons: [
          {
            id: 'ai-3-1',
            title: 'Building Your 90-Day AI Rollout Plan',
            durationSec: 510,
            durationLabel: '8:30',
            type: 'reading',
            instructor: 'Elena Morales',
            instructorRole: 'Co-Founder & AI Strategy Director',
            summary:
              'A concise blueprint organizing Days 1–30 (Pilots & Literacy), Days 31–60 (Playbooks & QA), and Days 61–90 (Workflow Integration & Governance).',
            keyTakeaways: [
              'Pair one technical builder with one domain owner on every pilot.',
              'Run 30-minute peer show-and-tell sessions every second Thursday.',
              'Report hours saved and quality consistency to leadership monthly.',
            ],
            exercisePrompt:
              'Outline your Day 30, Day 60, and Day 90 milestone in one sentence each to complete your AI & Innovation Capstone.',
            exerciseExample:
              'Day 30: Launch 2 pilot workflows with 6 managers. Day 60: Publish shared prompt kit & QA gate. Day 90: Roll out to 40 staff with monthly ROI tracking.',
            xp: 120,
            transcript: [
              { timeSec: 0, label: '00:00', text: 'Momentum comes from visible wins shared by peers, not top-down slide decks.' },
              { timeSec: 240, label: '04:00', text: 'Protect two hours every week for team champions to refine prompts and remove friction.' },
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
