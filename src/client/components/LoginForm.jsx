import React, { useState } from 'react';
import './AuthenticationForm.css';

export default function LoginForm({ onLogin, onSwitchToRegister }) {
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.username || !formData.password) {
      setError('Please enter both username and password');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      // Mock authentication for demo - in real implementation, this would call ServiceNow authentication
      const mockUsers = {
        'researcher@unimelb.edu.au': { 
          name: 'Dr. Sarah Johnson', 
          role: 'x_1437368_gc_prtl.researcher',
          organization: 'University of Melbourne'
        },
        'privacy.officer@health.gov.au': { 
          name: 'Michael Chen', 
          role: 'x_1437368_gc_prtl.privacy_officer',
          organization: 'Department of Health'
        },
        'ethics.chair@ethics.org.au': { 
          name: 'Prof. Emma Wilson', 
          role: 'x_1437368_gc_prtl.ethics_committee',
          organization: 'National Ethics Committee'
        },
        'data.custodian@aihw.gov.au': { 
          name: 'Dr. Robert Taylor', 
          role: 'x_1437368_gc_prtl.data_custodian',
          organization: 'Australian Institute of Health and Welfare'
        },
        'admin@govcorp.gov.au': { 
          name: 'System Administrator', 
          role: 'x_1437368_gc_prtl.admin',
          organization: 'GovCorp IT Services'
        }
      };

      const user = mockUsers[formData.username.toLowerCase()];
      
      if (user && formData.password === 'demo123') {
        const userProfile = {
          sys_id: `user_${Date.now()}`,
          username: formData.username,
          name: user.name,
          email: formData.username,
          organization: user.organization,
          roles: [user.role],
          primaryRole: user.role.split('.').pop(),
          isAuthenticated: true
        };
        
        // Store in localStorage for demo persistence
        localStorage.setItem('govcorp_user_profile', JSON.stringify(userProfile));
        
        onLogin(userProfile);
      } else {
        setError('Invalid username or password');
      }
    } catch (error) {
      setError('Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h2>Login to GovCorp Data Portal</h2>
          <p>Secure access to medical research data requests</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="username">Username / Email</label>
            <input
              type="email"
              id="username"
              value={formData.username}
              onChange={(e) => handleInputChange('username', e.target.value)}
              placeholder="Enter your email address"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              value={formData.password}
              onChange={(e) => handleInputChange('password', e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <button type="submit" disabled={loading} className="auth-button primary">
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="auth-footer">
          <p>Don't have an account?</p>
          <button onClick={onSwitchToRegister} className="auth-link">
            Register as a new researcher
          </button>
        </div>

        <div className="demo-credentials">
          <h4>Demo Accounts (Password: demo123)</h4>
          <div className="demo-list">
            <div><strong>Researcher:</strong> researcher@unimelb.edu.au</div>
            <div><strong>Privacy Officer:</strong> privacy.officer@health.gov.au</div>
            <div><strong>Ethics Committee:</strong> ethics.chair@ethics.org.au</div>
            <div><strong>Data Custodian:</strong> data.custodian@aihw.gov.au</div>
            <div><strong>Administrator:</strong> admin@govcorp.gov.au</div>
          </div>
        </div>
      </div>
    </div>
  );
}