import { CertificateTemplate, CourseQuiz } from '../types/campus';

export const BUILT_IN_QUIZZES: Record<string, CourseQuiz> = {
  'ai-innovation': {
    courseId: 'ai-innovation',
    title: 'AI & Innovation Final Verification Quiz',
    passingScore: 75,
    updatedAtMs: Date.now(),
    questions: [
      {
        id: 'ai-q1',
        question: 'Which task makes the best FIRST workflow pilot for generative AI?',
        options: [
          'A high-stakes legal decision nobody can check',
          'A recurring draft task that is slow to produce but fast to verify',
          'A one-time annual keynote presentation',
          'Any process with zero source data',
        ],
        correctIndex: 1,
        explanation: 'High ROI starts with repetitive workflows where human review takes a fraction of drafting time.',
      },
      {
        id: 'ai-q2',
        question: 'What matters most for reliable business outputs from a model?',
        options: [
          'Using the longest vocabulary possible',
          'Avoiding any constraints so the model improvises',
          'Context engineering: audience, data, constraints, and output structure',
          'Switching models every day without testing',
        ],
        correctIndex: 2,
        explanation: 'Structured briefs with source data and format rules outperform vague clever prompts.',
      },
      {
        id: 'ai-q3',
        question: 'What should a team build before scaling a prompt across ten colleagues?',
        options: [
          'A lightweight quality & verification rubric',
          'A company-wide ban on editing AI drafts',
          'An unmonitored public chatbot',
          'A 100-page academic paper',
        ],
        correctIndex: 0,
        explanation: 'Testing outputs against a simple QA checklist prevents fluent errors from spreading.',
      },
      {
        id: 'ai-q4',
        question: 'How should teams treat customer-facing AI-assisted deliverables?',
        options: [
          'Auto-send them with zero review',
          'Assign a named human owner to verify facts and claims',
          'Hide the source notes from the reviewer',
          'Skip numerical checks entirely',
        ],
        correctIndex: 1,
        explanation: 'Every external output needs clear human accountability for accuracy and tone.',
      },
    ],
  },
  'copilot-productivity': {
    courseId: 'copilot-productivity',
    title: 'Copilot Productivity Verification Quiz',
    passingScore: 75,
    updatedAtMs: Date.now(),
    questions: [
      {
        id: 'cp-q1',
        question: 'What is the fastest way to cut inbox time with an AI assistant?',
        options: [
          'Read every email three times manually',
          'Summarize long threads into action items and draft concise replies',
          'Forward every message to all departments',
          'Disable thread grouping',
        ],
        correctIndex: 1,
        explanation: 'Thread triage and structured reply drafts free hours every week while preserving review control.',
      },
      {
        id: 'cp-q2',
        question: 'When analyzing spreadsheets with AI, what should you always double-check?',
        options: [
          'Font family of headers',
          'Formula logic and source totals',
          'Browser tab color',
          'File creation timestamp',
        ],
        correctIndex: 1,
        explanation: 'Always validate calculated totals and formulas against raw source ranges.',
      },
      {
        id: 'cp-q3',
        question: 'Why include a gold-standard sample when generating team docs?',
        options: [
          'It slows the system down on purpose',
          'It anchors exact tone, structure, and length expectations',
          'It removes the need to supply facts',
          'It hides sensitive text',
        ],
        correctIndex: 1,
        explanation: 'One real example from your own archive consistently beats paragraphs of abstract style notes.',
      },
      {
        id: 'cp-q4',
        question: 'Which meeting follow-up produces the highest team accountability?',
        options: [
          'A full unedited transcript',
          'Decisions, owners, and due dates extracted into a brief list',
          'A screenshot of participants',
          'An emoji summary',
        ],
        correctIndex: 1,
        explanation: 'Clear owners and dates prevent post-meeting drift.',
      },
    ],
  },
  'ai-agents': {
    courseId: 'ai-agents',
    title: 'AI Agents Verification Quiz',
    passingScore: 75,
    updatedAtMs: Date.now(),
    questions: [
      {
        id: 'ag-q1',
        question: 'What distinguishes an AI agent from a simple single-turn prompt?',
        options: [
          'It uses larger fonts',
          'It can plan steps, invoke tools, and evaluate intermediate results',
          'It only answers yes/no questions',
          'It cannot accept structured instructions',
        ],
        correctIndex: 1,
        explanation: 'Agents combine reasoning loops with tool calls and feedback checks.',
      },
      {
        id: 'ag-q2',
        question: 'Where should human-in-the-loop approval checkpoints sit?',
        options: [
          'Never — agents should delete records autonomously',
          'Before external sends, payments, or irreversible database updates',
          'Only after the customer complains',
          'Only on internal draft notes',
        ],
        correctIndex: 1,
        explanation: 'Gate irreversible and external actions behind explicit human confirmation.',
      },
      {
        id: 'ag-q3',
        question: 'Why keep agent tools narrow and single-purpose?',
        options: [
          'Smaller tools are easier to validate, audit, and recover on failure',
          'It forces more typing',
          'It prevents logging',
          'It disables error handling',
        ],
        correctIndex: 0,
        explanation: 'Focused tool contracts reduce mis-calls and simplify debugging.',
      },
      {
        id: 'ag-q4',
        question: 'Which metric proves an automated workflow is actually delivering value?',
        options: [
          'Total prompt word count',
          'Cycle-time reduction paired with acceptable rework/error rate',
          'Number of dashboards opened',
          'Number of AI buzzwords used',
        ],
        correctIndex: 1,
        explanation: 'Track speed AND quality together so automation never shifts defects downstream.',
      },
    ],
  },
  'responsible-ai': {
    courseId: 'responsible-ai',
    title: 'Responsible AI Verification Quiz',
    passingScore: 75,
    updatedAtMs: Date.now(),
    questions: [
      {
        id: 'ra-q1',
        question: 'What is the safest default rule for confidential customer data?',
        options: [
          'Paste raw PII into unapproved public tools',
          'Redact or anonymize sensitive fields and use approved enterprise tools',
          'Post customer emails in shared forums',
          'Skip retention policies',
        ],
        correctIndex: 1,
        explanation: 'Data minimization and approved enterprise environments protect privacy and compliance.',
      },
      {
        id: 'ra-q2',
        question: 'Why run red-team checks before launching an AI feature?',
        options: [
          'To make the UI slower',
          'To surface bias, hallucinations, and edge-case failure modes early',
          'To increase marketing spend',
          'To avoid documentation',
        ],
        correctIndex: 1,
        explanation: 'Proactive adversarial testing exposes risks before users encounter them.',
      },
      {
        id: 'ra-q3',
        question: 'What builds long-term trust with end users of AI-assisted decisions?',
        options: [
          'Hiding when AI is involved',
          'Transparency, clear appeal paths, and documented oversight',
          'Randomizing model answers',
          'Removing audit logs',
        ],
        correctIndex: 1,
        explanation: 'Disclosing AI assistance and offering human review sustains trust and compliance.',
      },
      {
        id: 'ra-q4',
        question: 'Who holds accountability when an AI system produces a harmful output?',
        options: [
          'Nobody',
          'The organization and designated human owners deploying the system',
          'The internet provider',
          'The keyboard manufacturer',
        ],
        correctIndex: 1,
        explanation: 'Governance always assigns real human accountability for deployed systems.',
      },
    ],
  },
  'creative-genai': {
    courseId: 'creative-genai',
    title: 'Creative GenAI Verification Quiz',
    passingScore: 75,
    updatedAtMs: Date.now(),
    questions: [
      {
        id: 'cg-q1',
        question: 'How do teams keep AI-generated campaign visuals aligned to a brand?',
        options: [
          'Use random prompts each time',
          'Anchor palette, lighting, composition rules, and reference assets',
          'Ignore brand typography',
          'Skip art direction review',
        ],
        correctIndex: 1,
        explanation: 'Clear visual guardrails turn generative tools into repeatable creative systems.',
      },
      {
        id: 'cg-q2',
        question: 'What is the best use of AI during concept ideation?',
        options: [
          'Replacing creative judgment completely',
          'Rapidly exploring varied angles before human selection and refinement',
          'Publishing the very first draft unedited',
          'Copying competitor trademarks',
        ],
        correctIndex: 1,
        explanation: 'Use AI to widen exploration speed, then apply human taste to polish the winner.',
      },
      {
        id: 'cg-q3',
        question: 'Why verify licensing and likeness rules before shipping creative assets?',
        options: [
          'To ensure commercial safety and avoid IP or impersonation issues',
          'It only matters for print brochures',
          'It improves JPEG compression',
          'There is no risk in commercial campaigns',
        ],
        correctIndex: 0,
        explanation: 'Checking IP, copyright, and likeness rights protects your brand legally and ethically.',
      },
      {
        id: 'cg-q4',
        question: 'How should creative copy briefs specify tone?',
        options: [
          'Say only "make it cool"',
          'Define audience, voice traits, banned clichés, and concrete examples',
          'Leave the audience blank',
          'Write in all caps',
        ],
        correctIndex: 1,
        explanation: 'Explicit voice constraints eliminate generic filler and keep copy sharp.',
      },
    ],
  },
};

export function getDefaultCertificateTemplate(
  courseId: string,
  programTitle: string,
  instructor: string,
  issuerName = 'Forge',
  issuerType: CertificateTemplate['issuerType'] = 'forge'
): CertificateTemplate {
  return {
    courseId,
    issuerName,
    issuerType,
    certificateTitle: 'Certificate of Mastery',
    badgeLabel: 'Verified Graduate',
    subtitle: `Awarded for completing all sessions and passing the final verification quiz in ${programTitle}.`,
    accentColor: '#5045C8',
    sealText: 'VERIFIED 2026',
    signerName: instructor || 'Academic Director',
    signerTitle: issuerType === 'school' ? 'Head of Academy' : issuerType === 'company' ? 'Learning Director' : 'Lead Instructor',
    passingScore: 75,
    updatedAtMs: Date.now(),
  };
}
