export type OpportunityType =
  | "scholarship"
  | "internship"
  | "competition"
  | "fellowship"
  | "admission"
  | "other";

export interface StudentProfile {
  name: string;
  degree: string;
  program: string;
  semester: number;
  cgpa: number;
  skills: string[];
  interests: string[];
  preferredTypes: OpportunityType[];
  financialNeed: "none" | "low" | "medium" | "high";
  locationPreference: "local" | "national" | "international" | "any";
  pastExperience: string;
}

export interface RawEmail {
  id: string;
  subject: string;
  body: string;
  sender?: string;
  date?: string;
}

export interface ExtractedOpportunity {
  emailId: string;
  subject: string;
  isOpportunity: boolean;
  type: OpportunityType;
  title: string;
  organization: string;
  deadline: string | null;
  deadlineDateISO: string | null;
  deadlineHoursFromNow: number | null;  // for relative deadlines like "48 hours"
  eligibility: string[];
  inferredRequirements: string[];       // LLM-inferred when none listed
  requiredDocuments: string[];
  applicationLink: string | null;
  contactInfo: string | null;
  location: string | null;
  stipendOrFunding: string | null;
  summary: string;
  llmFitScore: number;                  // 0-40, LLM-scored
  llmFitReasons: string[];
}

export interface ScoredOpportunity extends ExtractedOpportunity {
  scores: {
    urgency: number;       // 0-40
    profileFit: number;    // 0-40
    completeness: number;  // 0-20
    total: number;         // 0-100
  };
  rank: number;
  fitReasons: string[];
  actionChecklist: string[];
  urgencyLabel: "critical" | "high" | "medium" | "low" | "no-deadline";
}

export interface AnalysisResult {
  opportunities: ScoredOpportunity[];
  nonOpportunities: { emailId: string; subject: string; reason: string }[];
  processedAt: string;
}
