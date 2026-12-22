import { Skeleton } from '@shared-components/ui';

export interface PageHeadProps {
  eyebrow?: string;
  title: string;
  lede?: string;
  /** Content-shaped placeholders while the numbers in the title are loading. */
  loading?: boolean;
}

/** Display heading and lede at the top of every dashboard view. */
export function PageHead({ eyebrow, title, lede, loading = false }: PageHeadProps) {
  return (
    <header className="pv-block pv-page-head">
      {eyebrow ? <p className="pv-eyebrow">{eyebrow}</p> : null}
      {loading ? (
        <>
          <Skeleton width="48%" height={24} />
          {lede ? <Skeleton width="36%" height={14} /> : null}
        </>
      ) : (
        <>
          <h1 className="pv-display">{title}</h1>
          {lede ? <p className="pv-lede">{lede}</p> : null}
        </>
      )}
    </header>
  );
}
