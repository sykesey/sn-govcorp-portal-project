import '@servicenow/sdk/global'
import { 
  Table, 
  StringColumn, 
  ReferenceColumn, 
  DateTimeColumn,
  BooleanColumn,
  DateColumn
} from '@servicenow/sdk/core'

export const x_1437368_gc_prtl_request_audit_log = Table({
  name: 'x_1437368_gc_prtl_request_audit_log',
  label: 'Request Audit Log',
  schema: {
    // Core Identification
    log_entry_number: StringColumn({
      label: 'Log Entry Number',
      maxLength: 50,
      display: true,
      defaultValue: 'AUDIT-2024-000000'
    }),
    parent_request: ReferenceColumn({
      label: 'Parent Request',
      reference: 'x_1437368_gc_prtl_data_request',
      mandatory: true
    }),
    timestamp: DateTimeColumn({
      label: 'Timestamp',
      mandatory: true,
      defaultValue: Now.datetime()
    }),
    user: ReferenceColumn({
      label: 'User',
      reference: 'sys_user',
      mandatory: true,
      defaultValue: Now.user()
    }),
    user_ip_address: StringColumn({
      label: 'User IP Address',
      maxLength: 45,
      hint: 'IPv4 or IPv6 address of the user'
    }),
    session_id: StringColumn({
      label: 'Session ID',
      maxLength: 100
    }),

    // Event Details
    event_type: StringColumn({
      label: 'Event Type',
      choices: {
        created: { label: 'Created', sequence: 0 },
        viewed: { label: 'Viewed', sequence: 1 },
        modified: { label: 'Modified', sequence: 2 },
        state_changed: { label: 'State Changed', sequence: 3 },
        approved: { label: 'Approved', sequence: 4 },
        rejected: { label: 'Rejected', sequence: 5 },
        submitted: { label: 'Submitted', sequence: 6 },
        withdrawn: { label: 'Withdrawn', sequence: 7 },
        exported: { label: 'Exported', sequence: 8 },
        printed: { label: 'Printed', sequence: 9 },
        document_attached: { label: 'Document Attached', sequence: 10 },
        document_viewed: { label: 'Document Viewed', sequence: 11 },
        integration_event: { label: 'Integration Event', sequence: 12 }
      },
      mandatory: true
    }),
    field_changed: StringColumn({
      label: 'Field Changed',
      maxLength: 100,
      hint: 'Name of the field that was changed (for modification events)'
    }),
    old_value: StringColumn({
      label: 'Old Value',
      maxLength: 1000,
      hint: 'Previous value of the changed field (encrypted)'
    }),
    new_value: StringColumn({
      label: 'New Value',
      maxLength: 1000,
      hint: 'New value of the changed field (encrypted)'
    }),
    change_description: StringColumn({
      label: 'Change Description',
      maxLength: 500,
      hint: 'Human-readable description of what changed'
    }),

    // Context
    business_justification: StringColumn({
      label: 'Business Justification',
      maxLength: 500,
      hint: 'Reason for the action or change'
    }),
    related_record: StringColumn({
      label: 'Related Record',
      maxLength: 100,
      hint: 'sys_id of related record (PIA, Approval Task, etc.)'
    }),
    related_record_type: StringColumn({
      label: 'Related Record Type',
      maxLength: 100,
      hint: 'Table name of the related record'
    }),
    workflow_stage: StringColumn({
      label: 'Workflow Stage',
      maxLength: 100,
      hint: 'Current stage in the approval workflow'
    }),

    // Compliance
    compliance_event_flag: BooleanColumn({
      label: 'Compliance Event Flag',
      defaultValue: false,
      hint: 'True if this event is significant for regulatory compliance'
    }),
    regulatory_basis: StringColumn({
      label: 'Regulatory Basis',
      maxLength: 500,
      hint: 'Multi-select: AIHW Act, Privacy Act, APP 1-13'
    }),
    retention_required_until: DateColumn({
      label: 'Retention Required Until',
      hint: 'Date until which this audit record must be retained'
    }),

    // Additional Audit Fields
    browser_info: StringColumn({
      label: 'Browser Information',
      maxLength: 200,
      hint: 'User agent string from browser'
    }),
    action_source: StringColumn({
      label: 'Action Source',
      maxLength: 100,
      choices: {
        web_portal: { label: 'Web Portal', sequence: 0 },
        mobile_app: { label: 'Mobile App', sequence: 1 },
        api_call: { label: 'API Call', sequence: 2 },
        system_automated: { label: 'System Automated', sequence: 3 },
        integration: { label: 'Integration', sequence: 4 },
        bulk_operation: { label: 'Bulk Operation', sequence: 5 }
      },
      defaultValue: 'web_portal'
    }),
    risk_level: StringColumn({
      label: 'Risk Level',
      choices: {
        low: { label: 'Low', sequence: 0 },
        medium: { label: 'Medium', sequence: 1 },
        high: { label: 'High', sequence: 2 },
        critical: { label: 'Critical', sequence: 3 }
      },
      defaultValue: 'low'
    })
  },
  auditEnabled: false, // Disable standard audit to prevent recursion
  createAccessControls: true,
  createModule: true,
  // Make table append-only (no updates or deletes allowed)
  canDelete: false,
  canUpdate: false
})