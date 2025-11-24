import '@servicenow/sdk/global'
import { 
  Table, 
  StringColumn, 
  ReferenceColumn, 
  DateTimeColumn, 
  DateColumn,
  BooleanColumn, 
  IntegerColumn
} from '@servicenow/sdk/core'

export const x_1437368_gc_prtl_approval_task = Table({
  name: 'x_1437368_gc_prtl_approval_task',
  label: 'Approval Task',
  extends: 'task',
  schema: {
    // Core Identification
    parent_request: ReferenceColumn({
      label: 'Parent Request',
      reference: 'x_1437368_gc_prtl_data_request',
      mandatory: true
    }),
    approval_type: StringColumn({
      label: 'Approval Type',
      choices: {
        ethics_committee: { label: 'Ethics Committee', sequence: 0 },
        privacy_officer: { label: 'Privacy Officer', sequence: 1 },
        data_custodian: { label: 'Data Custodian', sequence: 2 },
        technical_review: { label: 'Technical Review', sequence: 3 },
        legal_review: { label: 'Legal Review', sequence: 4 }
      },
      mandatory: true
    }),
    approver_role: ReferenceColumn({
      label: 'Approver Role',
      reference: 'sys_user_group',
      mandatory: true
    }),
    assigned_approver: ReferenceColumn({
      label: 'Assigned Approver',
      reference: 'sys_user'
    }),
    approval_state: StringColumn({
      label: 'Approval State',
      choices: {
        pending: { label: 'Pending', sequence: 0 },
        in_progress: { label: 'In Progress', sequence: 1 },
        approved: { label: 'Approved', sequence: 2 },
        rejected: { label: 'Rejected', sequence: 3 },
        delegated: { label: 'Delegated', sequence: 4 },
        expired: { label: 'Expired', sequence: 5 }
      },
      defaultValue: 'pending'
    }),

    // Timing
    required_due_date: DateTimeColumn({
      label: 'Required Due Date',
      mandatory: true
    }),
    sla_warning_threshold: StringColumn({
      label: 'SLA Warning Threshold',
      maxLength: 50,
      hint: 'Duration before due date to send warning (e.g., "2 days", "48 hours")'
    }),
    escalation_date: DateTimeColumn({
      label: 'Escalation Date'
    }),
    actual_completion_date: DateTimeColumn({
      label: 'Actual Completion Date'
    }),

    // Decision
    decision: StringColumn({
      label: 'Decision',
      choices: {
        approved: { label: 'Approved', sequence: 0 },
        conditionally_approved: { label: 'Conditionally Approved', sequence: 1 },
        rejected: { label: 'Rejected', sequence: 2 },
        more_info_required: { label: 'More Information Required', sequence: 3 }
      }
    }),
    decision_rationale: StringColumn({
      label: 'Decision Rationale',
      maxLength: 2000,
      hint: 'Mandatory when task is completed'
    }),
    conditions_attached: StringColumn({
      label: 'Conditions Attached',
      maxLength: 2000
    }),
    supporting_documents: StringColumn({
      label: 'Supporting Documents',
      maxLength: 1000,
      hint: 'Attachment references and document descriptions'
    }),

    // Workflow
    delegation_history: StringColumn({
      label: 'Delegation History',
      maxLength: 4000
    }),
    reminder_sent_count: IntegerColumn({
      label: 'Reminder Sent Count',
      defaultValue: 0
    }),
    escalation_sent: BooleanColumn({
      label: 'Escalation Sent',
      defaultValue: false
    }),
    committee_meeting_date: DateColumn({
      label: 'Committee Meeting Date',
      hint: 'Required for Ethics Committee approvals'
    }),
    vote_required: BooleanColumn({
      label: 'Vote Required',
      defaultValue: false
    }),
    quorum_met: BooleanColumn({
      label: 'Quorum Met',
      hint: 'Required for committee approvals requiring votes'
    }),

    // Integration
    notification_log: StringColumn({
      label: 'Notification Log',
      maxLength: 4000
    })
  },
  auditEnabled: true,
  createAccessControls: true,
  createModule: true
})