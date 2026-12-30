export type ViewId = 'overview' | 'console' | 'architecture' | 'note';

export type GovernanceMode = 'strict_hitl' | 'risk_based' | 'dry_run_only';

export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export type IncidentStatus =
  | 'Pending Review'
  | 'Ready to Auto-Run'
  | 'Executed'
  | 'Rejected'
  | 'Blocked'
  | 'Rolled Back';

export interface PolicyCheck {
  id: string;
  rule: string;
  outcome: 'Pass' | 'Gate' | 'Fail';
  detail: string;
}

export interface AgentIncident {
  id: string;
  title: string;
  service: string;
  source: string;
  severity: 'P1' | 'P2' | 'P3';
  riskLevel: RiskLevel;
  summary: string;
  evidence: { label: string; value: string }[];
  proposedTool: string;
  argumentsJson: string;
  dryRunDiff: string;
  rollbackCommand: string;
  targetHost: string;
  estimatedTriageSec: number;
  policyChecks: PolicyCheck[];
  hardBlocked?: boolean;
  blockReason?: string;
}

export interface IncidentRuntimeState {
  status: IncidentStatus;
  executedAt?: string;
  approver?: string;
  note?: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  incidentId: string;
  tool: string;
  actor: string;
  action: 'Auto-Executed' | 'Approved & Executed' | 'Rejected' | 'Blocked by Policy' | 'Rolled Back';
  detail: string;
}

export interface ConceptNoteSection {
  id: string;
  title: string;
  prompt: string;
  content: string;
  recommendedWords: number;
}

export interface SubmissionMeta {
  projectTitle: string;
  tagline: string;
  track: string;
  teamName: string;
  members: string;
  institution: string;
  contactEmail: string;
  targetEvent: string;
}

export interface ConsoleMetrics {
  total: number;
  executed: number;
  pending: number;
  blocked: number;
  rejected: number;
  rolledBack: number;
  avgTriageSec: number;
  auditCount: number;
}
