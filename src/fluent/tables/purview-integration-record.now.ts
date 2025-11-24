import '@servicenow/sdk/global'
import { 
  Table, 
  StringColumn, 
  ReferenceColumn, 
  DateTimeColumn,
  BooleanColumn, 
  IntegerColumn
} from '@servicenow/sdk/core'

export const x_1437368_gc_prtl_purview_integration_record = Table({
  name: 'x_1437368_gc_prtl_purview_integration_record',
  label: 'Purview Integration Record',
  schema: {
    // Core Identification
    integration_record_number: StringColumn({
      label: 'Integration Record Number',
      maxLength: 50,
      display: true,
      defaultValue: 'PIR-2024-0000'
    }),
    parent_request: ReferenceColumn({
      label: 'Parent Request',
      reference: 'x_1437368_gc_prtl_data_request',
      mandatory: true
    }),
    integration_type: StringColumn({
      label: 'Integration Type',
      choices: {
        create_request: { label: 'Create Request', sequence: 0 },
        update_request: { label: 'Update Request', sequence: 1 },
        get_status: { label: 'Get Status', sequence: 2 },
        cancel_request: { label: 'Cancel Request', sequence: 3 }
      },
      mandatory: true
    }),
    integration_state: StringColumn({
      label: 'Integration State',
      choices: {
        queued: { label: 'Queued', sequence: 0 },
        processing: { label: 'Processing', sequence: 1 },
        success: { label: 'Success', sequence: 2 },
        failed: { label: 'Failed', sequence: 3 },
        retry: { label: 'Retry', sequence: 4 }
      },
      defaultValue: 'queued'
    }),

    // Request Details
    purview_api_endpoint: StringColumn({
      label: 'Purview API Endpoint',
      maxLength: 200
    }),
    request_payload: StringColumn({
      label: 'Request Payload (JSON)',
      maxLength: 4000,
      hint: 'Encrypted JSON payload sent to Purview API'
    }),
    response_payload: StringColumn({
      label: 'Response Payload (JSON)',
      maxLength: 4000,
      hint: 'Encrypted JSON response from Purview API'
    }),
    purview_request_id: StringColumn({
      label: 'Purview Request ID',
      maxLength: 100,
      hint: 'Unique identifier returned by Purview system'
    }),

    // Timing
    queued_time: DateTimeColumn({
      label: 'Queued Time',
      defaultValue: Now.datetime()
    }),
    sent_time: DateTimeColumn({
      label: 'Sent Time'
    }),
    response_time: DateTimeColumn({
      label: 'Response Time'
    }),
    retry_count: IntegerColumn({
      label: 'Retry Count',
      defaultValue: 0
    }),
    next_retry_time: DateTimeColumn({
      label: 'Next Retry Time'
    }),

    // Status
    http_status_code: IntegerColumn({
      label: 'HTTP Status Code'
    }),
    success_flag: BooleanColumn({
      label: 'Success Flag',
      defaultValue: false
    }),
    error_message: StringColumn({
      label: 'Error Message',
      maxLength: 1000
    }),
    error_code: StringColumn({
      label: 'Error Code',
      maxLength: 50
    }),

    // Audit
    integration_log: StringColumn({
      label: 'Integration Log',
      maxLength: 4000,
      hint: 'Detailed log of integration steps and events'
    }),
    technical_details: StringColumn({
      label: 'Technical Details',
      maxLength: 4000,
      hint: 'Encrypted technical details for debugging'
    })
  },
  auditEnabled: true,
  createAccessControls: true,
  createModule: true
})