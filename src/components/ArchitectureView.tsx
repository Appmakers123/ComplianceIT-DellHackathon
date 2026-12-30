import React, { useState } from 'react';
import { ArchitectureNodeDetail, RoadmapItem } from './architectureData';

const ARCH_NODES: ArchitectureNodeDetail[] = [
  {
    id: 'collector',
    layer: '01 · Evidence',
    title: 'Read-Only Collector',
    subtitle: 'ITSM, Probes & iDRAC Redfish Traps',
    description:
      'Pulls incident payloads, server thermal readings, certificate expiry metadata, and probe latency into a normalized context bundle using strictly read-only scoped credentials so untrusted tickets cannot mutate infrastructure.',
    dellTouchpoint: 'Dell iDRAC9 / iDRAC10 Redfish API, OpenManage Enterprise alerts',
    samplePayload: `{
  "incident_id": "INC-4014",
  "source": "idrac_redfish_trap",
  "node": "PowerEdge XE9680 (R-04)",
  "inlet_temp_c": 29.4,
  "write_credentials_attached": false
}`,
  },
  {
    id: 'planner',
    layer: '02 · Planner',
    title: 'Typed Action Planner',
    subtitle: 'Local LLM → JSON Schema Tool Call',
    description:
      'Instead of generating free-form bash scripts, a quantized local model maps collected evidence to one allowlisted MCP tool schema, computes a dry-run diff, and attaches a matching rollback command before requesting evaluation.',
    dellTouchpoint: 'Local vLLM endpoint hosted on Dell PowerEdge AI Factory servers',
    samplePayload: `{
  "tool": "k8s.workload.reschedulePod",
  "args": {
    "pod": "train-job-ckpt-19",
    "target_node": "pe-xe9680-r02"
  },
  "rollback_attached": true,
  "raw_shell_allowed": false
}`,
  },
  {
    id: 'policy',
    layer: '03 · Policy Gate',
    title: 'Deterministic OPA Engine',
    subtitle: 'RBAC, Egress & PII Rule Verification',
    description:
      'Executes outside the LLM prompt. Enforces caller permissions, environment boundaries, soft-delete retention rules, PII redaction, and production approval gates — deterministically stopping indirect prompt injection attacks like bulk exports.',
    dellTouchpoint: 'Zero-trust policy layer across datacenter and NativeEdge branch zones',
    samplePayload: `{
  "incident_id": "INC-4015",
  "policy": "dpdp_egress_guard.rego",
  "rbac_export_scope": "deny",
  "external_egress": "deny",
  "decision": "HARD_BLOCKED"
}`,
  },
  {
    id: 'executor',
    layer: '04 · Execute & Audit',
    title: 'Sandboxed Executor & Ledger',
    subtitle: 'Ephemeral Tokens & Immutable Receipts',
    description:
      'Issues short-lived, single-host execution tokens only after policy approval. Every auto-run, human approval, rejection, block, and rollback appends a timestamped receipt exportable as CSV or OpenTelemetry events.',
    dellTouchpoint: 'Enterprise SIEM, ITSM audit trails, and compliance reporting',
    samplePayload: `{
  "receipt_id": "AUD-9004",
  "incident_id": "INC-4013",
  "actor": "oncall.sre@corp.internal",
  "action": "Approved & Executed",
  "rollback_ready": true
}`,
  },
];

const ROADMAP: RoadmapItem[] = [
  {
    window: 'Hours 0–8',
    milestone: 'Typed Tool Schemas & OPA Rules',
    deliverable: '6 MCP remediation tool contracts with dry-run & rollback hooks plus deterministic policy rules.',
    owner: 'Security & Backend',
  },
  {
    window: 'Hours 8–22',
    milestone: 'Evidence Ingestion & Planner API',
    deliverable: 'Mock iDRAC Redfish & ServiceNow event intake mapped to structured JSON action proposals.',
    owner: 'AI / Systems Lead',
  },
  {
    window: 'Hours 22–36',
    milestone: 'Agent Console & Audit Ledger',
    deliverable: 'Live incident queue, diff inspector, governance mode switcher, rollback button, and CSV ledger export.',
    owner: 'Frontend & Full Team',
  },
  {
    window: 'Hours 36–48',
    milestone: 'Red-Team Testing & Pitch Polish',
    deliverable: 'Verify prompt-injection block on INC-4015, record 2-minute live walkthrough, and export PDF concept note.',
    owner: 'QA & Presenter',
  },
];

export const ArchitectureView: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>(ARCH_NODES[0].id);
  const activeNode = ARCH_NODES.find((n) => n.id === selectedId) ?? ARCH_NODES[0];

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-10 space-y-12">
      <div className="max-w-2xl space-y-2">
        <p className="text-xs font-medium text-[#0067B8]">OpsGuard Runtime Architecture</p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
          Security enforced in code, never left to the prompt
        </h1>
        <p className="text-sm leading-relaxed text-slate-600">
          Click any stage below to inspect its contract, Dell infrastructure touchpoint, and structured runtime payload.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-stretch relative">
          {ARCH_NODES.map((node, index) => {
            const isSelected = node.id === activeNode.id;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setSelectedId(node.id)}
                className={`text-left rounded-lg border p-5 transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'border-[#0067B8] bg-[#F0F7FC]'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-slate-500">{node.layer}</span>
                    {index < ARCH_NODES.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="hidden md:inline font-mono text-xs text-slate-300"
                      >
                        →
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    {node.title}
                  </h2>
                  <p className="text-xs leading-relaxed text-slate-600">{node.subtitle}</p>
                </div>
                <p
                  className={`mt-4 text-xs font-medium ${
                    isSelected ? 'text-[#0067B8]' : 'text-slate-400'
                  }`}
                >
                  {isSelected ? 'Inspecting details' : 'View contract'}
                </p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 border-t border-slate-200 pt-8">
          <div className="lg:col-span-6 space-y-4">
            <p className="font-mono text-xs text-[#0067B8]">{activeNode.layer}</p>
            <h3 className="font-display text-xl font-bold text-slate-900">{activeNode.title}</h3>
            <p className="text-sm leading-relaxed text-slate-600">{activeNode.description}</p>
            <div className="border-t border-slate-200 pt-4">
              <p className="text-xs font-medium text-slate-500">Dell Ecosystem Integration</p>
              <p className="mt-1 text-sm font-medium text-slate-900">{activeNode.dellTouchpoint}</p>
            </div>
          </div>

          <div className="lg:col-span-6">
            <p className="mb-2 text-xs font-medium text-slate-500">Representative Payload</p>
            <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
              {activeNode.samplePayload}
            </pre>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-slate-900">
            48-Hour OpsGuard Hackathon Roadmap
          </h2>
          <p className="text-xs text-slate-500">Scoped for a 3–4 member team</p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
              <tr>
                <th className="px-5 py-3.5 whitespace-nowrap">Window</th>
                <th className="px-5 py-3.5 whitespace-nowrap">Milestone</th>
                <th className="px-5 py-3.5">Deliverable</th>
                <th className="px-5 py-3.5 whitespace-nowrap">Lead Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {ROADMAP.map((row) => (
                <tr key={row.window} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-5 py-3.5 font-mono text-xs font-medium text-[#0067B8] whitespace-nowrap tabular-nums">
                    {row.window}
                  </td>
                  <td className="px-5 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                    {row.milestone}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">{row.deliverable}</td>
                  <td className="px-5 py-3.5 text-slate-500 whitespace-nowrap">{row.owner}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
