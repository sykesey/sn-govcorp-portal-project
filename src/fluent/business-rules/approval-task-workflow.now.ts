import '@servicenow/sdk/global'
import { BusinessRule } from '@servicenow/sdk/core'
import { approvalTaskManager } from '../../server/approval-task-manager.js'

// Approval Task Creation
BusinessRule({
  $id: Now.ID['br_approval_task_creation'],
  name: 'Approval Task Creation',
  table: 'x_1437368_gc_prtl_approval_task',
  when: 'before',
  action: ['insert'],
  active: true,
  order: 100,
  script: (current) => {
    approvalTaskManager.initializeApprovalTask(current)
  }
})

// SLA and Escalation Management
BusinessRule({
  $id: Now.ID['br_approval_task_sla'],
  name: 'Approval Task SLA Management',
  table: 'x_1437368_gc_prtl_approval_task',
  when: 'after',
  action: ['insert', 'update'],
  active: true,
  order: 200,
  script: (current, previous) => {
    approvalTaskManager.manageSlaAndEscalation(current, previous)
  }
})

// Decision Validation
BusinessRule({
  $id: Now.ID['br_approval_task_decision'],
  name: 'Approval Task Decision Validation',
  table: 'x_1437368_gc_prtl_approval_task',
  when: 'before',
  action: ['update'],
  active: true,
  order: 300,
  condition: 'current.decision.changes()',
  script: (current) => {
    approvalTaskManager.validateDecision(current)
  }
})

// Task Completion
BusinessRule({
  $id: Now.ID['br_approval_task_completion'],
  name: 'Approval Task Completion',
  table: 'x_1437368_gc_prtl_approval_task',
  when: 'after',
  action: ['update'],
  active: true,
  order: 400,
  condition: 'current.approval_state.changesTo("approved") || current.approval_state.changesTo("rejected")',
  script: (current) => {
    approvalTaskManager.handleTaskCompletion(current)
  }
})

// Committee Workflow Management
BusinessRule({
  $id: Now.ID['br_approval_committee_workflow'],
  name: 'Committee Approval Workflow',
  table: 'x_1437368_gc_prtl_approval_task',
  when: 'after',
  action: ['update'],
  active: true,
  order: 500,
  condition: 'current.approval_type == "ethics_committee" && current.committee_meeting_date.changes()',
  script: (current) => {
    approvalTaskManager.handleCommitteeWorkflow(current)
  }
})

// Delegation Management
BusinessRule({
  $id: Now.ID['br_approval_task_delegation'],
  name: 'Approval Task Delegation',
  table: 'x_1437368_gc_prtl_approval_task',
  when: 'after',
  action: ['update'],
  active: true,
  order: 600,
  condition: 'current.approval_state.changesTo("delegated")',
  script: (current) => {
    approvalTaskManager.handleDelegation(current)
  }
})

// Notification Management
BusinessRule({
  $id: Now.ID['br_approval_task_notification'],
  name: 'Approval Task Notifications',
  table: 'x_1437368_gc_prtl_approval_task',
  when: 'after',
  action: ['insert', 'update'],
  active: true,
  order: 700,
  script: (current, previous) => {
    approvalTaskManager.handleNotifications(current, previous)
  }
})

// Parent Request Update
BusinessRule({
  $id: Now.ID['br_approval_parent_update'],
  name: 'Update Parent Request Status',
  table: 'x_1437368_gc_prtl_approval_task',
  when: 'after',
  action: ['update'],
  active: true,
  order: 800,
  condition: 'current.approval_state.changes()',
  script: (current) => {
    approvalTaskManager.updateParentRequestStatus(current)
  }
})