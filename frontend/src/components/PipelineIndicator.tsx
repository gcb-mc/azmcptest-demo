import { Check, LoaderCircle, X } from 'lucide-react';
import type { PipelineStep } from '../types';

interface PipelineIndicatorProps {
  steps: PipelineStep[];
}

const PipelineIndicator = ({ steps }: PipelineIndicatorProps) => {
  if (steps.length === 0) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-slate-700 bg-slate-800/70 p-4">
      <div className="mb-3 text-sm font-medium text-slate-200">Pipeline Progress</div>
      <div className="grid grid-cols-3 gap-3">
        {steps.map((step) => {
          const statusView =
            step.status === 'complete' ? (
              <Check className="h-4 w-4" />
            ) : step.status === 'error' ? (
              <X className="h-4 w-4" />
            ) : step.status === 'running' ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : null;

          const statusClass =
            step.status === 'complete'
              ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
              : step.status === 'error'
                ? 'border-rose-500 bg-rose-500/20 text-rose-300'
                : step.status === 'running'
                  ? 'border-blue-500 bg-blue-500/20 text-blue-300'
                  : 'border-slate-600 bg-slate-700/70 text-slate-400';

          return (
            <div key={step.agent} className="text-center">
              <div className="mb-2 flex justify-center">
                <div className={`flex h-11 w-11 items-center justify-center rounded-full border ${statusClass}`}>
                  {statusView}
                </div>
              </div>
              <div className="text-sm font-medium text-slate-200">{step.display_name}</div>
              <div className="text-xs capitalize text-slate-400">{step.status}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PipelineIndicator;
