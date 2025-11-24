import { gs, GlideDateTime, GlideRecord } from '@servicenow/glide';

export const enhancedAuditLogger = {
  
  /**
   * Main audit logging function for data requests
   */
  logActivity: function(current, previous) {
    try {
      // Enhanced audit logging for Australian regulatory compliance
      var auditEntry = {
        timestamp: new GlideDateTime().getDisplayValue(),
        user: gs.getUserDisplayName() + ' (' + gs.getUserID() + ')',
        action: previous ? 'UPDATE' : 'INSERT',
        ip_address: gs.getSession().getClientIP(),
        session_id: gs.getSessionID(),
        changes: [],
        regulatory_context: []
      };
      
      // Add regulatory context based on action
      if (current.request_state == 'approved') {
        auditEntry.regulatory_context.push('AIHW Act 1987 - Data Access Approved');
        auditEntry.regulatory_context.push('Privacy Act 1988 - APP 6 Use/Disclosure Authorized');
        auditEntry.regulatory_context.push('NHMRC Guidelines - Research Ethics Approved');
      }
      
      if (current.request_state == 'rejected') {
        auditEntry.regulatory_context.push('AIHW Act 1987 - Data Access Rejected');
        auditEntry.regulatory_context.push('Privacy Act 1988 - Use/Disclosure Authorization Denied');
      }
      
      // Comprehensive field audit for compliance with updated field names
      if (previous) {
        var criticalFields = [
          'request_state', 'short_description', 'project_title', 'primary_researcher', 
          'research_organization', 'research_purpose', 'research_methodology',
          'patient_population_description', 'data_types_requested', 
          'reidentification_risk_assessment', 'data_linkage_required',
          'security_measures_description', 'data_storage_location', 'data_destruction_date',
          'ethics_approval_number', 'ethics_committee_name', 'funding_source',
          'purview_request_id', 'purview_status', 'rejection_reason'
        ];
        
        criticalFields.forEach(function(field) {
          var oldValue = previous.getValue(field);
          var newValue = current.getValue(field);
          
          if (oldValue != newValue) {
            var changeRecord = {
              field: field,
              from: oldValue || '[empty]',
              to: newValue || '[empty]',
              timestamp: new GlideDateTime().getDisplayValue()
            };
            
            // Add regulatory significance for critical changes
            if (field === 'request_state') {
              changeRecord.regulatory_impact = 'HIGH - Workflow state change affects data access authorization';
            }
            if (field === 'data_storage_location') {
              changeRecord.regulatory_impact = 'CRITICAL - Data storage location change requires privacy assessment';
            }
            if (field === 'reidentification_risk_assessment') {
              changeRecord.regulatory_impact = 'HIGH - Re-identification risk level change';
            }
            if (field === 'data_linkage_required') {
              changeRecord.regulatory_impact = 'HIGH - Data linkage requirement change affects privacy risk';
            }
            
            auditEntry.changes.push(changeRecord);
          }
        });
      }
      
      // Add APP compliance assessment
      auditEntry.app_compliance = this.assessAPPCompliance(current);
      
      // Create formal compliance audit record
      this.createComplianceAuditRecord(current, auditEntry);
      
      // Log to system for regulatory monitoring
      gs.info('REGULATORY AUDIT: ' + current.getValue('request_number') + ' - ' + auditEntry.action + 
              ' by ' + auditEntry.user + ' | Context: ' + auditEntry.regulatory_context.join('; '));
      
    } catch (error) {
      gs.error('Enhanced audit logging failed for request ' + current.getValue('request_number') + ': ' + error.message);
    }
  },

  /**
   * PIA-specific audit logging
   */
  logPiaActivity: function(current, previous) {
    try {
      var auditEntry = {
        timestamp: new GlideDateTime().getDisplayValue(),
        user: gs.getUserDisplayName() + ' (' + gs.getUserID() + ')',
        action: previous ? 'PIA_UPDATE' : 'PIA_CREATE',
        ip_address: gs.getSession().getClientIP(),
        session_id: gs.getSessionID(),
        changes: [],
        regulatory_context: []
      };

      // PIA-specific regulatory context
      if (current.assessment_state == 'completed') {
        auditEntry.regulatory_context.push('Privacy Act 1988 - Privacy Impact Assessment Completed');
        auditEntry.regulatory_context.push('APP 1 - Privacy management documented');
      }

      if (current.overall_assessment == 'reject') {
        auditEntry.regulatory_context.push('Privacy Act 1988 - Data Access Rejected due to Privacy Concerns');
      }

      if (current.reidentification_risk_level == 'high' || current.reidentification_risk_level == 'very_high') {
        auditEntry.regulatory_context.push('Privacy Act 1988 - High Re-identification Risk Identified');
        auditEntry.regulatory_context.push('APP 11 - Additional Security Measures Required');
      }

      // Track PIA-specific critical field changes
      if (previous) {
        var criticalPiaFields = [
          'assessment_state', 'overall_assessment', 'reidentification_risk_level',
          'direct_identifier_inclusion', 'k_anonymity_score', 'risk_mitigation_measures',
          'aihw_act_compliance', 'privacy_act_compliance', 'app_compliance_checklist',
          'legal_review_required', 'conditions_required'
        ];

        criticalPiaFields.forEach(function(field) {
          var oldValue = previous.getValue(field);
          var newValue = current.getValue(field);
          
          if (oldValue != newValue) {
            var changeRecord = {
              field: field,
              from: oldValue || '[empty]',
              to: newValue || '[empty]',
              timestamp: new GlideDateTime().getDisplayValue(),
              type: 'PIA_FIELD_CHANGE'
            };

            // Add regulatory significance for PIA changes
            if (field === 'overall_assessment') {
              changeRecord.regulatory_impact = 'CRITICAL - PIA recommendation affects data access decision';
            }
            if (field === 'reidentification_risk_level') {
              changeRecord.regulatory_impact = 'HIGH - Re-identification risk assessment change';
            }
            if (field === 'aihw_act_compliance' || field === 'privacy_act_compliance') {
              changeRecord.regulatory_impact = 'CRITICAL - Legislative compliance status change';
            }

            auditEntry.changes.push(changeRecord);
          }
        });
      }

      // Create PIA-specific compliance audit record
      this.createPiaComplianceRecord(current, auditEntry);

      // Log PIA activity
      gs.info('PIA REGULATORY AUDIT: ' + current.getValue('pia_number') + ' - ' + auditEntry.action + 
              ' by ' + auditEntry.user + ' | Risk Level: ' + current.getValue('reidentification_risk_level'));

    } catch (error) {
      gs.error('PIA audit logging failed for ' + current.getValue('pia_number') + ': ' + error.message);
    }
  },

  /**
   * APP compliance assessment
   */
  assessAPPCompliance: function(current) {
    var assessment = {
      principles_assessed: [],
      compliance_status: 'under_review',
      assessment_date: new GlideDateTime().getDisplayValue()
    };
    
    // APP 1 - Open and transparent management
    assessment.principles_assessed.push({
      principle: 'APP 1',
      status: 'compliant',
      notes: 'Privacy policy and procedures documented'
    });
    
    // APP 3 - Collection of solicited personal information
    if (current.getValue('research_purpose') && current.getValue('research_methodology')) {
      assessment.principles_assessed.push({
        principle: 'APP 3',
        status: 'compliant',
        notes: 'Research purpose and methodology documented'
      });
    }
    
    // APP 6 - Use or disclosure of personal information
    if (current.request_state == 'approved' || current.request_state == 'data_custodian_review') {
      assessment.principles_assessed.push({
        principle: 'APP 6',
        status: current.request_state == 'approved' ? 'compliant' : 'under_review',
        notes: 'Use for research purposes with appropriate safeguards'
      });
    }
    
    // APP 11 - Security of personal information
    if (current.getValue('security_measures_description') && current.getValue('reidentification_risk_assessment')) {
      assessment.principles_assessed.push({
        principle: 'APP 11',
        status: 'compliant',
        notes: 'Security measures and re-identification controls documented'
      });
    }
    
    return assessment;
  },

  /**
   * Create compliance audit record for data requests
   */
  createComplianceAuditRecord: function(current, auditEntry) {
    try {
      var complianceRecord = new GlideRecord('x_1437368_gc_prtl_compliance_record');
      complianceRecord.initialize();
      complianceRecord.setValue('request_number', current.getUniqueValue());
      complianceRecord.setValue('compliance_framework', 'privacy_act');
      complianceRecord.setValue('compliance_status', 'under_review');
      complianceRecord.setValue('assessment_date', new GlideDateTime().getDisplayValue());
      complianceRecord.setValue('assessor', gs.getUserID());
      
      var findings = 'Automated compliance assessment: ' + auditEntry.action + '\\n';
      findings += 'User: ' + auditEntry.user + '\\n';
      findings += 'Changes: ' + auditEntry.changes.length + ' field(s) modified\\n';
      findings += 'Regulatory context: ' + auditEntry.regulatory_context.join('; ');
      
      complianceRecord.setValue('findings', findings);
      complianceRecord.setValue('regulatory_reference', 'Privacy Act 1988, AIHW Act 1987');
      
      complianceRecord.insert();
    } catch (error) {
      gs.warn('Failed to create compliance audit record: ' + error.message);
    }
  },

  /**
   * Create PIA-specific compliance audit record
   */
  createPiaComplianceRecord: function(current, auditEntry) {
    try {
      var complianceRecord = new GlideRecord('x_1437368_gc_prtl_compliance_record');
      complianceRecord.initialize();
      complianceRecord.setValue('request_number', current.getValue('parent_request'));
      complianceRecord.setValue('compliance_framework', 'privacy_impact_assessment');
      complianceRecord.setValue('compliance_status', current.getValue('assessment_state'));
      complianceRecord.setValue('assessment_date', new GlideDateTime().getDisplayValue());
      complianceRecord.setValue('assessor', current.getValue('privacy_officer'));
      
      var findings = 'PIA Activity: ' + auditEntry.action + '\\n';
      findings += 'PIA Number: ' + current.getValue('pia_number') + '\\n';
      findings += 'Assessment State: ' + current.getValue('assessment_state') + '\\n';
      findings += 'Risk Level: ' + current.getValue('reidentification_risk_level') + '\\n';
      findings += 'Overall Assessment: ' + current.getValue('overall_assessment') + '\\n';
      findings += 'AIHW Act Compliance: ' + (current.getValue('aihw_act_compliance') ? 'Yes' : 'No') + '\\n';
      findings += 'Privacy Act Compliance: ' + (current.getValue('privacy_act_compliance') ? 'Yes' : 'No');

      complianceRecord.setValue('findings', findings);
      complianceRecord.setValue('regulatory_reference', 'Privacy Act 1988 - Privacy Impact Assessment');
      
      complianceRecord.insert();
    } catch (error) {
      gs.warn('Failed to create PIA compliance audit record: ' + error.message);
    }
  }

};

// Legacy export for backward compatibility
export function enhancedAuditLogger(current, previous) {
  enhancedAuditLogger.logActivity(current, previous);
}