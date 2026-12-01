import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '../../components/Logo';
import { ApiError } from '../../lib/api';
import { useAuth } from './AuthContext';
import { FieldError } from './components/ui';

const schema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});
type Values = z.infer<typeof schema>;

export function LoginPage() {
  const { user, checking, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  useEffect(() => {
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
    document.title = 'Sign in — Mokka House Admin';
  }, []);

  if (!checking && user) return <Navigate to="/admin" replace />;

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setServerError(null);
    try {
      await login(email, password);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from.startsWith('/admin') ? from : '/admin', { replace: true });
    } catch (e) {
      setServerError(e instanceof ApiError ? e.message : 'Sign-in failed');
    }
  });

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-espresso p-12 text-paper lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          <Logo size={40} className="text-paper" />
          <span className="font-display text-xl">Mokka House</span>
        </div>
        <div>
          <p className="kicker !text-crema-light">Back office</p>
          <p className="mt-3 max-w-md font-display text-5xl font-medium italic leading-[1.05]">Your menu, always up to date.</p>
          <p className="mt-5 max-w-sm text-paper/65">
            Update prices, mark items as sold out and manage translations. Changes appear on the customer menu instantly — the QR
            code never changes.
          </p>
        </div>
        <p className="text-xs text-paper/40">Demonstration project · fictional café</p>
        <svg className="pointer-events-none absolute -bottom-24 -right-24 h-[420px] w-[420px] text-paper/[0.05]" viewBox="0 0 100 100" aria-hidden="true">
          <rect x="20" y="20" width="60" height="60" fill="none" stroke="currentColor" strokeWidth="1" />
          <rect x="20" y="20" width="60" height="60" fill="none" stroke="currentColor" strokeWidth="1" transform="rotate(45 50 50)" />
        </svg>
      </div>

      <main className="flex items-center justify-center px-5 py-12">
        <form onSubmit={onSubmit} noValidate className="w-full max-w-sm">
          <Logo size={44} className="text-espresso lg:hidden" />
          <h1 className="mt-6 font-display text-3xl font-medium lg:mt-0">Sign in</h1>
          <p className="mt-1.5 text-sm text-muted">Access the Mokka House administration.</p>

          {serverError && (
            <p className="mt-6 rounded-xl border border-clay/30 bg-clay/5 px-4 py-3 text-sm font-medium text-clay" role="alert">
              {serverError}
            </p>
          )}

          <div className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="label">
                Email
              </label>
              <input id="email" type="email" autoComplete="username" className={`input ${errors.email ? 'input-error' : ''}`} {...register('email')} />
              <FieldError message={errors.email?.message} />
            </div>
            <div>
              <label htmlFor="password" className="label">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                className={`input ${errors.password ? 'input-error' : ''}`}
                {...register('password')}
              />
              <FieldError message={errors.password?.message} />
            </div>
          </div>
          <button type="submit" className="btn-primary mt-7 w-full !py-3" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </button>
          <p className="mt-6 text-xs leading-relaxed text-muted">
            Development credentials are created by the seed script from <code>ADMIN_EMAIL</code> / <code>ADMIN_PASSWORD</code> in{' '}
            <code>server/.env</code>.
          </p>
        </form>
      </main>
    </div>
  );
}
