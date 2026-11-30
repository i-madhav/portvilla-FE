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
          <Skeleton height={38} shape="pill" />
          <Skeleton width="64%" height={38} shape="pill" />
          {lede ? <Skeleton width="42%" height={16} shape="pill" /> : null}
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
