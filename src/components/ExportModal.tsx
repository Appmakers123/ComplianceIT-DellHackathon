import React, { useMemo, useState } from 'react';
import { X, Copy, Check, FileText, Printer, FileJson } from 'lucide-react';
import {
  AuditEntry,
  ConceptNoteSection,
  ConsoleMetrics,
  SubmissionMeta,
} from '../types/project';

interface ExportModalProps {
  open: boolean;
  meta: SubmissionMeta;
  sections: ConceptNoteSection[];
  metrics: ConsoleMetrics;
  auditLog: AuditEntry[];
  onClose: () => void;
}

function buildMarkdown(meta: SubmissionMeta, sections: ConceptNoteSection[]): string {
  const header = [
    `# ${meta.projectTitle}`,
    '',
    `> ${meta.tagline}`,
    '',
    `- **Event:** ${meta.targetEvent}`,
    `- **Track:** ${meta.track}`,
    `- **Team:** ${meta.teamName} (${meta.members})`,
    `- **Organization:** ${meta.institution}`,
    `- **Contact:** ${meta.contactEmail}`,
    '',
    '---',
    '',
  ].join('\n');

  const body = sections
    .map((s) => `## ${s.title}\n\n${s.content.trim()}`)
    .join('\n\n');

  return `${header}${body}\n`;
}

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  meta,
  sections,
  metrics,
  auditLog,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  const markdown = useMemo(() => buildMarkdown(meta, sections), [meta, sections]);

  if (!open) return null;

  const slug = meta.projectTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 42) || 'opsguard-concept-note';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = markdown;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadJson = () => {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        meta,
        sections,
        consoleMetrics: metrics,
        auditReceiptsCount: auditLog.length,
        auditLog,
      },
      null,
      2
    );
    downloadFile(`${slug}.json`, payload, 'application/json;charset=utf-8');
  };

  const handlePrint = () => {
    onClose();
    window.setTimeout(() => window.print(), 180);
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="export-modal-title" className="font-display text-lg font-bold text-slate-900">
              Export Concept Note
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Ready to upload or paste directly into your Dell Hackathon submission portal.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => downloadFile(`${slug}.md`, markdown, 'text/markdown;charset=utf-8')}
            className="flex items-center gap-3 rounded-lg border border-slate-200 p-3.5 text-left hover:border-[#0067B8] hover:bg-[#F0F7FC] transition-colors cursor-pointer"
          >
            <FileText className="h-5 w-5 text-[#0067B8] shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-slate-900">Markdown (.md)</p>
              <p className="text-xs text-slate-500">Ideal for GitHub & Notion</p>
            </div>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-3 rounded-lg border border-slate-200 p-3.5 text-left hover:border-[#0067B8] hover:bg-[#F0F7FC] transition-colors cursor-pointer"
          >
            {copied ? (
              <Check className="h-5 w-5 text-[#0D7A5F] shrink-0" aria-hidden="true" />
            ) : (
              <Copy className="h-5 w-5 text-[#0067B8] shrink-0" aria-hidden="true" />
            )}
            <div>
              <p className="text-sm font-medium text-slate-900">
                {copied ? 'Copied Brief' : 'Copy Text'}
              </p>
              <p className="text-xs text-slate-500">Paste into portal forms</p>
            </div>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-3 rounded-lg border border-slate-200 p-3.5 text-left hover:border-[#0067B8] hover:bg-[#F0F7FC] transition-colors cursor-pointer"
          >
            <Printer className="h-5 w-5 text-[#0067B8] shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-slate-900">Print / Save PDF</p>
              <p className="text-xs text-slate-500">Formatted formal brief</p>
            </div>
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="flex items-center gap-3 rounded-lg border border-slate-200 p-3.5 text-left hover:border-[#0067B8] hover:bg-[#F0F7FC] transition-colors cursor-pointer"
          >
            <FileJson className="h-5 w-5 text-[#0067B8] shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-slate-900">JSON Backup</p>
              <p className="text-xs text-slate-500">Concept note + audit log</p>
            </div>
          </button>
        </div>

        <div className="border-t border-slate-200 pt-4 flex items-center justify-between text-xs text-slate-500">
          <span>
            {sections.length} sections · {markdown.trim().split(/\s+/).length} total words
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
