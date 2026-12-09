import React, { useState } from 'react';
import { GraduationCap, Lock, User, Eye, EyeOff, Loader2, AlertCircle, Info } from 'lucide-react';
import { login } from '../api/studentApi';

export default function Login({ onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotMessage, setShowForgotMessage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!username.trim()) {
      setError('Please enter your Faculty ID (e.g. F0001) or Student Roll No. (e.g. 101).');
      return;
    }
    if (!password.trim()) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const user = await login(username.trim(), password.trim());
      if (onLoginSuccess) {
        onLoginSuccess(user);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please verify your ID and password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-portal-wrapper">
      <div className="login-portal-card">
        {/* Header Branding */}
        <div className="login-header-section">
          <div className="login-icon-circle">
            <GraduationCap size={32} className="login-brand-icon" />
          </div>
          <h2 className="login-portal-title">Student Academic Risk System</h2>
          <p className="login-portal-subtitle">Supervised ML Model for Early Academic Risk Detection</p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="login-alert-box" role="alert">
            <AlertCircle size={16} className="login-alert-icon" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="login-form-body">
          <div className="login-field-group">
            <label htmlFor="login-username" className="login-field-label">
              Faculty ID / Student Roll No.
            </label>
            <div className="login-input-container">
              <User size={16} className="login-input-prefix-icon" />
              <input
                id="login-username"
                type="text"
                placeholder="e.g. F0001 (Faculty) or 101 (Roll No.)"
                value={username}
                onChange={(e) => setUsername(e.target.value.toUpperCase())}
                className="login-text-input"
                autoComplete="username"
                disabled={loading}
              />
            </div>
            <span className="login-field-hint">
              Use <strong>F0001</strong> for FACULTY DASH BOARD or <strong>Roll No.</strong> (e.g. <strong>101</strong>) for STUDENT DASHBOARD
            </span>
          </div>

          <div className="login-field-group">
            <div className="login-label-row">
              <label htmlFor="login-password" className="login-field-label">
                Password
              </label>
              <button
                type="button"
                className="login-forgot-btn"
                onClick={() => setShowForgotMessage((prev) => !prev)}
                disabled={loading}
              >
                Forgot Password?
              </button>
            </div>
            <div className="login-input-container">
              <Lock size={16} className="login-input-prefix-icon" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="login-text-input"
                autoComplete="current-password"
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="login-password-toggle-btn"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="login-submit-btn"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="spin" />
                <span>Authenticating...</span>
              </>
            ) : (
              <span>Sign In to Institutional Portal</span>
            )}
          </button>

          {showForgotMessage && (
            <div className="login-info-box" role="status">
              <Info size={16} className="login-alert-icon" />
              <span>Please contact your faculty to reset your password.</span>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
