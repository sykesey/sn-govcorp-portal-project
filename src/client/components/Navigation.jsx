import React from 'react';
import './Navigation.css';

export default function Navigation({ currentView, userProfile, onNavigate, onCreateNew }) {
  const canCreateRequests = userProfile?.roles?.includes('x_1437368_gc_prtl.researcher') || 
                           userProfile?.roles?.includes('x_1437368_gc_prtl.admin');
  
  const canViewAll = userProfile?.roles?.includes('x_1437368_gc_prtl.admin') ||
                     userProfile?.roles?.includes('x_1437368_gc_prtl.data_custodian');

  return (
    <nav className="portal-navigation">
      <div className="nav-content">
        {canCreateRequests && (
          <div className="nav-primary-action">
            <button
              className={`nav-create-btn ${currentView === 'new-request' ? 'active' : ''}`}
              onClick={onCreateNew}
            >
              <span className="nav-icon">📝</span>
              Log New Request
            </button>
          </div>
        )}
        
        <div className="nav-tabs">
          <button
            className={`nav-tab ${currentView === 'list' ? 'active' : ''}`}
            onClick={() => onNavigate('list')}
          >
            <span className="nav-icon">📋</span>
            My Requests
          </button>
          
          {userProfile?.roles?.includes('x_1437368_gc_prtl.privacy_officer') && (
            <button
              className={`nav-tab ${currentView === 'privacy-queue' ? 'active' : ''}`}
              onClick={() => onNavigate('privacy-queue')}
            >
              <span className="nav-icon">🔒</span>
              Privacy Review
            </button>
          )}
          
          {userProfile?.roles?.includes('x_1437368_gc_prtl.ethics_committee') && (
            <button
              className={`nav-tab ${currentView === 'ethics-queue' ? 'active' : ''}`}
              onClick={() => onNavigate('ethics-queue')}
            >
              <span className="nav-icon">⚖️</span>
              Ethics Review
            </button>
          )}
          
          {userProfile?.roles?.includes('x_1437368_gc_prtl.data_custodian') && (
            <button
              className={`nav-tab ${currentView === 'custodian-queue' ? 'active' : ''}`}
              onClick={() => onNavigate('custodian-queue')}
            >
              <span className="nav-icon">🏛️</span>
              Final Approval
            </button>
          )}
          
          {canViewAll && (
            <button
              className={`nav-tab ${currentView === 'reports' ? 'active' : ''}`}
              onClick={() => onNavigate('reports')}
            >
              <span className="nav-icon">📊</span>
              Reports
            </button>
          )}
          
          <button
            className={`nav-tab ${currentView === 'help' ? 'active' : ''}`}
            onClick={() => onNavigate('help')}
          >
            <span className="nav-icon">❓</span>
            Help & Guidelines
          </button>
        </div>
      </div>
    </nav>
  );
}