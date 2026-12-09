import React, { useState, useEffect, useCallback } from 'react';
import {
  Send,
  MessageSquare,
  Users,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  RotateCw,
} from 'lucide-react';
import {
  getFacultyMessages,
  createFacultyMessage,
  deleteFacultyMessage,
} from '../api/studentApi';
import { loadThresholds } from '../utils/thresholdConfig';
import {
  TARGET_CATEGORIES,
  TARGET_RISK_LEVELS,
  getMatchingStudents,
  formatTargetSummary,
} from '../utils/messageTargeting';

export default function FacultyMessagesPanel({
  students = [],
  predictions = {},
  currentUser,
  onBackToList,
}) {
  const [targetCategory, setTargetCategory] = useState('OVERALL_RISK');
  const [targetRiskLevel, setTargetRiskLevel] = useState('HIGH');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [showRecipients, setShowRecipients] = useState(false);

  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(true);
  const [sending, setSending] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [thresholds, setThresholds] = useState(() => loadThresholds());

  useEffect(() => {
    const handleThresholdsUpdated = (e) => {
      setThresholds(e.detail || loadThresholds());
    };
    window.addEventListener('academic-thresholds-updated', handleThresholdsUpdated);
    return () => {
      window.removeEventListener('academic-thresholds-updated', handleThresholdsUpdated);
    };
  }, []);

  const loadMessages = useCallback(async () => {
    setLoadingMessages(true);
    try {
      const data = await getFacultyMessages();
      setMessages(Array.isArray(data) ? data : []);
      setErrorMsg(null);
    } catch (err) {
      if (err.status === 404) {
        setMessages([]);
        setErrorMsg('Messaging service is not active yet. Please restart the Spring Boot backend to load /api/messages.');
      } else {
        setErrorMsg(err.message || 'Failed to load sent faculty messages.');
      }
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  const matchingStudents = getMatchingStudents(
    students,
    predictions,
    thresholds,
    targetCategory,
    targetRiskLevel
  );
  const targetSummary = formatTargetSummary(targetCategory, targetRiskLevel, thresholds);

  const handleSend = async (e) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!title.trim()) {
      setErrorMsg('Please enter a message subject/title.');
      return;
    }
    if (!content.trim()) {
      setErrorMsg('Please enter the message body for students.');
      return;
    }
    if (matchingStudents.length === 0) {
      setErrorMsg('No students currently match the selected target group.');
      return;
    }

    setSending(true);
    try {
      const payload = {
        title: title.trim(),
        content: content.trim(),
        targetCategory,
        targetRiskLevel: targetCategory === 'ALL' ? 'ALL' : targetRiskLevel,
        targetSummary,
        targetStudentIds: targetCategory === 'ALL' ? null : matchingStudents.map((s) => s.id),
        senderName: currentUser?.fullName || currentUser?.username || 'Faculty Advisor',
        senderUsername: currentUser?.username || 'FACULTY',
      };
      const created = await createFacultyMessage(payload);
      setMessages((prev) => [created, ...prev]);
      setTitle('');
      setContent('');
      setSuccessMsg(`Message sent to ${created.recipientCount} matching student(s) (${targetSummary}).`);
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this message? Students will no longer see it in their portal.')) {
      return;
    }
    setDeletingId(id);
    setErrorMsg(null);
    try {
      await deleteFacultyMessage(id);
      setMessages((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      setErrorMsg(err.message || 'Failed to delete message.');
    } finally {
      setDeletingId(null);
    }
  };

  const formatTimestamp = (iso) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  };

  const riskPillClass = (level) => {
    const norm = String(level || '').toUpperCase();
    if (norm === 'HIGH') return 'msg-pill-high';
    if (norm === 'MEDIUM') return 'msg-pill-med';
    if (norm === 'LOW') return 'msg-pill-low';
    return 'msg-pill-all';
  };

  return (
    <div className="faculty-messages-wrapper">
      {/* Compose Message Card */}
      <div className="panel-container">
        <div className="form-panel-header">
          <div>
            <h2 className="panel-heading" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MessageSquare size={20} style={{ color: 'var(--primary-color)' }} />
              <span>Send Targeted Message to Student Group</span>
            </h2>
            <p className="panel-subheading">
              Target students by overall academic risk or by a specific academic indicator (Attendance, CGPA, Backlogs, Test Scores, Assignments). Matching students will see this notice on their Student Dashboard.
            </p>
          </div>
          {onBackToList && (
            <button type="button" className="btn-std btn-secondary btn-sm" onClick={onBackToList}>
              Back to Student Records
            </button>
          )}
        </div>

        {errorMsg && (
          <div className="standard-alert alert-error" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="standard-alert alert-success" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={16} />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSend} className="faculty-message-form">
          <div className="message-target-grid">
            {/* Target Category */}
            <div className="form-entry-group">
              <label htmlFor="targetCategory" className="form-field-label">
                <span>1. Select Target Criteria / Group</span>
              </label>
              <select
                id="targetCategory"
                className="standard-text-input"
                value={targetCategory}
                onChange={(e) => setTargetCategory(e.target.value)}
              >
                {TARGET_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Target Risk Level */}
            <div className="form-entry-group">
              <span className="form-field-label">2. Select Risk Level</span>
              {targetCategory === 'ALL' ? (
                <div className="target-all-note">Applies to every enrolled student</div>
              ) : (
                <div className="risk-tier-btn-group">
                  {TARGET_RISK_LEVELS.map((lvl) => {
                    const isActive = targetRiskLevel === lvl.value;
                    return (
                      <button
                        key={lvl.value}
                        type="button"
                        className={`risk-tier-select-btn tier-btn-${lvl.value.toLowerCase()} ${isActive ? 'active' : ''}`}
                        onClick={() => setTargetRiskLevel(lvl.value)}
                      >
                        {lvl.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Live Recipient Preview Box */}
          <div className="recipient-preview-box">
            <div className="recipient-preview-header">
              <div className="recipient-preview-summary">
                <Users size={16} style={{ color: '#2563eb' }} />
                <span>
                  Target Group: <strong>{targetSummary}</strong> &mdash;{' '}
                  <strong className={matchingStudents.length > 0 ? 'text-primary-count' : 'text-danger'}>
                    {matchingStudents.length} matching student(s)
                  </strong>
                </span>
              </div>
              {matchingStudents.length > 0 && (
                <button
                  type="button"
                  className="btn-std btn-secondary btn-xs"
                  onClick={() => setShowRecipients((prev) => !prev)}
                >
                  {showRecipients ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  <span>{showRecipients ? 'Hide Recipients' : 'Preview Recipients'}</span>
                </button>
              )}
            </div>

            {showRecipients && matchingStudents.length > 0 && (
              <div className="recipient-chips-list">
                {matchingStudents.map((s) => (
                  <span key={s.id} className="recipient-chip">
                    Roll {s.id}{s.Name || s.name ? ` · ${s.Name || s.name}` : ''}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="form-entry-group">
            <label htmlFor="messageTitle" className="form-field-label">
              <span>Message Title / Subject</span>
            </label>
            <input
              id="messageTitle"
              type="text"
              maxLength={150}
              className="standard-text-input"
              placeholder="e.g., Mandatory Remedial Attendance Session on Friday"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-entry-group">
            <label htmlFor="messageContent" className="form-field-label">
              <span>Message Content</span>
            </label>
            <textarea
              id="messageContent"
              rows={4}
              maxLength={4000}
              className="standard-text-input message-textarea"
              placeholder="Write instructions, counseling schedule, or academic advice for the selected students..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
            />
          </div>

          <div className="form-action-strip" style={{ justifyContent: 'flex-end' }}>
            <button
              type="submit"
              className="btn-std btn-primary"
              disabled={sending || matchingStudents.length === 0}
            >
              {sending ? (
                <>
                  <Loader2 size={14} className="spin" />
                  <span>Sending Message...</span>
                </>
              ) : (
                <>
                  <Send size={14} />
                  <span>Send Message to {matchingStudents.length} Student(s)</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Sent Messages History */}
      <div className="panel-container" style={{ marginTop: '20px' }}>
        <div className="panel-header-toolbar">
          <div className="toolbar-title-area">
            <h3 className="panel-heading">Sent Faculty Messages</h3>
            <span className="record-count-text">({messages.length} total notices)</span>
          </div>
          <button
            type="button"
            className="btn-std btn-secondary btn-sm"
            onClick={loadMessages}
            disabled={loadingMessages}
          >
            <RotateCw size={13} className={loadingMessages ? 'spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>

        {loadingMessages ? (
          <div className="table-state-box">
            <Loader2 className="spin" size={22} />
            <p>Loading sent messages...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="table-state-box">
            <p className="no-records-text">No targeted messages have been sent yet.</p>
          </div>
        ) : (
          <div className="sent-messages-list">
            {messages.map((msg) => (
              <div key={msg.id} className="sent-message-card">
                <div className="sent-message-top">
                  <div className="sent-message-title-wrap">
                    <strong className="sent-message-title">{msg.title}</strong>
                    <span className={`msg-target-pill ${riskPillClass(msg.targetRiskLevel)}`}>
                      {msg.targetSummary || `${msg.targetCategory} (${msg.targetRiskLevel})`}
                    </span>
                    <span className="msg-recipient-count-pill">
                      {msg.recipientCount} recipient(s)
                    </span>
                  </div>
                  <div className="sent-message-meta-actions">
                    <span className="sent-message-date">{formatTimestamp(msg.createdAt)}</span>
                    <button
                      type="button"
                      className="btn-std btn-danger btn-xs"
                      onClick={() => handleDelete(msg.id)}
                      disabled={deletingId === msg.id}
                      title="Delete message"
                    >
                      {deletingId === msg.id ? <Loader2 size={12} className="spin" /> : <Trash2 size={12} />}
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
                <p className="sent-message-body">{msg.content}</p>
                <div className="sent-message-footer">
                  Sent by: <strong>{msg.senderName || msg.senderUsername || 'Faculty'}</strong>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
