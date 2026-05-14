import { AlertTriangle, CheckCircle2, Server, TicketCheck } from 'lucide-react';
import type { Message } from '../types';

interface ResultsPanelProps {
  latestMessage?: Message;
}

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

const safeJsonParse = (value: string): JsonValue | null => {
  try {
    return JSON.parse(value) as JsonValue;
  } catch {
    return null;
  }
};

const normalizeLineItems = (content: string) =>
  content
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*•]\s*/, '').trim())
    .filter(Boolean);

const extractSeverity = (text: string) => {
  const normalized = text.toLowerCase();
  if (normalized.includes('critical') || normalized.includes('high')) {
    return 'high';
  }
  if (normalized.includes('medium') || normalized.includes('warning')) {
    return 'medium';
  }
  return 'low';
};

const severityClasses: Record<string, string> = {
  high: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  medium: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  low: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
};

const renderAdvisor = (content: string) => {
  const parsed = safeJsonParse(content);
  const recommendations = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { recommendations?: JsonValue[] }).recommendations)
      ? ((parsed as { recommendations?: JsonValue[] }).recommendations ?? [])
      : normalizeLineItems(content);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
        <AlertTriangle className="h-4 w-4 text-blue-300" /> Recommendations
      </div>
      {recommendations.length === 0 ? (
        <p className="text-sm text-slate-400">No advisor recommendations were detected.</p>
      ) : (
        recommendations.map((item, index) => {
          const text = typeof item === 'string' ? item : JSON.stringify(item, null, 2);
          const severity = extractSeverity(text);

          return (
            <div key={`${text}-${index}`} className="rounded-2xl border border-slate-700 bg-slate-800/70 p-3">
              <div className="mb-2">
                <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium uppercase tracking-[0.14em] ${severityClasses[severity]}`}>
                  {severity}
                </span>
              </div>
              <p className="text-sm leading-6 text-slate-200">{text}</p>
            </div>
          );
        })
      )}
    </div>
  );
};

const renderVmTable = (content: string) => {
  const parsed = safeJsonParse(content);
  const rows = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object'
      ? [parsed]
      : normalizeLineItems(content).map((line) => {
          const [key, ...rest] = line.split(':');
          return { field: key, value: rest.join(':').trim() };
        });

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
        <Server className="h-4 w-4 text-blue-300" /> VM Recommendation
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-700">
        <table className="min-w-full divide-y divide-slate-700 text-sm">
          <tbody className="divide-y divide-slate-700 bg-slate-800/70">
            {rows.map((row, index) => {
              const record = typeof row === 'object' && row !== null ? row : { value: row };
              const entries = Object.entries(record);

              return entries.map(([key, value], entryIndex) => (
                <tr key={`${index}-${key}-${entryIndex}`}>
                  <td className="w-1/3 bg-slate-900/70 px-3 py-2 font-medium text-slate-300">{key}</td>
                  <td className="px-3 py-2 text-slate-100">{String(value)}</td>
                </tr>
              ));
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const renderTicket = (content: string) => {
  const parsed = safeJsonParse(content);
  const fields =
    parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? Object.entries(parsed)
      : normalizeLineItems(content).map((line) => {
          const [key, ...rest] = line.split(':');
          return [key || 'detail', rest.join(':').trim() || line] as const;
        });

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
        <TicketCheck className="h-4 w-4 text-blue-300" /> Ticket Details
      </div>
      <div className="rounded-3xl border border-slate-700 bg-slate-800/70 p-4 shadow-lg shadow-slate-950/20">
        <div className="mb-4 flex items-center gap-2 text-emerald-300">
          <CheckCircle2 className="h-5 w-5" />
          <span className="font-medium">ServiceNow payload ready</span>
        </div>
        <div className="space-y-3 text-sm">
          {fields.map(([key, value]) => (
            <div key={key} className="rounded-2xl bg-slate-900/60 px-3 py-2">
              <div className="mb-1 text-xs uppercase tracking-[0.14em] text-slate-500">{key}</div>
              <div className="whitespace-pre-wrap text-slate-100">{String(value)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const ResultsPanel = ({ latestMessage }: ResultsPanelProps) => {
  return (
    <aside className="flex min-h-[300px] flex-col rounded-3xl border border-slate-700 bg-slate-800/80 p-5 shadow-2xl shadow-slate-950/30">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-100">Structured Results</h2>
        <p className="text-sm text-slate-400">The latest assistant response is parsed into a demo-friendly summary view.</p>
      </div>

      {!latestMessage ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-3xl border border-dashed border-slate-700 bg-slate-900/40 p-6 text-center">
          <div className="mb-3 rounded-full bg-blue-500/10 p-3 text-blue-300">
            <TicketCheck className="h-6 w-6" />
          </div>
          <p className="text-sm leading-6 text-slate-400">
            Send a message or run the full pipeline to populate recommendations, VM sizing details, or ticket metadata here.
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          <div className="mb-4 rounded-2xl border border-slate-700 bg-slate-900/50 px-4 py-3">
            <div className="text-xs uppercase tracking-[0.16em] text-slate-500">Source Agent</div>
            <div className="mt-1 text-sm font-medium text-blue-300">{latestMessage.agent ?? 'assistant'}</div>
          </div>

          {latestMessage.agent === 'advisor'
            ? renderAdvisor(latestMessage.content)
            : latestMessage.agent === 'vm-selection'
              ? renderVmTable(latestMessage.content)
              : latestMessage.agent === 'ticket'
                ? renderTicket(latestMessage.content)
                : (
                  <div className="rounded-3xl border border-slate-700 bg-slate-900/50 p-4">
                    <pre className="whitespace-pre-wrap text-sm leading-6 text-slate-200">{latestMessage.content}</pre>
                  </div>
                )}
        </div>
      )}
    </aside>
  );
};

export default ResultsPanel;
