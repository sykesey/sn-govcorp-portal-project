import { gs, GlideRecord, GlideDateTime, GlideDuration } from '@servicenow/glide'

export const dataAccessRequestWorkflow = {

  /**
   * Stage 1: Initial Validation
   */
  performInitialValidation: function(requestSysId) {
    const validationResult = {
      success: false,
      errors: [],
      warnings: []
    }

    const requestGr = new GlideRecord('x_1437368_gc_prtl_data_request')
    if (!requestGr.get(requestSysId)) {
      validationResult.errors.push('Request record not found')
      return validationResult
    }

    // Validate mandatory fields
    const mandatoryFields = [
      'short_description',
      'primary_researcher', 
      'research_organization',
      'contact_email',
      'research_purpose',
      'research_methodology',
      'requested_start_date',
      'requested_end_date',
      'patient_population_description',
      'data_destruction_date'
    ]

    mandatoryFields.forEach(field => {
      if (!requestGr.getValue(field)) {
        validationResult.errors.push(`${field.replace('_', ' ')} is required`)
      }
    })

    // Validate date logic
    const startDate = new GlideDateTime(requestGr.getValue('requested_start_date'))
    const endDate = new GlideDateTime(requestGr.getValue('requested_end_date'))
    const destructionDate = new GlideDateTime(requestGr.getValue('data_destruction_date'))

    if (endDate.before(startDate)) {
      validationResult.errors.push('Requested end date must be after start date')
    }

    if (destructionDate.before(endDate)) {
      validationResult.errors.push('Data destruction date must be after requested end date')
    }

    // Check ethics approval document
    const attachmentGr = new GlideRecord('sys_attachment')
    attachmentGr.addQuery('table_name', 'x_1437368_gc_prtl_data_request')
    attachmentGr.addQuery('table_sys_id', requestSysId)
    attachmentGr.addQuery('file_name', 'CONTAINS', 'ethics')
    attachmentGr.query()
    
    if (!attachmentGr.hasNext()) {
      validationResult.warnings.push('No ethics approval document found - may be required for approval')
    }

    validationResult.success = validationResult.errors.length === 0
    
    // Log validation results
    this.logWorkflowStep(requestSysId, 'Initial Validation', 
      validationResult.success ? 'Passed' : 'Failed', 
      JSON.stringify(validationResult))

    return validationResult
  },

  /**
   * Stage 2: Create Privacy Impact Assessment
   */
  createPrivacyImpactAssessment: function(requestSysId) {
    try {
      const requestGr = new GlideRecord('x_1437368_gc_prtl_data_request')
      if (!requestGr.get(requestSysId)) {
        throw new Error('Request record not found')
      }

      // Find available privacy officer (round-robin assignment)
      const privacyOfficerGr = new GlideRecord('sys_user')
      privacyOfficerGr.addQuery('active', true)
      privacyOfficerGr.addQuery('roles', 'CONTAINS', 'x_1437368_gc_prtl.privacy_officer')
      privacyOfficerGr.orderBy('last_login_time')
      privacyOfficerGr.query()

      if (!privacyOfficerGr.next()) {
        throw new Error('No active privacy officers found')
      }

      // Create PIA record
      const piaGr = new GlideRecord('x_1437368_gc_prtl_privacy_impact_assessment')
      piaGr.initialize()
      piaGr.setValue('parent_request', requestSysId)
      piaGr.setValue('privacy_officer', privacyOfficerGr.getUniqueValue())
      piaGr.setValue('assessment_state', 'in_progress')
      piaGr.setValue('assessment_date', new GlideDateTime())
      
      // Set initial risk level based on data types
      const dataTypes = requestGr.getValue('data_types_requested') || ''
      let riskLevel = 'low'
      
      if (dataTypes.includes('Genomic Data') || dataTypes.includes('Imaging')) {
        riskLevel = 'high'
      } else if (dataTypes.includes('Diagnoses') || dataTypes.includes('Laboratory Results')) {
        riskLevel = 'medium'
      }
      
      piaGr.setValue('reidentification_risk_level', riskLevel)
      piaGr.setValue('risk_mitigation_measures', 'Initial assessment required')
      
      const piaSysId = piaGr.insert()

      // Update request state and send notification
      requestGr.setValue('request_state', 'privacy_review')
      requestGr.update()

      // Send notification to privacy officer
      gs.eventQueue('x_1437368_gc_prtl.pia_assigned', piaGr, privacyOfficerGr.getUniqueValue(), '')

      // Set SLA (5 business days)
      const slaDate = new GlideDateTime()
      const businessDays = new GlideDuration(5 * 24 * 60 * 60 * 1000) // 5 days in milliseconds
      slaDate.add(businessDays)

      this.logWorkflowStep(requestSysId, 'Privacy Impact Assessment Created', 'Success', 
        `PIA assigned to ${privacyOfficerGr.getDisplayValue('name')}. SLA: ${slaDate.getDisplayValue()}`)

      return {
        success: true,
        piaSysId: piaSysId,
        assignedOfficer: privacyOfficerGr.getDisplayValue('name'),
        slaDate: slaDate.getDisplayValue()
      }

    } catch (error) {
      this.logWorkflowStep(requestSysId, 'Privacy Impact Assessment Creation', 'Failed', error.message)
      return { success: false, error: error.message }
    }
  },

  /**
   * Stage 3: Handle PIA Decision
   */
  handlePiaDecision: function(piaSysId) {
    const piaGr = new GlideRecord('x_1437368_gc_prtl_privacy_impact_assessment')
    if (!piaGr.get(piaSysId)) {
      return { success: false, error: 'PIA record not found' }
    }

    const requestSysId = piaGr.getValue('parent_request')
    const decision = piaGr.getValue('overall_assessment')
    const riskLevel = piaGr.getValue('reidentification_risk_level')

    const requestGr = new GlideRecord('x_1437368_gc_prtl_data_request')
    if (!requestGr.get(requestSysId)) {
      return { success: false, error: 'Parent request not found' }
    }

    switch (decision) {
      case 'reject':
        requestGr.setValue('request_state', 'rejected')
        requestGr.setValue('rejection_reason', 'Privacy Impact Assessment rejected: ' + piaGr.getValue('legal_concerns'))
        requestGr.update()
        
        this.sendNotificationToRequestor(requestSysId, 'Request Rejected', 
          'Your data access request has been rejected following privacy assessment.')
        
        this.logWorkflowStep(requestSysId, 'PIA Decision - Rejected', 'Final', 
          `Request rejected by privacy officer: ${piaGr.getValue('legal_concerns')}`)
        
        return { success: true, action: 'rejected', nextStage: null }

      case 'escalate':
        // Create escalation task for Chief Privacy Officer
        const escalationTask = this.createEscalationTask(requestSysId, 'Chief Privacy Officer', 
          'High-risk privacy assessment requires senior review')
        
        this.logWorkflowStep(requestSysId, 'PIA Decision - Escalated', 'Escalation', 
          `Escalated to Chief Privacy Officer due to ${riskLevel} risk level`)
        
        return { success: true, action: 'escalated', nextStage: 'escalation', taskId: escalationTask }

      case 'approve':
      case 'approve_with_conditions':
        // Proceed to Ethics Review
        const ethicsResult = this.createEthicsReview(requestSysId)
        
        this.logWorkflowStep(requestSysId, 'PIA Decision - Approved', 'Success', 
          `Privacy assessment approved. Conditions: ${piaGr.getValue('conditions_required') || 'None'}`)
        
        return { success: true, action: 'approved', nextStage: 'ethics_review', ethicsResult: ethicsResult }

      default:
        return { success: false, error: 'Invalid PIA decision: ' + decision }
    }
  },

  /**
   * Stage 4: Create Ethics Committee Review
   */
  createEthicsReview: function(requestSysId) {
    try {
      const requestGr = new GlideRecord('x_1437368_gc_prtl_data_request')
      if (!requestGr.get(requestSysId)) {
        throw new Error('Request record not found')
      }

      // Get active ethics committee members
      const committeeMembers = []
      const memberGr = new GlideRecord('sys_user')
      memberGr.addQuery('active', true)
      memberGr.addQuery('roles', 'CONTAINS', 'x_1437368_gc_prtl.ethics_committee')
      memberGr.query()

      while (memberGr.next()) {
        committeeMembers.push({
          sysId: memberGr.getUniqueValue(),
          name: memberGr.getDisplayValue('name'),
          email: memberGr.getValue('email')
        })
      }

      if (committeeMembers.length < 3) {
        throw new Error('Insufficient ethics committee members (minimum 3 required)')
      }

      // Create ethics committee review records (minimum 3 members)
      const reviewSysIds = []
      const assignedMembers = committeeMembers.slice(0, Math.max(3, committeeMembers.length))

      assignedMembers.forEach(member => {
        const reviewGr = new GlideRecord('x_1437368_gc_prtl_ethics_review')
        reviewGr.initialize()
        reviewGr.setValue('request_number', requestSysId)
        reviewGr.setValue('committee_member', member.sysId)
        reviewGr.setValue('review_status', 'pending')
        reviewGr.setValue('assigned_date', new GlideDateTime())
        
        // Set SLA (10 business days)
        const slaDate = new GlideDateTime()
        slaDate.addDays(10)
        reviewGr.setValue('due_date', slaDate)
        
        const reviewId = reviewGr.insert()
        reviewSysIds.push(reviewId)

        // Send notification to committee member
        gs.eventQueue('x_1437368_gc_prtl.ethics_review_assigned', reviewGr, member.sysId, '')
      })

      // Update request state
      requestGr.setValue('request_state', 'ethics_review')
      requestGr.update()

      this.logWorkflowStep(requestSysId, 'Ethics Committee Review Created', 'Success', 
        `Assigned to ${assignedMembers.length} committee members. Reviews: ${reviewSysIds.join(', ')}`)

      return {
        success: true,
        reviewIds: reviewSysIds,
        assignedMembers: assignedMembers.map(m => m.name),
        slaDate: new GlideDateTime().addDays(10).getDisplayValue()
      }

    } catch (error) {
      this.logWorkflowStep(requestSysId, 'Ethics Committee Review Creation', 'Failed', error.message)
      return { success: false, error: error.message }
    }
  },

  /**
   * Stage 5: Check Ethics Committee Consensus
   */
  checkEthicsConsensus: function(requestSysId) {
    const reviewGr = new GlideRecord('x_1437368_gc_prtl_ethics_review')
    reviewGr.addQuery('request_number', requestSysId)
    reviewGr.query()

    let totalReviews = 0
    let completedReviews = 0
    let approvals = 0
    let rejections = 0
    let ethicalConcerns = false
    let requestMoreInfo = 0

    while (reviewGr.next()) {
      totalReviews++
      const status = reviewGr.getValue('review_status')
      
      if (status !== 'pending') {
        completedReviews++
        
        const recommendation = reviewGr.getValue('recommendation')
        switch (recommendation) {
          case 'approve':
            approvals++
            break
          case 'reject':
            rejections++
            break
          case 'request_more_information':
            requestMoreInfo++
            break
        }
        
        if (reviewGr.getValue('ethical_concerns') === 'true') {
          ethicalConcerns = true
        }
      }
    }

    // Check if quorum met (all members must complete or 72 hours passed)
    const quorumMet = completedReviews >= Math.max(3, totalReviews)
    const approvalPercentage = completedReviews > 0 ? (approvals / completedReviews) * 100 : 0

    const consensus = {
      totalReviews: totalReviews,
      completedReviews: completedReviews,
      quorumMet: quorumMet,
      approvals: approvals,
      rejections: rejections,
      requestMoreInfo: requestMoreInfo,
      ethicalConcerns: ethicalConcerns,
      approvalPercentage: approvalPercentage,
      decision: null,
      nextStage: null
    }

    if (!quorumMet) {
      consensus.decision = 'pending'
      consensus.nextStage = 'wait_for_reviews'
      return consensus
    }

    // Determine consensus decision
    if (ethicalConcerns) {
      consensus.decision = 'escalate_to_chair'
      consensus.nextStage = 'chair_review'
    } else if (rejections > approvals) {
      consensus.decision = 'reject'
      consensus.nextStage = 'rejected'
    } else if (requestMoreInfo > approvals) {
      consensus.decision = 'request_more_info'
      consensus.nextStage = 'return_to_draft'
    } else if (approvalPercentage >= 60) { // 60% approval threshold
      consensus.decision = 'approve'
      consensus.nextStage = 'data_custodian_review'
    } else {
      consensus.decision = 'unclear'
      consensus.nextStage = 'chair_review'
    }

    this.logWorkflowStep(requestSysId, 'Ethics Committee Consensus', consensus.decision, 
      `${approvals}/${completedReviews} approvals (${approvalPercentage.toFixed(1)}%). Ethical concerns: ${ethicalConcerns}`)

    return consensus
  },

  /**
   * Stage 6: Create Data Custodian Review Task
   */
  createDataCustodianReview: function(requestSysId) {
    try {
      // Find available data custodian
      const custodianGr = new GlideRecord('sys_user')
      custodianGr.addQuery('active', true)
      custodianGr.addQuery('roles', 'CONTAINS', 'x_1437368_gc_prtl.data_custodian')
      custodianGr.orderBy('last_login_time')
      custodianGr.query()

      if (!custodianGr.next()) {
        throw new Error('No active data custodians found')
      }

      // Create approval task
      const taskGr = new GlideRecord('x_1437368_gc_prtl_approval_task')
      taskGr.initialize()
      taskGr.setValue('parent_request', requestSysId)
      taskGr.setValue('approval_type', 'data_custodian')
      taskGr.setValue('assigned_to', custodianGr.getUniqueValue())
      taskGr.setValue('approval_state', 'pending')
      
      // Set SLA (3 business days)
      const slaDate = new GlideDateTime()
      slaDate.addDays(3)
      taskGr.setValue('required_due_date', slaDate)
      
      const taskId = taskGr.insert()

      // Update request state
      const requestGr = new GlideRecord('x_1437368_gc_prtl_data_request')
      if (requestGr.get(requestSysId)) {
        requestGr.setValue('request_state', 'data_custodian_review')
        requestGr.update()
      }

      // Compile review package
      const reviewPackage = this.compileReviewPackage(requestSysId)
      
      // Send notification with full context
      gs.eventQueue('x_1437368_gc_prtl.custodian_review_assigned', taskGr, custodianGr.getUniqueValue(), reviewPackage)

      this.logWorkflowStep(requestSysId, 'Data Custodian Review Created', 'Success', 
        `Assigned to ${custodianGr.getDisplayValue('name')}. Task ID: ${taskId}`)

      return {
        success: true,
        taskId: taskId,
        assignedCustodian: custodianGr.getDisplayValue('name'),
        slaDate: slaDate.getDisplayValue(),
        reviewPackage: reviewPackage
      }

    } catch (error) {
      this.logWorkflowStep(requestSysId, 'Data Custodian Review Creation', 'Failed', error.message)
      return { success: false, error: error.message }
    }
  },

  /**
   * Stage 8: Mock Microsoft Purview Integration
   */
  mockPurviewIntegration: function(requestSysId) {
    try {
      const requestGr = new GlideRecord('x_1437368_gc_prtl_data_request')
      if (!requestGr.get(requestSysId)) {
        throw new Error('Request record not found')
      }

      // Build mock Purview API request payload
      const purviewPayload = {
        requestId: requestGr.getValue('request_number'),
        requestorEmail: requestGr.getValue('contact_email'),
        organization: requestGr.getValue('research_organization'),
        dataTypes: requestGr.getValue('data_types_requested'),
        purpose: requestGr.getValue('research_purpose'),
        startDate: requestGr.getValue('requested_start_date'),
        endDate: requestGr.getValue('requested_end_date'),
        destructionDate: requestGr.getValue('data_destruction_date'),
        securityRequirements: requestGr.getValue('security_measures_description'),
        timestamp: new GlideDateTime().getDisplayValue()
      }

      // Mock API call with retry logic
      let attempts = 0
      let maxAttempts = 3
      let success = false
      let purviewRequestId = null
      let errorMessage = null

      while (attempts < maxAttempts && !success) {
        attempts++
        
        // Simulate API call (90% success rate)
        const mockSuccess = Math.random() > 0.1
        
        if (mockSuccess) {
          success = true
          purviewRequestId = `PURVIEW-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        } else {
          errorMessage = `Mock Purview API call failed (attempt ${attempts}/${maxAttempts})`
          
          if (attempts < maxAttempts) {
            // Exponential backoff
            const delay = Math.pow(2, attempts) * 1000
            gs.sleep(delay)
          }
        }
      }

      if (success) {
        // Update request with Purview details
        requestGr.setValue('purview_request_id', purviewRequestId)
        requestGr.setValue('purview_status', 'approved')
        requestGr.update()

        this.logWorkflowStep(requestSysId, 'Purview Integration', 'Success', 
          `Purview Request ID: ${purviewRequestId}`)

        return {
          success: true,
          purviewRequestId: purviewRequestId,
          payload: purviewPayload
        }
      } else {
        // Create technical support task for persistent failure
        this.createTechnicalSupportTask(requestSysId, 'Purview Integration Failed', errorMessage)
        
        this.logWorkflowStep(requestSysId, 'Purview Integration', 'Failed', 
          `Failed after ${maxAttempts} attempts. Technical support task created.`)

        return {
          success: false,
          error: errorMessage,
          attempts: attempts
        }
      }

    } catch (error) {
      this.logWorkflowStep(requestSysId, 'Purview Integration', 'Error', error.message)
      return { success: false, error: error.message }
    }
  },

  /**
   * Stage 9: Final Approval
   */
  performFinalApproval: function(requestSysId, purviewRequestId) {
    try {
      const requestGr = new GlideRecord('x_1437368_gc_prtl_data_request')
      if (!requestGr.get(requestSysId)) {
        throw new Error('Request record not found')
      }

      // Set final approval details
      const approvalDate = new GlideDateTime()
      requestGr.setValue('request_state', 'approved')
      requestGr.setValue('final_approval_date', approvalDate)

      // Calculate approval expiry date (Requested End Date + 30 days grace period)
      const requestedEndDate = new GlideDateTime(requestGr.getValue('requested_end_date'))
      requestedEndDate.addDays(30)
      requestGr.setValue('approval_expiry_date', requestedEndDate)

      requestGr.update()

      // Collect all conditions from various stages
      const conditions = this.collectApprovalConditions(requestSysId)

      // Send comprehensive approval notification
      const notificationData = {
        requestNumber: requestGr.getValue('request_number'),
        projectTitle: requestGr.getValue('project_title'),
        approvalDate: approvalDate.getDisplayValue(),
        expiryDate: requestedEndDate.getDisplayValue(),
        purviewRequestId: purviewRequestId,
        conditions: conditions,
        dataAccessInstructions: 'Access details will be provided separately by the data custodian.',
        supportContact: 'data-access-support@govcorp.gov.au'
      }

      this.sendApprovalNotification(requestSysId, notificationData)

      // Schedule automatic review reminder (30 days before expiry)
      const reminderDate = new GlideDateTime(requestedEndDate)
      reminderDate.subtract(30 * 24 * 60 * 60 * 1000) // 30 days before
      this.scheduleExpiryReminder(requestSysId, reminderDate)

      this.logWorkflowStep(requestSysId, 'Final Approval', 'Success', 
        `Request approved. Expiry: ${requestedEndDate.getDisplayValue()}. Purview ID: ${purviewRequestId}`)

      return {
        success: true,
        approvalDate: approvalDate.getDisplayValue(),
        expiryDate: requestedEndDate.getDisplayValue(),
        conditions: conditions
      }

    } catch (error) {
      this.logWorkflowStep(requestSysId, 'Final Approval', 'Failed', error.message)
      return { success: false, error: error.message }
    }
  },

  /**
   * Utility Functions
   */
  
  logWorkflowStep: function(requestSysId, stageName, status, details) {
    const auditGr = new GlideRecord('x_1437368_gc_prtl_compliance_record')
    auditGr.initialize()
    auditGr.setValue('request_number', requestSysId)
    auditGr.setValue('compliance_framework', 'workflow_audit')
    auditGr.setValue('compliance_status', status.toLowerCase())
    auditGr.setValue('assessment_date', new GlideDateTime())
    auditGr.setValue('assessor', gs.getUserID())
    auditGr.setValue('findings', `Stage: ${stageName}\\nStatus: ${status}\\nDetails: ${details}`)
    auditGr.setValue('regulatory_reference', 'Data Access Request Workflow')
    auditGr.insert()

    gs.info(`WORKFLOW AUDIT [${stageName}]: ${status} - ${details}`)
  },

  sendNotificationToRequestor: function(requestSysId, subject, message) {
    const requestGr = new GlideRecord('x_1437368_gc_prtl_data_request')
    if (requestGr.get(requestSysId)) {
      const requestorId = requestGr.getValue('primary_researcher')
      gs.eventQueue('x_1437368_gc_prtl.requestor_notification', requestGr, requestorId, 
        JSON.stringify({ subject: subject, message: message }))
    }
  },

  createEscalationTask: function(requestSysId, role, reason) {
    const taskGr = new GlideRecord('task')
    taskGr.initialize()
    taskGr.setValue('short_description', `Escalation Required: ${reason}`)
    taskGr.setValue('description', `Data access request ${requestSysId} requires senior review.\\nReason: ${reason}`)
    taskGr.setValue('priority', '1')
    taskGr.setValue('urgency', '1')
    taskGr.setValue('state', '2') // In Progress
    return taskGr.insert()
  },

  createTechnicalSupportTask: function(requestSysId, issue, details) {
    const taskGr = new GlideRecord('task')
    taskGr.initialize()
    taskGr.setValue('short_description', `Technical Issue: ${issue}`)
    taskGr.setValue('description', `Request: ${requestSysId}\\nIssue: ${issue}\\nDetails: ${details}`)
    taskGr.setValue('priority', '2')
    taskGr.setValue('assignment_group', 'Technical Support')
    return taskGr.insert()
  },

  compileReviewPackage: function(requestSysId) {
    // Compile all assessments and reviews for data custodian
    const package = {
      request: {},
      privacyAssessment: {},
      ethicsReviews: [],
      timeline: []
    }

    // Get request details
    const requestGr = new GlideRecord('x_1437368_gc_prtl_data_request')
    if (requestGr.get(requestSysId)) {
      package.request = {
        number: requestGr.getValue('request_number'),
        title: requestGr.getValue('project_title'),
        purpose: requestGr.getValue('research_purpose'),
        methodology: requestGr.getValue('research_methodology'),
        dataTypes: requestGr.getValue('data_types_requested'),
        organization: requestGr.getValue('research_organization')
      }
    }

    // Get PIA details
    const piaGr = new GlideRecord('x_1437368_gc_prtl_privacy_impact_assessment')
    piaGr.addQuery('parent_request', requestSysId)
    piaGr.query()
    if (piaGr.next()) {
      package.privacyAssessment = {
        riskLevel: piaGr.getValue('reidentification_risk_level'),
        recommendation: piaGr.getValue('overall_assessment'),
        conditions: piaGr.getValue('conditions_required'),
        mitigations: piaGr.getValue('risk_mitigation_measures')
      }
    }

    // Get ethics reviews
    const ethicsGr = new GlideRecord('x_1437368_gc_prtl_ethics_review')
    ethicsGr.addQuery('request_number', requestSysId)
    ethicsGr.query()
    while (ethicsGr.next()) {
      package.ethicsReviews.push({
        member: ethicsGr.getDisplayValue('committee_member'),
        recommendation: ethicsGr.getValue('recommendation'),
        comments: ethicsGr.getValue('comments')
      })
    }

    return JSON.stringify(package)
  },

  collectApprovalConditions: function(requestSysId) {
    const conditions = []

    // Get PIA conditions
    const piaGr = new GlideRecord('x_1437368_gc_prtl_privacy_impact_assessment')
    piaGr.addQuery('parent_request', requestSysId)
    piaGr.query()
    if (piaGr.next() && piaGr.getValue('conditions_required')) {
      conditions.push(`Privacy: ${piaGr.getValue('conditions_required')}`)
    }

    // Get ethics conditions
    const ethicsGr = new GlideRecord('x_1437368_gc_prtl_ethics_review')
    ethicsGr.addQuery('request_number', requestSysId)
    ethicsGr.addQuery('conditions_attached', '!=', '')
    ethicsGr.query()
    while (ethicsGr.next()) {
      conditions.push(`Ethics: ${ethicsGr.getValue('conditions_attached')}`)
    }

    // Get custodian conditions
    const taskGr = new GlideRecord('x_1437368_gc_prtl_approval_task')
    taskGr.addQuery('parent_request', requestSysId)
    taskGr.addQuery('approval_type', 'data_custodian')
    taskGr.query()
    if (taskGr.next() && taskGr.getValue('conditions_attached')) {
      conditions.push(`Data Custodian: ${taskGr.getValue('conditions_attached')}`)
    }

    return conditions
  },

  sendApprovalNotification: function(requestSysId, notificationData) {
    const requestGr = new GlideRecord('x_1437368_gc_prtl_data_request')
    if (requestGr.get(requestSysId)) {
      const requestorId = requestGr.getValue('primary_researcher')
      gs.eventQueue('x_1437368_gc_prtl.request_approved', requestGr, requestorId, JSON.stringify(notificationData))
    }
  },

  scheduleExpiryReminder: function(requestSysId, reminderDate) {
    // Create a scheduled script job for the reminder
    const scheduleGr = new GlideRecord('sysauto_script')
    scheduleGr.initialize()
    scheduleGr.setValue('name', `Data Access Expiry Reminder - ${requestSysId}`)
    scheduleGr.setValue('script', `
      var requestGr = new GlideRecord('x_1437368_gc_prtl_data_request');
      if (requestGr.get('${requestSysId}')) {
        gs.eventQueue('x_1437368_gc_prtl.access_expiry_reminder', requestGr, requestGr.getValue('primary_researcher'), '');
      }
    `)
    scheduleGr.setValue('run_start', reminderDate)
    scheduleGr.setValue('active', true)
    scheduleGr.insert()
  }
}