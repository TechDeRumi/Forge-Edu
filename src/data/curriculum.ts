import {
  CommunityPost,
  LiveEvent,
  Program,
  ToolkitItem,
  TrackName,
} from '../types/campus';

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

export const PROGRAMS: Program[] = [
  {
    id: 'ai-innovation',
    title: 'AI & Innovation Master Program',
    shortTitle: 'AI & Innovation',
    track: 'AI Strategy',
    partnerLabel: 'Joint Tech Credential Track',
    level: 'Leadership',
    durationLabel: '14 micro-lessons · 2h 10m',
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
  {
    id: 'copilot-productivity',
    title: 'Productivity with Microsoft Copilot',
    shortTitle: 'Copilot Productivity',
    track: 'Copilot Productivity',
    partnerLabel: 'Workspace Operations Track',
    level: 'Foundation',
    durationLabel: '6 micro-lessons · 48m',
    instructor: 'Sofia Navarro',
    instructorRole: 'Workplace Productivity Specialist',
    image: IMAGES.copilot,
    description:
      'Turn everyday email threads, spreadsheet models, slide decks, and Teams meetings into structured execution systems with grounded workplace copilots.',
    outcome: 'Reclaim 4+ focused hours every week inside your existing office suite.',
    modules: [
      {
        id: 'cp-m1',
        index: '01',
        title: 'Meetings, Email & Daily Triage',
        description: 'Eliminate recap debt and convert long threads into prioritized action plans.',
        lessons: [
          {
            id: 'cp-1-1',
            title: 'Zero-Friction Meeting Briefs & Follow-Ups',
            durationSec: 420,
            durationLabel: '7:00',
            type: 'video',
            instructor: 'Sofia Navarro',
            instructorRole: 'Workplace Productivity Specialist',
            summary:
              'Structure pre-meeting context docs and extract owner-tagged action matrices immediately after every call.',
            keyTakeaways: [
              'Close every meeting with three standardized lines: Decision, Owner, Due Date.',
              'Convert unresolved objections into explicit follow-up tickets.',
            ],
            exercisePrompt:
              'Paste a sanitized 3-line meeting note below and write the exact prompt format you would use to extract owners and next dates.',
            exerciseExample:
              'Extract a clean 3-column table (Action, Owner, Target Date) and list open blockers separately with zero preamble.',
            xp: 55,
            transcript: [
              { timeSec: 0, label: '00:00', text: 'Half of meeting fatigue happens after the call when nobody remembers who owns what.' },
              { timeSec: 190, label: '03:10', text: 'Ask for explicit separation between confirmed decisions and open questions.' },
            ],
            resources: [
              {
                title: 'Meeting Recap Extractor',
                kind: 'Prompt Template',
                content: 'From the transcript below, list: 1. Confirmed Decisions 2. Action Items (Task | Owner | Due Date) 3. Unresolved Risks.',
              },
            ],
          },
          {
            id: 'cp-1-2',
            title: 'Spreadsheet Insights & Executive Decks',
            durationSec: 480,
            durationLabel: '8:00',
            type: 'video',
            instructor: 'Sofia Navarro',
            instructorRole: 'Workplace Productivity Specialist',
            summary:
              'Clean messy operational spreadsheets, generate variance narratives, and draft concise leadership deck outlines grounded in live docs.',
            keyTakeaways: [
              'Normalize column headers and date formats before requesting formula analysis.',
              'Turn dense documents into one-message-per-slide storyboard outlines.',
            ],
            exercisePrompt:
              'Outline a 5-slide quarterly review structure for your role (one crisp takeaway headline per slide).',
            exerciseExample:
              'Slide 1: Revenue up 14% driven by renewal expansion. Slide 2: Support SLA dropped to 3.2h after triage automation...',
            xp: 60,
            transcript: [
              { timeSec: 0, label: '00:00', text: 'Never ask a copilot to "make a nice presentation." Feed it the exact narrative arc and source table.' },
              { timeSec: 260, label: '04:20', text: 'Clean spreadsheet schemas unlock reliable pivot summaries every single week.' },
            ],
            resources: [
              {
                title: 'Deck Storyboard Template',
                kind: 'Framework',
                content: 'Slide 1: Headline Context · Slide 2: Evidence & Variance · Slide 3: Root Cause · Slide 4: Proposed Action · Slide 5: Ask & Owner.',
              },
            ],
          },
        ],
      },
      {
        id: 'cp-m2',
        index: '02',
        title: 'Personal Operating Rhythm',
        description: 'Build repeatable daily review loops that compound focus across teams.',
        lessons: [
          {
            id: 'cp-2-1',
            title: 'Weekly Executive Synthesis Ritual',
            durationSec: 390,
            durationLabel: '6:30',
            type: 'exercise',
            instructor: 'Sofia Navarro',
            instructorRole: 'Workplace Productivity Specialist',
            summary:
              'Combine calendar commitments, priority tasks, and unread blockers into a calm 15-minute Friday reset.',
            keyTakeaways: [
              'Protect two uninterrupted deep-work blocks every week.',
              'Delegate recurring status collection to structured templates.',
            ],
            exercisePrompt:
              'Write your 3-question Friday synthesis prompt to close the week cleanly and prep Monday priorities.',
            exerciseExample:
              'What moved the needle this week? Which commitment is drifting? Which 3 tasks matter most before Tuesday noon?',
            xp: 70,
            transcript: [
              { timeSec: 0, label: '00:00', text: 'Automation is only meaningful when it protects strategic thinking time on your calendar.' },
            ],
            resources: [],
          },
        ],
      },
    ],
  },
  {
    id: 'ai-agents',
    title: 'Autonomous AI Agents & Automation',
    shortTitle: 'AI Agents & Automation',
    track: 'AI Agents',
    partnerLabel: 'Technical Execution Track',
    level: 'Applied',
    durationLabel: '5 micro-lessons · 44m',
    instructor: 'Henrik Solberg',
    instructorRole: 'Automation Architect',
    image: IMAGES.aiAgents,
    description:
      'Design dependable multi-step automations, tool-calling assistants, human-in-the-loop approval gates, and resilient webhook workflows without fragile complexity.',
    outcome: 'Deploy one end-to-end automated workflow with clear fallback handling.',
    modules: [
      {
        id: 'ag-m1',
        index: '01',
        title: 'Agent Architecture & Reliability',
        description: 'Know when a deterministic script beats an agent and how to combine both cleanly.',
        lessons: [
          {
            id: 'ag-1-1',
            title: 'Deterministic Pipelines vs. Autonomous Agents',
            durationSec: 540,
            durationLabel: '9:00',
            type: 'video',
            instructor: 'Henrik Solberg',
            instructorRole: 'Automation Architect',
            summary:
              'Choose the simplest architecture that solves the task: linear chains for predictable SOPs, bounded agents for routing and exception handling.',
            keyTakeaways: [
              'Use deterministic code for calculations, schema checks, and billing actions.',
              'Use LLM nodes for classification, extraction, drafting, and synthesis.',
              'Cap loop iterations and log every tool call payload for easy inspection.',
            ],
            exercisePrompt:
              'Design a 4-step workflow combining deterministic rules and one AI step (e.g., inbound lead qualification or invoice routing).',
            exerciseExample:
              'Trigger: Form webhook -> AI classifies urgency & summarizes need -> Rule routes to regional queue -> Slack notification with draft reply.',
            xp: 80,
            transcript: [
              { timeSec: 0, label: '00:00', text: 'The best production agents are surprisingly boring — tightly scoped tools, strict schemas, and clear exits.' },
              { timeSec: 250, label: '04:10', text: 'Add a human approval step before any irreversible external action like sending funds or publishing live copy.' },
            ],
            resources: [
              {
                title: 'Agent Guardrail Spec',
                kind: 'Checklist',
                content: 'Max Steps: 5 · Tool Allowlist Defined · Schema Validation Active · Fallback Error Queue · Human Gate for External Writes.',
              },
            ],
          },
          {
            id: 'ag-1-2',
            title: 'Human-in-the-Loop Approval Design',
            durationSec: 465,
            durationLabel: '7:45',
            type: 'exercise',
            instructor: 'Henrik Solberg',
            instructorRole: 'Automation Architect',
            summary:
              'Craft crisp review notifications that let operators approve, edit, or reject drafted actions in under 15 seconds.',
            keyTakeaways: [
              'Surface confidence cues, source evidence, and a single-click diff.',
              'Feed rejected edits straight back into your evaluation dataset.',
            ],
            exercisePrompt:
              'Describe the exact approval card fields a teammate needs before approving an automated client email draft.',
            exerciseExample:
              'Recipient & Account Tier · Reason Triggered · Key Facts Referenced · Proposed Email Text · Approve / Edit / Escalate actions.',
            xp: 90,
            transcript: [
              { timeSec: 0, label: '00:00', text: 'If approving an agent takes longer than doing the work manually, operators will turn it off within a week.' },
            ],
            resources: [],
          },
        ],
      },
    ],
  },
  {
    id: 'responsible-ai',
    title: 'Responsible AI & EU AI Act Leadership',
    shortTitle: 'Responsible AI',
    track: 'Responsible AI',
    partnerLabel: 'Governance & Compliance Track',
    level: 'Leadership',
    durationLabel: '4 micro-lessons · 36m',
    instructor: 'Claire Beaumont',
    instructorRole: 'VP of AI Ethics & Regulatory Strategy',
    image: IMAGES.responsibleAi,
    description:
      'Navigate EU AI Act literacy obligations, data privacy controls, risk tiers, vendor due diligence, and ethical deployment standards for modern leadership teams.',
    outcome: 'Publish a practical internal AI Usage & Risk Policy ready for executive sign-off.',
    modules: [
      {
        id: 'ra-m1',
        index: '01',
        title: 'AI Governance in Practice',
        description: 'Move from abstract principles to clear operational rules everyone understands.',
        lessons: [
          {
            id: 'ra-1-1',
            title: 'Understanding EU AI Act Risk Tiers & Literacy',
            durationSec: 510,
            durationLabel: '8:30',
            type: 'video',
            instructor: 'Claire Beaumont',
            instructorRole: 'VP of AI Ethics & Regulatory Strategy',
            summary:
              'Break down Unacceptable, High, Limited, and Minimal risk tiers plus practical Article 4 AI literacy documentation steps for employers.',
            keyTakeaways: [
              'Inventory every active AI tool and vendor data-retention policy across departments.',
              'Document ongoing employee training cohorts to satisfy literacy requirements.',
            ],
            exercisePrompt:
              'Classify one AI use case in your company by risk tier and write one concrete safeguard required to operate it responsibly.',
            exerciseExample:
              'Candidate CV summarization (High-risk HR adjacent): Mandatory human review, documented bias audit, zero automated rejections.',
            xp: 75,
            transcript: [
              { timeSec: 0, label: '00:00', text: 'Good governance is an accelerator. When teams know what is safe, adoption doubles without legal friction.' },
              { timeSec: 230, label: '03:50', text: 'Start with a living registry of approved tools, allowed data classes, and named owners.' },
            ],
            resources: [
              {
                title: 'Vendor Due Diligence Checklist',
                kind: 'Checklist',
                content: '1. Zero training on customer inputs?\n2. Regional data residency?\n3. SOC 2 / ISO 27001 status?\n4. Audit logs & deletion SLA?',
              },
            ],
          },
          {
            id: 'ra-1-2',
            title: 'Writing a One-Page Safe Usage Policy',
            durationSec: 420,
            durationLabel: '7:00',
            type: 'reading',
            instructor: 'Claire Beaumont',
            instructorRole: 'VP of AI Ethics & Regulatory Strategy',
            summary:
              'Replace 40-page unread PDFs with a crisp green / amber / red data classification page that teams actually follow.',
            keyTakeaways: [
              'Green: Public info & drafts. Amber: Internal anonymized notes. Red: PII, secrets, regulated health/financial data.',
              'Provide a fast approval channel for new tools so shadow AI drops immediately.',
            ],
            exercisePrompt:
              'Write one Red-category data rule and one Green-category encouragement rule for your team.',
            exerciseExample:
              'Red: Never paste unredacted customer IDs or payroll sheets into consumer tools. Green: Freely use approved workspace tools for blog outlines and meeting prep.',
            xp: 85,
            transcript: [
              { timeSec: 0, label: '00:00', text: 'Clarity drives compliance. If your policy fits on one page, every new hire can memorize it on day one.' },
            ],
            resources: [],
          },
        ],
      },
    ],
  },
  {
    id: 'creative-genai',
    title: 'Generative AI for Creative Directors',
    shortTitle: 'Creative GenAI',
    track: 'Creative GenAI',
    partnerLabel: 'Brand & Media Track',
    level: 'Applied',
    durationLabel: '4 micro-lessons · 32m',
    instructor: 'Mateo Alvarez',
    instructorRole: 'Executive Creative Director',
    image: IMAGES.creativeGenAi,
    description:
      'Integrate visual prototyping, art direction systems, sonic/video storyboarding, and brand consistency controls into real commercial studio pipelines.',
    outcome: 'Build a reusable brand art-direction prompt system for campaign production.',
    modules: [
      {
        id: 'cg-m1',
        index: '01',
        title: 'Art Direction & Campaign Prototyping',
        description: 'Direct lighting, composition, lens optics, and tactile materials with precision.',
        lessons: [
          {
            id: 'cg-1-1',
            title: 'Directing Cohesive Brand Visuals',
            durationSec: 480,
            durationLabel: '8:00',
            type: 'video',
            instructor: 'Mateo Alvarez',
            instructorRole: 'Executive Creative Director',
            summary:
              'Translate brand books into concrete visual vocabulary covering lighting temperature, lens focal length, texture hierarchy, and framing rules.',
            keyTakeaways: [
              'Specify physical photography parameters (35mm lens, diffused side light, matte textures) instead of empty buzzwords.',
              'Lock a consistent palette descriptor across every asset in a campaign series.',
            ],
            exercisePrompt:
              'Write a concise 3-line visual art-direction descriptor for a brand you admire (Subject, Lighting, Palette/Texture).',
            exerciseExample:
              'Minimalist architectural ceramics photographed on raw travertine, soft morning window side-light, warm limestone neutrals with muted charcoal shadows.',
            xp: 70,
            transcript: [
              { timeSec: 0, label: '00:00', text: 'Taste is the bottleneck now. Anyone can generate ten options; a director knows which single frame belongs to the brand.' },
              { timeSec: 210, label: '03:30', text: 'Always ban filler adjectives like "stunning" or "hyper-detailed" and describe real camera behavior instead.' },
            ],
            resources: [
              {
                title: 'Photography Direction Lexicon',
                kind: 'Prompt Template',
                content: 'Camera: 35mm documentary / 85mm portrait · Light: overcast softbox / tungsten key · Material: brushed aluminum, raw linen, matte concrete.',
              },
            ],
          },
          {
            id: 'cg-1-2',
            title: 'Rapid Storyboarding & Campaign Testing',
            durationSec: 430,
            durationLabel: '7:10',
            type: 'exercise',
            instructor: 'Mateo Alvarez',
            instructorRole: 'Executive Creative Director',
            summary:
              'Validate creative concepts visually with stakeholders in hours before committing full studio shoot budgets.',
            keyTakeaways: [
              'Present three genuinely distinct creative directions, never three tiny variations.',
              'Document rights clearance and human retouching gates before final publication.',
            ],
            exercisePrompt:
              'Outline a 3-concept moodboard test plan with one concrete success criterion per direction.',
            exerciseExample:
              'Concept A: Product macro craft. Concept B: Documentary lifestyle. Concept C: Bold typographic editorial. Test click-through clarity across audience segments.',
            xp: 75,
            transcript: [
              { timeSec: 0, label: '00:00', text: 'Prototyping lets creative teams take smarter bold swings before production day arrives.' },
            ],
            resources: [],
          },
        ],
      },
    ],
  },
];

export const LIVE_EVENTS: LiveEvent[] = [
  {
    id: 'evt-agent-clinic',
    title: 'Live Build Clinic: Production AI Agents with Approval Gates',
    host: 'Henrik Solberg',
    hostRole: 'Automation Architect',
    dateLabel: 'Thu, Jan 14 · 16:00 UTC',
    isoStart: '2027-01-14T16:00:00Z',
    durationMinutes: 60,
    category: 'Workshop',
    status: 'upcoming',
    attendeesCount: 412,
    image: IMAGES.aiAgents,
    summary:
      'Step-by-step live teardown building an inbound triage agent with structured schema checks, fallback handling, and human-in-the-loop review.',
    programId: 'ai-agents',
  },
  {
    id: 'evt-eu-ai-act',
    title: 'Executive Briefing: EU AI Act Readiness for 2027 Teams',
    host: 'Claire Beaumont',
    hostRole: 'VP of AI Ethics & Regulatory Strategy',
    dateLabel: 'Tue, Jan 19 · 15:00 UTC',
    isoStart: '2027-01-19T15:00:00Z',
    durationMinutes: 45,
    category: 'Executive Briefing',
    status: 'upcoming',
    attendeesCount: 628,
    image: IMAGES.responsibleAi,
    summary:
      'Practical checklist for AI literacy records, vendor contract addendums, and low-friction internal usage guidelines.',
    programId: 'responsible-ai',
  },
  {
    id: 'evt-copilot-workflows',
    title: 'Masterclass: Reclaiming 5 Hours Weekly with Copilot Workflows',
    host: 'Sofia Navarro',
    hostRole: 'Workplace Productivity Specialist',
    dateLabel: 'Thu, Jan 21 · 17:30 UTC',
    isoStart: '2027-01-21T17:30:00Z',
    durationMinutes: 50,
    category: 'Masterclass',
    status: 'upcoming',
    attendeesCount: 845,
    image: IMAGES.copilot,
    summary:
      'Live demonstration transforming raw spreadsheet exports, emails, and Teams transcripts into crisp executive deliverables.',
    programId: 'copilot-productivity',
  },
  {
    id: 'evt-replay-strategy',
    title: 'Replay: Scaling AI Pilots from 5 Champions to 500 Employees',
    host: 'Elena Morales',
    hostRole: 'Co-Founder & AI Strategy Director',
    dateLabel: 'Recorded · Dec 18, 2026',
    isoStart: '2026-12-18T16:00:00Z',
    durationMinutes: 55,
    category: 'Live Q&A',
    status: 'replay',
    attendeesCount: 1190,
    image: IMAGES.hero,
    summary:
      'Case study session examining what separated high-adoption enterprise rollouts from stalled innovation labs.',
    programId: 'ai-innovation',
  },
];

export const TOOLKIT_ITEMS: ToolkitItem[] = [
  {
    id: 'tk-exec-memo',
    title: 'Executive Decision Memo Generator',
    category: 'Prompt Framework',
    roleFit: 'Leadership & Strategy',
    estimatedSaved: '45 min / memo',
    summary: 'Converts messy stakeholder notes into a crisp one-page proposal with trade-offs and explicit decision asks.',
    content: `Role: You are a senior chief of staff preparing a leadership decision memo.
Context: [Paste meeting notes, constraints, and data points]
Task: Draft a concise one-page decision memo covering:
1. Recommendation (1 sentence)
2. Problem & Urgency (max 3 bullets)
3. Options Considered (table comparing Cost, Time, Risk)
4. Key Risks & Mitigations
5. Exact Decision Needed & Target Date
Constraints: Avoid buzzwords. Keep total length under 400 words. Mark missing facts as [DATA NEEDED].`,
  },
  {
    id: 'tk-workflow-audit',
    title: 'AI Opportunity Triage Worksheet',
    category: 'Strategy Template',
    roleFit: 'Department Leads',
    estimatedSaved: '2 hrs / planning cycle',
    summary: 'Systematically score recurring team tasks to identify safe, high-leverage pilot workflows first.',
    content: `Evaluate each candidate workflow from 1 (low) to 5 (high):
- Weekly Frequency & Volume
- Time Spent Per Occurrence
- Ease of Human Verification (5 = instant spot-check)
- Data Readiness (5 = clean text/tables available)
- Error Tolerance (5 = internal draft only)

Decision Rule:
Score 20–25: Pilot immediately this week.
Score 15–19: Standardize template first, then pilot.
Score < 15: Hold until governance & source data improve.`,
  },
  {
    id: 'tk-sop-builder',
    title: 'SOP-to-Agent Handoff Specification',
    category: 'Workflow Automation',
    roleFit: 'Operations & Builders',
    estimatedSaved: '3 hrs / automation',
    summary: 'Blueprint for turning any manual checklist into a reliable semi-automated workflow with fallback gates.',
    content: `1. Trigger Event: [Exact webhook, schedule, or form submission]
2. Input Schema: [Required fields + validation rules]
3. Deterministic Rules: [Routing conditions, calculations, lookup checks]
4. AI Processing Step: [Bounded extraction/classification/draft prompt]
5. Human Approval Gate: [Who approves, SLA, edit options]
6. Fallback Path: [Notification channel if confidence low or timeout occurs]`,
  },
  {
    id: 'tk-vendor-check',
    title: 'AI Vendor Governance Checklist',
    category: 'Governance Checklist',
    roleFit: 'Legal, IT & Security',
    estimatedSaved: '4 hrs / review',
    summary: 'Rapid 6-point security and privacy gate prior to authorizing any new AI SaaS subscription.',
    content: `[ ] Written confirmation inputs are excluded from base model training
[ ] Data residency & retention window aligned with regional compliance
[ ] SSO / RBAC access controls and audit logging supported
[ ] Output ownership and IP indemnification reviewed
[ ] Documented EU AI Act risk classification assigned
[ ] Internal tool owner designated with 6-month renewal review`,
  },
  {
    id: 'tk-pre-mortem',
    title: 'Adversarial Pre-Mortem Sparring Prompt',
    category: 'Prompt Framework',
    roleFit: 'Product & Founders',
    estimatedSaved: '60 min / launch',
    summary: 'Pressure-test major product launches or pricing shifts from skeptical executive perspectives.',
    content: `Assume the following initiative failed badly 9 months after launch:
[Paste initiative summary, audience, pricing, and timeline]

Act as three critical reviewers:
1. Skeptical CFO (margin, payback, cash risk)
2. Head of Delivery (complexity, hidden bottlenecks)
3. Target Buyer (adoption friction, trust gaps)

Output the top 2 failure modes from each role, one early warning metric, and one concrete preventive step before launch.`,
  },
  {
    id: 'tk-meeting-matrix',
    title: 'Post-Call Action & Risk Extractor',
    category: 'Workflow Automation',
    roleFit: 'Project Managers & Sales',
    estimatedSaved: '25 min / meeting',
    summary: 'Turns raw call transcripts into structured commitments, owners, dates, and unresolved blockers.',
    content: `Read the transcript below and produce strictly three sections:
1. Confirmed Decisions (bulleted, factual only)
2. Action Items (table: Task | Owner | Due Date | Dependency)
3. Open Questions / Risks (items requiring follow-up before next call)

Do not invent dates or owners. If missing, write "Unassigned".`,
  },
];

export const FEATURED_COMMUNITY_POSTS: CommunityPost[] = [
  {
    id: 'featured-sales-brief',
    authorId: 'faculty_elena',
    authorName: 'Elena Morales',
    authorInitials: 'EM',
    authorRole: 'Faculty · AI Strategy',
    topic: 'Workflows',
    title: 'How we cut weekly sales-to-onboarding handoffs from 48 hours to 20 minutes',
    body: 'Instead of asking reps to write long kickoff docs, we standardized a single discovery transcript prompt that outputs scope, client stakeholders, compliance flags, and technical blockers. Delivery reviews and approves it in 5 minutes before kicking off.',
    visibility: 'public',
    likesCount: 38,
    commentsCount: 4,
    createdAtMs: Date.now() - 1000 * 60 * 60 * 6,
    isFeatured: true,
  },
  {
    id: 'featured-red-green-policy',
    authorId: 'faculty_claire',
    authorName: 'Claire Beaumont',
    authorInitials: 'CB',
    authorRole: 'Faculty · Responsible AI',
    topic: 'AI Strategy',
    title: 'Our 1-page Green / Amber / Red AI usage rulebook template',
    body: 'Teams actually follow governance policies when they fit on a single screen. Share what one rule you added this quarter to reduce shadow AI usage while keeping experimentation fast.',
    visibility: 'public',
    likesCount: 24,
    commentsCount: 3,
    createdAtMs: Date.now() - 1000 * 60 * 60 * 24,
    isFeatured: true,
  },
  {
    id: 'featured-prompt-chain',
    authorId: 'cohort_arjun',
    authorName: 'Arjun Patel',
    authorInitials: 'AP',
    authorRole: 'Product Ops Lead · Cohort 14',
    topic: 'Prompt Engineering',
    title: 'Swapping single prompts for a 2-step draft + critic chain improved output quality sharply',
    body: 'Step 1 drafts the executive summary strictly from source bullets. Step 2 runs a separate critic pass checking for unsupported assumptions, fluffy adjectives, and missing owners. Rework dropped significantly across our PM team.',
    visibility: 'public',
    likesCount: 19,
    commentsCount: 2,
    createdAtMs: Date.now() - 1000 * 60 * 60 * 48,
    isFeatured: true,
  },
];

export const WEEKLY_ACTIVITY_DATA = [
  { day: 'Mon', minutes: 22 },
  { day: 'Tue', minutes: 34 },
  { day: 'Wed', minutes: 18 },
  { day: 'Thu', minutes: 42 },
  { day: 'Fri', minutes: 28 },
  { day: 'Sat', minutes: 15 },
  { day: 'Sun', minutes: 30 },
];

export const TEAM_DEPARTMENTS = [
  { department: 'Product & Ops', active: 94, completion: 82, hours: 186, seats: 24 },
  { department: 'Commercial & Sales', active: 88, completion: 71, hours: 154, seats: 32 },
  { department: 'Marketing & Brand', active: 92, completion: 79, hours: 141, seats: 18 },
  { department: 'Finance & Legal', active: 76, completion: 64, hours: 92, seats: 14 },
  { department: 'People & HR', active: 85, completion: 74, hours: 78, seats: 12 },
];

export const TEAM_COHORT_VELOCITY = [
  { week: 'W1', activeLearners: 42, completions: 28 },
  { week: 'W2', activeLearners: 58, completions: 46 },
  { week: 'W3', activeLearners: 69, completions: 61 },
  { week: 'W4', activeLearners: 78, completions: 74 },
  { week: 'W5', activeLearners: 86, completions: 91 },
  { week: 'W6', activeLearners: 92, completions: 108 },
];

export const TEAM_ROSTER = [
  { name: 'Nadia Benali', role: 'Head of Product Ops', dept: 'Product & Ops', track: 'AI Agents', progress: 92, streak: 14 },
  { name: 'Tomasz Nowak', role: 'Revenue Operations', dept: 'Commercial & Sales', track: 'Copilot Productivity', progress: 84, streak: 9 },
  { name: 'Priya Sharma', role: 'Brand Strategist', dept: 'Marketing & Brand', track: 'Creative GenAI', progress: 78, streak: 11 },
  { name: 'Lukas Weber', role: 'Legal Counsel', dept: 'Finance & Legal', track: 'Responsible AI', progress: 71, streak: 6 },
  { name: 'Hannah Okafor', role: 'People Partner', dept: 'People & HR', track: 'AI Strategy', progress: 65, streak: 5 },
];
