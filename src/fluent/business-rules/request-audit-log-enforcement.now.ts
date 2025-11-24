import '@servicenow/sdk/global'
import { BusinessRule } from '@servicenow/sdk/core'

// Audit Log Entry Number Generation
BusinessRule({
  $id: Now.ID['br_audit_log_number_generation'],
  name: 'Audit Log Entry Number Generation',
  table: 'x_1437368_gc_prtl_request_audit_log',
  when: 'before',
  action: ['insert'],
  active: true,
  order: 100
})

// Prevent Updates (Immutable Enforcement)
BusinessRule({
  $id: Now.ID['br_audit_log_prevent_updates'],
  name: 'Audit Log Prevent Updates',
  table: 'x_1437368_gc_prtl_request_audit_log',
  when: 'before',
  action: ['update'],
  active: true,
  order: 100
})

// Prevent Deletes (Immutable Enforcement)
BusinessRule({
  $id: Now.ID['br_audit_log_prevent_deletes'],
  name: 'Audit Log Prevent Deletes',
  table: 'x_1437368_gc_prtl_request_audit_log',
  when: 'before',
  action: ['delete'],
  active: true,
  order: 100
})

// Auto-populate Session and IP Information
BusinessRule({
  $id: Now.ID['br_audit_log_session_info'],
  name: 'Audit Log Session Information',
  table: 'x_1437368_gc_prtl_request_audit_log',
  when: 'before',
  action: ['insert'],
  active: true,
  order: 200
})

// Set Retention Date Based on Compliance Requirements
BusinessRule({
  $id: Now.ID['br_audit_log_retention_date'],
  name: 'Audit Log Retention Date',
  table: 'x_1437368_gc_prtl_request_audit_log',
  when: 'before',
  action: ['insert'],
  active: true,
  order: 300
})