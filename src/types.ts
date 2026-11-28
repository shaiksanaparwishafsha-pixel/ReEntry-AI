export type ActiveTab = "overview" | "story" | "resume" | "returnships";

export interface UserProfileDraft {
  name: string;
  breakDuration: string;
  breakReason: string;
  activitiesAndSkills: string;
  targetRole: string;
  resumeBullets: string;
  targetJobDescription: string;
}

export interface TransferableSkill {
  skill: string;
  evidenceFromBreak: string;
  relevanceToTargetRole: string;
}

export interface StoryBuilderResult {
  narrative: string;
  shortSummary: string;
  transferableSkills: TransferableSkill[];
  honestyNote: string;
}

export interface RewrittenBullet {
  original: string;
  rewritten: string;
  focusArea: string;
}

export interface AtsCheckItem {
  item: string;
  status: "pass" | "improve" | string;
  guidance: string;
}

export interface KeywordMatch {
  keyword: string;
  presentInResume: boolean;
}

export interface ResumeOptimizerResult {
  skillsFirstBullets: RewrittenBullet[];
  careerBreakEntry: {
    roleTitle: string;
    timelineLabel: string;
    summaryLine: string;
  };
  atsChecklist: AtsCheckItem[];
  keywordAlignment: KeywordMatch[];
}

export interface ReturnshipProgram {
  id: string;
  company: string;
  programName: string;
  category: "Technology" | "Business & Operations" | "Consulting & Finance";
  eligibility: string;
  duration: string;
  format: string;
  locations: string;
  roleTracks: string[];
  description: string;
  highlights: string[];
  prepTip: string;
  programUrl: string;
}

export interface InterviewQuestion {
  category: string;
  question: string;
  whyInterviewersAsk: string;
  structuredApproach: string[];
  sampleFraming: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  isStreaming?: boolean;
}
