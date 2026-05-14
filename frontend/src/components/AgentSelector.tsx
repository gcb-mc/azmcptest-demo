import { Bot, CircleAlert, Layers3, Play, Server, TicketPlus } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Agent, PipelineStep } from '../types';

interface AgentSelectorProps {
  agents: Agent[];
  selectedAgent: string;
  onSelectAgent: (agentId: string) => void;
  onRunPipeline: () => void;
  pipelineSteps: PipelineStep[];
  pipelineRunning: boolean;
  disabled?: boolean;
}

const iconMap: Record<string, LucideIcon> = {
  advisor: CircleAlert,
  'vm-selection': Server,
  ticket: TicketPlus,
};

const statusClasses: Record<PipelineStep['status'], string> = {
  pending: 'bg-slate-500/60',
  running: 'bg-blue-500 animate-pulse',
  complete: 'bg-emerald-500',
  error: 'bg-rose-500',
};

const AgentSelector = ({
  agents,
  selectedAgent,
  onSelectAgent,
  onRunPipeline,
  pipelineSteps,
  pipelineRunning,
  disabled = false,
}: AgentSelectorProps) => {
  return (
    <aside className="flex min-h-[300px] flex-col rounded-3xl border border-slate-700 bg-slate-800/80 p-4 shadow-2xl shadow-slate-950/30">
      <div className="mb-4 flex items-center gap-3">
        <div className="rounded-2xl bg-blue-500/15 p-2 text-blue-400">
          <Bot className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-lg font-semibold">Agent Console</h1>
          <p className="text-sm text-slate-400">Choose an agent or run the full workflow.</p>
        </div>
      </div>

      <div className="space-y-3">
        {agents.map((agent) => {
          const Icon = iconMap[agent.id] ?? Layers3;
          const active = agent.id === selectedAgent;

          return (
            <button
              key={agent.id}
              className={`w-full rounded-2xl border p-4 text-left transition-all ${
                active
                  ? 'border-blue-500 bg-blue-500/10 shadow-lg shadow-blue-950/30'
                  : 'border-slate-700 bg-slate-700/60 hover:border-slate-500 hover:bg-slate-700'
              }`}
              disabled={disabled}
              onClick={() => onSelectAgent(agent.id)}
              type="button"
            >
              <div className="mb-3 flex items-center gap-3">
                <div className={`rounded-xl p-2 ${active ? 'bg-blue-500/20 text-blue-300' : 'bg-slate-600 text-slate-200'}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-medium text-slate-100">{agent.display_name}</div>
                  <div className="text-xs uppercase tracking-[0.18em] text-slate-400">{agent.id}</div>
                </div>
              </div>
              <p className="text-sm text-slate-300">{agent.description}</p>
            </button>
          );
        })}
      </div>

      <button
        className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-500 via-cyan-500 to-emerald-500 px-4 py-3 font-medium text-white shadow-lg shadow-blue-950/40 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={disabled}
        onClick={onRunPipeline}
        type="button"
      >
        <Play className="h-4 w-4" />
        Run Full Pipeline
      </button>

      <div className="mt-6 flex-1 rounded-2xl border border-slate-700 bg-slate-900/50 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-200">Pipeline Steps</h2>
          <span className={`text-xs ${pipelineRunning ? 'text-blue-400' : 'text-slate-500'}`}>
            {pipelineRunning ? 'Running' : 'Idle'}
          </span>
        </div>

        {pipelineSteps.length === 0 ? (
          <p className="text-sm text-slate-500">Run the pipeline to watch each agent progress in sequence.</p>
        ) : (
          <div className="space-y-3">
            {pipelineSteps.map((step) => (
              <div key={step.agent} className="rounded-xl border border-slate-700 bg-slate-800/70 p-3">
                <div className="flex items-center gap-3">
                  <span className={`h-2.5 w-2.5 rounded-full ${statusClasses[step.status]}`} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-slate-200">{step.display_name}</div>
                    <div className="text-xs capitalize text-slate-400">{step.status}</div>
                  </div>
                </div>
                {step.error ? <p className="mt-2 text-xs text-rose-300">{step.error}</p> : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
};

export default AgentSelector;
