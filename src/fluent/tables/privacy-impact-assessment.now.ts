import '@servicenow/sdk/global'
import { 
  Table, 
  StringColumn, 
  ReferenceColumn, 
  DateColumn, 
  BooleanColumn, 
  IntegerColumn
} from '@servicenow/sdk/core'

export const x_1437368_gc_prtl_privacy_impact_assessment = Table({
  name: 'x_1437368_gc_prtl_privacy_impact_assessment',
  label: 'Privacy Impact Assessment',
  schema: {
    // Core Identification
    pia_number: StringColumn({
      label: 'PIA Number',
      maxLength: 50,
      display: true,
      defaultValue: 'PIA-2024-0000'
    }),
    parent_request: ReferenceColumn({
      label: 'Parent Request',
      reference: 'x_1437368_gc_prtl_data_request',
      mandatory: true
    }),
    privacy_officer: ReferenceColumn({
      label: 'Privacy Officer',
      reference: 'sys_user',
      mandatory: true
    }),
    assessment_state: StringColumn({
      label: 'Assessment State',
      choices: {
        not_started: { label: 'Not Started', sequence: 0 },
        in_progress: { label: 'In Progress', sequence: 1 },
        completed: { label: 'Completed', sequence: 2 },
        escalated: { label: 'Escalated', sequence: 3 }
      },
      defaultValue: 'not_started'
    }),
    assessment_date: DateColumn({
      label: 'Assessment Date'
    }),

    // Risk Assessment
    direct_identifier_inclusion: StringColumn({
      label: 'Direct Identifier Inclusion',
      choices: {
        none: { label: 'None', sequence: 0 },
        partial: { label: 'Partial', sequence: 1 },
        full: { label: 'Full', sequence: 2 }
      }
    }),
    indirect_identifiers_present: StringColumn({
      label: 'Indirect Identifiers Present',
      maxLength: 500,
      hint: 'Multi-select: Date of Birth, Postcode, Rare Conditions, Combination Fields'
    }),
    k_anonymity_score: IntegerColumn({
      label: 'K-Anonymity Score'
    }),
    reidentification_risk_level: StringColumn({
      label: 'Re-identification Risk Level',
      choices: {
        negligible: { label: 'Negligible', sequence: 0 },
        low: { label: 'Low', sequence: 1 },
        medium: { label: 'Medium', sequence: 2 },
        high: { label: 'High', sequence: 3 },
        very_high: { label: 'Very High', sequence: 4 }
      }
    }),
    risk_mitigation_measures: StringColumn({
      label: 'Risk Mitigation Measures',
      maxLength: 2000,
      mandatory: true
    }),

    // Data Handling
    data_minimization_applied: BooleanColumn({
      label: 'Data Minimization Applied',
      mandatory: true
    }),
    aggregation_required: BooleanColumn({
      label: 'Aggregation Required'
    }),
    suppression_rules: StringColumn({
      label: 'Suppression Rules',
      maxLength: 1000
    }),
    access_controls_adequate: BooleanColumn({
      label: 'Access Controls Adequate',
      mandatory: true
    }),
    encryption_requirements: StringColumn({
      label: 'Encryption Requirements',
      maxLength: 500
    }),
    retention_period_appropriate: BooleanColumn({
      label: 'Retention Period Appropriate',
      mandatory: true
    }),

    // Legal Assessment
    aihw_act_compliance: BooleanColumn({
      label: 'AIHW Act Compliance',
      mandatory: true
    }),
    privacy_act_compliance: BooleanColumn({
      label: 'Privacy Act Compliance',
      mandatory: true
    }),
    app_compliance_checklist: StringColumn({
      label: 'APP Compliance Checklist',
      maxLength: 500,
      hint: 'Multi-select: APP 1, APP 2, APP 3, APP 4, APP 5, APP 6, APP 7, APP 8, APP 9, APP 10, APP 11, APP 12, APP 13'
    }),
    legal_concerns: StringColumn({
      label: 'Legal Concerns',
      maxLength: 1000
    }),
    legal_review_required: BooleanColumn({
      label: 'Legal Review Required'
    }),

    // Recommendation
    overall_assessment: StringColumn({
      label: 'Overall Assessment',
      choices: {
        approve: { label: 'Approve', sequence: 0 },
        approve_with_conditions: { label: 'Approve with Conditions', sequence: 1 },
        reject: { label: 'Reject', sequence: 2 },
        escalate: { label: 'Escalate', sequence: 3 }
      }
    }),
    conditions_required: StringColumn({
      label: 'Conditions Required',
      maxLength: 2000
    }),
    monitoring_requirements: StringColumn({
      label: 'Monitoring Requirements',
      maxLength: 1000
    }),
    assessment_notes: StringColumn({
      label: 'Assessment Notes',
      maxLength: 4000
    })
  },
  auditEnabled: true,
  createAccessControls: true,
  createModule: true
})