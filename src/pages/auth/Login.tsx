import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAppSelector } from '@stores/store';
import { useLogin, useLoginWithOtp, useRequestLoginOtp } from '@api-hooks/auth/useAuthHooks';
import { ROUTES } from '@routes/index';
import { isApiError } from '@app/lib/api/errors';
import { AuthShell, Button, InputField, Notice } from '@shared-components/ui';

type Tab = 'password' | 'otp';
type OtpStep = 'request' | 'verify';

export function Login() {
  const navigate = useNavigate();
  const { accessToken } = useAppSelector((state) => state.auth);
  // The page they asked for before signing in, else setup (which passes a
  // finished owner on to the dashboard).
  const destination = (useLocation().state as { from?: string } | null)?.from ?? ROUTES.ONBOARDING;
  const loginMutation = useLogin();
  const requestOtpMutation = useRequestLoginOtp();
  const loginWithOtpMutation = useLoginWithOtp();

  const [tab, setTab] = useState<Tab>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpStep, setOtpStep] = useState<OtpStep>('request');

  useEffect(() => {
    if (accessToken) navigate(destination, { replace: true });
  }, [accessToken, navigate, destination]);

  useEffect(() => {
    setOtpStep('request');
    setOtp('');
  }, [tab]);

  async function handlePasswordLogin(event: React.FormEvent) {
    event.preventDefault();
    const result = await loginMutation.mutateAsync({ email, password });
    if (result.accessToken) navigate(destination, { replace: true });
  }

  async function handleRequestOtp(event: React.FormEvent) {
    event.preventDefault();
    await requestOtpMutation.mutateAsync(email);
    setOtpStep('verify');
  }

  async function handleOtpLogin(event: React.FormEvent) {
    event.preventDefault();
    const result = await loginWithOtpMutation.mutateAsync({ email, otp });
    if (result.accessToken) navigate(destination, { replace: true });
  }

  const isLoading = loginMutation.isPending || requestOtpMutation.isPending || loginWithOtpMutation.isPending;
  const error = loginMutation.error?.message
    || requestOtpMutation.error?.message
    || loginWithOtpMutation.error?.message
    || null;

  // The one refusal they can clear themselves: the email was never verified.
  const refusal = loginMutation.error ?? requestOtpMutation.error ?? loginWithOtpMutation.error;
  const unverified = isApiError(refusal) && refusal.status === 403;
  const problem = error ? (
    <Notice tone="error">
      {error}
      {unverified ? <>{' '}<Link className="pv-link pv-focusable" to={ROUTES.VERIFY_EMAIL} state={{ email }}>Verify it now</Link></> : null}
    </Notice>
  ) : null;

  return (
    <AuthShell
      eyebrow="01 — account access"
      title="Welcome back."
      description="Open the profile and agent configuration attached to your account."
      footer={<>No account yet? <Link className="pv-link pv-focusable" to={ROUTES.SIGNUP}>Create one</Link></>}
    >
      <div className="pv-auth-switch" role="group" aria-label="Sign-in method">
        <Button variant={tab === 'password' ? 'primary' : 'tertiary'} aria-pressed={tab === 'password'} onClick={() => setTab('password')}>Password</Button>
        <Button variant={tab === 'otp' ? 'primary' : 'tertiary'} aria-pressed={tab === 'otp'} onClick={() => setTab('otp')}>Email code</Button>
      </div>

      {tab === 'password' ? (
        <form onSubmit={handlePasswordLogin} className="pv-form">
          <InputField label="Email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
          <InputField label="Password" type="password" required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" />
          {problem}
          <Button type="submit" variant="primary" size="lg" fullWidth loading={isLoading}>Sign in</Button>
          <Link className="pv-link pv-small pv-focusable pv-step-note" to={ROUTES.FORGOT_PASSWORD}>Forgot password?</Link>
        </form>
      ) : otpStep === 'request' ? (
        <form onSubmit={handleRequestOtp} className="pv-form">
          <InputField label="Email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
          {problem}
          <Button type="submit" variant="primary" size="lg" fullWidth loading={isLoading}>Send login code</Button>
        </form>
      ) : (
        <form onSubmit={handleOtpLogin} className="pv-form">
          <Notice>We sent a six-digit code to {email}.</Notice>
          <InputField label="Login code" type="text" required inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, ''))} placeholder="123456" autoFocus />
          {problem}
          <Button type="submit" variant="primary" size="lg" fullWidth loading={isLoading}>Sign in</Button>
          <Button variant="tertiary" fullWidth onClick={() => setOtpStep('request')}>Use a different email</Button>
        </form>
      )}
    </AuthShell>
  );
}
