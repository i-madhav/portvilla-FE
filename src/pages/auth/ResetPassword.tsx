import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ROUTES } from '@routes/index';
import { isApiError } from '@app/lib/api/errors';
import { useResetPassword } from '@api-hooks/auth/useAuthHooks';
import { AuthShell, Button, InputField, Notice } from '@shared-components/ui';

export function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const reset = useResetPassword();
  // Only a dead link needs a new one; a refused password or a lost connection does not.
  const deadLink = !token || (isApiError(reset.error) && reset.error.status === 422);
  const problem = token ? reset.error?.message : 'This reset link is invalid or has expired.';
  const mismatch = Boolean(confirm && password !== confirm);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!token || password !== confirm) return;
    reset.mutate({ token, password });
  }

  if (reset.isSuccess) {
    return (
      <AuthShell
        eyebrow="03 — recovery complete"
        title="Password reset."
        description="Use it from now on. Every other device will have to sign in again."
        footer={<Link className="pv-link pv-focusable" to={ROUTES.LOGIN}>Sign in with the new password</Link>}
      >
        <Notice tone="success">Your new password is active.</Notice>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="03 — new credential"
      title="Set a new password."
      description="Choose the credential that will protect this account."
      footer={<Link className="pv-link pv-focusable" to={ROUTES.LOGIN}>Back to sign in</Link>}
    >
      <form onSubmit={handleSubmit} className="pv-form">
        {problem ? (
          <Notice tone="error">
            {problem}
            {deadLink ? <>{' '}<Link className="pv-link pv-focusable" to={ROUTES.FORGOT_PASSWORD}>Request a new link</Link></> : null}
          </Notice>
        ) : null}
        <InputField label="New password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Create a strong password" hint="Eight or more characters with upper, lower, number, and symbol." />
        <InputField label="Confirm password" type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} placeholder="Repeat the password" error={mismatch ? 'Passwords do not match.' : null} />
        <Button type="submit" variant="primary" size="lg" fullWidth loading={reset.isPending} disabled={!token || !password || !confirm || mismatch}>Reset password</Button>
      </form>
    </AuthShell>
  );
}
