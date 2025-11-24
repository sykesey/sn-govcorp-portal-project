import '@servicenow/sdk/global';
import { Property } from '@servicenow/sdk/core';

// Microsoft Purview integration configuration
export const purview_endpoint_property = Property({
  $id: Now.ID['purview_endpoint'],
  name: 'x_1437368_gc_prtl.purview.endpoint',
  type: 'string',
  value: 'https://api.purview.microsoft.com',
  description: 'Microsoft Purview API endpoint for data governance integration',
  roles: {
    read: ['admin'],
    write: ['admin']
  }
});

export const purview_client_id_property = Property({
  $id: Now.ID['purview_client_id'],
  name: 'x_1437368_gc_prtl.purview.client_id',
  type: 'string',
  value: '',
  description: 'Microsoft Purview OAuth client ID for API authentication',
  roles: {
    read: ['admin'],
    write: ['admin']
  }
});

export const purview_client_secret_property = Property({
  $id: Now.ID['purview_client_secret'],
  name: 'x_1437368_gc_prtl.purview.client_secret',
  type: 'password2',
  value: '',
  description: 'Microsoft Purview OAuth client secret for API authentication',
  roles: {
    read: ['admin'],
    write: ['admin']
  }
});

// Compliance and audit configuration
export const audit_retention_period_property = Property({
  $id: Now.ID['audit_retention_period'],
  name: 'x_1437368_gc_prtl.audit.retention_period_years',
  type: 'integer',
  value: '10',
  description: 'Audit trail retention period in years (Australian regulatory requirement: minimum 7 years)',
  roles: {
    read: ['admin', 'privacy_officer'],
    write: ['admin']
  }
});

export const default_data_retention_property = Property({
  $id: Now.ID['default_data_retention'],
  name: 'x_1437368_gc_prtl.data.default_retention_period_years',
  type: 'integer',
  value: '7',
  description: 'Default data retention period in years (Privacy Act 1988 compliance)',
  roles: {
    read: ['admin', 'privacy_officer', 'data_custodian'],
    write: ['admin']
  }
});

export const max_access_duration_property = Property({
  $id: Now.ID['max_access_duration'],
  name: 'x_1437368_gc_prtl.data.max_access_duration_months',
  type: 'integer',
  value: '36',
  description: 'Maximum allowed data access duration in months',
  roles: {
    read: ['admin', 'data_custodian'],
    write: ['admin']
  }
});

// Ethics committee configuration
export const default_ethics_committees_property = Property({
  $id: Now.ID['default_ethics_committees'],
  name: 'x_1437368_gc_prtl.ethics.default_committees',
  type: 'string',
  value: 'General Research Ethics Committee,Clinical Research Ethics Committee,Population Health Ethics Committee',
  description: 'Default ethics committees available for assignment (comma-separated list)',
  roles: {
    read: ['admin', 'ethics_committee'],
    write: ['admin']
  }
});

// Privacy impact assessment thresholds
export const high_risk_data_elements_property = Property({
  $id: Now.ID['high_risk_data_elements'],
  name: 'x_1437368_gc_prtl.privacy.high_risk_data_elements',
  type: 'string',
  value: 'genetic,biometric,mental health,indigenous,children,criminal history,financial',
  description: 'Data elements that automatically trigger high privacy impact assessment (comma-separated)',
  roles: {
    read: ['admin', 'privacy_officer'],
    write: ['admin']
  }
});

export const critical_risk_data_elements_property = Property({
  $id: Now.ID['critical_risk_data_elements'],
  name: 'x_1437368_gc_prtl.privacy.critical_risk_data_elements',
  type: 'string',
  value: 'genetic,biometric,indigenous children,court records,psychiatric records',
  description: 'Data elements that automatically trigger critical privacy impact assessment (comma-separated)',
  roles: {
    read: ['admin', 'privacy_officer'],
    write: ['admin']
  }
});

// Notification configuration
export const enable_email_notifications_property = Property({
  $id: Now.ID['enable_email_notifications'],
  name: 'x_1437368_gc_prtl.notifications.email_enabled',
  type: 'boolean',
  value: 'true',
  description: 'Enable email notifications for workflow state changes',
  roles: {
    read: ['admin'],
    write: ['admin']
  }
});

// Compliance monitoring
export const compliance_review_frequency_property = Property({
  $id: Now.ID['compliance_review_frequency'],
  name: 'x_1437368_gc_prtl.compliance.review_frequency_months',
  type: 'integer',
  value: '6',
  description: 'Frequency of compliance reviews in months',
  roles: {
    read: ['admin', 'privacy_officer'],
    write: ['admin']
  }
});

// Re-identification risk thresholds
export const minimum_k_anonymity_property = Property({
  $id: Now.ID['minimum_k_anonymity'],
  name: 'x_1437368_gc_prtl.deidentification.minimum_k_value',
  type: 'integer',
  value: '5',
  description: 'Minimum K-anonymity value required for data release',
  roles: {
    read: ['admin', 'privacy_officer'],
    write: ['admin']
  }
});

export const app8_assessment_required_property = Property({
  $id: Now.ID['app8_assessment_required'],
  name: 'x_1437368_gc_prtl.app8.assessment_required_jurisdictions',
  type: 'string',
  value: 'United States,China,Russia,All non-OECD countries',
  description: 'Jurisdictions requiring mandatory APP 8 cross-border assessment (comma-separated)',
  roles: {
    read: ['admin', 'privacy_officer'],
    write: ['admin']
  }
});