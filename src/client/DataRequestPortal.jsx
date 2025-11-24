import React, { useState, useEffect } from 'react';
import LoginForm from './components/LoginForm.jsx';
import RegistrationForm from './components/RegistrationForm.jsx';
import RequestForm from './components/RequestForm.jsx';
import NewRequestForm from './components/NewRequestForm.jsx';
import RequestList from './components/RequestList.jsx';
import RequestDetail from './components/RequestDetail.jsx';
import Navigation from './components/Navigation.jsx';
import { DataRequestService } from './services/DataRequestService.js';
import './DataRequestPortal.css';

export default function DataRequestPortal() {
  const [authState, setAuthState] = useState('checking'); // checking, login, register, authenticated
  const [currentView, setCurrentView] = useState('list');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [requests, setRequests] = useState([]);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const service = new DataRequestService();

  useEffect(() => {
    checkAuthenticationStatus();
  }, []);

  const checkAuthenticationStatus = () => {
    try {
      const savedProfile = localStorage.getItem('govcorp_user_profile');
      if (savedProfile) {
        const profile = JSON.parse(savedProfile);
        if (profile.isAuthenticated) {
          setUserProfile(profile);
          setAuthState('authenticated');
          loadInitialData(profile);
          return;
        }
      }
    } catch (error) {
      console.error('Error checking authentication:', error);
    }
    
    setAuthState('login');
  };

  const handleLogin = (profile) => {
    setUserProfile(profile);
    setAuthState('authenticated');
    loadInitialData(profile);
  };

  const handleRegister = (profile) => {
    setUserProfile(profile);
    setAuthState('authenticated');
    loadInitialData(profile);
  };

  const handleLogout = () => {
    localStorage.removeItem('govcorp_user_profile');
    setUserProfile(null);
    setAuthState('login');
    setCurrentView('list');
    setRequests([]);
  };

  const loadInitialData = async (profile) => {
    try {
      setLoading(true);
      
      // Load requests based on user role
      let requestsData = [];
      if (profile.roles.includes('x_1437368_gc_prtl.researcher')) {
        requestsData = await service.getMyRequests();
      } else if (profile.roles.includes('x_1437368_gc_prtl.privacy_officer') || 
                 profile.roles.includes('x_1437368_gc_prtl.ethics_committee') ||
                 profile.roles.includes('x_1437368_gc_prtl.data_custodian')) {
        requestsData = await service.getReviewQueue(profile.roles[0]);
      } else {
        requestsData = await service.getAllRequests();
      }
      
      setRequests(requestsData);
    } catch (error) {
      console.error('Failed to load initial data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNew = () => {
    setSelectedRequest(null);
    setCurrentView('new-request');
  };

  const handleEditRequest = (request) => {
    const sysId = typeof request.sys_id === 'object' ? request.sys_id.value : request.sys_id;
    setSelectedRequest(sysId);
    setCurrentView('form');
  };

  const handleViewRequest = (request) => {
    const sysId = typeof request.sys_id === 'object' ? request.sys_id.value : request.sys_id;
    setSelectedRequest(sysId);
    setCurrentView('detail');
  };

  const handleRequestSaved = () => {
    setCurrentView('list');
    loadInitialData(userProfile); // Refresh the list
  };

  const handleBackToList = () => {
    setCurrentView('list');
    setSelectedRequest(null);
  };

  // Show loading during authentication check
  if (authState === 'checking') {
    return (
      <div className="portal-loading">
        <div className="loading-spinner"></div>
        <p>Loading GovCorp Data Request Portal...</p>
      </div>
    );
  }

  // Show authentication forms
  if (authState === 'login') {
    return (
      <LoginForm 
        onLogin={handleLogin}
        onSwitchToRegister={() => setAuthState('register')}
      />
    );
  }

  if (authState === 'register') {
    return (
      <RegistrationForm 
        onRegister={handleRegister}
        onSwitchToLogin={() => setAuthState('login')}
      />
    );
  }

  // Show main portal for authenticated users
  return (
    <div className="data-request-portal">
      <header className="portal-header">
        <div className="header-content">
          <h1>GovCorp Data Request System</h1>
          <div className="header-info">
            <span className="user-info">
              Welcome, {userProfile ? userProfile.name : 'User'}
            </span>
            {userProfile && (
              <div className="user-details">
                <span className="role-info">
                  Role: {userProfile.primaryRole}
                </span>
                <span className="org-info">
                  {userProfile.organization}
                </span>
                <button onClick={handleLogout} className="logout-btn">
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <Navigation 
        currentView={currentView}
        userProfile={userProfile}
        onNavigate={setCurrentView}
        onCreateNew={handleCreateNew}
      />

      <main className="portal-main">
        {loading && (
          <div className="content-loading">
            <div className="loading-spinner"></div>
            <p>Loading your requests...</p>
          </div>
        )}

        {!loading && currentView === 'list' && (
          <RequestList
            requests={requests}
            userProfile={userProfile}
            onEdit={handleEditRequest}
            onView={handleViewRequest}
            onRefresh={() => loadInitialData(userProfile)}
          />
        )}
        
        {!loading && currentView === 'new-request' && (
          <NewRequestForm
            userProfile={userProfile}
            onSave={handleRequestSaved}
            onCancel={handleBackToList}
          />
        )}
        
        {!loading && currentView === 'form' && (
          <RequestForm
            requestId={selectedRequest}
            userProfile={userProfile}
            onSave={handleRequestSaved}
            onCancel={handleBackToList}
          />
        )}
        
        {!loading && currentView === 'detail' && selectedRequest && (
          <RequestDetail
            requestId={selectedRequest}
            userProfile={userProfile}
            onEdit={handleEditRequest}
            onBack={handleBackToList}
          />
        )}

        {!loading && currentView === 'help' && (
          <div className="help-content">
            <h2>Help & Guidelines</h2>
            <div className="help-sections">
              <div className="help-section">
                <h3>Getting Started</h3>
                <p>Welcome to the GovCorp Data Request System. This portal allows you to submit and track requests for medical research data access.</p>
                <ul>
                  <li>Log new requests using the "Log New Request" button</li>
                  <li>Track existing requests in your dashboard</li>
                  <li>Review and approve requests based on your role</li>
                </ul>
              </div>
              
              <div className="help-section">
                <h3>Compliance Requirements</h3>
                <ul>
                  <li><strong>Australian Privacy Act 1988:</strong> All requests must comply with privacy principles</li>
                  <li><strong>AIHW Act 1987:</strong> Data access follows strict governance protocols</li>
                  <li><strong>NHMRC Guidelines:</strong> Research ethics approval may be required</li>
                </ul>
              </div>

              <div className="help-section">
                <h3>Contact Support</h3>
                <p>For technical assistance or questions about data access:</p>
                <ul>
                  <li>Email: support@govcorp.gov.au</li>
                  <li>Phone: 1800 GOV CORP</li>
                  <li>Portal Help Desk: Available 9 AM - 5 PM AEST</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="portal-footer">
        <div className="footer-content">
          <p>
            Compliant with Australian Privacy Act 1988 and AIHW Act 1987 | 
            Microsoft Purview Integration | 
            Secure Medical Research Data Management
          </p>
          <p className="footer-version">
            Version 2.0 | Logged in as {userProfile?.primaryRole} | Last login: {new Date().toLocaleDateString()}
          </p>
        </div>
      </footer>
    </div>
  );
}