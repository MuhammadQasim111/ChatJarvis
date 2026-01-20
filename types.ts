
export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  status?: 'thinking' | 'idle';
}

export interface SystemStatus {
  cpu: number;
  memory: number;
  network: string;
  location: string;
}

export interface PlanStep {
  step: number;
  action: string;
  completed: boolean;
}
