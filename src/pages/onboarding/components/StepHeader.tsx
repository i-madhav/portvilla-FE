interface StepHeaderProps {
  title: string;
  subtitle?: string;
}

export function StepHeader({ title, subtitle }: StepHeaderProps) {
  return (
    <header className="pv-step-head">
      <h1 className="pv-display">{title}</h1>
      {subtitle ? <p className="pv-body">{subtitle}</p> : null}
    </header>
  );
}
