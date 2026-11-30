import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@routes/index';
import { AuthShell, Button } from '@shared-components/ui';

export function ErrorTestPage() {
  const [throwError, setThrowError] = useState(false);
  if (throwError) throw new Error('Test error from ErrorTestPage');

  return (
    <AuthShell
      eyebrow="dev — error states"
      title="Error test page."
      description="Trigger the application error boundary or a failed network request."
      footer={<Link className="pv-link pv-focusable" to={ROUTES.LOGIN}>Back to sign in</Link>}
    >
      <div className="pv-form">
        <Button variant="primary" size="lg" fullWidth onClick={() => setThrowError(true)}>Simulate render error</Button>
        <Button size="lg" fullWidth onClick={() => { void fetch('https://httpstat.us/500').catch(() => undefined); }}>Trigger 500 fetch</Button>
      </div>
    </AuthShell>
  );
}
