import { useEffect, useMemo, useState } from 'react';
import AgentSelector from './components/AgentSelector';
import ChatPanel from './components/ChatPanel';
import ResultsPanel from './components/ResultsPanel';
import { useChat } from './hooks/useChat';
import type { Agent } from './types';

const FALLBACK_AGENTS: Agent[] = [
  {
    id: 'advisor',
    name: 'advisor',
    display_name: 'Azure Advisor',
    description: 'Surfaces recommendations and alerts',
  },
  {
    id: 'vm-selection',
    name: 'vm-selection',
    display_name: 'VM Selection',
    description: 'Recommends VM SKUs',
  },
  {
    id: 'ticket',
    name: 'ticket',
    display_name: 'Service Ticket',
    description: 'Creates ServiceNow tickets',
  },
];

const App = () => {
  const [agents, setAgents] = useState<Agent[]>(FALLBACK_AGENTS);
  const [selectedAgent, setSelectedAgent] = useState<string>(FALLBACK_AGENTS[0].id);
  const [draft, setDraft] = useState('Review our production VM fleet, recommend the best SKU, and open a ticket if action is needed.');
  const { error, loading, messages, pipelineRunning, pipelineSteps, runPipeline, sendMessage } = useChat();

  useEffect(() => {
    let active = true;

    const loadAgents = async () => {
      try {
        const response = await fetch('/api/agents');
        if (!response.ok) {
          return;
        }

        const data = (await response.json()) as Agent[];
        if (active && Array.isArray(data) && data.length > 0) {
          setAgents(data);
          setSelectedAgent((current) => current || data[0].id);
        }
      } catch {
        // Fallback agents keep the demo usable if the API is unavailable.
      }
    };

    void loadAgents();

    return () => {
      active = false;
    };
  }, []);

  const selectedAgentDetails = useMemo(
    () => agents.find((agent) => agent.id === selectedAgent) ?? agents[0],
    [agents, selectedAgent],
  );

  const latestAssistantMessage = useMemo(
    () => [...messages].reverse().find((message) => message.role === 'assistant'),
    [messages],
  );

  const handleSend = async () => {
    if (!selectedAgentDetails) {
      return;
    }

    const message = draft.trim();
    if (!message) {
      return;
    }

    await sendMessage(selectedAgentDetails.id, message);
    setDraft('');
  };

  const handleRunPipeline = async () => {
    const message = draft.trim();
    if (!message) {
      return;
    }

    await runPipeline(message);
    setDraft('');
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <div className="mx-auto grid min-h-screen max-w-[1800px] gap-4 p-4 lg:grid-cols-[250px_minmax(0,1fr)_350px]">
        <AgentSelector
          agents={agents}
          disabled={loading}
          onRunPipeline={handleRunPipeline}
          onSelectAgent={setSelectedAgent}
          pipelineRunning={pipelineRunning}
          pipelineSteps={pipelineSteps}
          selectedAgent={selectedAgent}
        />

        <ChatPanel
          agents={agents}
          draft={draft}
          error={error}
          loading={loading}
          messages={messages}
          onDraftChange={setDraft}
          onSend={handleSend}
          pipelineSteps={pipelineSteps}
          selectedAgent={selectedAgentDetails}
        />

        <ResultsPanel latestMessage={latestAssistantMessage} />
      </div>
    </div>
  );
};

export default App;
