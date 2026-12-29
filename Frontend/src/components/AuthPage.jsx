import { Check, Eye, EyeOff, Lock, Mail, Moon, Sun, User, Wallet } from 'lucide-react';
import { useState } from 'react';
import { loginUser, registerUser } from '../api/auth';

function getPasswordChecks(password) {
  return {
    minLength: password.length >= 6,
    hasLetter: /[A-Za-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSymbol: /[^A-Za-z0-9\s]/.test(password),
  };
}

export default function AuthPage({ onAuthenticated, theme, onToggleTheme, initialMessage = '' }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(initialMessage);

  const checks = getPasswordChecks(password);
  const passwordValid =
    checks.minLength && checks.hasLetter && checks.hasNumber && checks.hasSymbol;

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
    setPassword('');
    setConfirmPassword('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Please enter your email address.');
      return;
    }

    if (mode === 'register') {
      const trimmedName = name.trim();
      if (trimmedName.length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (!passwordValid) {
        setError(
          'Password must be at least 6 characters and include a letter, a number, and a symbol (e.g. @, #, !).'
        );
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    } else if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const data =
        mode === 'register'
          ? await registerUser({ name: name.trim(), email: trimmedEmail, password })
          : await loginUser({ email: trimmedEmail, password });
      onAuthenticated(data.user);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Could not reach the server. Please try again in a moment.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-topbar">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={onToggleTheme}
          aria-label="Toggle light or dark theme"
        >
          {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
        </button>
      </div>

      <div className="card auth-card">
        <div className="auth-brand">
          <div className="brand-badge" aria-hidden="true">
            <Wallet size={22} />
          </div>
          <div>
            <h1>Income &amp; Expense Tracker</h1>
            <p className="subtitle">Sign in to access your private dashboard</p>
          </div>
        </div>

        <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => switchMode('login')}
          >
            Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => switchMode('register')}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div className="form-group">
              <label htmlFor="auth-name">Full Name</label>
              <div className="input-with-icon">
                <User size={15} className="input-icon" />
                <input
                  id="auth-name"
                  type="text"
                  placeholder="e.g. Shreyas Anil"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="auth-email">Email ID</label>
            <div className="input-with-icon">
              <Mail size={15} className="input-icon" />
              <input
                id="auth-email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="auth-password">Password</label>
            <div className="input-with-icon input-with-action">
              <Lock size={15} className="input-icon" />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                placeholder={
                  mode === 'register'
                    ? 'Letter + number + symbol (e.g. Pass@12)'
                    : 'Enter your password'
                }
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="input-end-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>

            {mode === 'register' && (
              <ul className="password-rules" aria-label="Password requirements">
                <li className={checks.minLength ? 'met' : ''}>
                  <Check size={12} /> 6+ characters
                </li>
                <li className={checks.hasLetter ? 'met' : ''}>
                  <Check size={12} /> Letter (A–Z)
                </li>
                <li className={checks.hasNumber ? 'met' : ''}>
                  <Check size={12} /> Number (0–9)
                </li>
                <li className={checks.hasSymbol ? 'met' : ''}>
                  <Check size={12} /> Symbol (@, #, !, $)
                </li>
              </ul>
            )}
          </div>

          {mode === 'register' && (
            <div className="form-group">
              <label htmlFor="auth-confirm">Confirm Password</label>
              <div className="input-with-icon">
                <Lock size={15} className="input-icon" />
                <input
                  id="auth-confirm"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-block auth-submit"
            disabled={submitting}
          >
            {submitting
              ? mode === 'register'
                ? 'Creating account...'
                : 'Logging in...'
              : mode === 'register'
                ? 'Create Account'
                : 'Login'}
          </button>
        </form>
      </div>
    </div>
  );
}
