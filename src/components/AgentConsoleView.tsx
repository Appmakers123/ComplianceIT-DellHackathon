import React, { useMemo, useState } from 'react';
import {
  Check,
  X,
  RotateCcw,
  Play,
  Download,
  ArrowRight,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  GOVERNANCE_MODE_INFO,
  INITIAL_INCIDENTS,
} from '../data/opsguard';
import {
  AgentIncident,
  AuditEntry,
  ConsoleMetrics,
  GovernanceMode,
  IncidentRuntimeState,
  IncidentStatus,
} from '../types/project';

interface AgentConsoleViewProps {
  governanceMode: GovernanceMode;
  incidentStates: Record<string, IncidentRuntimeState>;
  auditLog: AuditEntry[];
  metrics: ConsoleMetrics;
  onChangeGovernanceMode: (mode: GovernanceMode) => void;
  onExecuteIncident: (incident: AgentIncident, auto?: boolean) => void;
  onRejectIncident: (incident: AgentIncident) => void;
  onRollbackIncident: (incident: AgentIncident) => void;
  onRunAutoSweep: () => void;
  onResetQueue: () => void;
  onSyncMetricsToNote: () => void;
}

function statusTextClass(status: IncidentStatus): string {
  switch (status) {
    case 'Executed':
      return 'text-[#0D7A5F]';
    case 'Ready to Auto-Run':
      return 'text-[#0067B8]';
    case 'Pending Review':
      return 'text-[#B45309]';
    case 'Blocked':
    case 'Rejected':
      return 'text-rose-700';
    case 'Rolled Back':
      return 'text-slate-600';
  }
}

export const AgentConsoleView: React.FC<AgentConsoleViewProps> = ({
  governanceMode,
  incidentStates,
  auditLog,
  metrics,
  onChangeGovernanceMode,
  onExecuteIncident,
  onRejectIncident,
  onRollbackIncident,
  onRunAutoSweep,
  onResetQueue,
  onSyncMetricsToNote,
}) => {
  const [selectedId, setSelectedId] = useState<string>(INITIAL_INCIDENTS[1].id);
  const [queueFilter, setQueueFilter] = useState<'All' | 'Actionable' | 'Resolved' | 'Blocked'>('All');
  const [syncedNotice, setSyncedNotice] = useState(false);

  const selectedIncident =
    INITIAL_INCIDENTS.find((i) => i.id === selectedId) ?? INITIAL_INCIDENTS[0];
  const selectedState = incidentStates[selectedIncident.id];

  const filteredIncidents = useMemo(() => {
    return INITIAL_INCIDENTS.filter((inc) => {
      const st = incidentStates[inc.id]?.status ?? 'Pending Review';
      if (queueFilter === 'All') return true;
      if (queueFilter === 'Actionable') {
        return st === 'Pending Review' || st === 'Ready to Auto-Run';
      }
      if (queueFilter === 'Resolved') {
        return st === 'Executed' || st === 'Rolled Back' || st === 'Rejected';
      }
      return st === 'Blocked';
    });
  }, [incidentStates, queueFilter]);

  const readyAutoCount = INITIAL_INCIDENTS.filter(
    (inc) => incidentStates[inc.id]?.status === 'Ready to Auto-Run'
  ).length;

  const canApproveOrExecute =
    governanceMode !== 'dry_run_only' &&
    !selectedIncident.hardBlocked &&
    (selectedState.status === 'Pending Review' || selectedState.status === 'Ready to Auto-Run');

  const canReject =
    !selectedIncident.hardBlocked &&
    (selectedState.status === 'Pending Review' || selectedState.status === 'Ready to Auto-Run');

  const canRollback =
    governanceMode !== 'dry_run_only' && selectedState.status === 'Executed';

  const handleSync = () => {
    onSyncMetricsToNote();
    setSyncedNotice(true);
    window.setTimeout(() => setSyncedNotice(false), 2400);
  };

  const handleExportCsv = () => {
    const headers = ['id', 'timestamp', 'incident_id', 'tool', 'actor', 'action', 'detail'];
    const rows = auditLog.map((entry) =>
      [
        entry.id,
        entry.timestamp,
        entry.incidentId,
        entry.tool,
        entry.actor,
        entry.action,
        `"${entry.detail.replace(/"/g, '""')}"`,
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'opsguard-audit-ledger.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-10 space-y-8">
      {/* Page Heading & Toolbar */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#0067B8]">Interactive Governance Workbench</p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
            Live Agent Remediation Console
          </h1>
          <p className="text-sm text-slate-600 max-w-[62ch]">
            Inspect evidence, verify deterministic policy gates, preview dry-run diffs, and approve, reject, or roll back enterprise actions with immutable audit logging.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onResetQueue}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Queue
          </button>
          <button
            type="button"
            onClick={handleSync}
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {syncedNotice ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                Synced to Concept Note
              </>
            ) : (
              <>
                Sync Results to Note
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Governance Mode Bar */}
      <section className="rounded-xl border border-slate-200 bg-white px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-slate-900">Active Governance Policy</p>
          <p className="text-xs text-slate-500">
            {GOVERNANCE_MODE_INFO[governanceMode].description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
            {(['strict_hitl', 'risk_based', 'dry_run_only'] as GovernanceMode[]).map((mode) => {
              const active = governanceMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChangeGovernanceMode(mode)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {GOVERNANCE_MODE_INFO[mode].label}
                </button>
              );
            })}
          </div>

          {readyAutoCount > 0 && governanceMode === 'risk_based' && (
            <button
              type="button"
              onClick={onRunAutoSweep}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0067B8] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#005496] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Auto-Run {readyAutoCount} Low-Risk
            </button>
          )}
        </div>
      </section>

      {/* Main Split: Incident Queue + Action Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Incident Queue */}
        <aside className="lg:col-span-5 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-2 bg-slate-50/70">
            <h2 className="font-display text-xs font-semibold text-slate-900">
              Incident Queue ({filteredIncidents.length})
            </h2>
            <div className="inline-flex items-center gap-1">
              {(['All', 'Actionable', 'Resolved', 'Blocked'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setQueueFilter(tab)}
                  className={`rounded px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    queueFilter === tab
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <ul className="divide-y divide-slate-200">
            {filteredIncidents.map((inc) => {
              const st = incidentStates[inc.id]?.status ?? 'Pending Review';
              const isSelected = inc.id === selectedIncident.id;
              return (
                <li key={inc.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(inc.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#F0F7FC]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-medium text-slate-500">
                        {inc.id} · {inc.severity} · {inc.riskLevel} Risk
                      </span>
                      <span className={`font-medium shrink-0 ${statusTextClass(st)}`}>
                        {st}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-slate-900 leading-snug">
                      {inc.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {inc.service} · {inc.source}
                    </p>
                  </button>
                </li>
              );
            })}
            {filteredIncidents.length === 0 && (
              <li className="px-4 py-10 text-center text-xs text-slate-500">
                No incidents match this filter right now.
              </li>
            )}
          </ul>
        </aside>

        {/* Right Action Inspector */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-6">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div className="space-y-1.5">
              <p className="font-mono text-xs text-slate-500">
                {selectedIncident.id} · {selectedIncident.service} · {selectedIncident.targetHost}
              </p>
              <h2 className="font-display text-xl font-bold text-slate-900">
                {selectedIncident.title}
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                {selectedIncident.summary}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className={`text-sm font-semibold ${statusTextClass(selectedState.status)}`}>
                {selectedState.status}
              </p>
              <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                Triage {selectedIncident.estimatedTriageSec}s
              </p>
            </div>
          </header>

          {selectedIncident.hardBlocked && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 flex items-start gap-3">
              <ShieldAlert className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs leading-relaxed text-rose-900">
                <p className="font-semibold">Deterministic Policy Block</p>
                <p className="mt-0.5">{selectedIncident.blockReason}</p>
              </div>
            </div>
          )}

          {selectedState.status === 'Executed' && selectedState.executedAt && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-4 py-3 flex items-start gap-3">
              <ShieldCheck className="h-4 w-4 text-[#0D7A5F] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs leading-relaxed text-slate-800">
                <p className="font-semibold text-[#0D7A5F]">
                  Executed by {selectedState.approver} at {selectedState.executedAt}
                </p>
                <p className="mt-0.5 text-slate-600">
                  Rollback command remains pinned and ready if post-execution health checks drift.
                </p>
              </div>
            </div>
          )}

          {/* Evidence Collected */}
          <div className="space-y-2.5">
            <h3 className="font-display text-xs font-semibold text-slate-900">
              01. Read-Only Evidence Collected
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 rounded-lg border border-slate-200 bg-slate-50/50 p-4 text-xs">
              {selectedIncident.evidence.map((item) => (
                <div key={item.label}>
                  <span className="text-slate-500 block">{item.label}</span>
                  <span className="font-medium text-slate-900">{item.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Proposed Typed Tool Call & Dry-Run Diff */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-xs font-semibold text-slate-900">
                02. Proposed Typed Tool Call & Dry-Run Diff
              </h3>
              <span className="font-mono text-[11px] font-medium text-[#0067B8]">
                {selectedIncident.proposedTool}()
              </span>
            </div>

            <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-slate-100">
              {selectedIncident.argumentsJson}
            </pre>

            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs leading-relaxed text-slate-800 whitespace-pre-wrap">
              {selectedIncident.dryRunDiff}
            </div>

            <p className="text-xs text-slate-500">
              <span className="font-medium text-slate-700">Rollback command:</span>{' '}
              <span className="font-mono text-[11px] text-slate-700">
                {selectedIncident.rollbackCommand}
              </span>
            </p>
          </div>

          {/* Deterministic Policy Checks */}
          <div className="space-y-2.5">
            <h3 className="font-display text-xs font-semibold text-slate-900">
              03. Deterministic Policy Checks
            </h3>
            <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200">
              {selectedIncident.policyChecks.map((check) => (
                <li
                  key={check.id}
                  className="px-4 py-2.5 flex items-start justify-between gap-4 text-xs"
                >
                  <div>
                    <p className="font-medium text-slate-900">{check.rule}</p>
                    <p className="text-slate-500 mt-0.5">{check.detail}</p>
                  </div>
                  <span
                    className={`font-mono font-medium shrink-0 ${
                      check.outcome === 'Pass'
                        ? 'text-[#0D7A5F]'
                        : check.outcome === 'Gate'
                          ? 'text-[#B45309]'
                          : 'text-rose-700'
                    }`}
                  >
                    {check.outcome}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={!canApproveOrExecute}
                onClick={() => onExecuteIncident(selectedIncident, false)}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#0067B8] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#005496] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Approve & Execute
              </button>
              <button
                type="button"
                disabled={!canReject}
                onClick={() => onRejectIncident(selectedIncident)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Reject
              </button>
              {canRollback && (
                <button
                  type="button"
                  onClick={() => onRollbackIncident(selectedIncident)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Run Rollback
                </button>
              )}
            </div>

            {governanceMode === 'dry_run_only' && (
              <p className="text-xs font-medium text-slate-500">
                Execution disabled in Dry-Run Only mode
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Immutable Audit Ledger */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Immutable Audit Ledger ({auditLog.length} receipts)
            </h2>
            <p className="text-xs text-slate-500">
              Every policy block, approval, execution, rejection, and rollback appends a timestamped receipt.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="font-mono tabular-nums">
              {metrics.executed} executed · {metrics.blocked} blocked · {metrics.rolledBack} rolled back
            </span>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Receipt</th>
                <th className="px-4 py-3 whitespace-nowrap">Time</th>
                <th className="px-4 py-3 whitespace-nowrap">Incident</th>
                <th className="px-4 py-3 whitespace-nowrap">Tool</th>
                <th className="px-4 py-3 whitespace-nowrap">Actor</th>
                <th className="px-4 py-3 whitespace-nowrap">Action</th>
                <th className="px-4 py-3 min-w-[200px]">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {auditLog.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-500 whitespace-nowrap">
                    {entry.id}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                    {entry.timestamp}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                    {entry.incidentId}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                    {entry.tool}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-slate-600 whitespace-nowrap">
                    {entry.actor}
                  </td>
                  <td className="px-4 py-2.5 text-xs font-medium whitespace-nowrap">
                    <span
                      className={
                        entry.action === 'Blocked by Policy' || entry.action === 'Rejected'
                          ? 'text-rose-700'
                          : entry.action === 'Rolled Back'
                            ? 'text-slate-600'
                            : 'text-[#0D7A5F]'
                      }
                    >
                      {entry.action}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-slate-600">{entry.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
