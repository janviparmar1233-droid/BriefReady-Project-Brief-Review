export type BriefCategory =
  | 'Scope'
  | 'Feature'
  | 'Page'
  | 'Platform'
  | 'Integration'
  | 'Content'
  | 'Design'
  | 'Timeline'
  | 'Budget'
  | 'Hosting'
  | 'Maintenance'
  | 'Audience'
  | 'Process';

export interface ConfirmedRequirement {
  id: string;
  title: string;
  category: BriefCategory;
  /** Exact verbatim substring copied from originalRequest (empty only for user-added items without a source quote). */
  quote: string;
  /** Exact inclusive start character index in originalRequest. */
  quoteStart?: number;
  /** Exact exclusive end character index in originalRequest. */
  quoteEnd?: number;
  isUserAdded?: boolean;
}

export interface ScopeNoteItem {
  id: string;
  title: string;
  category: BriefCategory;
  kind: 'excluded' | 'future';
  quote: string;
  quoteStart?: number;
  quoteEnd?: number;
  isUserAdded?: boolean;
}

export interface VagueTermItem {
  id: string;
  term: string;
  category: BriefCategory;
  explanation: string;
  /** Exact verbatim substring copied from originalRequest (empty only for user-added items without a source quote). */
  quote: string;
  /** Exact inclusive start character index of the flagged term in originalRequest. */
  termStart?: number;
  /** Exact exclusive end character index of the flagged term in originalRequest. */
  termEnd?: number;
  /** Exact inclusive start character index of the containing quote in originalRequest. */
  quoteStart?: number;
  /** Exact exclusive end character index of the containing quote in originalRequest. */
  quoteEnd?: number;
  isUserAdded?: boolean;
}

export interface MissingDecisionItem {
  id: string;
  topic: string;
  category: BriefCategory;
  status: 'Not mentioned' | 'Needs specifics' | 'Resolved';
  reason: string;
  /** Optional answer entered by the user when resolving a missing decision. */
  resolution?: string;
  isUserAdded?: boolean;
}

export interface DeliverableItem {
  id: string;
  title: string;
  type: 'explicit' | 'suggested';
  checked: boolean;
  /** Exact quote for explicit deliverables; empty for suggested or user-added items. */
  quote?: string;
  quoteStart?: number;
  quoteEnd?: number;
  note?: string;
  isUserAdded?: boolean;
}

export interface ClarificationQuestion {
  id: string;
  question: string;
  category: BriefCategory;
  selected: boolean;
  basedOn?: string;
  isUserAdded?: boolean;
}

export interface StructuredBrief {
  id: string;
  projectTitle: string;
  originalRequest: string;
  createdAt: string;
  updatedAt: string;
  confirmedRequirements: ConfirmedRequirement[];
  excludedRequirements?: ScopeNoteItem[];
  futureRequirements?: ScopeNoteItem[];
  vagueTerms: VagueTermItem[];
  missingDecisions: MissingDecisionItem[];
  deliverables: DeliverableItem[];
  clarificationQuestions: ClarificationQuestion[];
}

export interface SavedBriefDraft {
  id: string;
  projectTitle: string;
  rawInput: string;
  brief: StructuredBrief | null;
  updatedAt: string;
}

export type WorkspaceSectionTab =
  | 'all'
  | 'confirmed'
  | 'vague'
  | 'missing'
  | 'deliverables'
  | 'questions'
  | 'original';

export interface SampleRequest {
  id: string;
  label: string;
  suggestedTitle: string;
  summary: string;
  text: string;
}
