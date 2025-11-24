import '@servicenow/sdk/global'
import { BusinessRule } from '@servicenow/sdk/core'

// Purview Integration Record Number Generation
BusinessRule({
  $id: Now.ID['br_purview_number_generation'],
  name: 'Purview Integration Record Number Generation',
  table: 'x_1437368_gc_prtl_purview_integration_record',
  when: 'before',
  action: ['insert'],
  active: true,
  order: 100
})

// Purview Integration Retry Logic
BusinessRule({
  $id: Now.ID['br_purview_retry_logic'],
  name: 'Purview Integration Retry Logic',
  table: 'x_1437368_gc_prtl_purview_integration_record',
  when: 'after',
  action: ['update'],
  active: true,
  order: 200,
  condition: 'current.integration_state.changesTo("failed")'
})

// Purview Integration Success Handler
BusinessRule({
  $id: Now.ID['br_purview_success_handler'],
  name: 'Purview Integration Success Handler',
  table: 'x_1437368_gc_prtl_purview_integration_record',
  when: 'after',
  action: ['update'],
  active: true,
  order: 300,
  condition: 'current.integration_state.changesTo("success")'
})

// Purview Integration Audit Logger
BusinessRule({
  $id: Now.ID['br_purview_audit_logger'],
  name: 'Purview Integration Audit Logger',
  table: 'x_1437368_gc_prtl_purview_integration_record',
  when: 'after',
  action: ['insert', 'update'],
  active: true,
  order: 400
})