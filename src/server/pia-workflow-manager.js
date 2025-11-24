import { gs, GlideRecord, GlideDateTime } from '@servicenow/glide'

export const piaWorkflowManager = {
  
  /**
   * Generate unique PIA number in format PIA-YYYY-####
   */
  generatePiaNumber: function(current) {
    const currentYear = new GlideDateTime().getNumericValue().toString().substring(0, 4)
    const gr = new GlideRecord('x_1437368_gc_prtl_privacy_impact_assessment')
    gr.addQuery('pia_number', 'STARTSWITH', `PIA-${currentYear}-`)
    gr.orderByDesc('pia_number')
    gr.setLimit(1)
    gr.query()
    
    let nextNumber = 1
    if (gr.next()) {
      const lastNumber = gr.pia_number.toString().split('-')[2]
      nextNumber = parseInt(lastNumber) + 1
    }
    
    const paddedNumber = nextNumber.toString().padStart(4, '0')
    current.setValue('pia_number', `PIA-${currentYear}-${paddedNumber}`)
    
    gs.addInfoMessage(`PIA Number generated: PIA-${currentYear}-${paddedNumber}`)
  },

  /**
   * Handle PIA completion and update parent request
   */
  handlePiaCompletion: function(current) {
    const parentRequestId = current.getValue('parent_request')
    if (!parentRequestId) return

    const requestGr = new GlideRecord('x_1437368_gc_prtl_data_request')
    if (requestGr.get(parentRequestId)) {
      const assessment = current.getValue('overall_assessment')
      
      // Update parent request status based on PIA outcome
      if (assessment === 'approve') {
        if (requestGr.getValue('request_state') === 'privacy_review') {
          requestGr.setValue('request_state', 'data_custodian_review')
          requestGr.setValue('privacy_officer_approval_date', new GlideDateTime())
          gs.addInfoMessage('Request advanced to Data Custodian Review following PIA approval')
        }
      } else if (assessment === 'reject') {
        requestGr.setValue('request_state', 'rejected')
        requestGr.setValue('rejection_reason', `Privacy Impact Assessment rejected: ${current.getValue('legal_concerns') || 'Privacy concerns identified'}`)
        gs.addErrorMessage('Request rejected based on Privacy Impact Assessment')
      } else if (assessment === 'escalate') {
        requestGr.setValue('request_state', 'ethics_review')
        gs.addInfoMessage('Request escalated to Ethics Committee due to privacy concerns')
      }
      
      requestGr.update()
    }
  },

  /**
   * Escalate high-risk assessments
   */
  escalateHighRiskAssessment: function(current) {
    const riskLevel = current.getValue('reidentification_risk_level')
    
    if (riskLevel === 'very_high' || riskLevel === 'high') {
      // Auto-set legal review required for high risk
      current.setValue('legal_review_required', true)
      current.setValue('assessment_state', 'escalated')
      
      // Create notification for privacy officers and legal team
      gs.eventQueue('x_1437368_gc_prtl.high_risk_pia', current, current.getValue('privacy_officer'), '')
      
      gs.addErrorMessage(`High re-identification risk detected (${riskLevel}). Legal review required and assessment escalated.`)
    }
  },

  /**
   * Trigger legal review process
   */
  triggerLegalReview: function(current) {
    // Create notification for legal team
    gs.eventQueue('x_1437368_gc_prtl.legal_review_required', current, '', '')
    
    // Update assessment state
    current.setValue('assessment_state', 'escalated')
    
    gs.addInfoMessage('Legal review has been triggered for this Privacy Impact Assessment')
  },

  /**
   * Update parent request status based on PIA progress
   */
  updateParentRequestStatus: function(current) {
    const parentRequestId = current.getValue('parent_request')
    if (!parentRequestId) return

    const requestGr = new GlideRecord('x_1437368_gc_prtl_data_request')
    if (requestGr.get(parentRequestId)) {
      const assessment = current.getValue('overall_assessment')
      const currentState = requestGr.getValue('request_state')
      
      // Only update if currently in privacy review
      if (currentState === 'privacy_review') {
        switch (assessment) {
          case 'approve':
            // Advance to next stage
            this.handlePiaCompletion(current)
            break
          case 'approve_with_conditions':
            // Add conditions to request and advance
            const conditions = current.getValue('conditions_required')
            if (conditions) {
              const currentConditions = requestGr.getValue('security_measures_description') || ''
              requestGr.setValue('security_measures_description', currentConditions + '\n\nPIA CONDITIONS:\n' + conditions)
            }
            this.handlePiaCompletion(current)
            break
          case 'reject':
            // Reject the request
            this.handlePiaCompletion(current)
            break
          case 'escalate':
            // Escalate for additional review
            this.handlePiaCompletion(current)
            break
        }
      }
    }
  },

  /**
   * Validate APP compliance checklist
   */
  validateAppCompliance: function(current) {
    const appChecklist = current.getValue('app_compliance_checklist') || ''
    const requiredApps = ['APP 1', 'APP 3', 'APP 5', 'APP 6', 'APP 11'] // Core privacy principles
    
    let missingApps = []
    for (let app of requiredApps) {
      if (!appChecklist.includes(app)) {
        missingApps.push(app)
      }
    }
    
    if (missingApps.length > 0) {
      gs.addErrorMessage(`Missing required APP compliance checks: ${missingApps.join(', ')}`)
      return false
    }
    
    return true
  },

  /**
   * Calculate privacy score based on assessment factors
   */
  calculatePrivacyScore: function(current) {
    let score = 100 // Start with perfect score
    
    // Reduce score based on risk factors
    const directIdentifiers = current.getValue('direct_identifier_inclusion')
    if (directIdentifiers === 'full') score -= 40
    else if (directIdentifiers === 'partial') score -= 20
    
    const riskLevel = current.getValue('reidentification_risk_level')
    switch (riskLevel) {
      case 'very_high': score -= 30; break
      case 'high': score -= 20; break
      case 'medium': score -= 10; break
      case 'low': score -= 5; break
    }
    
    const kAnonymity = current.getValue('k_anonymity_score') || 0
    if (kAnonymity < 5) score -= 15
    else if (kAnonymity < 10) score -= 10
    
    // Add score for positive controls
    if (current.getValue('data_minimization_applied')) score += 5
    if (current.getValue('access_controls_adequate')) score += 5
    if (current.getValue('retention_period_appropriate')) score += 5
    
    return Math.max(0, Math.min(100, score)) // Ensure 0-100 range
  }
}