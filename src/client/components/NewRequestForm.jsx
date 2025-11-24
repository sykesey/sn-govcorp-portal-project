import React, { useState, useEffect } from 'react';
import { DataRequestService } from '../services/DataRequestService.js';
import './RequestForm.css';

export default function NewRequestForm({ userProfile, onSave, onCancel }) {
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [currentStep, setCurrentStep] = useState(1);

  const service = new DataRequestService();

  useEffect(() => {
    initializeNewRequest();
  }, [userProfile]);

  const initializeNewRequest = () => {
    setFormData({
      // Pre-populate with current user info where possible
      primary_researcher: userProfile?.sys_id || '',
      contact_email: userProfile?.email || '',
      request_state: 'draft',
      requested_start_date: new Date().toISOString().split('T')[0], // Today's date
      // Default geographic scope to National for Australian context
      geographic_scope: 'national'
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

  const handleMultiSelectChange = (field, value, checked) => {
    const currentValues = formData[field] ? formData[field].split(',') : [];
    let newValues;
    
    if (checked) {
      newValues = [...currentValues, value];
    } else {
      newValues = currentValues.filter(v => v !== value);
    }
    
    handleInputChange(field, newValues.join(','));
  };

  const validateStep = (step) => {
    const newErrors = {};
    
    switch (step) {
      case 1: // Basic Information
        if (!formData.short_description?.trim()) {
          newErrors.short_description = 'Short description is required';
        } else if (formData.short_description.length > 200) {
          newErrors.short_description = 'Short description must be 200 characters or less';
        }
        break;
        
      case 2: // Requestor Information
        if (!formData.primary_researcher) newErrors.primary_researcher = 'Primary researcher is required';
        if (!formData.research_organization?.trim()) newErrors.research_organization = 'Research organization is required';
        if (!formData.contact_email?.trim()) {
          newErrors.contact_email = 'Contact email is required';
        } else if (!/\S+@\S+\.\S+/.test(formData.contact_email)) {
          newErrors.contact_email = 'Please enter a valid email address';
        }
        break;
        
      case 3: // Research Details
        if (!formData.research_purpose?.trim()) {
          newErrors.research_purpose = 'Research purpose is required';
        } else if (formData.research_purpose.length > 2000) {
          newErrors.research_purpose = 'Research purpose must be 2000 characters or less';
        }
        
        if (!formData.research_methodology?.trim()) {
          newErrors.research_methodology = 'Research methodology is required';
        } else if (formData.research_methodology.length > 2000) {
          newErrors.research_methodology = 'Research methodology must be 2000 characters or less';
        }
        
        if (!formData.requested_start_date) newErrors.requested_start_date = 'Requested start date is required';
        if (!formData.requested_end_date) newErrors.requested_end_date = 'Requested end date is required';
        
        // Validate date range
        if (formData.requested_start_date && formData.requested_end_date) {
          const startDate = new Date(formData.requested_start_date);
          const endDate = new Date(formData.requested_end_date);
          if (endDate <= startDate) {
            newErrors.requested_end_date = 'End date must be after start date';
          }
        }
        break;
        
      case 4: // Data Specifications
        if (!formData.patient_population_description?.trim()) {
          newErrors.patient_population_description = 'Patient population description is required';
        } else if (formData.patient_population_description.length > 1000) {
          newErrors.patient_population_description = 'Patient population description must be 1000 characters or less';
        }
        break;
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    setCurrentStep(prev => prev - 1);
  };

  const handleSubmit = async (submitForReview = false) => {
    // Validate all steps
    let isValid = true;
    for (let step = 1; step <= 4; step++) {
      if (!validateStep(step)) {
        isValid = false;
      }
    }
    
    if (!isValid) {
      alert('Please fix all validation errors before submitting');
      return;
    }

    try {
      setLoading(true);
      
      // Prepare the data for submission
      const submitData = {
        ...formData,
        request_state: submitForReview ? 'submitted' : 'draft',
        // Auto-generate project title if not provided
        project_title: formData.project_title || formData.short_description
      };
      
      await service.createRequest(submitData);
      
      alert(submitForReview ? 
        'Request submitted for review successfully!' : 
        'Request saved as draft successfully!');
      onSave();
    } catch (error) {
      alert('Failed to save request: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="form-loading">
        <div className="loading-spinner"></div>
        <p>Creating your data access request...</p>
      </div>
    );
  }

  return (
    <div className="request-form new-request-form">
      <div className="form-header">
        <h2>Log New Data Access Request</h2>
        <div className="step-indicator">
          <div className={`step ${currentStep >= 1 ? 'active' : ''} ${currentStep > 1 ? 'completed' : ''}`}>
            <span>1</span>
            <label>Basic Info</label>
          </div>
          <div className={`step ${currentStep >= 2 ? 'active' : ''} ${currentStep > 2 ? 'completed' : ''}`}>
            <span>2</span>
            <label>Requestor</label>
          </div>
          <div className={`step ${currentStep >= 3 ? 'active' : ''} ${currentStep > 3 ? 'completed' : ''}`}>
            <span>3</span>
            <label>Research</label>
          </div>
          <div className={`step ${currentStep >= 4 ? 'active' : ''} ${currentStep > 4 ? 'completed' : ''}`}>
            <span>4</span>
            <label>Data & Ethics</label>
          </div>
        </div>
      </div>

      <form className="multi-step-form">
        {/* Step 1: Basic Information */}
        {currentStep === 1 && (
          <div className="form-step">
            <h3>Basic Information</h3>
            <p className="step-description">
              Provide a brief description of your data access request. This will be used for identification and initial screening.
            </p>
            
            <div className="form-group">
              <label htmlFor="short_description">
                Short Description *
                <span className="help-text">Brief summary of your data request (max 200 characters)</span>
              </label>
              <textarea
                id="short_description"
                value={formData.short_description || ''}
                onChange={(e) => handleInputChange('short_description', e.target.value)}
                maxLength="200"
                rows="3"
                className={errors.short_description ? 'error' : ''}
                placeholder="e.g., COVID-19 vaccination effectiveness study in elderly population"
              />
              <div className="char-counter">
                {(formData.short_description || '').length}/200
              </div>
              {errors.short_description && <span className="error-message">{errors.short_description}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="project_title">
                Full Project Title
                <span className="help-text">Complete title of your research project (optional - will use short description if not provided)</span>
              </label>
              <input
                type="text"
                id="project_title"
                value={formData.project_title || ''}
                onChange={(e) => handleInputChange('project_title', e.target.value)}
                maxLength="500"
                placeholder="Full academic title of your research project"
              />
            </div>
          </div>
        )}

        {/* Step 2: Requestor Information */}
        {currentStep === 2 && (
          <div className="form-step">
            <h3>Requestor Information</h3>
            <p className="step-description">
              Provide details about the primary researcher and organization. This information is used for communication and verification.
            </p>

            <div className="form-group">
              <label htmlFor="primary_researcher">
                Primary Researcher *
                <span className="help-text">The lead researcher responsible for this request</span>
              </label>
              <input
                type="text"
                id="primary_researcher"
                value={userProfile?.name || ''}
                disabled={true}
                className="disabled-field"
              />
              <span className="help-text">This is set to your current user profile</span>
              {errors.primary_researcher && <span className="error-message">{errors.primary_researcher}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="research_organization">
                Research Organization *
                <span className="help-text">Name of your institution or organization (max 200 characters)</span>
              </label>
              <input
                type="text"
                id="research_organization"
                value={formData.research_organization || ''}
                onChange={(e) => handleInputChange('research_organization', e.target.value)}
                maxLength="200"
                className={errors.research_organization ? 'error' : ''}
                placeholder="e.g., University of Melbourne, Monash University, CSIRO"
              />
              {errors.research_organization && <span className="error-message">{errors.research_organization}</span>}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="contact_email">
                  Contact Email *
                  <span className="help-text">Primary email for all communications</span>
                </label>
                <input
                  type="email"
                  id="contact_email"
                  value={formData.contact_email || ''}
                  onChange={(e) => handleInputChange('contact_email', e.target.value)}
                  className={errors.contact_email ? 'error' : ''}
                  placeholder="researcher@university.edu.au"
                />
                {errors.contact_email && <span className="error-message">{errors.contact_email}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="contact_phone">
                  Contact Phone
                  <span className="help-text">Optional: Phone number for urgent communications</span>
                </label>
                <input
                  type="tel"
                  id="contact_phone"
                  value={formData.contact_phone || ''}
                  onChange={(e) => handleInputChange('contact_phone', e.target.value)}
                  placeholder="+61 3 9876 5432"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Research Details */}
        {currentStep === 3 && (
          <div className="form-step">
            <h3>Research Details</h3>
            <p className="step-description">
              Describe your research in detail. This information is critical for ethics and privacy assessment.
            </p>

            <div className="form-group">
              <label htmlFor="research_purpose">
                Research Purpose *
                <span className="help-text">Detailed explanation of your research objectives and goals (max 2000 characters)</span>
              </label>
              <textarea
                id="research_purpose"
                value={formData.research_purpose || ''}
                onChange={(e) => handleInputChange('research_purpose', e.target.value)}
                maxLength="2000"
                rows="6"
                className={errors.research_purpose ? 'error' : ''}
                placeholder="Describe the research question, objectives, and how this data will contribute to knowledge..."
              />
              <div className="char-counter">
                {(formData.research_purpose || '').length}/2000
              </div>
              {errors.research_purpose && <span className="error-message">{errors.research_purpose}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="research_methodology">
                Research Methodology *
                <span className="help-text">Detailed description of your research methods and approach (max 2000 characters)</span>
              </label>
              <textarea
                id="research_methodology"
                value={formData.research_methodology || ''}
                onChange={(e) => handleInputChange('research_methodology', e.target.value)}
                maxLength="2000"
                rows="6"
                className={errors.research_methodology ? 'error' : ''}
                placeholder="Describe your research design, statistical methods, analysis plan..."
              />
              <div className="char-counter">
                {(formData.research_methodology || '').length}/2000
              </div>
              {errors.research_methodology && <span className="error-message">{errors.research_methodology}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="expected_outcomes">
                Expected Outcomes
                <span className="help-text">What outcomes or benefits do you expect from this research? (max 1000 characters)</span>
              </label>
              <textarea
                id="expected_outcomes"
                value={formData.expected_outcomes || ''}
                onChange={(e) => handleInputChange('expected_outcomes', e.target.value)}
                maxLength="1000"
                rows="4"
                placeholder="Describe expected research outcomes, publications, policy implications..."
              />
              <div className="char-counter">
                {(formData.expected_outcomes || '').length}/1000
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="project_duration">
                Project Duration
                <span className="help-text">How long will this research project take? (e.g., "2 years", "18 months")</span>
              </label>
              <input
                type="text"
                id="project_duration"
                value={formData.project_duration || ''}
                onChange={(e) => handleInputChange('project_duration', e.target.value)}
                placeholder="e.g., 2 years, 18 months, 6 months"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="requested_start_date">
                  Requested Start Date *
                  <span className="help-text">When do you need access to begin?</span>
                </label>
                <input
                  type="date"
                  id="requested_start_date"
                  value={formData.requested_start_date || ''}
                  onChange={(e) => handleInputChange('requested_start_date', e.target.value)}
                  className={errors.requested_start_date ? 'error' : ''}
                />
                {errors.requested_start_date && <span className="error-message">{errors.requested_start_date}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="requested_end_date">
                  Requested End Date *
                  <span className="help-text">When will you no longer need access?</span>
                </label>
                <input
                  type="date"
                  id="requested_end_date"
                  value={formData.requested_end_date || ''}
                  onChange={(e) => handleInputChange('requested_end_date', e.target.value)}
                  className={errors.requested_end_date ? 'error' : ''}
                />
                {errors.requested_end_date && <span className="error-message">{errors.requested_end_date}</span>}
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Data Specifications & Ethics */}
        {currentStep === 4 && (
          <div className="form-step">
            <h3>Data Specifications & Ethics</h3>
            <p className="step-description">
              Specify the data you need and provide ethics information if available. Ethics approval may be required before data access is granted.
            </p>

            {/* Data Specifications */}
            <div className="form-section">
              <h4>Data Specifications</h4>
              
              <div className="form-group">
                <label>
                  Data Types Requested
                  <span className="help-text">Select all types of data you need (check all that apply)</span>
                </label>
                <div className="checkbox-group">
                  {[
                    'Demographics',
                    'Diagnoses', 
                    'Procedures',
                    'Medications',
                    'Laboratory Results',
                    'Imaging',
                    'Genomic Data'
                  ].map(type => (
                    <label key={type} className="checkbox-item">
                      <input
                        type="checkbox"
                        checked={formData.data_types_requested?.includes(type) || false}
                        onChange={(e) => handleMultiSelectChange('data_types_requested', type, e.target.checked)}
                      />
                      {type}
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="patient_population_description">
                  Patient Population Description *
                  <span className="help-text">Describe the patient population you're studying (max 1000 characters)</span>
                </label>
                <textarea
                  id="patient_population_description"
                  value={formData.patient_population_description || ''}
                  onChange={(e) => handleInputChange('patient_population_description', e.target.value)}
                  maxLength="1000"
                  rows="4"
                  className={errors.patient_population_description ? 'error' : ''}
                  placeholder="e.g., Adults aged 65+ with diabetes, admitted to Victorian hospitals between 2020-2023..."
                />
                <div className="char-counter">
                  {(formData.patient_population_description || '').length}/1000
                </div>
                {errors.patient_population_description && <span className="error-message">{errors.patient_population_description}</span>}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="estimated_record_count">
                    Estimated Record Count
                    <span className="help-text">Approximate number of records you expect</span>
                  </label>
                  <input
                    type="number"
                    id="estimated_record_count"
                    value={formData.estimated_record_count || ''}
                    onChange={(e) => handleInputChange('estimated_record_count', e.target.value)}
                    min="1"
                    placeholder="e.g., 10000"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="geographic_scope">
                    Geographic Scope
                    <span className="help-text">Geographic area for your data request</span>
                  </label>
                  <select
                    id="geographic_scope"
                    value={formData.geographic_scope || 'national'}
                    onChange={(e) => handleInputChange('geographic_scope', e.target.value)}
                  >
                    <option value="national">National</option>
                    <option value="state_specific">State-specific</option>
                    <option value="regional">Regional</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="data_period_start">
                    Time Period - Start Date
                    <span className="help-text">Start of the time period for data you need</span>
                  </label>
                  <input
                    type="date"
                    id="data_period_start"
                    value={formData.data_period_start || ''}
                    onChange={(e) => handleInputChange('data_period_start', e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="data_period_end">
                    Time Period - End Date
                    <span className="help-text">End of the time period for data you need</span>
                  </label>
                  <input
                    type="date"
                    id="data_period_end"
                    value={formData.data_period_end || ''}
                    onChange={(e) => handleInputChange('data_period_end', e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Ethics & Compliance */}
            <div className="form-section">
              <h4>Ethics & Compliance (Optional)</h4>
              <p className="section-note">
                If you already have ethics approval, please provide the details below. If not, ethics approval may be required before data access is granted.
              </p>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="ethics_approval_number">
                    Ethics Approval Number
                    <span className="help-text">If you have ethics approval, provide the approval number (max 100 characters)</span>
                  </label>
                  <input
                    type="text"
                    id="ethics_approval_number"
                    value={formData.ethics_approval_number || ''}
                    onChange={(e) => handleInputChange('ethics_approval_number', e.target.value)}
                    maxLength="100"
                    placeholder="e.g., HREC/2023/123456"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="ethics_committee_name">
                    Ethics Committee Name
                    <span className="help-text">Name of the ethics committee that granted approval (max 200 characters)</span>
                  </label>
                  <input
                    type="text"
                    id="ethics_committee_name"
                    value={formData.ethics_committee_name || ''}
                    onChange={(e) => handleInputChange('ethics_committee_name', e.target.value)}
                    maxLength="200"
                    placeholder="e.g., University of Melbourne Human Research Ethics Committee"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="ethics_approval_expiry_date">
                  Ethics Approval Expiry Date
                  <span className="help-text">When does your ethics approval expire?</span>
                </label>
                <input
                  type="date"
                  id="ethics_approval_expiry_date"
                  value={formData.ethics_approval_expiry_date || ''}
                  onChange={(e) => handleInputChange('ethics_approval_expiry_date', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="funding_source">
                  Funding Source
                  <span className="help-text">Who is funding this research? (max 200 characters)</span>
                </label>
                <input
                  type="text"
                  id="funding_source"
                  value={formData.funding_source || ''}
                  onChange={(e) => handleInputChange('funding_source', e.target.value)}
                  maxLength="200"
                  placeholder="e.g., NHMRC, ARC, University internal funding"
                />
              </div>

              <div className="form-group">
                <label htmlFor="conflicts_of_interest_declaration">
                  Conflicts of Interest Declaration
                  <span className="help-text">Declare any potential conflicts of interest (max 1000 characters)</span>
                </label>
                <textarea
                  id="conflicts_of_interest_declaration"
                  value={formData.conflicts_of_interest_declaration || ''}
                  onChange={(e) => handleInputChange('conflicts_of_interest_declaration', e.target.value)}
                  maxLength="1000"
                  rows="4"
                  placeholder="Declare any financial, professional, or personal relationships that could influence this research, or state 'No conflicts of interest'"
                />
                <div className="char-counter">
                  {(formData.conflicts_of_interest_declaration || '').length}/1000
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Form Navigation */}
        <div className="form-navigation">
          <div className="nav-buttons">
            {currentStep > 1 && (
              <button type="button" onClick={handlePrevious} className="btn-previous">
                Previous
              </button>
            )}
            
            {currentStep < 4 ? (
              <button type="button" onClick={handleNext} className="btn-next">
                Next
              </button>
            ) : (
              <div className="final-buttons">
                <button type="button" onClick={onCancel} className="btn-cancel">
                  Cancel
                </button>
                <button 
                  type="button" 
                  onClick={() => handleSubmit(false)}
                  disabled={loading} 
                  className="btn-save"
                >
                  {loading ? 'Saving...' : 'Save as Draft'}
                </button>
                <button 
                  type="button" 
                  onClick={() => handleSubmit(true)}
                  disabled={loading} 
                  className="btn-submit"
                >
                  {loading ? 'Submitting...' : 'Submit for Review'}
                </button>
              </div>
            )}
          </div>
          
          <div className="step-info">
            Step {currentStep} of 4
          </div>
        </div>
      </form>
    </div>
  );
}