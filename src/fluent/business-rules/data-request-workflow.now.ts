import '@servicenow/sdk/global';
import { BusinessRule } from '@servicenow/sdk/core';
import { enhancedAuditLogger } from '../../server/enhanced-audit-logger.js';

// Enhanced audit trail logging - comprehensive compliance tracking
export const enhanced_audit_trail_logger = BusinessRule({
  $id: Now.ID['enhanced_audit_trail_br'],
  name: 'Enhanced Regulatory Audit Trail Logger',
  table: 'x_1437368_gc_prtl_data_request',
  when: 'after',
  action: ['insert', 'update', 'delete'],
  script: enhancedAuditLogger,
  order: 100,
  active: true,
  description: 'Comprehensive audit logging for AIHW Act, Privacy Act, NHMRC Guidelines, and APP compliance'
});

// Australian Privacy Principles compliance validation
export const app_compliance_validator = BusinessRule({
  $id: Now.ID['app_compliance_br'],
  name: 'Australian Privacy Principles Compliance Validator',
  table: 'x_1437368_gc_prtl_data_request',
  when: 'before',
  action: ['insert', 'update'],
  script: `
    // Validate Australian Privacy Principles compliance
    try {
      var errors = [];
      
      // APP 3 - Collection requirements
      if (!current.getValue('research_purpose') || !current.getValue('research_methodology')) {
        if (current.state != 'draft') {
          errors.push('APP 3 Violation: Research purpose and methodology required');
        }
      }
      
      // APP 6 - Use and disclosure limitations
      if (current.state == 'approved' && !current.getValue('expected_outcomes')) {
        errors.push('APP 6 Requirement: Expected outcomes required for data use authorization');
      }
      
      // APP 11 - Security requirements
      if (current.state != 'draft') {
        if (!current.getValue('security_measures_description')) {
          errors.push('APP 11 Requirement: Security measures description must be provided');
        }
        if (!current.getValue('reidentification_risk_assessment')) {
          errors.push('APP 11 Requirement: Re-identification risk assessment must be completed');
        }
      }
      
      // Block save if errors exist
      if (errors.length > 0) {
        errors.forEach(function(error) {
          gs.addErrorMessage('COMPLIANCE ERROR: ' + error);
        });
        current.setAbortAction(true);
      }
      
    } catch (error) {
      gs.error('APP compliance validation failed: ' + error.message);
    }
  `,
  order: 50,
  active: true,
  description: 'Validates compliance with Australian Privacy Principles'
});

// Data request validation business rule
export const data_request_validator = BusinessRule({
  $id: Now.ID['data_request_validator_br'],
  name: 'Data Request Validation',
  table: 'x_1437368_gc_prtl_data_request',
  when: 'before',
  action: ['insert', 'update'],
  script: `
    try {
      var errors = [];
      
      // Date validation
      if (current.getValue('requested_start_date') && current.getValue('requested_end_date')) {
        var startDate = new GlideDateTime(current.getValue('requested_start_date'));
        var endDate = new GlideDateTime(current.getValue('requested_end_date'));
        
        if (startDate.compareTo(endDate) > 0) {
          errors.push('Requested start date cannot be after end date');
        }
      }
      
      // Data time period validation
      if (current.getValue('data_time_period_start') && current.getValue('data_time_period_end')) {
        var dataStart = new GlideDateTime(current.getValue('data_time_period_start'));
        var dataEnd = new GlideDateTime(current.getValue('data_time_period_end'));
        
        if (dataStart.compareTo(dataEnd) > 0) {
          errors.push('Data time period start cannot be after end date');
        }
      }
      
      // Critical risk assessment for genomic data
      var dataTypes = current.getValue('data_types_requested') || '';
      if (dataTypes.indexOf('genomic_data') !== -1) {
        if (current.getValue('reidentification_risk_assessment') !== 'critical') {
          errors.push('Genomic data requests require Critical re-identification risk assessment');
        }
      }
      
      // Linkage keys validation
      if (current.getValue('data_linkage_required') == 'true') {
        if (!current.getValue('linkage_keys_requested')) {
          errors.push('Linkage keys must be specified when data linkage is required');
        }
      }
      
      // Data destruction date validation
      if (current.getValue('data_destruction_date')) {
        var destructionDate = new GlideDateTime(current.getValue('data_destruction_date'));
        var today = new GlideDateTime();
        
        if (destructionDate.compareTo(today) <= 0) {
          errors.push('Data destruction date must be in the future');
        }
      }
      
      if (errors.length > 0) {
        errors.forEach(function(error) {
          gs.addErrorMessage('VALIDATION ERROR: ' + error);
        });
        current.setAbortAction(true);
      }
      
    } catch (error) {
      gs.error('Data request validation failed: ' + error.message);
    }
  `,
  order: 75,
  active: true,
  description: 'Validates data request fields and business rules'
});

// Approval tracking business rule
export const approval_tracking_manager = BusinessRule({
  $id: Now.ID['approval_tracking_br'],
  name: 'Approval Tracking Manager',
  table: 'x_1437368_gc_prtl_data_request',
  when: 'before',
  action: ['update'],
  script: `
    try {
      var oldState = previous ? previous.getValue('state') : '';
      var newState = current.getValue('state');
      
      if (oldState == newState) return;
      
      var now = new GlideDateTime();
      
      // Track approval dates based on state changes
      switch(newState) {
        case 'ethics_review':
          if (!current.getValue('ethics_committee_approval_date')) {
            // Reset ethics approval date when entering ethics review
            current.setValue('ethics_committee_approval_date', '');
          }
          break;
          
        case 'privacy_review':
          if (oldState == 'ethics_review') {
            // Ethics committee approved, moving to privacy review
            current.setValue('ethics_committee_approval_date', now.getDisplayValue());
          }
          break;
          
        case 'data_custodian_review':
          if (oldState == 'privacy_review') {
            // Privacy officer approved
            current.setValue('privacy_officer_approval_date', now.getDisplayValue());
          }
          break;
          
        case 'approved':
          // Final approval
          current.setValue('data_custodian_approval_date', now.getDisplayValue());
          current.setValue('final_approval_date', now.getDisplayValue());
          
          // Set approval expiry date (default 2 years from approval)
          if (!current.getValue('approval_expiry_date')) {
            var expiryDate = new GlideDateTime();
            expiryDate.addYearsUTC(2);
            current.setValue('approval_expiry_date', expiryDate.getDisplayValue());
          }
          
          // Update Purview status to pending if not already set
          if (current.getValue('purview_status') == 'not_created') {
            current.setValue('purview_status', 'pending');
          }
          
          gs.addInfoMessage('Request approved. Approval expires: ' + current.getDisplayValue('approval_expiry_date'));
          break;
          
        case 'rejected':
          if (!current.getValue('rejection_reason')) {
            gs.addErrorMessage('Rejection reason must be provided');
            current.setAbortAction(true);
            return;
          }
          break;
      }
      
    } catch (error) {
      gs.error('Approval tracking failed: ' + error.message);
    }
  `,
  order: 200,
  active: true,
  condition: 'state.changes()',
  description: 'Tracks approval dates and manages approval workflow'
});

// Purview integration trigger
export const purview_integration_trigger = BusinessRule({
  $id: Now.ID['purview_integration_br'],
  name: 'Purview Integration Trigger',
  table: 'x_1437368_gc_prtl_data_request',
  when: 'after',
  action: ['update'],
  script: `
    try {
      if (current.state == 'approved' && current.getValue('purview_status') == 'pending') {
        
        // Simulate Purview API integration
        var purviewData = {
          request_id: current.getValue('number'),
          project_title: current.getValue('project_title'),
          primary_researcher: current.getDisplayValue('primary_researcher'),
          research_organization: current.getValue('research_organization'),
          data_types: current.getValue('data_types_requested'),
          risk_level: current.getValue('reidentification_risk_assessment'),
          approval_date: current.getValue('final_approval_date'),
          expiry_date: current.getValue('approval_expiry_date')
        };
        
        // Generate mock Purview request ID
        var purviewId = 'PURV-' + current.getValue('number').replace('DAR-', '') + '-' + 
                       Math.floor(Math.random() * 10000);
        
        current.setValue('purview_request_id', purviewId);
        current.setValue('purview_status', 'approved');
        
        var logEntry = new GlideDateTime().getDisplayValue() + ': Purview integration completed. Request ID: ' + purviewId;
        var existingLog = current.getValue('purview_integration_log') || '';
        current.setValue('purview_integration_log', existingLog + '\\n' + logEntry);
        
        gs.addInfoMessage('Purview integration completed. Request ID: ' + purviewId);
      }
      
    } catch (error) {
      gs.error('Purview integration failed: ' + error.message);
      current.setValue('purview_status', 'failed');
      var errorLog = new GlideDateTime().getDisplayValue() + ': Purview integration failed: ' + error.message;
      var existingLog = current.getValue('purview_integration_log') || '';
      current.setValue('purview_integration_log', existingLog + '\\n' + errorLog);
    }
  `,
  order: 300,
  active: true,
  condition: 'state=approved^purview_status=pending',
  description: 'Triggers Microsoft Purview integration when requests are approved'
});