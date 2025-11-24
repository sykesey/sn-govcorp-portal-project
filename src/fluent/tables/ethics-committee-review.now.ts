import '@servicenow/sdk/global';
import { Table, StringColumn, DateTimeColumn, ChoiceColumn, ReferenceColumn, IntegerColumn, BooleanColumn } from '@servicenow/sdk/core';

export const x_1437368_gc_prtl_ethics_review = Table({
  name: 'x_1437368_gc_prtl_ethics_review',
  label: 'Ethics Committee Review',
  schema: {
    // Core Identification
    review_number: StringColumn({
      label: 'Review Number',
      maxLength: 40,
      read_only: true,
      default: 'javascript:global.getNextObjNumberPadded();'
    }),
    parent_request: ReferenceColumn({
      label: 'Parent Request',
      referenceTable: 'x_1437368_gc_prtl_data_request',
      mandatory: true
    }),
    committee_member: ReferenceColumn({
      label: 'Committee Member',
      referenceTable: 'sys_user',
      mandatory: true
    }),
    review_state: ChoiceColumn({
      label: 'Review State',
      choices: {
        pending: { label: 'Pending', sequence: 0 },
        in_progress: { label: 'In Progress', sequence: 1 },
        approved: { label: 'Approved', sequence: 2 },
        rejected: { label: 'Rejected', sequence: 3 },
        recused: { label: 'Recused', sequence: 4 }
      },
      default: 'pending',
      dropdown: 'dropdown_with_none'
    }),
    review_type: ChoiceColumn({
      label: 'Review Type',
      choices: {
        primary_review: { label: 'Primary Review', sequence: 0 },
        secondary_review: { label: 'Secondary Review', sequence: 1 },
        chair_review: { label: 'Chair Review', sequence: 2 }
      },
      dropdown: 'dropdown_with_none'
    }),
    assigned_date: DateTimeColumn({
      label: 'Assigned Date',
      default: 'javascript:gs.nowDateTime();'
    }),
    due_date: DateTimeColumn({
      label: 'Due Date',
      mandatory: true
    }),
    completed_date: DateTimeColumn({
      label: 'Completed Date'
    }),

    // Review Assessment
    ethical_concerns_identified: BooleanColumn({
      label: 'Ethical Concerns Identified',
      default: 'false'
    }),
    concerns_description: StringColumn({
      label: 'Concerns Description',
      maxLength: 2000
    }),
    privacy_risk_assessment: ChoiceColumn({
      label: 'Privacy Risk Assessment',
      choices: {
        acceptable: { label: 'Acceptable', sequence: 0 },
        concerning: { label: 'Concerning', sequence: 1 },
        unacceptable: { label: 'Unacceptable', sequence: 2 }
      },
      dropdown: 'dropdown_with_none'
    }),
    scientific_merit_rating: ChoiceColumn({
      label: 'Scientific Merit Rating',
      choices: {
        excellent: { label: 'Excellent', sequence: 0 },
        good: { label: 'Good', sequence: 1 },
        fair: { label: 'Fair', sequence: 2 },
        poor: { label: 'Poor', sequence: 3 }
      },
      dropdown: 'dropdown_with_none'
    }),
    recommendation: ChoiceColumn({
      label: 'Recommendation',
      choices: {
        approve: { label: 'Approve', sequence: 0 },
        approve_with_conditions: { label: 'Approve with Conditions', sequence: 1 },
        reject: { label: 'Reject', sequence: 2 },
        request_more_information: { label: 'Request More Information', sequence: 3 }
      },
      dropdown: 'dropdown_with_none'
    }),
    conditions_for_approval: StringColumn({
      label: 'Conditions for Approval',
      maxLength: 2000
    }),
    additional_comments: StringColumn({
      label: 'Additional Comments',
      maxLength: 2000
    }),

    // Deliberation
    discussion_notes: StringColumn({
      label: 'Discussion Notes (Encrypted)',
      maxLength: 4000,
      attributes: {
        encrypted: true
      }
    }),
    conflicts_of_interest: StringColumn({
      label: 'Conflicts of Interest',
      maxLength: 500
    }),
    recusal_reason: StringColumn({
      label: 'Recusal Reason',
      maxLength: 500
    }),

    // Workflow
    notification_sent: BooleanColumn({
      label: 'Notification Sent',
      default: 'false'
    }),
    reminder_count: IntegerColumn({
      label: 'Reminder Count',
      default: '0'
    }),
    escalation_flag: BooleanColumn({
      label: 'Escalation Flag',
      default: 'false'
    }),

    // Record locking field for immutability
    review_locked: BooleanColumn({
      label: 'Review Locked',
      default: 'false',
      read_only: true
    })
  },
  
  // Enable comprehensive audit trail
  audit: true,
  text_index: true,
  
  // Auto-numbering for review numbers
  auto_number: {
    prefix: 'ECR-',
    number: 1000,
    number_of_digits: 6
  },
  
  actions: ['create', 'read', 'update', 'delete'],
  accessible_from: 'public',
  allow_web_service_access: true,
  caller_access: 'tracking'
});