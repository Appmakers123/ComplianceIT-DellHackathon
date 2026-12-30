import { useEffect, useMemo, useState } from 'react';
import { Header } from './components/Header';
import { OverviewView } from './components/OverviewView';
import { AgentConsoleView } from './components/AgentConsoleView';
import { ArchitectureView } from './components/ArchitectureView';
import { ConceptNoteView } from './components/ConceptNoteView';
import { ExportModal } from './components/ExportModal';
import {
  DEFAULT_META,
  DEFAULT_SECTIONS,
  GOVERNANCE_MODE_INFO,
  INITIAL_INCIDENTS,
  PROJECT_BRAND,
  deriveInitialStatus,
} from './data/opsguard';
import {
  AgentIncident,
  AuditEntry,
  ConceptNoteSection,
  ConsoleMetrics,
  GovernanceMode,
  IncidentRuntimeState,
  SubmissionMeta,
  ViewId,
} from './types/project';

const STORAGE_KEY = 'opsguard-enterprise-agent-v1';

interface PersistedState {
  meta: SubmissionMeta;
  sections: ConceptNoteSection[];
  governanceMode: GovernanceMode;
}

function nowTimeLabel(): string {
  const now = new Date();
  return now.toTimeString().slice(0, 8);
}

function buildInitialStates(mode: GovernanceMode): Record<string, IncidentRuntimeState> {
  const states: Record<string, IncidentRuntimeState> = {};
  for (const inc of INITIAL_INCIDENTS) {
    states[inc.id] = {
      status: deriveInitialStatus(inc, mode),
    };
  }
  return states;
}

function buildInitialAuditLog(): AuditEntry[] {
  return [
    {
      id: 'AUD-1001',
      timestamp: '09:12:04',
      incidentId: 'INC-4015',
      tool: 'dw.table.bulkExportExternal',
      actor: 'opa-policy-engine',
      action: 'Blocked by Policy',
      detail: 'Denied unmasked PII export and external unsigned egress (DPDP-04).',
    },
  ];
}

function loadPersisted(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        meta: { ...DEFAULT_META },
        sections: DEFAULT_SECTIONS.map((s) => ({ ...s })),
        governanceMode: 'risk_based',
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      meta: parsed.meta ?? { ...DEFAULT_META },
      sections:
        Array.isArray(parsed.sections) && parsed.sections.length > 0
          ? parsed.sections
          : DEFAULT_SECTIONS.map((s) => ({ ...s })),
      governanceMode: parsed.governanceMode ?? 'risk_based',
    };
  } catch {
    return {
      meta: { ...DEFAULT_META },
      sections: DEFAULT_SECTIONS.map((s) => ({ ...s })),
      governanceMode: 'risk_based',
    };
  }
}

export default function App() {
  const [initial] = useState<PersistedState>(() => loadPersisted());
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [meta, setMeta] = useState<SubmissionMeta>(initial.meta);
  const [sections, setSections] = useState<ConceptNoteSection[]>(initial.sections);
  const [governanceMode, setGovernanceMode] = useState<GovernanceMode>(initial.governanceMode);
  const [incidentStates, setIncidentStates] = useState<Record<string, IncidentRuntimeState>>(() =>
    buildInitialStates(initial.governanceMode)
  );
  const [auditLog, setAuditLog] = useState<AuditEntry[]>(() => buildInitialAuditLog());
  const [receiptCounter, setReceiptCounter] = useState<number>(1002);
  const [exportOpen, setExportOpen] = useState(false);

  useEffect(() => {
    try {
      const payload: PersistedState = { meta, sections, governanceMode };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota restrictions
    }
  }, [meta, sections, governanceMode]);

  const metrics: ConsoleMetrics = useMemo(() => {
    const statuses = INITIAL_INCIDENTS.map(
      (inc) => incidentStates[inc.id]?.status ?? 'Pending Review'
    );
    const avgTriageSec = Math.round(
      INITIAL_INCIDENTS.reduce((sum, inc) => sum + inc.estimatedTriageSec, 0) /
        INITIAL_INCIDENTS.length
    );

    return {
      total: INITIAL_INCIDENTS.length,
      executed: statuses.filter((s) => s === 'Executed').length,
      pending: statuses.filter((s) => s === 'Pending Review' || s === 'Ready to Auto-Run').length,
      blocked: statuses.filter((s) => s === 'Blocked').length,
      rejected: statuses.filter((s) => s === 'Rejected').length,
      rolledBack: statuses.filter((s) => s === 'Rolled Back').length,
      avgTriageSec,
      auditCount: auditLog.length,
    };
  }, [incidentStates, auditLog.length]);

  const appendReceipt = (
    incident: AgentIncident,
    actor: string,
    action: AuditEntry['action'],
    detail: string
  ) => {
    setReceiptCounter((prev) => {
      const id = `AUD-${prev}`;
      const entry: AuditEntry = {
        id,
        timestamp: nowTimeLabel(),
        incidentId: incident.id,
        tool: incident.proposedTool,
        actor,
        action,
        detail,
      };
      setAuditLog((log) => [entry, ...log]);
      return prev + 1;
    });
  };

  const handleChangeGovernanceMode = (nextMode: GovernanceMode) => {
    setGovernanceMode(nextMode);
    setIncidentStates((prev) => {
      const updated: Record<string, IncidentRuntimeState> = {};
      for (const inc of INITIAL_INCIDENTS) {
        const cur = prev[inc.id];
        if (
          cur &&
          (cur.status === 'Executed' || cur.status === 'Rejected' || cur.status === 'Rolled Back')
        ) {
          updated[inc.id] = cur;
        } else {
          updated[inc.id] = { status: deriveInitialStatus(inc, nextMode) };
        }
      }
      return updated;
    });
  };

  const handleExecuteIncident = (incident: AgentIncident, auto = false) => {
    if (incident.hardBlocked || governanceMode === 'dry_run_only') return;
    const timestamp = nowTimeLabel();
    const actor = auto ? 'opsguard-policy-auto' : 'oncall.sre@corp.internal';
    setIncidentStates((prev) => ({
      ...prev,
      [incident.id]: {
        status: 'Executed',
        executedAt: timestamp,
        approver: actor,
      },
    }));
    appendReceipt(
      incident,
      actor,
      auto ? 'Auto-Executed' : 'Approved & Executed',
      `Applied on ${incident.targetHost}; rollback command pinned.`
    );
  };

  const handleRejectIncident = (incident: AgentIncident) => {
    if (incident.hardBlocked) return;
    setIncidentStates((prev) => ({
      ...prev,
      [incident.id]: {
        status: 'Rejected',
        approver: 'oncall.sre@corp.internal',
      },
    }));
    appendReceipt(
      incident,
      'oncall.sre@corp.internal',
      'Rejected',
      `Proposal dismissed by operator; zero changes applied to ${incident.targetHost}.`
    );
  };

  const handleRollbackIncident = (incident: AgentIncident) => {
    if (governanceMode === 'dry_run_only') return;
    setIncidentStates((prev) => ({
      ...prev,
      [incident.id]: {
        status: 'Rolled Back',
        approver: 'oncall.sre@corp.internal',
      },
    }));
    appendReceipt(
      incident,
      'oncall.sre@corp.internal',
      'Rolled Back',
      `Executed rollback: ${incident.rollbackCommand}`
    );
  };

  const handleRunAutoSweep = () => {
    if (governanceMode !== 'risk_based') return;
    const eligible = INITIAL_INCIDENTS.filter(
      (inc) => incidentStates[inc.id]?.status === 'Ready to Auto-Run'
    );
    const timestamp = nowTimeLabel();
    if (eligible.length === 0) return;

    setIncidentStates((prev) => {
      const next = { ...prev };
      for (const inc of eligible) {
        next[inc.id] = {
          status: 'Executed',
          executedAt: timestamp,
          approver: 'opsguard-policy-auto',
        };
      }
      return next;
    });

    setReceiptCounter((prevCounter) => {
      const entries: AuditEntry[] = eligible.map((inc, idx) => ({
        id: `AUD-${prevCounter + idx}`,
        timestamp,
        incidentId: inc.id,
        tool: inc.proposedTool,
        actor: 'opsguard-policy-auto',
        action: 'Auto-Executed',
        detail: `Low-risk policy matched; applied on ${inc.targetHost} with rollback pinned.`,
      }));
      setAuditLog((log) => [...entries.reverse(), ...log]);
      return prevCounter + eligible.length;
    });
  };

  const handleResetQueue = () => {
    setIncidentStates(buildInitialStates(governanceMode));
    setAuditLog(buildInitialAuditLog());
    setReceiptCounter(1002);
  };

  const handleUpdateMeta = (patch: Partial<SubmissionMeta>) => {
    setMeta((prev) => ({ ...prev, ...patch }));
  };

  const handleUpdateSection = (sectionId: string, content: string) => {
    setSections((prev) =>
      prev.map((s) => (s.id === sectionId ? { ...s, content } : s))
    );
  };

  const handleSyncMetricsToNote = () => {
    const modeLabel = GOVERNANCE_MODE_INFO[governanceMode].label;
    const generated = [
      `Evaluated on the interactive ${metrics.total}-incident OpsGuard prototype queue (${modeLabel} mode):`,
      `- Mean Time to Triage: ${metrics.avgTriageSec} seconds from alert intake to verified dry-run diff and rollback plan`,
      `- Current Queue Outcomes: ${metrics.executed} executed, ${metrics.pending} awaiting review, ${metrics.rejected} rejected, ${metrics.rolledBack} rolled back`,
      `- Policy Safety Rate: ${metrics.blocked} critical violation blocked deterministically prior to tool invocation (INC-4015)`,
      `- Immutable Audit Trail: ${metrics.auditCount} timestamped receipts available for CSV export`,
      '',
      'Validation Plan: Replay 50 historical IT tickets plus 15 adversarial prompt-injection payloads to verify tool-argument accuracy, zero unauthorized egress, and rollback reliability.',
    ].join('\n');

    setSections((prev) =>
      prev.map((s) => (s.id === 'impact_metrics' ? { ...s, content: generated } : s))
    );
  };

  const handleResetConceptNote = () => {
    setMeta({ ...DEFAULT_META });
    setSections(DEFAULT_SECTIONS.map((s) => ({ ...s })));
  };

  const handleSelectView = (view: ViewId) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FA] text-slate-900">
      <Header
        activeView={activeView}
        brandLabel={PROJECT_BRAND}
        onSelectView={handleSelectView}
        onOpenExport={() => setExportOpen(true)}
      />

      <main className="flex-1 no-print">
        {activeView === 'overview' && (
          <OverviewView metrics={metrics} onNavigate={handleSelectView} />
        )}
        {activeView === 'console' && (
          <AgentConsoleView
            governanceMode={governanceMode}
            incidentStates={incidentStates}
            auditLog={auditLog}
            metrics={metrics}
            onChangeGovernanceMode={handleChangeGovernanceMode}
            onExecuteIncident={handleExecuteIncident}
            onRejectIncident={handleRejectIncident}
            onRollbackIncident={handleRollbackIncident}
            onRunAutoSweep={handleRunAutoSweep}
            onResetQueue={handleResetQueue}
            onSyncMetricsToNote={handleSyncMetricsToNote}
          />
        )}
        {activeView === 'architecture' && <ArchitectureView />}
        {activeView === 'note' && (
          <ConceptNoteView
            meta={meta}
            sections={sections}
            onUpdateMeta={handleUpdateMeta}
            onUpdateSection={handleUpdateSection}
            onSyncMetrics={handleSyncMetricsToNote}
            onResetTemplate={handleResetConceptNote}
            onOpenExport={() => setExportOpen(true)}
          />
        )}
      </main>

      {/* Formal Printable Sheet */}
      <section className="hidden print-only p-8 bg-white text-slate-900 space-y-6">
        <header className="border-b border-slate-900 pb-5 space-y-2">
          <p className="text-xs font-medium text-[#0067B8]">
            {meta.targetEvent} · Concept Note Submission · {meta.track}
          </p>
          <h1 className="font-display text-2xl font-bold leading-tight text-slate-900">
            {meta.projectTitle}
          </h1>
          <p className="text-sm text-slate-600">{meta.tagline}</p>
          <div className="pt-2 grid grid-cols-2 gap-x-8 gap-y-1 text-xs text-slate-700">
            <p><strong className="font-semibold">Team:</strong> {meta.teamName}</p>
            <p><strong className="font-semibold">Organization:</strong> {meta.institution}</p>
            <p><strong className="font-semibold">Members:</strong> {meta.members}</p>
            <p><strong className="font-semibold">Contact:</strong> {meta.contactEmail}</p>
          </div>
        </header>

        <div className="space-y-5">
          {sections.map((section) => (
            <div key={section.id} className="print-break-avoid space-y-1.5">
              <h2 className="font-display text-sm font-bold text-slate-900">{section.title}</h2>
              <p className="text-[13px] leading-relaxed text-slate-800 whitespace-pre-line">
                {section.content}
              </p>
            </div>
          ))}
        </div>
      </section>

      <footer className="no-print border-t border-slate-200 bg-white mt-16">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6 py-6 text-xs text-slate-500">
          <p>
            {PROJECT_BRAND} · Enterprise-Ready Agent · Draft saved automatically in your browser
          </p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => handleSelectView('console')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Agent Console
            </button>
            <button
              type="button"
              onClick={() => handleSelectView('note')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Concept Note
            </button>
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Export
            </button>
          </div>
        </div>
      </footer>

      <ExportModal
        open={exportOpen}
        meta={meta}
        sections={sections}
        metrics={metrics}
        auditLog={auditLog}
        onClose={() => setExportOpen(false)}
      />
    </div>
  );
}
