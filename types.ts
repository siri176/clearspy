export type QuestionCategory = "Scope" | "Timeline" | "Platform/Technology";

export interface ConfirmedItem {
  item: string;
  quote: string;
}

export interface UnclearItem {
  item: string;
  quote: string;
  reason: string;
}

export interface MissingItem {
  item: string;
  status: "To be confirmed";
}

export interface AuditQuestion {
  category: QuestionCategory;
  question: string;
}

export interface AuditResult {
  confirmed: ConfirmedItem[];
  unclear: UnclearItem[];
  missing: MissingItem[];
  vague_terms: string[];
  checklist: string[];
  questions: AuditQuestion[];
}

export interface SamplePreset {
  id: string;
  label: string;
  text: string;
}

export interface BriefChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

export interface EditableBriefState {
  summary: string;
  timeline: string;
  platform: string;
  checklist: BriefChecklistItem[];
}

export interface ActiveHighlight {
  quote: string;
  kind: "confirmed" | "unclear" | "vague";
}
