export type ManuscriptSection = {
  id: string;
  title: string;
  level: number;
  content: string;
  startLine?: number;
  endLine?: number;
};

export type CitationUse = {
  key: string;
  raw: string;
  sectionId: string;
  surroundingText: string;
  line?: number;
};

export type BibEntry = {
  key: string;
  type: string;
  title?: string;
  authors?: string;
  year?: string;
  journal?: string;
  doi?: string;
  url?: string;
  raw: string;
};

export type CitationIssue = {
  severity: "critical" | "warning" | "info";
  type:
    | "missing_bib_entry"
    | "unused_bib_entry"
    | "missing_doi"
    | "missing_year"
    | "citation_sparse_section"
    | "large_citation_cluster";
  message: string;
  evidence?: string;
  citationKey?: string;
  sectionId?: string;
};

export type DetectedClaim = {
  id: string;
  text: string;
  sectionId: string;
  claimType:
    | "novelty"
    | "performance"
    | "methodological"
    | "clinical"
    | "generalization"
    | "reproducibility"
    | "comparison"
    | "ai_use"
    | "other";
  strength: "low" | "medium" | "high";
  nearbyCitations: string[];
  risk: "low" | "medium" | "high";
  reason: string;
};

export type ClaimIssue = {
  severity: "critical" | "warning" | "info";
  type:
    | "unsupported_claim"
    | "strong_claim_without_nearby_citation"
    | "overclaiming_language"
    | "state_of_the_art_claim_without_comparison"
    | "clinical_claim_without_validation";
  claimId: string;
  message: string;
  evidence: string;
  recommendation: string;
};

export type LeakageRisk = {
  severity: "critical" | "warning" | "info";
  type:
    | "missing_heldout"
    | "unclear_preprocessing_split"
    | "unclear_imputation_fit"
    | "feature_selection_before_split"
    | "temporal_availability_unclear"
    | "patient_level_split_unclear"
    | "external_validation_missing";
  message: string;
  evidence?: string;
  recommendation: string;
};

export type CREARChecklist = {
  separatesMethodsResults: boolean | "unclear";
  aiPolicyStatement: "present" | "missing" | "unclear";
  citationsLinkedToClaims: boolean | "unclear";
  numericalResultsInSection: boolean | "unclear";
  limitationsSection: boolean | "unclear";
  dataCodeDeclaration: boolean | "unclear";
  strongClaimsSupported: boolean | "unclear";
};

export type ScoreBreakdown = {
  citationIntegrity: number;
  claimSupport: number;
  methodTransparency: number;
  leakageRisk: number;
  overclaimingRisk: number;
  fairComparison: number;
  aiPolicy: number;
  reproducibilityMetadata: number;
};

export type ReportIssue = {
  id: string;
  severity: "critical" | "warning" | "info";
  category: "citation" | "claim" | "leakage" | "overclaiming" | "fair_comparison" | "crear";
  message: string;
  evidence?: string;
  recommendation?: string;
  sectionId?: string;
};

export type CitationStats = {
  totalUses: number;
  uniqueKeysInText: number;
  entriesInBib: number;
};

export type ManuscriptIntegrityReport = {
  globalScore: number;
  breakdown: ScoreBreakdown;
  summary: string;
  criticalIssues: ReportIssue[];
  warnings: ReportIssue[];
  suggestions: ReportIssue[];
  detectedClaims: DetectedClaim[];
  citationStats: CitationStats;
};

// --- Knothex Slides Types ---

export type SlideTone = "academic" | "technical" | "executive" | "teaching";

export type SlideDraft = {
  id: string;
  title: string;
  subtitle?: string;
  bullets: string[];
  speakerNotes?: string;
  visualSuggestion?: string;
  sourceRefs?: string[];
  slideType:
    | "title"
    | "motivation"
    | "problem"
    | "method"
    | "architecture"
    | "experiment"
    | "result"
    | "chart"
    | "limitation"
    | "conclusion"
    | "backup";
};

export type SlideDeckDraft = {
  title: string;
  audience?: "conference" | "class" | "advisor_meeting" | "grant" | "general";
  durationMinutes?: number;
  slides: SlideDraft[];
};

// --- Knothex Charts Types ---

export type ChartSpec = {
  id: string;
  title: string;
  chartType: "bar" | "line" | "scatter";
  xKey?: string;
  yKey?: string;
  groupKey?: string;
  data: Record<string, string | number | null>[];
  caption?: string;
  warnings?: string[];
  recommendationReason?: string;
  generalAdvice?: string;
};
