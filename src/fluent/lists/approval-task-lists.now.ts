import '@servicenow/sdk/global'
import { List, Record, default_view } from '@servicenow/sdk/core'

// Main list view for all approval tasks
export const approval_task_list = List({
  table: 'x_1437368_gc_prtl_approval_task',
  view: default_view,
  columns: [
    { element: 'number', position: 0 },
    { element: 'parent_request', position: 1 },
    { element: 'approval_type', position: 2 },
    { element: 'approval_state', position: 3 },
    { element: 'assigned_to', position: 4 },
    { element: 'required_due_date', position: 5 },
    { element: 'decision', position: 6 },
    { element: 'sys_updated_on', position: 7 }
  ]
})

// My approval tasks view
export const my_approval_tasks_view = Record({
  $id: Now.ID['my_approval_tasks_view'],
  table: 'sys_ui_view',
  data: {
    name: 'my_approval_tasks',
    title: 'My Approval Tasks'
  }
})

export const my_approval_tasks_list = List({
  table: 'x_1437368_gc_prtl_approval_task',
  view: my_approval_tasks_view,
  columns: [
    { element: 'number', position: 0 },
    { element: 'short_description', position: 1 },
    { element: 'approval_state', position: 2 },
    { element: 'approval_type', position: 3 },
    { element: 'required_due_date', position: 4 },
    { element: 'escalation_date', position: 5 },
    { element: 'priority', position: 6 },
    { element: 'sys_created_on', position: 7 }
  ]
})

// Ethics committee tasks view
export const ethics_approval_tasks_view = Record({
  $id: Now.ID['ethics_approval_tasks_view'],
  table: 'sys_ui_view',
  data: {
    name: 'ethics_approval_tasks',
    title: 'Ethics Committee Tasks'
  }
})

export const ethics_approval_tasks_list = List({
  table: 'x_1437368_gc_prtl_approval_task',
  view: ethics_approval_tasks_view,
  columns: [
    { element: 'number', position: 0 },
    { element: 'parent_request', position: 1 },
    { element: 'approval_state', position: 2 },
    { element: 'committee_meeting_date', position: 3 },
    { element: 'vote_required', position: 4 },
    { element: 'quorum_met', position: 5 },
    { element: 'required_due_date', position: 6 },
    { element: 'assigned_to', position: 7 }
  ]
})

// Privacy officer tasks view
export const privacy_approval_tasks_view = Record({
  $id: Now.ID['privacy_approval_tasks_view'],
  table: 'sys_ui_view',
  data: {
    name: 'privacy_approval_tasks',
    title: 'Privacy Officer Tasks'
  }
})

export const privacy_approval_tasks_list = List({
  table: 'x_1437368_gc_prtl_approval_task',
  view: privacy_approval_tasks_view,
  columns: [
    { element: 'number', position: 0 },
    { element: 'parent_request', position: 1 },
    { element: 'approval_state', position: 2 },
    { element: 'required_due_date', position: 3 },
    { element: 'decision', position: 4 },
    { element: 'actual_completion_date', position: 5 },
    { element: 'escalation_sent', position: 6 },
    { element: 'sys_updated_on', position: 7 }
  ]
})

// Data custodian tasks view
export const custodian_approval_tasks_view = Record({
  $id: Now.ID['custodian_approval_tasks_view'],
  table: 'sys_ui_view',
  data: {
    name: 'custodian_approval_tasks',
    title: 'Data Custodian Tasks'
  }
})

export const custodian_approval_tasks_list = List({
  table: 'x_1437368_gc_prtl_approval_task',
  view: custodian_approval_tasks_view,
  columns: [
    { element: 'number', position: 0 },
    { element: 'parent_request', position: 1 },
    { element: 'approval_state', position: 2 },
    { element: 'required_due_date', position: 3 },
    { element: 'decision', position: 4 },
    { element: 'conditions_attached', position: 5 },
    { element: 'actual_completion_date', position: 6 },
    { element: 'sys_updated_on', position: 7 }
  ]
})

// Overdue tasks view
export const overdue_approval_tasks_view = Record({
  $id: Now.ID['overdue_approval_tasks_view'],
  table: 'sys_ui_view',
  data: {
    name: 'overdue_approval_tasks',
    title: 'Overdue Approval Tasks'
  }
})

export const overdue_approval_tasks_list = List({
  table: 'x_1437368_gc_prtl_approval_task',
  view: overdue_approval_tasks_view,
  columns: [
    { element: 'number', position: 0 },
    { element: 'parent_request', position: 1 },
    { element: 'approval_type', position: 2 },
    { element: 'assigned_to', position: 3 },
    { element: 'required_due_date', position: 4 },
    { element: 'escalation_sent', position: 5 },
    { element: 'reminder_sent_count', position: 6 },
    { element: 'sys_created_on', position: 7 }
  ]
})

// Completed tasks view
export const completed_approval_tasks_view = Record({
  $id: Now.ID['completed_approval_tasks_view'],
  table: 'sys_ui_view',
  data: {
    name: 'completed_approval_tasks',
    title: 'Completed Approval Tasks'
  }
})

export const completed_approval_tasks_list = List({
  table: 'x_1437368_gc_prtl_approval_task',
  view: completed_approval_tasks_view,
  columns: [
    { element: 'number', position: 0 },
    { element: 'parent_request', position: 1 },
    { element: 'approval_type', position: 2 },
    { element: 'decision', position: 3 },
    { element: 'assigned_to', position: 4 },
    { element: 'actual_completion_date', position: 5 },
    { element: 'decision_rationale', position: 6 },
    { element: 'conditions_attached', position: 7 }
  ]
})