import React, { useState, useEffect } from 'react';
import { DataRequestService } from '../services/DataRequestService.js';
import './RequestForm.css';

export default function RequestForm({ requestId, userProfile, onSave, onCancel }) {
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [isEditing, setIsEditing] = useState(false);

  const service = new DataRequestService();

  useEffect(() => {
    if (requestId) {
      loadRequest();
      setIsEditing(true);
    } else {
      initializeNewRequest();
    }
  }, [requestId]);

  const loadRequest = async () => {
    try {
      setLoading(true);
      const request = await service.getRequest(requestId);
      
      // Extract primitive values from ServiceNow fields
      const cleanedData = {};
      Object.keys(request).forEach(key => {
        const value = request[key];
        cleanedData[key] = typeof value === 'object' && value !== null ? 
          (value.display_value || value.value || value) : value;
      });
      
      setFormData(cleanedData);
    } catch (error) {
      alert('Failed to load request: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const initializeNewRequest = () => {
    setFormData({
      state: 'draft',
      priority: 'medium',
      security_classification: 'confidential',
      data_processing_location: 'australia',
      access_duration_months: '12',
      data_retention_period: '7',
      cross_border_transfer_required: 'false',
      app8_assessment_completed: 'false',
      compliance_monitoring_required: 'false',
      can_be_revoked: 'true'
    });
  };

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
    
    // Basic required fields
    if (!formData.title) newErrors.title = 'Title is required';
    if (!formData.research_project) newErrors.research_project = 'Research project is required';
    if (!formData.research_institution) newErrors.research_institution = 'Research institution is required';
    if (!formData.principal_investigator) newErrors.principal_investigator = 'Principal investigator is required';
    
    // Enhanced compliance requirements
    if (formData.state !== 'draft') {
      if (!formData.research_purpose) newErrors.research_purpose = 'Research purpose and justification required';
      if (!formData.scientific_merit_justification) newErrors.scientific_merit_justification = 'Scientific merit justification required (NHMRC)';
      if (!formData.public_benefit_statement) newErrors.public_benefit_statement = 'Public benefit statement required (NHMRC)';
      if (!formData.minimum_data_justification) newErrors.minimum_data_justification = 'Minimum data principle justification required';
      if (!formData.data_required) newErrors.data_required = 'Data requirements specification required';
      if (!formData.patient_cohort) newErrors.patient_cohort = 'Patient cohort description required';
      if (!formData.nhmrc_research_category) newErrors.nhmrc_research_category = 'NHMRC research category required';
    }
    
    // Cross-border transfer validation (APP 8)
    if (formData.cross_border_transfer_required === 'true') {
      if (formData.app8_assessment_completed !== 'true') {
        newErrors.app8_assessment_completed = 'APP 8 assessment must be completed for cross-border transfers';
      }
      if (!formData.adequate_protection_measures) {
        newErrors.adequate_protection_measures = 'Adequate protection measures required for cross-border transfers';
      }
      if (!formData.overseas_jurisdiction) {
        newErrors.overseas_jurisdiction = 'Overseas jurisdiction must be specified';
      }
    }
    
    // Date validation
    if (formData.data_period_from && formData.data_period_to) {
      const fromDate = new Date(formData.data_period_from);
      const toDate = new Date(formData.data_period_to);
      if (fromDate > toDate) {
        newErrors.data_period_to = 'End date must be after start date';
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      alert('Please fix the validation errors before submitting');
      return;
    }

    try {
      setLoading(true);
      
      if (isEditing) {
        await service.updateRequest(requestId, formData);
        alert('Request updated successfully');
      } else {
        await service.createRequest(formData);
        alert('Request created successfully');
      }
      
      onSave();
    } catch (error) {
      alert('Failed to save request: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitForReview = async () => {
    if (!validateForm()) {
      alert('Please fix all validation errors before submitting for review');
      return;
    }

    try {
      setLoading(true);
      const updatedData = { ...formData, state: 'submitted' };
      
      if (isEditing) {
        await service.updateRequest(requestId, updatedData);
      } else {
        await service.createRequest(updatedData);
      }
      
      alert('Request submitted for review successfully');
      onSave();
    } catch (error) {
      alert('Failed to submit request: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="form-loading">
        <div className="loading-spinner"></div>
        <p>Loading request form...</p>
      </div>
    );
  }

  const canEdit = formData.state === 'draft' || 
                  userProfile?.roles?.includes('x_1437368_gc_prtl.admin');

  return (
    <div className="request-form">
      <div className="form-header">
        <h2>{isEditing ? 'Edit Data Access Request' : 'New Data Access Request'}</h2>
        {formData.number && <span className="request-number">#{formData.number}</span>}
      </div>

      <form onSubmit={handleSubmit}>
        {/* Basic Information */}
        <div className="form-section">
          <h3>Basic Information</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Title *</label>
              <input
                type="text"
                value={formData.title || ''}
                onChange={(e) => handleInputChange('title', e.target.value)}
                disabled={!canEdit}
                className={errors.title ? 'error' : ''}
              />
              {errors.title && <span className="error-message">{errors.title}</span>}
            </div>
            <div className="form-group">
              <label>Priority</label>
              <select
                value={formData.priority || 'medium'}
                onChange={(e) => handleInputChange('priority', e.target.value)}
                disabled={!canEdit}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Research Project *</label>
              <input
                type="text"
                value={formData.research_project || ''}
                onChange={(e) => handleInputChange('research_project', e.target.value)}
                disabled={!canEdit}
                className={errors.research_project ? 'error' : ''}
              />
              {errors.research_project && <span className="error-message">{errors.research_project}</span>}
            </div>
            <div className="form-group">
              <label>Research Institution *</label>
              <input
                type="text"
                value={formData.research_institution || ''}
                onChange={(e) => handleInputChange('research_institution', e.target.value)}
                disabled={!canEdit}
                className={errors.research_institution ? 'error' : ''}
              />
              {errors.research_institution && <span className="error-message">{errors.research_institution}</span>}
            </div>
          </div>
        </div>

        {/* NHMRC Compliance */}
        <div className="form-section">
          <h3>NHMRC Research Requirements</h3>
          <div className="form-group">
            <label>NHMRC Research Category *</label>
            <select
              value={formData.nhmrc_research_category || ''}
              onChange={(e) => handleInputChange('nhmrc_research_category', e.target.value)}
              disabled={!canEdit}
              className={errors.nhmrc_research_category ? 'error' : ''}
            >
              <option value="">Select Category</option>
              <option value="basic_research">Basic Research</option>
              <option value="applied_research">Applied Research</option>
              <option value="translational_research">Translational Research</option>
              <option value="clinical_trial">Clinical Trial</option>
              <option value="population_health">Population Health Research</option>
              <option value="health_services_research">Health Services Research</option>
            </select>
            {errors.nhmrc_research_category && <span className="error-message">{errors.nhmrc_research_category}</span>}
          </div>

          <div className="form-group">
            <label>Research Purpose & Justification *</label>
            <textarea
              value={formData.research_purpose || ''}
              onChange={(e) => handleInputChange('research_purpose', e.target.value)}
              disabled={!canEdit}
              rows="4"
              className={errors.research_purpose ? 'error' : ''}
              placeholder="Describe the research purpose, objectives, and methodology in detail"
            />
            {errors.research_purpose && <span className="error-message">{errors.research_purpose}</span>}
          </div>

          <div className="form-group">
            <label>Scientific Merit Justification *</label>
            <textarea
              value={formData.scientific_merit_justification || ''}
              onChange={(e) => handleInputChange('scientific_merit_justification', e.target.value)}
              disabled={!canEdit}
              rows="3"
              className={errors.scientific_merit_justification ? 'error' : ''}
              placeholder="Justify the scientific merit and contribution to knowledge"
            />
            {errors.scientific_merit_justification && <span className="error-message">{errors.scientific_merit_justification}</span>}
          </div>

          <div className="form-group">
            <label>Public Benefit Statement *</label>
            <textarea
              value={formData.public_benefit_statement || ''}
              onChange={(e) => handleInputChange('public_benefit_statement', e.target.value)}
              disabled={!canEdit}
              rows="3"
              className={errors.public_benefit_statement ? 'error' : ''}
              placeholder="Describe how this research will benefit the public"
            />
            {errors.public_benefit_statement && <span className="error-message">{errors.public_benefit_statement}</span>}
          </div>
        </div>

        {/* Data Requirements */}
        <div className="form-section">
          <h3>Data Requirements</h3>
          <div className="form-group">
            <label>Data Required (Detailed Specification) *</label>
            <textarea
              value={formData.data_required || ''}
              onChange={(e) => handleInputChange('data_required', e.target.value)}
              disabled={!canEdit}
              rows="4"
              className={errors.data_required ? 'error' : ''}
              placeholder="Specify exactly what data elements are required"
            />
            {errors.data_required && <span className="error-message">{errors.data_required}</span>}
          </div>

          <div className="form-group">
            <label>Minimum Data Principle Justification *</label>
            <textarea
              value={formData.minimum_data_justification || ''}
              onChange={(e) => handleInputChange('minimum_data_justification', e.target.value)}
              disabled={!canEdit}
              rows="3"
              className={errors.minimum_data_justification ? 'error' : ''}
              placeholder="Justify why this is the minimum data required for the research"
            />
            {errors.minimum_data_justification && <span className="error-message">{errors.minimum_data_justification}</span>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Data Period From *</label>
              <input
                type="date"
                value={formData.data_period_from || ''}
                onChange={(e) => handleInputChange('data_period_from', e.target.value)}
                disabled={!canEdit}
              />
            </div>
            <div className="form-group">
              <label>Data Period To *</label>
              <input
                type="date"
                value={formData.data_period_to || ''}
                onChange={(e) => handleInputChange('data_period_to', e.target.value)}
                disabled={!canEdit}
                className={errors.data_period_to ? 'error' : ''}
              />
              {errors.data_period_to && <span className="error-message">{errors.data_period_to}</span>}
            </div>
          </div>
        </div>

        {/* Privacy & Security */}
        <div className="form-section">
          <h3>Privacy & Security (Australian Privacy Principles)</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Security Classification</label>
              <select
                value={formData.security_classification || 'confidential'}
                onChange={(e) => handleInputChange('security_classification', e.target.value)}
                disabled={!canEdit}
              >
                <option value="public">Public</option>
                <option value="internal">Internal</option>
                <option value="confidential">Confidential</option>
                <option value="restricted">Restricted</option>
              </select>
            </div>
            <div className="form-group">
              <label>Data Processing Location</label>
              <select
                value={formData.data_processing_location || 'australia'}
                onChange={(e) => handleInputChange('data_processing_location', e.target.value)}
                disabled={!canEdit}
              >
                <option value="australia">Australia Only</option>
                <option value="overseas_approved">Overseas (Pre-approved)</option>
                <option value="cloud_australia">Cloud - Australia</option>
                <option value="cloud_overseas">Cloud - Overseas (Requires APP 8 Assessment)</option>
              </select>
            </div>
          </div>

          {/* APP 8 Cross-border Transfer Section */}
          <div className="form-group">
            <label>
              <input
                type="checkbox"
                checked={formData.cross_border_transfer_required === 'true'}
                onChange={(e) => handleInputChange('cross_border_transfer_required', e.target.checked ? 'true' : 'false')}
                disabled={!canEdit}
              />
              Cross-border Transfer Required (APP 8)
            </label>
          </div>

          {formData.cross_border_transfer_required === 'true' && (
            <div className="cross-border-section">
              <div className="form-row">
                <div className="form-group">
                  <label>Overseas Jurisdiction *</label>
                  <input
                    type="text"
                    value={formData.overseas_jurisdiction || ''}
                    onChange={(e) => handleInputChange('overseas_jurisdiction', e.target.value)}
                    disabled={!canEdit}
                    className={errors.overseas_jurisdiction ? 'error' : ''}
                  />
                  {errors.overseas_jurisdiction && <span className="error-message">{errors.overseas_jurisdiction}</span>}
                </div>
                <div className="form-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={formData.app8_assessment_completed === 'true'}
                      onChange={(e) => handleInputChange('app8_assessment_completed', e.target.checked ? 'true' : 'false')}
                      disabled={!canEdit}
                      className={errors.app8_assessment_completed ? 'error' : ''}
                    />
                    APP 8 Assessment Completed *
                  </label>
                  {errors.app8_assessment_completed && <span className="error-message">{errors.app8_assessment_completed}</span>}
                </div>
              </div>

              <div className="form-group">
                <label>Adequate Protection Measures *</label>
                <textarea
                  value={formData.adequate_protection_measures || ''}
                  onChange={(e) => handleInputChange('adequate_protection_measures', e.target.value)}
                  disabled={!canEdit}
                  rows="3"
                  className={errors.adequate_protection_measures ? 'error' : ''}
                  placeholder="Describe the adequate protection measures for cross-border data transfer"
                />
                {errors.adequate_protection_measures && <span className="error-message">{errors.adequate_protection_measures}</span>}
              </div>
            </div>
          )}
        </div>

        {/* Form Actions */}
        <div className="form-actions">
          <button type="button" onClick={onCancel} className="btn-cancel">
            Cancel
          </button>
          
          {canEdit && (
            <>
              <button type="submit" disabled={loading} className="btn-save">
                {loading ? 'Saving...' : (isEditing ? 'Update' : 'Save Draft')}
              </button>
              
              {formData.state === 'draft' && (
                <button 
                  type="button" 
                  onClick={handleSubmitForReview}
                  disabled={loading}
                  className="btn-submit"
                >
                  Submit for Review
                </button>
              )}
            </>
          )}
        </div>
      </form>
    </div>
  );
}