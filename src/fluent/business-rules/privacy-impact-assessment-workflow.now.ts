import '@servicenow/sdk/global'
import { BusinessRule } from '@servicenow/sdk/core'
import { piaWorkflowManager } from '../../server/pia-workflow-manager.js'

// PIA Number Generation
BusinessRule({
  $id: Now.ID['br_pia_number_generation'],
  name: 'PIA Number Generation',
  table: 'x_1437368_gc_prtl_privacy_impact_assessment',
  when: 'before',
  action: ['insert'],
  active: true,
  order: 100,
  script: (current) => {
    piaWorkflowManager.generatePiaNumber(current)
  }
})

// PIA Assessment Completion
BusinessRule({
  $id: Now.ID['br_pia_completion'],
  name: 'PIA Assessment Completion',
  table: 'x_1437368_gc_prtl_privacy_impact_assessment',
  when: 'after',
  action: ['update'],
  active: true,
  order: 300,
  condition: 'current.assessment_state.changesTo("completed")',
  script: (current) => {
    piaWorkflowManager.handlePiaCompletion(current)
  }
})

// Risk Level Escalation
BusinessRule({
  $id: Now.ID['br_pia_risk_escalation'],
  name: 'PIA Risk Level Escalation',
  table: 'x_1437368_gc_prtl_privacy_impact_assessment',
  when: 'after',
  action: ['insert', 'update'],
  active: true,
  order: 400,
  condition: 'current.reidentification_risk_level == "very_high" || current.reidentification_risk_level == "high"',
  script: (current) => {
    piaWorkflowManager.escalateHighRiskAssessment(current)
  }
})

// Legal Review Trigger
BusinessRule({
  $id: Now.ID['br_pia_legal_review'],
  name: 'PIA Legal Review Trigger',
  table: 'x_1437368_gc_prtl_privacy_impact_assessment',
  when: 'after',
  action: ['update'],
  active: true,
  order: 500,
  condition: 'current.legal_review_required == true && previous.legal_review_required != true',
  script: (current) => {
    piaWorkflowManager.triggerLegalReview(current)
  }
})

// Parent Request Status Update
BusinessRule({
  $id: Now.ID['br_pia_parent_update'],
  name: 'PIA Parent Request Update',
  table: 'x_1437368_gc_prtl_privacy_impact_assessment',
  when: 'after',
  action: ['update'],
  active: true,
  order: 600,
  condition: 'current.overall_assessment.changes()',
  script: (current) => {
    piaWorkflowManager.updateParentRequestStatus(current)
  }
})