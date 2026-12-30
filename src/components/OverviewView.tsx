import React, { useState } from 'react';
import { ArrowRight, Server, Cpu } from 'lucide-react';
import { ConsoleMetrics, ViewId } from '../types/project';

const HERO_RACK_IMG = '/src/assets/images/hero_datacenter_rack_1798612248847.jpg';
const EDGE_NODE_IMG = '/src/assets/images/edge_industrial_node_1798612249814.jpg';

interface OverviewViewProps {
  metrics: ConsoleMetrics;
  onNavigate: (view: ViewId) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  metrics,
  onNavigate,
}) => {
  const [heroImgError, setHeroImgError] = useState(false);
  const [edgeImgError, setEdgeImgError] = useState(false);

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-10 md:py-14 space-y-16">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between py-1">
          <div className="space-y-6">
            <p className="text-sm font-medium text-[#0067B8]">
              Dell Hackathon 2026 · Enterprise-Ready Agent Track
            </p>
            <h1 className="font-display text-4xl sm:text-[2.85rem] font-bold leading-[1.12] tracking-tight text-slate-900">
              Autonomous IT remediation that never skips governance.
            </h1>
            <p className="max-w-[54ch] text-base leading-relaxed text-slate-600">
              OpsGuard turns noisy infrastructure and IT incident tickets into strictly typed, dry-run verified tool proposals — enforced by deterministic RBAC policies, human approval gates, and instant rollback receipts inside your own perimeter.
            </p>

            <div className="border-t border-slate-200 pt-5 grid grid-cols-2 gap-6 text-xs">
              <div>
                <p className="font-medium text-slate-900">Zero Unbounded Shell Calls</p>
                <p className="mt-1 text-slate-500 leading-relaxed">
                  Every proposed action validates against allowlisted JSON schemas before touching a host.
                </p>
              </div>
              <div>
                <p className="font-medium text-slate-900">100% On-Prem Sovereign</p>
                <p className="mt-1 text-slate-500 leading-relaxed">
                  Internal topology, tickets, and credentials never leave corporate PowerEdge servers.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-8">
            <button
              type="button"
              onClick={() => onNavigate('console')}
              className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Launch Agent Console
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('note')}
              className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Read Concept Note
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
          {!heroImgError ? (
            <img
              src={HERO_RACK_IMG}
              alt="Enterprise on-premises server aisle hosting policy-bounded OpsGuard AI agent infrastructure"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgError(true)}
              className="h-72 w-full object-cover lg:h-full"
            />
          ) : (
            <div className="flex h-72 lg:h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-[#003E73] p-8 text-center text-white">
              <Server className="h-10 w-10 text-sky-300 mb-3" aria-hidden="true" />
              <p className="font-display text-lg font-semibold">On-Premises AI Infrastructure</p>
              <p className="text-sm text-slate-300 mt-1">Policy-bounded PowerEdge fleet operations</p>
            </div>
          )}
        </div>
      </section>

      {/* Live Queue Status Strip */}
      <section className="rounded-xl border border-slate-200 bg-white px-6 py-7">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Live Prototype Queue Summary ({metrics.total} realistic enterprise incidents)
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('console')}
            className="text-xs font-medium text-[#0067B8] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open interactive console
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <p className="text-xs font-medium text-slate-500">Mean Time to Triage</p>
            <p className="mt-1.5 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
              {metrics.avgTriageSec}
              <span className="ml-1.5 text-xs font-normal text-slate-500">sec</span>
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Evidence + dry-run diff + rollback ready
            </p>
          </div>

          <div className="sm:border-l sm:border-slate-200 sm:pl-6">
            <p className="text-xs font-medium text-slate-500">Awaiting Governance Review</p>
            <p className="mt-1.5 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
              {metrics.pending}
            </p>
            <p className="mt-1 font-mono text-xs text-[#B45309] tabular-nums">
              {metrics.executed} executed · {metrics.rolledBack} rolled back
            </p>
          </div>

          <div className="lg:border-l lg:border-slate-200 lg:pl-6">
            <p className="text-xs font-medium text-slate-500">Policy Violations Blocked</p>
            <p className="mt-1.5 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
              {metrics.blocked}
            </p>
            <p className="mt-1 text-xs text-rose-700">
              Unauthorized PII export stopped deterministically
            </p>
          </div>

          <div className="sm:border-l sm:border-slate-200 sm:pl-6">
            <p className="text-xs font-medium text-slate-500">Immutable Audit Receipts</p>
            <p className="mt-1.5 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
              {metrics.auditCount}
            </p>
            <p className="mt-1 text-xs text-[#0D7A5F]">
              Exportable CSV with actor & diff hash
            </p>
          </div>
        </div>
      </section>

      {/* 3-Step Safety Loop */}
      <section className="space-y-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Why enterprise security teams trust OpsGuard over raw chatbots
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            LLMs propose actions; deterministic server-side policy decides what actually executes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 border-t border-slate-200 pt-8">
          <article className="space-y-3">
            <p className="font-mono text-xs font-medium text-[#0067B8]">01</p>
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Read-Only Evidence Gathering
            </h3>
            <p className="text-sm leading-relaxed text-slate-600">
              Pulls scoped iDRAC Redfish alerts, certificate TTLs, probe drop rates, and ticket context using zero write credentials.
            </p>
          </article>

          <article className="space-y-3">
            <p className="font-mono text-xs font-medium text-[#0067B8]">02</p>
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Dry-Run Diff & Policy Gate
            </h3>
            <p className="text-sm leading-relaxed text-slate-600">
              Evaluates every typed tool call through OPA-style RBAC, blast-radius, PII, and egress checks — blocking prompt injection before any API call fires.
            </p>
          </article>

          <article className="space-y-3">
            <p className="font-mono text-xs font-medium text-[#0067B8]">03</p>
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Verified Execution & Rollback
            </h3>
            <p className="text-sm leading-relaxed text-slate-600">
              Low-risk tasks run smoothly inside policy limits while production changes pause for human sign-off with a pinned rollback command and CSV audit trail.
            </p>
          </article>
        </div>
      </section>

      {/* Branch & Edge Operations Spotlight */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:items-stretch border-t border-slate-200 pt-12">
        <div className="lg:col-span-5 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
          {!edgeImgError ? (
            <img
              src={EDGE_NODE_IMG}
              alt="Ruggedized enterprise edge server supporting branch-level remediation and telemetry verification"
              referrerPolicy="no-referrer"
              onError={() => setEdgeImgError(true)}
              className="h-64 w-full object-cover lg:h-full"
            />
          ) : (
            <div className="flex h-64 lg:h-full w-full flex-col items-center justify-center bg-slate-100 p-8 text-center text-slate-700">
              <Cpu className="h-9 w-9 text-[#0067B8] mb-3" aria-hidden="true" />
              <p className="font-display text-base font-semibold">Remote Branch Edge Operations</p>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
          <p className="text-xs font-medium text-slate-500">
            PowerEdge · iDRAC Redfish · OpenManage · NativeEdge
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Built for core datacenter racks and remote branch switches
          </h2>
          <p className="max-w-[60ch] text-sm sm:text-base leading-relaxed text-slate-600">
            Test the full approve, reject, policy-block, and rollback workflow inside the Agent Console, inspect our deterministic runtime architecture, and export your completed 8-section Dell Hackathon Concept Note as Markdown or PDF.
          </p>
          <div className="flex flex-wrap items-center gap-6 pt-2 text-sm">
            <button
              type="button"
              onClick={() => onNavigate('architecture')}
              className="inline-flex items-center gap-1.5 font-medium text-[#0067B8] hover:underline cursor-pointer"
            >
              Inspect Architecture & 48-Hour Plan
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('note')}
              className="inline-flex items-center gap-1.5 font-medium text-slate-800 hover:underline cursor-pointer"
            >
              Edit Submission Concept Note
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
