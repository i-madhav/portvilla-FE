import type { ComponentType } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { ROUTES } from '@routes/index';
import { SubNavLayout } from '../components/SubNav';
import { AGENT_PANELS, DEFAULT_AGENT_PANEL, type AgentPanelId } from '../lib/agentPanels';
import { AccessPanel } from '../sections/agent/AccessPanel';
import { BehaviourPanel } from '../sections/agent/BehaviourPanel';
import { ModelsPanel } from '../sections/agent/ModelsPanel';
import { VoicePanel } from '../sections/agent/VoicePanel';

const PANELS: Record<AgentPanelId, ComponentType> = {
  access: AccessPanel,
  behaviour: BehaviourPanel,
  voice: VoicePanel,
  models: ModelsPanel,
};

/** Who can reach the agent, how it behaves, how it sounds and what it runs on. */
export function AgentView() {
  const { panel } = useParams();
  const current = AGENT_PANELS.find((item) => item.id === panel);
  if (!current) return <Navigate to={`${ROUTES.AGENT}/${DEFAULT_AGENT_PANEL}`} replace />;

  const Panel = PANELS[current.id];
  return (
    <SubNavLayout label="Agent settings" items={AGENT_PANELS.map(({ id, label }) => ({ to: `${ROUTES.AGENT}/${id}`, label }))}>
      <Panel key={current.id} />
    </SubNavLayout>
  );
}
