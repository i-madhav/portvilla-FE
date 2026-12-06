import { useSearchParams } from 'react-router-dom';

import {
  Button, Panel, SectionHead, Segmented, Tag, type ButtonSize, type SegmentOption, type TagTone,
} from '@shared-components/ui';

type Density = 'app' | 'expressive';

const DENSITIES: readonly SegmentOption<Density>[] = [
  { value: 'app', label: 'App' },
  { value: 'expressive', label: 'Expressive' },
];
const SIZES: readonly ButtonSize[] = ['sm', 'md', 'lg'];
const TONES: readonly TagTone[] = ['neutral', 'accent', 'info', 'success', 'live'];

const ROWS = [
  { name: 'Recruiters · December', access: 'Link', tone: 'neutral', visits: 212, calls: 64 },
  { name: 'Northwind interview', access: 'Password', tone: 'accent', visits: 6, calls: 4 },
  { name: 'Email signature', access: 'Live', tone: 'live', visits: 1088, calls: 260 },
] as const;

/**
 * UI v2 Phase 0 specimen: the four button tiers, tags and the table, in the
 * density the layout is set to (`?density=expressive` shows the old scale).
 * Goes with the rest of the demo when it is deleted.
 */
export function SpecimenView() {
  const [params, setParams] = useSearchParams();
  const density: Density = params.get('density') === 'expressive' ? 'expressive' : 'app';

  return (
    <div className="pv-view pv-stack">
      <header className="dx-spec-head">
        <div className="pv-stack-tight">
          <h1 className="pv-display">Buttons, tags and tables</h1>
          <p className="pv-lede">Every control reads role tokens; switching density changes the scale and nothing else.</p>
        </div>
        <Segmented
          label="Density"
          options={DENSITIES}
          value={density}
          onChange={(next) => setParams(next === 'app' ? {} : { density: next }, { replace: true })}
        />
      </header>

      <Panel as="section" aria-labelledby="spec-buttons">
        <SectionHead id="spec-buttons" title="Button tiers" description="Primary commits, secondary offers, action starts AI or voice, tertiary dismisses." />
        <Tiers />
        <div className="dx-spec-ink" data-ground="ink"><Tiers /></div>
      </Panel>

      <Panel as="section" aria-labelledby="spec-tags">
        <SectionHead id="spec-tags" title="Tags" description="Status only. Values and removable items stay chips." />
        <div className="dx-spec-row">
          {TONES.map((tone) => <Tag key={tone} tone={tone}>{tone}</Tag>)}
        </div>
        <div className="dx-spec-ink dx-spec-row" data-ground="ink">
          <Tag>neutral</Tag>
          <Tag tone="accent">accent</Tag>
          <Tag tone="live">live</Tag>
        </div>
      </Panel>

      <Panel as="section" padded={false} aria-labelledby="spec-table">
        <div className="pv-panel-pad"><SectionHead id="spec-table" title="Table" description="36px head, 40px rows, numbers in tabular mono, the selected row carries a violet edge." /></div>
        <div className="pv-table-scroll">
          <table className="pv-table">
            <thead>
              <tr><th scope="col">Name</th><th scope="col">Access</th><th scope="col" className="pv-num">Visits</th><th scope="col" className="pv-num">Calls</th></tr>
            </thead>
            <tbody>
              {ROWS.map((row, index) => (
                <tr key={row.name} data-selected={index === 1 ? 'true' : undefined}>
                  <th scope="row">{row.name}</th>
                  <td><Tag tone={row.tone}>{row.access}</Tag></td>
                  <td className="pv-num">{row.visits.toLocaleString()}</td>
                  <td className="pv-num">{row.calls}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

function Tiers() {
  return (
    <div className="dx-spec-tiers">
      {SIZES.map((size) => (
        <div key={size} className="dx-spec-row">
          <span className="pv-eyebrow dx-spec-label">{size}</span>
          <Button variant="primary" size={size}>Save</Button>
          <Button size={size}>Preview</Button>
          <Button variant="action" size={size} icon="spark">Draft answer</Button>
          <Button variant="tertiary" size={size}>Cancel</Button>
        </div>
      ))}
      <div className="dx-spec-row">
        <span className="pv-eyebrow dx-spec-label">states</span>
        <Button variant="primary" loading>Saving</Button>
        <Button disabled>Disabled</Button>
        <Button danger icon="trash">Delete</Button>
        <Button variant="tertiary" danger>Discard</Button>
      </div>
    </div>
  );
}
