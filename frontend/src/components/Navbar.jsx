import React from 'react';
import { Users, UserPlus, GraduationCap, Sliders } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, studentCount = 0, onOpenThresholdSettings }) {
  return (
    <header className="site-header">
      <div className="main-nav-bar">
        <div className="container nav-bar-container">
          <div className="project-branding">
            <GraduationCap size={24} className="project-icon" />
            <div>
              <h1 className="project-title">Student Academic Risk Prediction System</h1>
              <p className="project-subtitle">Supervised Machine Learning Model for Early Academic Risk Detection</p>
            </div>
          </div>

          <nav className="nav-tabs-group" aria-label="Main Navigation">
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
              className="nav-tab-btn nav-policy-btn"
              onClick={onOpenThresholdSettings}
              title="Configure Department Academic Risk Policy & Thresholds"
            >
              <Sliders size={15} />
              <span>Policy Thresholds</span>
            </button>
          </nav>
        </div>
      </div>
    </header>
  );
}
