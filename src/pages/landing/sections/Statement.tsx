import { STATEMENT } from '../lib/copy';

/** One sentence in two tones. */
export function Statement() {
  return (
    <section className="pv-statement">
      <p>
        {STATEMENT[0]} <span>{STATEMENT[1]}</span>
      </p>
    </section>
  );
}
