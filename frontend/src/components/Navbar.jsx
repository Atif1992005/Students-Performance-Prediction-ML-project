import React from 'react';
import { Users, UserPlus, GraduationCap, ArrowLeft, Shield, User, MessageSquare } from 'lucide-react';

export default function Navbar({
  activeTab,
  setActiveTab,
  studentCount = 0,
  currentUser = null,
  onLogout,
}) {
  const isFaculty = currentUser?.role === 'FACULTY';
  const isStudent = currentUser?.role === 'STUDENT';

  return (
    <header className="site-header">
      <div className="main-nav-bar">
        <div className="container nav-bar-container">
          <div className="project-branding">
            <GraduationCap size={24} className="project-icon" />
            <div>
              <h1 className="project-title">Student Academic Risk Prediction System</h1>
              <p className="project-subtitle">
                {isStudent
                  ? 'STUDENT DASHBOARD — Supervised ML Model for Early Academic Risk Detection'
                  : 'FACULTY DASH BOARD — Supervised ML Model for Early Academic Risk Detection'}
              </p>
            </div>
          </div>

          <div className="nav-right-cluster">
            {/* Faculty Navigation Tabs */}
            {isFaculty && (
              <nav className="nav-tabs-group" aria-label="Faculty Navigation">
                <button
                  type="button"
                  className={`nav-tab-btn ${activeTab === 'list' ? 'active' : ''}`}
                  onClick={() => setActiveTab('list')}
                >
                  <Users size={16} />
                  <span>Student Records</span>
                  <span className="tab-count-badge">[{studentCount}]</span>
                </button>

                <button
                  type="button"
                  className={`nav-tab-btn ${activeTab === 'add' ? 'active' : ''}`}
                  onClick={() => setActiveTab('add')}
                >
                  <UserPlus size={16} />
                  <span>Add New Student</span>
                </button>

                <button
                  type="button"
                  className={`nav-tab-btn ${activeTab === 'messages' ? 'active' : ''}`}
                  onClick={() => setActiveTab('messages')}
                >
                  <MessageSquare size={16} />
                  <span>Messages</span>
                </button>
              </nav>
            )}

            {/* User Session Profile & Logout */}
            {currentUser && (
              <div className="user-session-cluster">
                <div className={`user-role-badge ${isFaculty ? 'badge-faculty' : 'badge-student'}`}>
                  {isFaculty ? <Shield size={14} /> : <User size={14} />}
                  <span className="user-role-name">
                    {isFaculty ? 'FACULTY DASH BOARD | Faculty: ' : 'STUDENT DASHBOARD | Roll No: '}<strong>{currentUser.username}</strong>
                  </span>
                </div>

                {onLogout && (
                  <button
                    type="button"
                    className="btn-logout"
                    onClick={onLogout}
                    title="Back to Login (Logout)"
                    aria-label="Back to Login"
                  >
                    <ArrowLeft size={14} />
                    <span>Back to Login</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
