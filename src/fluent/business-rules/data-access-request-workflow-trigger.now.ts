import '@servicenow/sdk/global'
import { BusinessRule } from '@servicenow/sdk/core'

// Data Access Request Workflow Trigger
BusinessRule({
  $id: Now.ID['br_data_request_workflow_trigger'],
  name: 'Data Access Request Workflow Trigger',
  table: 'x_1437368_gc_prtl_data_request',
  when: 'after',
  action: ['update'],
  active: true,
  order: 100,
  condition: 'current.request_state.changesTo("submitted")'
})