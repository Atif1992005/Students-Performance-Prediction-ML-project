import React, { useState } from 'react';
import { KeyRound, Eye, EyeOff, Loader2, CheckCircle2, AlertCircle, X } from 'lucide-react';
import { resetStudentPassword } from '../api/studentApi';

export default function ResetPasswordModal({ student, onClose }) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  if (!student) return null;

  const studentName = student.name || student.Name;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmed = newPassword.trim();
    if (!trimmed) {
      setErrorMsg('Please enter a new password.');
      return;
    }
    if (trimmed.length < 4) {
      setErrorMsg('Password must be at least 4 characters long.');
      return;
    }
    if (trimmed !== confirmPassword.trim()) {
      setErrorMsg('Passwords do not match. Please re-enter.');
      return;
    }

    setSaving(true);
    try {
      const res = await resetStudentPassword(student.id, trimmed);
      setSuccessMsg(res?.message || `Password updated for Roll No. ${student.id}. The student can now log in using this password.`);
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to reset student password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="standard-modal-overlay" onClick={onClose}>
      <div className="standard-modal-box reset-password-modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="standard-modal-header">
          <div className="modal-title-with-icon">
            <KeyRound size={18} className="modal-header-icon" />
            <h3 className="modal-title">
              Reset Password &mdash; Roll No. {student.id}{studentName ? ` (${studentName})` : ''}
            </h3>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="standard-modal-body">
          <p className="threshold-intro-text">
            Set a new login password for <strong>Roll No. {student.id}</strong>{studentName ? ` (${studentName})` : ''}. The student can immediately log in using this new password.
          </p>

          {successMsg && (
            <div className="standard-alert alert-success" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={16} />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="standard-alert alert-error" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={16} />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="reset-password-fields">
            <div className="form-entry-group">
              <label htmlFor="reset-new-password" className="form-field-label">
                <span>New Password</span>
                <span className="field-range-note">[Min 4 characters]</span>
              </label>
              <div className="login-input-container">
                <input
                  id="reset-new-password"
                  type={showPassword ? 'text' : 'password'}
                  className="standard-text-input"
                  style={{ paddingRight: '38px' }}
                  placeholder="Enter new password for student"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={saving}
                  autoFocus
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="login-password-toggle-btn"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="form-entry-group">
              <label htmlFor="reset-confirm-password" className="form-field-label">
                <span>Confirm New Password</span>
              </label>
              <input
                id="reset-confirm-password"
                type={showPassword ? 'text' : 'password'}
                className="standard-text-input"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={saving}
                required
              />
            </div>
          </div>

          <div className="modal-form-actions threshold-actions" style={{ justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" className="btn-std btn-secondary" onClick={onClose} disabled={saving}>
              Close
            </button>
            <button type="submit" className="btn-std btn-primary" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 size={14} className="spin" />
                  <span>Updating Password...</span>
                </>
              ) : (
                <>
                  <KeyRound size={14} />
                  <span>Save New Password</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
