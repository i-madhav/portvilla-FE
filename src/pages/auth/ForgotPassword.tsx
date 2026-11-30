import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@routes/index';
import { AuthShell, Button, InputField, Notice } from '@shared-components/ui';

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <AuthShell
        eyebrow="02 — recovery requested"
        title="Check your email."
        description="If the address belongs to an account, a password reset link will arrive shortly."
        footer={<Link className="pv-link pv-focusable" to={ROUTES.LOGIN}>Back to sign in</Link>}
      >
        <Notice tone="success">Sent to {email}.</Notice>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="02 — account recovery"
      title="Reset password."
      description="Enter the account email. We will send the next step there."
      footer={<>Remember the password? <Link className="pv-link pv-focusable" to={ROUTES.LOGIN}>Sign in</Link></>}
    >
      <form onSubmit={handleSubmit} className="pv-form">
        <InputField label="Email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
        <Button type="submit" variant="primary" size="lg" fullWidth>Send reset link</Button>
      </form>
    </AuthShell>
  );
}
