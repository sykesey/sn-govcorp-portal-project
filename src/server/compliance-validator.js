import { gs, GlideDateTime, GlideRecord } from '@servicenow/glide';

export function complianceValidator(current, previous) {
  try {
    var validationErrors = [];
    var state = current.getValue('state');
    
    // Australian Privacy Act 1988 compliance validations
    validatePrivacyActCompliance(current, validationErrors);
    
    // AIHW Act 1987 compliance validations  
    validateAIHWCompliance(current, validationErrors);
    
    // State-specific validations
    switch(state) {
      case 'submitted':
        validateSubmissionRequirements(current, validationErrors);
        break;
      case 'privacy_review':
        validatePrivacyReviewRequirements(current, validationErrors);
        break;
      case 'ethics_review':
        validateEthicsReviewRequirements(current, validationErrors);
        break;
      case 'approved':
        validateApprovalRequirements(current, validationErrors);
        break;
    }
    
    // If there are validation errors, prevent save and show messages
    if (validationErrors.length > 0) {
      validationErrors.forEach(function(error) {
        gs.addErrorMessage(error);
      });
      current.setAbortAction(true);
      return;
    }
    
    // Log successful validation
    gs.debug('Compliance validation passed for request: ' + current.getValue('number'));
    
  } catch (error) {
    gs.error('Compliance validation failed for request ' + current.getValue('number') + ': ' + error.message);
  }
}

function validatePrivacyActCompliance(current, errors) {
  var dataProcessingLocation = current.getValue('data_processing_location');
  var securityClassification = current.getValue('security_classification');
  var deIdentificationMethod = current.getValue('de_identification_method');
  
  // Data must be processed in Australia for high-security classifications
  if (securityClassification === 'restricted' && dataProcessingLocation !== 'australia') {
    errors.push('Privacy Act Violation: Restricted data must be processed within Australia');
  }
  
  // Overseas processing requires approval for confidential data
  if (securityClassification === 'confidential' && 
      (dataProcessingLocation === 'cloud_overseas' || dataProcessingLocation === 'overseas_approved')) {
    if (!current.getValue('aihw_approval_number')) {
      errors.push('Privacy Act Requirement: AIHW approval required for overseas processing of confidential data');
    }
  }
  
  // De-identification method required for all data releases
  if (current.getValue('state') !== 'draft' && !deIdentificationMethod) {
    errors.push('Privacy Act Requirement: De-identification method must be specified');
  }
  
  // Data retention period compliance
  var retentionPeriod = parseInt(current.getValue('data_retention_period'));
  if (retentionPeriod > 10) {
    errors.push('Privacy Act Guideline: Data retention exceeds recommended maximum of 10 years');
  }
}

function validateAIHWCompliance(current, errors) {
  var researchPurpose = current.getValue('research_purpose').toLowerCase();
  var dataRequired = current.getValue('data_required').toLowerCase();
  
  // AIHW Act requires specific approvals for health data
  if (dataRequired.indexOf('health') !== -1 || dataRequired.indexOf('medical') !== -1) {
    if (!current.getValue('ethics_approval_number')) {
      errors.push('AIHW Act Requirement: Ethics approval required for health data research');
    }
    
    // Check ethics approval expiry
    var ethicsExpiry = current.getValue('ethics_approval_expiry');
    if (ethicsExpiry) {
      var expiryDate = new GlideDateTime(ethicsExpiry);
      var today = new GlideDateTime();
      if (expiryDate.compareTo(today) < 0) {
        errors.push('AIHW Act Requirement: Ethics approval has expired');
      }
    }
  }
  
  // Population health data requires AIHW approval
  if (researchPurpose.indexOf('population') !== -1 || researchPurpose.indexOf('epidemiological') !== -1) {
    if (!current.getValue('aihw_approval_number')) {
      errors.push('AIHW Act Requirement: AIHW approval required for population health research');
    }
  }
  
  // Indigenous health data requires special handling
  if (dataRequired.indexOf('indigenous') !== -1 || researchPurpose.indexOf('aboriginal') !== -1 || 
      researchPurpose.indexOf('torres strait') !== -1) {
    if (current.getValue('privacy_impact_level') !== 'critical') {
      errors.push('AIHW Guidelines: Indigenous health data requires critical privacy impact assessment');
    }
  }
}

function validateSubmissionRequirements(current, errors) {
  // Core submission requirements
  var requiredFields = [
    'title', 'research_project', 'research_institution', 'principal_investigator',
    'research_purpose', 'data_required', 'patient_cohort', 'data_period_from', 'data_period_to'
  ];
  
  requiredFields.forEach(function(field) {
    if (!current.getValue(field)) {
      errors.push('Submission Requirement: ' + field.replace(/_/g, ' ') + ' is required');
    }
  });
  
  // Date validation
  var fromDate = new GlideDateTime(current.getValue('data_period_from'));
  var toDate = new GlideDateTime(current.getValue('data_period_to'));
  
  if (fromDate.compareTo(toDate) > 0) {
    errors.push('Validation Error: Data period "from" date cannot be after "to" date');
  }
  
  // Future date validation
  var today = new GlideDateTime();
  if (toDate.compareTo(today) > 0) {
    errors.push('Validation Warning: Data period extends into the future');
  }
}

function validatePrivacyReviewRequirements(current, errors) {
  if (!current.getValue('assigned_privacy_officer')) {
    errors.push('Workflow Requirement: Privacy officer must be assigned for privacy review');
  }
  
  if (!current.getValue('privacy_impact_level')) {
    errors.push('Privacy Review Requirement: Privacy impact level must be assessed');
  }
}

function validateEthicsReviewRequirements(current, errors) {
  if (!current.getValue('assigned_ethics_committee')) {
    errors.push('Workflow Requirement: Ethics committee must be assigned for ethics review');
  }
  
  var dataRequired = current.getValue('data_required').toLowerCase();
  if ((dataRequired.indexOf('clinical') !== -1 || dataRequired.indexOf('patient') !== -1) && 
      !current.getValue('ethics_approval_number')) {
    errors.push('Ethics Requirement: Ethics approval number required for clinical data');
  }
}

function validateApprovalRequirements(current, errors) {
  if (!current.getValue('assigned_data_custodian')) {
    errors.push('Approval Requirement: Data custodian must be assigned');
  }
  
  if (!current.getValue('de_identification_method')) {
    errors.push('Approval Requirement: De-identification method must be specified before approval');
  }
  
  if (!current.getValue('data_retention_period')) {
    errors.push('Approval Requirement: Data retention period must be specified');
  }
  
  // Final compliance check
  if (current.getValue('privacy_impact_level') === 'critical' && 
      !current.getValue('compliance_notes')) {
    errors.push('Critical Privacy Impact: Compliance notes required for critical privacy impact requests');
  }
}