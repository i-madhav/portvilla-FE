// ─── The Agent workspace, as data ────────────────────────────────────────────

export const AGENT_PANELS = [
  { id: 'access', label: 'Access and link' },
  { id: 'behaviour', label: 'Name and behaviour' },
  { id: 'voice', label: 'Voice and language' },
  { id: 'models', label: 'Models and listening' },
] as const;

export type AgentPanelId = (typeof AGENT_PANELS)[number]['id'];

export const DEFAULT_AGENT_PANEL: AgentPanelId = 'access';
