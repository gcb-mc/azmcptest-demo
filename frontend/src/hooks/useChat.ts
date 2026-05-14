import { useMemo, useState } from 'react';
import type { Message, PipelineStep } from '../types';

const AGENT_SEQUENCE: PipelineStep[] = [
  { agent: 'advisor', display_name: 'Azure Advisor', status: 'pending' },
  { agent: 'vm-selection', display_name: 'VM Selection', status: 'pending' },
  { agent: 'ticket', display_name: 'Service Ticket', status: 'pending' },
];

const createUserMessage = (content: string): Message => ({
  id: crypto.randomUUID(),
  role: 'user',
  content,
  timestamp: new Date().toISOString(),
});

const createAssistantMessage = (content: string, agent?: string, timestamp?: string): Message => ({
  id: crypto.randomUUID(),
  role: 'assistant',
  content,
  agent,
  timestamp: timestamp ?? new Date().toISOString(),
});

const parseEventData = (raw: string): Record<string, unknown> => {
  if (!raw) {
    return {};
  }

  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return { message: raw };
  }
};

const createInitialPipelineSteps = (): PipelineStep[] =>
  AGENT_SEQUENCE.map((step) => ({ ...step }));

export const useChat = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [pipelineSteps, setPipelineSteps] = useState<PipelineStep[]>([]);
  const [error, setError] = useState<string | null>(null);

  const pipelineRunning = useMemo(
    () => pipelineSteps.some((step) => step.status === 'running' || step.status === 'pending'),
    [pipelineSteps],
  );

  const updatePipelineStep = (agentId: string, updater: (step: PipelineStep) => PipelineStep) => {
    setPipelineSteps((current) => {
      const next = current.length > 0 ? current : createInitialPipelineSteps();
      return next.map((step) => (step.agent === agentId ? updater(step) : step));
    });
  };

  const sendMessage = async (agent: string, message: string) => {
    const trimmed = message.trim();
    if (!trimmed) {
      return;
    }

    setError(null);
    setLoading(true);
    setPipelineSteps([]);
    setMessages((current) => [...current, createUserMessage(trimmed)]);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ agent, message: trimmed }),
      });

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      const data = (await response.json()) as {
        agent?: string;
        response?: string;
        timestamp?: string;
      };

      setMessages((current) => [
        ...current,
        createAssistantMessage(data.response ?? 'No response returned.', data.agent ?? agent, data.timestamp),
      ]);
    } catch (err) {
      const messageText = err instanceof Error ? err.message : 'Unknown error';
      setError(messageText);
      setMessages((current) => [
        ...current,
        createAssistantMessage(`Sorry, something went wrong: ${messageText}`, agent),
      ]);
    } finally {
      setLoading(false);
    }
  };

  const runPipeline = async (message: string) => {
    const trimmed = message.trim();
    if (!trimmed) {
      return;
    }

    setError(null);
    setLoading(true);
    setPipelineSteps(createInitialPipelineSteps());
    setMessages((current) => [...current, createUserMessage(trimmed)]);

    await new Promise<void>((resolve) => {
      let completed = false;
      const eventSource = new EventSource(`/api/chat/stream?message=${encodeURIComponent(trimmed)}`);

      const closeStream = () => {
        if (completed) {
          return;
        }
        completed = true;
        eventSource.close();
        setLoading(false);
        resolve();
      };

      eventSource.addEventListener('step_start', (event) => {
        const detail = parseEventData((event as MessageEvent<string>).data);
        const agentId = String(detail.agent ?? '');
        if (!agentId) {
          return;
        }

        updatePipelineStep(agentId, (step) => ({
          ...step,
          display_name: String(detail.display_name ?? step.display_name),
          status: 'running',
          error: undefined,
        }));
      });

      eventSource.addEventListener('step_complete', (event) => {
        const detail = parseEventData((event as MessageEvent<string>).data);
        const agentId = String(detail.agent ?? '');
        const responseText = String(detail.response ?? detail.message ?? 'Step complete.');

        if (agentId) {
          updatePipelineStep(agentId, (step) => ({
            ...step,
            display_name: String(detail.display_name ?? step.display_name),
            status: 'complete',
            response: responseText,
          }));
        }

        setMessages((current) => [
          ...current,
          createAssistantMessage(
            responseText,
            agentId || undefined,
            typeof detail.timestamp === 'string' ? detail.timestamp : undefined,
          ),
        ]);
      });

      eventSource.addEventListener('step_error', (event) => {
        const detail = parseEventData((event as MessageEvent<string>).data);
        const agentId = String(detail.agent ?? '');
        const errorText = String(detail.error ?? detail.message ?? 'Pipeline step failed.');

        if (agentId) {
          updatePipelineStep(agentId, (step) => ({
            ...step,
            display_name: String(detail.display_name ?? step.display_name),
            status: 'error',
            error: errorText,
          }));
        }

        setError(errorText);
        setMessages((current) => [
          ...current,
          createAssistantMessage(`Pipeline error: ${errorText}`, agentId || undefined),
        ]);
      });

      eventSource.addEventListener('pipeline_complete', (event) => {
        const detail = parseEventData((event as MessageEvent<string>).data);
        const summary = typeof detail.response === 'string' ? detail.response : undefined;

        if (summary) {
          setMessages((current) => [...current, createAssistantMessage(summary, 'ticket')]);
        }

        closeStream();
      });

      eventSource.onerror = () => {
        if (completed) {
          return;
        }

        setError('The pipeline stream disconnected unexpectedly.');
        setMessages((current) => [
          ...current,
          createAssistantMessage('Pipeline connection lost before completion.'),
        ]);
        closeStream();
      };
    });
  };

  return {
    error,
    loading,
    messages,
    pipelineRunning,
    pipelineSteps,
    runPipeline,
    sendMessage,
  };
};
