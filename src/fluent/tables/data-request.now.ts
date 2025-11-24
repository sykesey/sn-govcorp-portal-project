import '@servicenow/sdk/global';
import { Table, StringColumn, DateTimeColumn, DateColumn, ChoiceColumn, ReferenceColumn, IntegerColumn, BooleanColumn } from '@servicenow/sdk/core';

export const x_1437368_gc_prtl_data_request = Table({
  name: 'x_1437368_gc_prtl_data_request',
  label: 'Data Access Request',
  schema: {
    // Core Identification
    number: StringColumn({
      label: 'Request Number',
      maxLength: 40,
      read_only: true,
      default: 'javascript:global.getNextObjNumberPadded();'
    }),
    short_description: StringColumn({
      label: 'Short Description',
      maxLength: 200,
      mandatory: true
    }),
    project_title: StringColumn({
      label: 'Project Title',
      maxLength: 500,
      mandatory: true
    }),
    state: ChoiceColumn({
      label: 'Request State',
      choices: {
        draft: { label: 'Draft', sequence: 0 },
        submitted: { label: 'Submitted', sequence: 1 },
        ethics_review: { label: 'Ethics Review', sequence: 2 },
        privacy_review: { label: 'Privacy Review', sequence: 3 },
        data_custodian_review: { label: 'Data Custodian Review', sequence: 4 },
        approved: { label: 'Approved', sequence: 5 },
        rejected: { label: 'Rejected', sequence: 6 },
        withdrawn: { label: 'Withdrawn', sequence: 7 }
      },
      default: 'draft',
      dropdown: 'dropdown_with_none'
    }),

    // Requestor Information
    primary_researcher: ReferenceColumn({
      label: 'Primary Researcher',
      referenceTable: 'sys_user',
      mandatory: true
    }),
    research_organization: StringColumn({
      label: 'Research Organization',
      maxLength: 200,
      mandatory: true
    }),
    contact_email: StringColumn({
      label: 'Contact Email',
      maxLength: 100,
      mandatory: true
    }),
    contact_phone: StringColumn({
      label: 'Contact Phone',
      maxLength: 40
    }),

    // Research Details
    research_purpose: StringColumn({
      label: 'Research Purpose',
      maxLength: 2000,
      mandatory: true
    }),
    research_methodology: StringColumn({
      label: 'Research Methodology',
      maxLength: 2000,
      mandatory: true
    }),
    expected_outcomes: StringColumn({
      label: 'Expected Outcomes',
      maxLength: 1000
    }),
    project_duration: StringColumn({
      label: 'Project Duration',
      maxLength: 100
    }),
    requested_start_date: DateColumn({
      label: 'Requested Start Date',
      mandatory: true
    }),
    requested_end_date: DateColumn({
      label: 'Requested End Date',
      mandatory: true
    }),

    // Data Specifications
    data_types_requested: StringColumn({
      label: 'Data Types Requested',
      maxLength: 500,
      choices: {
        demographics: { label: 'Demographics', sequence: 0 },
        diagnoses: { label: 'Diagnoses', sequence: 1 },
        procedures: { label: 'Procedures', sequence: 2 },
        medications: { label: 'Medications', sequence: 3 },
        laboratory_results: { label: 'Laboratory Results', sequence: 4 },
        imaging: { label: 'Imaging', sequence: 5 },
        genomic_data: { label: 'Genomic Data', sequence: 6 }
      }
    }),
    patient_population_description: StringColumn({
      label: 'Patient Population Description',
      maxLength: 1000,
      mandatory: true
    }),
    estimated_record_count: IntegerColumn({
      label: 'Estimated Record Count'
    }),
    geographic_scope: ChoiceColumn({
      label: 'Geographic Scope',
      choices: {
        national: { label: 'National', sequence: 0 },
        state_specific: { label: 'State-specific', sequence: 1 },
        regional: { label: 'Regional', sequence: 2 }
      },
      dropdown: 'dropdown_with_none'
    }),
    data_time_period_start: DateColumn({
      label: 'Data Time Period Start'
    }),
    data_time_period_end: DateColumn({
      label: 'Data Time Period End'
    }),

    // Privacy & Security
    reidentification_risk_assessment: ChoiceColumn({
      label: 'Re-identification Risk Assessment',
      choices: {
        low: { label: 'Low', sequence: 0 },
        medium: { label: 'Medium', sequence: 1 },
        high: { label: 'High', sequence: 2 },
        critical: { label: 'Critical', sequence: 3 }
      },
      dropdown: 'dropdown_with_none'
    }),
    data_linkage_required: BooleanColumn({
      label: 'Data Linkage Required',
      default: 'false'
    }),
    linkage_keys_requested: StringColumn({
      label: 'Linkage Keys Requested',
      maxLength: 500
    }),
    security_measures_description: StringColumn({
      label: 'Security Measures Description',
      maxLength: 2000,
      mandatory: true
    }),
    data_storage_location: StringColumn({
      label: 'Data Storage Location',
      maxLength: 200,
      mandatory: true
    }),
    data_destruction_date: DateColumn({
      label: 'Data Destruction Date',
      mandatory: true
    }),

    // Ethics & Compliance
    ethics_approval_number: StringColumn({
      label: 'Ethics Approval Number',
      maxLength: 100
    }),
    ethics_committee_name: StringColumn({
      label: 'Ethics Committee Name',
      maxLength: 200
    }),
    ethics_approval_expiry_date: DateColumn({
      label: 'Ethics Approval Expiry Date'
    }),
    funding_source: StringColumn({
      label: 'Funding Source',
      maxLength: 200
    }),
    conflicts_of_interest_declaration: StringColumn({
      label: 'Conflicts of Interest Declaration',
      maxLength: 1000
    }),

    // Integration
    purview_request_id: StringColumn({
      label: 'Purview Request ID',
      maxLength: 100
    }),
    purview_status: ChoiceColumn({
      label: 'Purview Status',
      choices: {
        not_created: { label: 'Not Created', sequence: 0 },
        pending: { label: 'Pending', sequence: 1 },
        approved: { label: 'Approved', sequence: 2 },
        failed: { label: 'Failed', sequence: 3 }
      },
      default: 'not_created',
      dropdown: 'dropdown_with_none'
    }),
    purview_integration_log: StringColumn({
      label: 'Purview Integration Log',
      maxLength: 4000
    }),

    // Approval Tracking
    ethics_committee_approval_date: DateTimeColumn({
      label: 'Ethics Committee Approval Date'
    }),
    privacy_officer_approval_date: DateTimeColumn({
      label: 'Privacy Officer Approval Date'
    }),
    data_custodian_approval_date: DateTimeColumn({
      label: 'Data Custodian Approval Date'
    }),
    final_approval_date: DateTimeColumn({
      label: 'Final Approval Date'
    }),
    approval_expiry_date: DateColumn({
      label: 'Approval Expiry Date'
    }),
    rejection_reason: StringColumn({
      label: 'Rejection Reason',
      maxLength: 1000
    })
  },
  
  // Enable comprehensive audit trail
  audit: true,
  text_index: true,
  
  // Auto-numbering with DAR-2024-#### format
  auto_number: {
    prefix: 'DAR-2024-',
    number: 1000,
    number_of_digits: 4
  },
  
  actions: ['create', 'read', 'update', 'delete'],
  accessible_from: 'public',
  allow_web_service_access: true,
  caller_access: 'tracking'
});