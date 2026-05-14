export interface Agent {
  id: string;
  name: string;
  display_name: string;
  description: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  agent?: string;
  timestamp: string;
}

export interface PipelineStep {
  agent: string;
  display_name: string;
  status: 'pending' | 'running' | 'complete' | 'error';
  response?: string;
  error?: string;
}
