import { CertificateTemplate, CourseQuiz } from '../types/campus';

/**
 * Only the single machine-side program ('ai-innovation') has a built-in quiz.
 * All trainer / school / company courses store their quizzes live in Firestore.
 */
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
    signerTitle:
      issuerType === 'school'
        ? 'Head of Academy'
        : issuerType === 'company'
        ? 'Learning Director'
        : 'Lead Instructor',
    passingScore: 75,
    updatedAtMs: Date.now(),
  };
}
