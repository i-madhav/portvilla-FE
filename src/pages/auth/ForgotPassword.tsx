import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@routes/index';
import { useForgotPassword } from '@api-hooks/auth/useAuthHooks';
import { AuthShell, Button, InputField, Notice } from '@shared-components/ui';

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const forgot = useForgotPassword();

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    forgot.mutate({ email: email.trim() });
  }

  if (forgot.isSuccess) {
    return (
      <AuthShell
        eyebrow="02 — recovery requested"
        title="Check your email."
        description="If the address belongs to an account, a password reset link will arrive shortly."
        footer={<Link className="pv-link pv-focusable" to={ROUTES.LOGIN}>Back to sign in</Link>}
      >
        <Notice tone="success">If {email.trim()} has an account, the link is on its way. It works once, for 30 minutes.</Notice>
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
        {forgot.error ? <Notice tone="error">{forgot.error.message}</Notice> : null}
        <Button type="submit" variant="primary" size="lg" fullWidth loading={forgot.isPending}>Send reset link</Button>
      </form>
    </AuthShell>
  );
}
