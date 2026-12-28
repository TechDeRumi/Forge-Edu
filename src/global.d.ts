export {};

declare global {
  interface Window {
    BouniCall?: {
      setContext?: (context: {
        page?: string;
        activeSection?: string;
        activeProgram?: {
          id: string;
          title: string;
          track: string;
          level: string;
          instructor: string;
        } | null;
        activeLesson?: {
          id: string;
          title: string;
          duration: string;
          type: string;
          summary: string;
        } | null;
        catalog?: Array<{
          id: string;
          title: string;
          track: string;
          level: string;
          duration: string;
          instructor: string;
          description: string;
          progressPercent: number;
        }>;
        upcomingEvents?: Array<{
          id: string;
          title: string;
          date: string;
          host: string;
          category: string;
        }>;
        toolkit?: Array<{
          id: string;
          title: string;
          category: string;
          roleFit: string;
        }>;
        learnerStats?: {
          completedLessons: number;
          totalLessons: number;
          totalXp: number;
          streakDays: number;
          certificatesEarned: number;
        };
      }) => void;
    };
  }
}
