import '@servicenow/sdk/global'
import { Acl } from '@servicenow/sdk/core'
import { researcher_role, privacy_officer_role, ethics_committee_role, data_custodian_role, govcorp_admin_role } from '../roles/user-roles.now'

// Approval Task - Read Access for Involved Users
export const approval_task_read_acl = Acl({
  $id: Now.ID['approval_task_read'],
  type: 'record',
  table: 'x_1437368_gc_prtl_approval_task',
  operation: 'read',
  active: true,
  admin_overrides: true,
  roles: [researcher_role, privacy_officer_role, ethics_committee_role, data_custodian_role, govcorp_admin_role],
  script: `
    // Users can read tasks assigned to them or their group, or tasks for requests they submitted
    if (current.assigned_to == gs.getUserID()) {
      answer = true;
    } else if (gs.getUser().isMemberOf(current.approver_role)) {
      answer = true;
    } else {
      // Check if user is the requester of the parent request
      var requestGr = new GlideRecord('x_1437368_gc_prtl_data_request');
      if (requestGr.get(current.parent_request)) {
        answer = (requestGr.primary_researcher == gs.getUserID());
      } else {
        answer = false;
      }
    }
  `,
  description: 'Allow users to read approval tasks they are involved with'
})

// Approval Task - Write Access for Assigned Approvers
export const approval_task_write_acl = Acl({
  $id: Now.ID['approval_task_write'],
  type: 'record',
  table: 'x_1437368_gc_prtl_approval_task',
  operation: 'write',
  active: true,
  admin_overrides: true,
  roles: [privacy_officer_role, ethics_committee_role, data_custodian_role, govcorp_admin_role],
  script: `
    // Only assigned approvers or group members can update tasks
    if (current.assigned_to == gs.getUserID()) {
      answer = true;
    } else if (gs.getUser().isMemberOf(current.approver_role)) {
      answer = true;
    } else {
      answer = false;
    }
  `,
  description: 'Allow assigned approvers to update their approval tasks'
})

// Approval Task - Create Access (System/Admin Only)
export const approval_task_create_acl = Acl({
  $id: Now.ID['approval_task_create'],
  type: 'record',
  table: 'x_1437368_gc_prtl_approval_task',
  operation: 'create',
  active: true,
  admin_overrides: true,
  roles: [govcorp_admin_role],
  description: 'Only admins can create approval tasks (typically via workflow)'
})

// Approval Task - Delete Access (Admin Only)
export const approval_task_delete_acl = Acl({
  $id: Now.ID['approval_task_delete'],
  type: 'record',
  table: 'x_1437368_gc_prtl_approval_task',
  operation: 'delete',
  active: true,
  admin_overrides: true,
  roles: [govcorp_admin_role],
  description: 'Only admins can delete approval tasks for audit trail protection'
})

// Field-level ACL: Decision Fields - Approver Only
export const decision_fields_write_acl = Acl({
  $id: Now.ID['decision_fields_write'],
  type: 'record',
  table: 'x_1437368_gc_prtl_approval_task',
  field: 'decision,decision_rationale,conditions_attached,actual_completion_date',
  operation: 'write',
  active: true,
  admin_overrides: true,
  script: `
    // Only assigned approvers can make decisions
    answer = (current.assigned_to == gs.getUserID()) || 
             gs.getUser().isMemberOf(current.approver_role) ||
             gs.hasRole('x_1437368_gc_prtl.admin');
  `,
  description: 'Only assigned approvers can record decisions'
})

// Field-level ACL: System Fields - Admin Only
export const system_fields_write_acl = Acl({
  $id: Now.ID['system_fields_write'],
  type: 'record',
  table: 'x_1437368_gc_prtl_approval_task',
  field: 'parent_request,approval_type,approver_role,required_due_date',
  operation: 'write',
  active: true,
  admin_overrides: true,
  roles: [govcorp_admin_role],
  description: 'Only admins can modify system-controlled fields'
})

// Field-level ACL: Committee Fields - Ethics Committee Only
export const committee_fields_write_acl = Acl({
  $id: Now.ID['committee_fields_write'],
  type: 'record',
  table: 'x_1437368_gc_prtl_approval_task',
  field: 'committee_meeting_date,vote_required,quorum_met',
  operation: 'write',
  active: true,
  admin_overrides: true,
  roles: [ethics_committee_role, govcorp_admin_role],
  condition: 'approval_type=ethics_committee',
  description: 'Only ethics committee members can modify committee-specific fields'
})

// Field-level ACL: Workflow Fields - Read Only for Approvers
export const workflow_fields_read_acl = Acl({
  $id: Now.ID['workflow_fields_read'],
  type: 'record',
  table: 'x_1437368_gc_prtl_approval_task',
  field: 'delegation_history,notification_log,reminder_sent_count,escalation_sent',
  operation: 'read',
  active: true,
  admin_overrides: true,
  roles: [privacy_officer_role, ethics_committee_role, data_custodian_role, govcorp_admin_role],
  description: 'Approvers can read workflow history fields'
})