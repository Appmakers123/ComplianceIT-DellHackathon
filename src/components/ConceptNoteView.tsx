import React, { useMemo, useState } from 'react';
import { Check, Printer, RotateCcw, RefreshCw } from 'lucide-react';
import {
  ConceptNoteSection,
  SubmissionMeta,
} from '../types/project';

interface ConceptNoteViewProps {
  meta: SubmissionMeta;
  sections: ConceptNoteSection[];
  onUpdateMeta: (patch: Partial<SubmissionMeta>) => void;
  onUpdateSection: (sectionId: string, content: string) => void;
  onSyncMetrics: () => void;
  onResetTemplate: () => void;
  onOpenExport: () => void;
}

function countWords(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export const ConceptNoteView: React.FC<ConceptNoteViewProps> = ({
  meta,
  sections,
  onUpdateMeta,
  onUpdateSection,
  onSyncMetrics,
  onResetTemplate,
  onOpenExport,
}) => {
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [syncNotice, setSyncNotice] = useState(false);

  const stats = useMemo(() => {
    const totalWords = sections.reduce((sum, s) => sum + countWords(s.content), 0);
    const completed = sections.filter((s) => countWords(s.content) >= 25).length;
    return { totalWords, completed, total: sections.length };
  }, [sections]);

  const handleSync = () => {
    onSyncMetrics();
    setSyncNotice(true);
    window.setTimeout(() => setSyncNotice(false), 2400);
  };

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-10 space-y-6">
      {/* Studio Toolbar */}
      <div className="no-print flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#0067B8]">
            Auto-saved locally · {stats.completed} of {stats.total} sections drafted · {stats.totalWords} words
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
            Hackathon Concept Note
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'edit' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Edit Draft
            </button>
            <button
              type="button"
              onClick={() => setMode('preview')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'preview' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Submission Preview
            </button>
          </div>

          <button
            type="button"
            onClick={handleSync}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {syncNotice ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#0D7A5F]" aria-hidden="true" />
                Metrics Synced
              </>
            ) : (
              <>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Sync Console Results
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* Main Split: Outline + Document */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Outline Navigation */}
        <aside className="no-print lg:col-span-3 lg:sticky lg:top-24 space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="font-display text-xs font-semibold text-slate-900">
              Submission Checklist
            </h2>
            <ul className="space-y-2.5 text-xs">
              {sections.map((section) => {
                const words = countWords(section.content);
                const done = words >= 25;
                return (
                  <li key={section.id} className="flex items-start justify-between gap-2">
                    <a
                      href={`#section-${section.id}`}
                      className="text-slate-700 hover:text-[#0067B8] transition-colors leading-snug"
                    >
                      {section.title}
                    </a>
                    <span
                      className={`font-mono shrink-0 tabular-nums ${
                        done ? 'text-[#0D7A5F]' : 'text-slate-400'
                      }`}
                    >
                      {words}w
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-slate-200 pt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={onOpenExport}
                className="w-full rounded-md bg-[#0067B8] px-3 py-2 text-xs font-medium text-white hover:bg-[#005496] transition-colors cursor-pointer"
              >
                Export Submission Files
              </button>
              <button
                type="button"
                onClick={onResetTemplate}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Restore Template Draft
              </button>
            </div>
          </div>
        </aside>

        {/* Right Paper Document */}
        <article className="print-sheet lg:col-span-9 rounded-xl border border-slate-200 bg-white p-6 sm:p-10 space-y-8">
          {mode === 'edit' ? (
            <>
              {/* Editable Submission Metadata */}
              <section className="space-y-4 border-b border-slate-200 pb-8">
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Team & Submission Details
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label htmlFor="meta-title" className="block text-xs font-medium text-slate-600 mb-1">
                      Project Title
                    </label>
                    <input
                      id="meta-title"
                      type="text"
                      value={meta.projectTitle}
                      onChange={(e) => onUpdateMeta({ projectTitle: e.target.value })}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 font-display text-base font-semibold text-slate-900 focus:border-[#0067B8]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="meta-tagline" className="block text-xs font-medium text-slate-600 mb-1">
                      One-Line Tagline
                    </label>
                    <input
                      id="meta-tagline"
                      type="text"
                      value={meta.tagline}
                      onChange={(e) => onUpdateMeta({ tagline: e.target.value })}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-[#0067B8]"
                    />
                  </div>
                  <MetaField
                    id="meta-track"
                    label="Hackathon Track"
                    value={meta.track}
                    onChange={(v) => onUpdateMeta({ track: v })}
                  />
                  <MetaField
                    id="meta-team"
                    label="Team Name"
                    value={meta.teamName}
                    onChange={(v) => onUpdateMeta({ teamName: v })}
                  />
                  <MetaField
                    id="meta-members"
                    label="Team Members"
                    value={meta.members}
                    onChange={(v) => onUpdateMeta({ members: v })}
                  />
                  <MetaField
                    id="meta-institution"
                    label="Organization / University"
                    value={meta.institution}
                    onChange={(v) => onUpdateMeta({ institution: v })}
                  />
                  <MetaField
                    id="meta-email"
                    label="Contact Email"
                    value={meta.contactEmail}
                    onChange={(v) => onUpdateMeta({ contactEmail: v })}
                  />
                  <MetaField
                    id="meta-event"
                    label="Target Event"
                    value={meta.targetEvent}
                    onChange={(v) => onUpdateMeta({ targetEvent: v })}
                  />
                </div>
              </section>

              {/* Editable Concept Note Sections */}
              <div className="space-y-8">
                {sections.map((section) => {
                  const words = countWords(section.content);
                  const rows = Math.max(4, Math.min(12, Math.ceil(section.content.length / 82) + 1));
                  return (
                    <section
                      key={section.id}
                      id={`section-${section.id}`}
                      className="print-break-avoid space-y-2 scroll-mt-24"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <label
                          htmlFor={`textarea-${section.id}`}
                          className="font-display text-base font-semibold text-slate-900"
                        >
                          {section.title}
                        </label>
                        <span className="font-mono text-xs text-slate-500 tabular-nums">
                          {words} words · target ~{section.recommendedWords}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">{section.prompt}</p>
                      <textarea
                        id={`textarea-${section.id}`}
                        rows={rows}
                        value={section.content}
                        onChange={(e) => onUpdateSection(section.id, e.target.value)}
                        className="w-full rounded-md border border-slate-300 bg-slate-50/40 px-3.5 py-3 text-[15px] leading-relaxed text-slate-900 focus:border-[#0067B8] focus:bg-white transition-colors"
                      />
                    </section>
                  );
                })}
              </div>
            </>
          ) : (
            /* Clean Formal Printable Submission Sheet */
            <div className="space-y-8">
              <header className="border-b border-slate-900 pb-6 space-y-3">
                <p className="text-xs font-medium text-[#0067B8]">
                  {meta.targetEvent} · Concept Note Submission · {meta.track}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight text-slate-900">
                  {meta.projectTitle}
                </h2>
                <p className="text-base text-slate-600">{meta.tagline}</p>

                <div className="pt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1 text-xs text-slate-600">
                  <p>
                    <strong className="font-medium text-slate-900">Team:</strong> {meta.teamName}
                  </p>
                  <p>
                    <strong className="font-medium text-slate-900">Organization:</strong> {meta.institution}
                  </p>
                  <p>
                    <strong className="font-medium text-slate-900">Members:</strong> {meta.members}
                  </p>
                  <p>
                    <strong className="font-medium text-slate-900">Contact:</strong> {meta.contactEmail}
                  </p>
                </div>
              </header>

              <div className="space-y-7">
                {sections.map((section) => (
                  <section key={section.id} className="print-break-avoid space-y-2">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      {section.title}
                    </h3>
                    <div className="text-[15px] leading-[1.68] text-slate-700 whitespace-pre-line max-w-[70ch]">
                      {section.content}
                    </div>
                  </section>
                ))}
              </div>
            </div>
          )}
        </article>
      </div>
    </div>
  );
};

const MetaField: React.FC<{
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}> = ({ id, label, value, onChange }) => (
  <div>
    <label htmlFor={id} className="block text-xs font-medium text-slate-600 mb-1">
      {label}
    </label>
    <input
      id={id}
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0067B8]"
    />
  </div>
);
