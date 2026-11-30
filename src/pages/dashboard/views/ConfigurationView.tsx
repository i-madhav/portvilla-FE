import { SectionHead } from '@shared-components/ui';
import { useDashboard } from '../lib/context';
import { AgentLinkPanel } from '../components/AgentLinkPanel';
import { PageHead } from '../components/PageHead';
import { VisibilityPanel } from '../components/VisibilityPanel';
import { AgentConfigSection } from '../sections/AgentConfigSection';
import { AgentStackSection } from '../sections/agent-stack/AgentStackSection';

/** Configuration — who can reach the agent, how it speaks, and what it runs on. */
export function ConfigurationView() {
  const { profile, save } = useDashboard();

  return (
    <div className="pv-view">
      <PageHead
        eyebrow="Configuration"
        title="Who can reach your agent, and how it speaks."
        lede="Access changes apply the moment you save. Style, voice and model changes affect the next conversation; live ones finish as they are."
      />

      <section className="pv-block" aria-labelledby="pv-access-title">
        <SectionHead id="pv-access-title" eyebrow="Access" title="Visibility and link" description="One address, and the rule for who may open it." />
        <div className="pv-stack">
          <VisibilityPanel visibility={profile.visibility} save={save} />
          <AgentLinkPanel username={profile.username} isPrivate={profile.visibility === 'private'} />
        </div>
      </section>

      <section className="pv-block" aria-labelledby="pv-style-title">
        <SectionHead id="pv-style-title" eyebrow="Conversation" title="Style" description="How the agent introduces itself and how much it says." />
        <AgentConfigSection profile={profile} save={save} />
      </section>

      <section className="pv-block" aria-labelledby="pv-stack-title">
        <SectionHead id="pv-stack-title" eyebrow="Voice and models" title="What the agent sounds like" description="Start with a ready-made character, or build the setup yourself. Everything runs on Portvilla’s account — no keys to manage." />
        <AgentStackSection profile={profile} save={save} />
      </section>
    </div>
  );
}
