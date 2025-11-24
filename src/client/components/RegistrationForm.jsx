import React, { useState } from 'react';
import './AuthenticationForm.css';

export default function RegistrationForm({ onRegister, onSwitchToLogin }) {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    organization: '',
    role: 'researcher',
    researchArea: '',
    qualifications: '',
    password: '',
    confirmPassword: '',
    agreeToTerms: false
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Clear field error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: null
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.firstName.trim()) newErrors.firstName = 'First name is required';
    if (!formData.lastName.trim()) newErrors.lastName = 'Last name is required';
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }
    if (!formData.organization.trim()) newErrors.organization = 'Organization is required';
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    if (!formData.agreeToTerms) {
      newErrors.agreeToTerms = 'You must agree to the terms and conditions';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);
      
      // Mock registration - in real implementation, this would create ServiceNow user
      const newUser = {
        sys_id: `user_${Date.now()}`,
        username: formData.email,
        name: `${formData.firstName} ${formData.lastName}`,
        email: formData.email,
        phone: formData.phone,
        organization: formData.organization,
        roles: [`x_1437368_gc_prtl.${formData.role}`],
        primaryRole: formData.role,
        researchArea: formData.researchArea,
        qualifications: formData.qualifications,
        isAuthenticated: true,
        registrationDate: new Date().toISOString(),
        status: 'pending_approval' // New registrations require approval
      };
      
      // Store in localStorage for demo
      localStorage.setItem('govcorp_user_profile', JSON.stringify(newUser));
      
      alert('Registration successful! Your account is pending approval. You can log in once approved.');
      onRegister(newUser);
      
    } catch (error) {
      setErrors({ general: 'Registration failed. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card registration-card">
        <div className="auth-header">
          <h2>Register for GovCorp Data Portal</h2>
          <p>Join the secure medical research data ecosystem</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form registration-form">
          {/* Personal Information */}
          <div className="form-section">
            <h3>Personal Information</h3>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="firstName">First Name *</label>
                <input
                  type="text"
                  id="firstName"
                  value={formData.firstName}
                  onChange={(e) => handleInputChange('firstName', e.target.value)}
                  className={errors.firstName ? 'error' : ''}
                  placeholder="Enter your first name"
                />
                {errors.firstName && <span className="error-text">{errors.firstName}</span>}
              </div>
              <div className="form-group">
                <label htmlFor="lastName">Last Name *</label>
                <input
                  type="text"
                  id="lastName"
                  value={formData.lastName}
                  onChange={(e) => handleInputChange('lastName', e.target.value)}
                  className={errors.lastName ? 'error' : ''}
                  placeholder="Enter your last name"
                />
                {errors.lastName && <span className="error-text">{errors.lastName}</span>}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="email">Email Address *</label>
                <input
                  type="email"
                  id="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className={errors.email ? 'error' : ''}
                  placeholder="your.name@institution.edu.au"
                />
                {errors.email && <span className="error-text">{errors.email}</span>}
              </div>
              <div className="form-group">
                <label htmlFor="phone">Phone Number</label>
                <input
                  type="tel"
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  placeholder="+61 3 9876 5432"
                />
              </div>
            </div>
          </div>

          {/* Professional Information */}
          <div className="form-section">
            <h3>Professional Information</h3>
            <div className="form-group">
              <label htmlFor="organization">Organization / Institution *</label>
              <input
                type="text"
                id="organization"
                value={formData.organization}
                onChange={(e) => handleInputChange('organization', e.target.value)}
                className={errors.organization ? 'error' : ''}
                placeholder="University of Melbourne, CSIRO, etc."
              />
              {errors.organization && <span className="error-text">{errors.organization}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="role">Primary Role</label>
              <select
                id="role"
                value={formData.role}
                onChange={(e) => handleInputChange('role', e.target.value)}
              >
                <option value="researcher">Medical Researcher</option>
                <option value="privacy_officer">Privacy Officer</option>
                <option value="ethics_committee">Ethics Committee Member</option>
                <option value="data_custodian">Data Custodian</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="researchArea">Research Area / Specialization</label>
              <input
                type="text"
                id="researchArea"
                value={formData.researchArea}
                onChange={(e) => handleInputChange('researchArea', e.target.value)}
                placeholder="e.g., Epidemiology, Clinical Trials, Public Health"
              />
            </div>

            <div className="form-group">
              <label htmlFor="qualifications">Qualifications</label>
              <textarea
                id="qualifications"
                value={formData.qualifications}
                onChange={(e) => handleInputChange('qualifications', e.target.value)}
                rows="3"
                placeholder="Brief description of your qualifications and experience"
              />
            </div>
          </div>

          {/* Security */}
          <div className="form-section">
            <h3>Account Security</h3>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="password">Password *</label>
                <input
                  type="password"
                  id="password"
                  value={formData.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  className={errors.password ? 'error' : ''}
                  placeholder="Minimum 8 characters"
                />
                {errors.password && <span className="error-text">{errors.password}</span>}
              </div>
              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm Password *</label>
                <input
                  type="password"
                  id="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                  className={errors.confirmPassword ? 'error' : ''}
                  placeholder="Re-enter your password"
                />
                {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
              </div>
            </div>
          </div>

          {/* Terms Agreement */}
          <div className="form-section">
            <div className="form-group checkbox-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={formData.agreeToTerms}
                  onChange={(e) => handleInputChange('agreeToTerms', e.target.checked)}
                />
                <span className="checkmark"></span>
                I agree to the <a href="#" target="_blank">Terms and Conditions</a> and 
                <a href="#" target="_blank"> Privacy Policy</a> *
              </label>
              {errors.agreeToTerms && <span className="error-text">{errors.agreeToTerms}</span>}
            </div>
          </div>

          {errors.general && <div className="error-message">{errors.general}</div>}

          <button type="submit" disabled={loading} className="auth-button primary">
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="auth-footer">
          <p>Already have an account?</p>
          <button onClick={onSwitchToLogin} className="auth-link">
            Sign in here
          </button>
        </div>

        <div className="registration-note">
          <p><strong>Note:</strong> New registrations require approval from system administrators. 
          You will receive an email confirmation once your account is approved.</p>
        </div>
      </div>
    </div>
  );
}