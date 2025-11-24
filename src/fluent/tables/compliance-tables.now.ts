import '@servicenow/sdk/global';
import { Table, StringColumn, DateTimeColumn, ChoiceColumn, ReferenceColumn, IntegerColumn, BooleanColumn } from '@servicenow/sdk/core';

// Enhanced compliance table for Australian regulatory requirements
export const x_1437368_gc_prtl_compliance_record = Table({
  name: 'x_1437368_gc_prtl_compliance_record',
  label: 'Compliance Audit Record',
  schema: {
    request_number: ReferenceColumn({
      label: 'Data Request',
      referenceTable: 'x_1437368_gc_prtl_data_request',
      mandatory: true
    }),
    compliance_framework: ChoiceColumn({
      label: 'Compliance Framework',
      choices: {
        aihw_act: { label: 'AIHW Act 1987', sequence: 0 },
        privacy_act: { label: 'Privacy Act 1988', sequence: 1 },
        nhmrc_guidelines: { label: 'NHMRC Guidelines', sequence: 2 },
        app_principles: { label: 'Australian Privacy Principles', sequence: 3 }
      },
      mandatory: true,
      dropdown: 'dropdown_with_none'
    }),
    app_principle_assessed: ChoiceColumn({
      label: 'APP Principle Assessed',
      choices: {
        app1: { label: 'APP 1 - Open and transparent management', sequence: 1 },
        app2: { label: 'APP 2 - Anonymity and pseudonymity', sequence: 2 },
        app3: { label: 'APP 3 - Collection of solicited personal information', sequence: 3 },
        app4: { label: 'APP 4 - Dealing with unsolicited personal information', sequence: 4 },
        app5: { label: 'APP 5 - Notification of collection', sequence: 5 },
        app6: { label: 'APP 6 - Use or disclosure of personal information', sequence: 6 },
        app7: { label: 'APP 7 - Direct marketing', sequence: 7 },
        app8: { label: 'APP 8 - Cross-border disclosure', sequence: 8 },
        app9: { label: 'APP 9 - Adoption, use or disclosure of government related identifiers', sequence: 9 },
        app10: { label: 'APP 10 - Quality of personal information', sequence: 10 },
        app11: { label: 'APP 11 - Security of personal information', sequence: 11 },
        app12: { label: 'APP 12 - Access to personal information', sequence: 12 },
        app13: { label: 'APP 13 - Correction of personal information', sequence: 13 }
      },
      dropdown: 'dropdown_with_none'
    }),
    compliance_status: ChoiceColumn({
      label: 'Compliance Status',
      choices: {
        compliant: { label: 'Compliant', sequence: 0 },
        conditional: { label: 'Conditionally Compliant', sequence: 1 },
        non_compliant: { label: 'Non-Compliant', sequence: 2 },
        under_review: { label: 'Under Review', sequence: 3 }
      },
      mandatory: true,
      dropdown: 'dropdown_with_none'
    }),
    assessment_date: DateTimeColumn({
      label: 'Assessment Date',
      mandatory: true
    }),
    assessor: ReferenceColumn({
      label: 'Compliance Assessor',
      referenceTable: 'sys_user',
      mandatory: true
    }),
    findings: StringColumn({
      label: 'Compliance Findings',
      maxLength: 4000,
      mandatory: true
    }),
    recommendations: StringColumn({
      label: 'Recommendations',
      maxLength: 4000
    }),
    remediation_actions: StringColumn({
      label: 'Remediation Actions',
      maxLength: 4000
    }),
    next_review_date: DateTimeColumn({
      label: 'Next Review Date'
    }),
    regulatory_reference: StringColumn({
      label: 'Regulatory Reference',
      maxLength: 255
    })
  },
  audit: true,
  text_index: true,
  auto_number: {
    prefix: 'COMP',
    number: 1000,
    number_of_digits: 6
  },
  actions: ['create', 'read', 'update'],
  accessible_from: 'public',
  allow_web_service_access: true
});

// Data access approval tracking table with time limits and revocation capability
export const x_1437368_gc_prtl_data_access_approval = Table({
  name: 'x_1437368_gc_prtl_data_access_approval',
  label: 'Data Access Approval',
  schema: {
    approval_number: StringColumn({
      label: 'Approval Number',
      maxLength: 40,
      read_only: true,
      default: 'javascript:global.getNextObjNumberPadded();'
    }),
    request_reference: ReferenceColumn({
      label: 'Data Request',
      referenceTable: 'x_1437368_gc_prtl_data_request',
      mandatory: true
    }),
    approval_date: DateTimeColumn({
      label: 'Approval Date',
      mandatory: true,
      default: 'javascript:gs.nowDateTime();'
    }),
    approval_expiry_date: DateTimeColumn({
      label: 'Approval Expiry Date',
      mandatory: true
    }),
    approved_by: ReferenceColumn({
      label: 'Approved By',
      referenceTable: 'sys_user',
      mandatory: true
    }),
    approval_conditions: StringColumn({
      label: 'Approval Conditions',
      maxLength: 4000,
      mandatory: true
    }),
    data_access_scope: StringColumn({
      label: 'Data Access Scope',
      maxLength: 4000,
      mandatory: true
    }),
    re_identification_controls: StringColumn({
      label: 'Re-identification Controls',
      maxLength: 2000,
      mandatory: true
    }),
    ethics_committee_reference: StringColumn({
      label: 'Ethics Committee Reference',
      maxLength: 100
    }),
    nhmrc_compliance_statement: StringColumn({
      label: 'NHMRC Compliance Statement',
      maxLength: 2000,
      mandatory: true
    }),
    status: ChoiceColumn({
      label: 'Approval Status',
      choices: {
        active: { label: 'Active', sequence: 0 },
        expired: { label: 'Expired', sequence: 1 },
        revoked: { label: 'Revoked', sequence: 2 },
        suspended: { label: 'Suspended', sequence: 3 }
      },
      default: 'active',
      dropdown: 'dropdown_with_none'
    }),
    revocation_date: DateTimeColumn({
      label: 'Revocation Date'
    }),
    revocation_reason: StringColumn({
      label: 'Revocation Reason',
      maxLength: 2000
    }),
    revoked_by: ReferenceColumn({
      label: 'Revoked By',
      referenceTable: 'sys_user'
    }),
    data_destruction_required: BooleanColumn({
      label: 'Data Destruction Required',
      default: 'false'
    }),
    data_destruction_date: DateTimeColumn({
      label: 'Data Destruction Date'
    }),
    compliance_monitoring_notes: StringColumn({
      label: 'Compliance Monitoring Notes',
      maxLength: 4000
    })
  },
  audit: true,
  text_index: true,
  auto_number: {
    prefix: 'APPR',
    number: 1000,
    number_of_digits: 6
  },
  actions: ['create', 'read', 'update'],
  accessible_from: 'public',
  allow_web_service_access: true
});

// Re-identification risk assessment table
export const x_1437368_gc_prtl_reidentification_risk = Table({
  name: 'x_1437368_gc_prtl_reidentification_risk',
  label: 'Re-identification Risk Assessment',
  schema: {
    request_reference: ReferenceColumn({
      label: 'Data Request',
      referenceTable: 'x_1437368_gc_prtl_data_request',
      mandatory: true
    }),
    assessment_date: DateTimeColumn({
      label: 'Assessment Date',
      mandatory: true
    }),
    risk_assessor: ReferenceColumn({
      label: 'Risk Assessor',
      referenceTable: 'sys_user',
      mandatory: true
    }),
    data_elements_assessed: StringColumn({
      label: 'Data Elements Assessed',
      maxLength: 4000,
      mandatory: true
    }),
    population_size: IntegerColumn({
      label: 'Population Size',
      mandatory: true
    }),
    quasi_identifiers: StringColumn({
      label: 'Quasi-identifiers Present',
      maxLength: 2000,
      mandatory: true
    }),
    k_anonymity_level: IntegerColumn({
      label: 'K-Anonymity Level',
      mandatory: true
    }),
    l_diversity_level: IntegerColumn({
      label: 'L-Diversity Level'
    }),
    risk_score: ChoiceColumn({
      label: 'Overall Risk Score',
      choices: {
        very_low: { label: 'Very Low (1-2)', sequence: 0 },
        low: { label: 'Low (3-4)', sequence: 1 },
        medium: { label: 'Medium (5-6)', sequence: 2 },
        high: { label: 'High (7-8)', sequence: 3 },
        very_high: { label: 'Very High (9-10)', sequence: 4 }
      },
      mandatory: true,
      dropdown: 'dropdown_with_none'
    }),
    mitigation_measures: StringColumn({
      label: 'Mitigation Measures',
      maxLength: 4000,
      mandatory: true
    }),
    residual_risk_level: ChoiceColumn({
      label: 'Residual Risk Level',
      choices: {
        acceptable: { label: 'Acceptable', sequence: 0 },
        manageable: { label: 'Manageable with Controls', sequence: 1 },
        unacceptable: { label: 'Unacceptable', sequence: 2 }
      },
      mandatory: true,
      dropdown: 'dropdown_with_none'
    }),
    privacy_officer_approval: BooleanColumn({
      label: 'Privacy Officer Approval',
      default: 'false'
    }),
    monitoring_requirements: StringColumn({
      label: 'Ongoing Monitoring Requirements',
      maxLength: 2000
    })
  },
  audit: true,
  actions: ['create', 'read', 'update'],
  accessible_from: 'public',
  allow_web_service_access: true
});