import '@servicenow/sdk/global';
import { Acl } from '@servicenow/sdk/core';
import { researcher_role, privacy_officer_role, ethics_committee_role, data_custodian_role, govcorp_admin_role } from '../roles/user-roles.now';

// Table-level read access - all authenticated users can read requests they're involved with
export const data_request_read_acl = Acl({
  $id: Now.ID['data_request_read'],
  type: 'record',
  table: 'x_1437368_gc_prtl_data_request',
  operation: 'read',
  active: true,
  admin_overrides: true,
  roles: [researcher_role, privacy_officer_role, ethics_committee_role, data_custodian_role, govcorp_admin_role],
  condition: 'primary_researcher=javascript:gs.getUserID()^ORcreated_by=javascript:gs.getUserID()',
  description: 'Allow users to read requests they are involved with'
});

// Create access - researchers can create new requests
export const data_request_create_acl = Acl({
  $id: Now.ID['data_request_create'],
  type: 'record',
  table: 'x_1437368_gc_prtl_data_request',
  operation: 'create',
  active: true,
  admin_overrides: true,
  roles: [researcher_role, govcorp_admin_role],
  description: 'Allow researchers to create new data access requests'
});

// Update access for draft requests - researchers can update their own draft requests
export const data_request_update_draft_acl = Acl({
  $id: Now.ID['data_request_update_draft'],
  type: 'record',
  table: 'x_1437368_gc_prtl_data_request',
  operation: 'write',
  active: true,
  admin_overrides: true,
  roles: [researcher_role, govcorp_admin_role],
  condition: 'state=draft^primary_researcher=javascript:gs.getUserID()',
  description: 'Allow researchers to update their own draft requests'
});

// Update access for privacy officers during privacy review
export const data_request_update_privacy_acl = Acl({
  $id: Now.ID['data_request_update_privacy'],
  type: 'record',
  table: 'x_1437368_gc_prtl_data_request',
  operation: 'write',
  active: true,
  admin_overrides: true,
  roles: [privacy_officer_role, govcorp_admin_role],
  condition: 'state=privacy_review',
  description: 'Allow privacy officers to update requests during privacy review'
});

// Update access for ethics committee during ethics review
export const data_request_update_ethics_acl = Acl({
  $id: Now.ID['data_request_update_ethics'],
  type: 'record',
  table: 'x_1437368_gc_prtl_data_request',
  operation: 'write',
  active: true,
  admin_overrides: true,
  roles: [ethics_committee_role, govcorp_admin_role],
  condition: 'state=ethics_review',
  description: 'Allow ethics committee members to update requests during ethics review'
});

// Update access for data custodians during final review
export const data_request_update_custodian_acl = Acl({
  $id: Now.ID['data_request_update_custodian'],
  type: 'record',
  table: 'x_1437368_gc_prtl_data_request',
  operation: 'write',
  active: true,
  admin_overrides: true,
  roles: [data_custodian_role, govcorp_admin_role],
  condition: 'state=data_custodian_review',
  description: 'Allow data custodians to update requests during final review'
});

// Delete access - only admins can delete requests (for data protection)
export const data_request_delete_acl = Acl({
  $id: Now.ID['data_request_delete'],
  type: 'record',
  table: 'x_1437368_gc_prtl_data_request',
  operation: 'delete',
  active: true,
  admin_overrides: true,
  roles: [govcorp_admin_role],
  description: 'Only admins can delete data access requests for audit trail protection'
});

// Purview integration fields - restricted access
export const purview_fields_write_acl = Acl({
  $id: Now.ID['purview_fields_write'],
  type: 'record',
  table: 'x_1437368_gc_prtl_data_request',
  field: 'purview_request_id',
  operation: 'write',
  active: true,
  admin_overrides: true,
  roles: [govcorp_admin_role],
  description: 'Only admins can modify Purview integration fields'
});

export const purview_status_write_acl = Acl({
  $id: Now.ID['purview_status_write'],
  type: 'record',
  table: 'x_1437368_gc_prtl_data_request',
  field: 'purview_status',
  operation: 'write',
  active: true,
  admin_overrides: true,
  roles: [govcorp_admin_role],
  description: 'Only admins can modify Purview status'
});

// Approval tracking fields - controlled access
export const approval_dates_write_acl = Acl({
  $id: Now.ID['approval_dates_write'],
  type: 'record',
  table: 'x_1437368_gc_prtl_data_request',
  field: 'final_approval_date',
  operation: 'write',
  active: true,
  admin_overrides: true,
  roles: [data_custodian_role, govcorp_admin_role],
  description: 'Only data custodians and admins can modify final approval date'
});

// State field - controlled transitions based on user role
export const state_write_acl = Acl({
  $id: Now.ID['state_write'],
  type: 'record',
  table: 'x_1437368_gc_prtl_data_request',
  field: 'state',
  operation: 'write',
  active: true,
  admin_overrides: true,
  script: `
    // Allow state changes based on current state and user role
    var currentState = current.getValue('state');
    var previousState = previous ? previous.getValue('state') : 'draft';
    
    // Researchers can only submit draft requests
    if (gs.hasRole('x_1437368_gc_prtl.researcher') && previousState == 'draft' && currentState == 'submitted') {
      answer = true;
    }
    // Ethics committee can approve/reject from ethics_review
    else if (gs.hasRole('x_1437368_gc_prtl.ethics_committee') && 
             previousState == 'ethics_review' &&
             (currentState == 'privacy_review' || currentState == 'rejected')) {
      answer = true;
    }
    // Privacy officers can approve/reject from privacy_review
    else if (gs.hasRole('x_1437368_gc_prtl.privacy_officer') && 
             (previousState == 'submitted' || previousState == 'privacy_review') &&
             (currentState == 'privacy_review' || currentState == 'data_custodian_review' || currentState == 'rejected')) {
      answer = true;  
    }
    // Data custodians can approve/reject from custodian_review
    else if (gs.hasRole('x_1437368_gc_prtl.data_custodian') && 
             previousState == 'data_custodian_review' &&
             (currentState == 'approved' || currentState == 'rejected')) {
      answer = true;
    }
    // Admins can change any state
    else if (gs.hasRole('x_1437368_gc_prtl.admin')) {
      answer = true;
    }
    else {
      answer = false;
    }
  `,
  description: 'Control state transitions based on workflow and user roles'
});