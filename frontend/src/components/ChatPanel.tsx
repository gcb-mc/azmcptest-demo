import { useEffect, useMemo, useRef } from 'react';
import type { FormEvent } from 'react';
import { Bot, LoaderCircle, SendHorizontal } from 'lucide-react';
import PipelineIndicator from './PipelineIndicator';
import type { Agent, Message, PipelineStep } from '../types';

interface ChatPanelProps {
  agents: Agent[];
  selectedAgent?: Agent;
  messages: Message[];
  loading: boolean;
  error: string | null;
  draft: string;
  onDraftChange: (value: string) => void;
  onSend: () => void;
  pipelineSteps: PipelineStep[];
}

const ChatPanel = ({
  agents,
  selectedAgent,
  messages,
  loading,
  error,
  draft,
  onDraftChange,
  onSend,
  pipelineSteps,
}: ChatPanelProps) => {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, pipelineSteps]);

  const agentLabels = useMemo(
    () =>
      agents.reduce<Record<string, string>>((accumulator, agent) => {
        accumulator[agent.id] = agent.display_name;
        return accumulator;
      }, {}),
    [agents],
  );

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void onSend();
  };

  return (
    <section className="flex min-h-[600px] flex-col rounded-3xl border border-slate-700 bg-slate-800/80 shadow-2xl shadow-slate-950/30">
      <header className="flex items-center justify-between border-b border-slate-700 px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Conversation</h2>
          <p className="text-sm text-slate-400">
            {selectedAgent ? `Currently chatting with ${selectedAgent.display_name}` : 'Select an agent to begin'}
          </p>
        </div>
        {selectedAgent ? (
          <span className="rounded-full border border-blue-500/40 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-300">
            {selectedAgent.display_name}
          </span>
        ) : null}
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
        {pipelineSteps.length > 0 ? <PipelineIndicator steps={pipelineSteps} /> : null}

        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center rounded-3xl border border-dashed border-slate-700 bg-slate-900/40 px-8 py-16 text-center">
            <div className="mb-4 rounded-full bg-blue-500/10 p-4 text-blue-300">
              <Bot className="h-8 w-8" />
            </div>
            <h3 className="text-xl font-semibold text-slate-100">Start your demo conversation</h3>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
              Ask a single agent for a direct answer or run the full pipeline to chain Azure Advisor, VM Selection, and Service Ticket together.
            </p>
          </div>
        ) : (
          messages.map((message) => {
            const isUser = message.role === 'user';
            const label = message.agent ? agentLabels[message.agent] ?? message.agent : 'Assistant';

            return (
              <div key={message.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[80%] rounded-3xl px-4 py-3 shadow-lg ${
                    isUser
                      ? 'rounded-br-md bg-blue-500 text-white shadow-blue-950/30'
                      : 'rounded-bl-md border border-slate-700 bg-slate-700/80 text-slate-100 shadow-slate-950/30'
                  }`}
                >
                  {!isUser ? (
                    <div className="mb-2 inline-flex rounded-full border border-slate-600 bg-slate-800 px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-blue-300">
                      {label}
                    </div>
                  ) : null}
                  <p className="whitespace-pre-wrap text-sm leading-6">{message.content}</p>
                  <div className={`mt-2 text-[11px] ${isUser ? 'text-blue-100/80' : 'text-slate-400'}`}>
                    {new Date(message.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {loading ? (
          <div className="flex items-center gap-2 text-sm text-blue-300">
            <LoaderCircle className="h-4 w-4 animate-spin" />
            Waiting for response...
          </div>
        ) : null}

        {error ? (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        ) : null}

        <div ref={bottomRef} />
      </div>

      <form className="border-t border-slate-700 px-6 py-4" onSubmit={onSubmit}>
        <div className="rounded-3xl border border-slate-700 bg-slate-900/70 p-3 shadow-inner shadow-slate-950/30">
          <textarea
            className="min-h-[88px] w-full resize-none border-0 bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-500"
            onChange={(event) => onDraftChange(event.target.value)}
            placeholder="Type your infrastructure request, remediation question, or escalation note..."
            value={draft}
          />
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500">Press Enter on Send for single-agent chat. Use the left action for the full pipeline.</p>
            <button
              className="inline-flex items-center gap-2 rounded-2xl bg-blue-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
              disabled={loading || !draft.trim()}
              type="submit"
            >
              <SendHorizontal className="h-4 w-4" />
              Send
            </button>
          </div>
        </div>
      </form>
    </section>
  );
};

export default ChatPanel;
