import { gs, GlideRecord, GlideDateTime, GlideDuration } from '@servicenow/glide'

export const approvalTaskManager = {
  
  /**
   * Initialize approval task with default values and SLA calculations
   */
  initializeApprovalTask: function(current) {
    const approvalType = current.getValue('approval_type')
    const parentRequestId = current.getValue('parent_request')
    
    // Set default SLA thresholds based on approval type
    const slaThresholds = {
      'ethics_committee': '14 days',
      'privacy_officer': '7 days', 
      'data_custodian': '5 days',
      'technical_review': '3 days',
      'legal_review': '10 days'
    }
    
    current.setValue('sla_warning_threshold', slaThresholds[approvalType] || '7 days')
    
    // Set escalation date (50% before due date)
    const dueDate = new GlideDateTime(current.getValue('required_due_date'))
    const now = new GlideDateTime()
    const duration = GlideDuration.subtract(dueDate, now)
    const halfDuration = new GlideDuration(duration.getNumericValue() / 2)
    const escalationDate = new GlideDateTime(now)
    escalationDate.add(halfDuration)
    current.setValue('escalation_date', escalationDate.getDisplayValue())
    
    // Set approver group based on approval type
    this.setApproverGroup(current, approvalType)
    
    // Initialize task fields from Task table
    current.setValue('short_description', `${approvalType.replace('_', ' ')} approval for request`)
    current.setValue('priority', '3')
    current.setValue('urgency', '3')
    current.setValue('impact', '3')
    
    // Link to parent request
    if (parentRequestId) {
      const requestGr = new GlideRecord('x_1437368_gc_prtl_data_request')
      if (requestGr.get(parentRequestId)) {
        current.setValue('short_description', 
          `${approvalType.replace('_', ' ')} approval: ${requestGr.getValue('project_title')}`)
        current.setValue('description', 
          `Approval required for data access request: ${requestGr.getValue('request_number')}\\n` +
          `Project: ${requestGr.getValue('project_title')}\\n` +
          `Researcher: ${requestGr.getDisplayValue('primary_researcher')}\\n` +
          `Organization: ${requestGr.getValue('research_organization')}`)
      }
    }
    
    gs.addInfoMessage(`Approval task created for ${approvalType.replace('_', ' ')}`)
  },

  /**
   * Set the appropriate approver group based on approval type
   */
  setApproverGroup: function(current, approvalType) {
    const groupMapping = {
      'ethics_committee': 'x_1437368_gc_prtl.ethics_committee',
      'privacy_officer': 'x_1437368_gc_prtl.privacy_officer', 
      'data_custodian': 'x_1437368_gc_prtl.data_custodian',
      'technical_review': 'x_1437368_gc_prtl.admin',
      'legal_review': 'x_1437368_gc_prtl.legal_reviewer'
    }
    
    const groupName = groupMapping[approvalType]
    if (groupName) {
      const groupGr = new GlideRecord('sys_user_group')
      groupGr.addQuery('name', groupName)
      groupGr.query()
      if (groupGr.next()) {
        current.setValue('approver_role', groupGr.getUniqueValue())
        current.setValue('assignment_group', groupGr.getUniqueValue())
      }
    }
  },

  /**
   * Manage SLA warnings and escalations
   */
  manageSlaAndEscalation: function(current, previous) {
    const approvalState = current.getValue('approval_state')
    
    if (approvalState === 'pending' || approvalState === 'in_progress') {
      const now = new GlideDateTime()
      const dueDate = new GlideDateTime(current.getValue('required_due_date'))
      const escalationDate = new GlideDateTime(current.getValue('escalation_date'))
      
      // Check for escalation
      if (now.after(escalationDate) && !current.getValue('escalation_sent')) {
        this.sendEscalationNotification(current)
        current.setValue('escalation_sent', true)
      }
      
      // Check for overdue
      if (now.after(dueDate) && approvalState === 'pending') {
        current.setValue('approval_state', 'expired')
        this.handleOverdueTask(current)
      }
    }
  },

  /**
   * Validate decision before completion
   */
  validateDecision: function(current) {
    const decision = current.getValue('decision')
    const rationale = current.getValue('decision_rationale')
    const approvalType = current.getValue('approval_type')
    
    // Decision rationale is mandatory for all completed decisions
    if (decision && !rationale) {
      gs.addErrorMessage('Decision rationale is required when making a decision')
      current.setAbortAction(true)
      return
    }
    
    // Committee-specific validations
    if (approvalType === 'ethics_committee' && decision) {
      const meetingDate = current.getValue('committee_meeting_date')
      const voteRequired = current.getValue('vote_required')
      const quorumMet = current.getValue('quorum_met')
      
      if (!meetingDate) {
        gs.addErrorMessage('Committee meeting date is required for ethics committee decisions')
        current.setAbortAction(true)
        return
      }
      
      if (voteRequired && !quorumMet) {
        gs.addErrorMessage('Quorum must be met before recording committee vote decision')
        current.setAbortAction(true)
        return
      }
    }
    
    // Conditional approval requires conditions
    if (decision === 'conditionally_approved' && !current.getValue('conditions_attached')) {
      gs.addErrorMessage('Conditions must be specified for conditional approval')
      current.setAbortAction(true)
      return
    }
  },

  /**
   * Handle task completion and update parent request
   */
  handleTaskCompletion: function(current) {
    const decision = current.getValue('decision')
    const approvalState = current.getValue('approval_state')
    
    // Set completion date
    current.setValue('actual_completion_date', new GlideDateTime().getDisplayValue())
    current.setValue('state', '3') // Closed Complete from Task table
    
    // Map decision to approval state if not already set
    if (decision && approvalState !== 'approved' && approvalState !== 'rejected') {
      if (decision === 'approved' || decision === 'conditionally_approved') {
        current.setValue('approval_state', 'approved')
      } else if (decision === 'rejected') {
        current.setValue('approval_state', 'rejected')
      }
    }
    
    // Update parent request workflow
    this.updateParentRequestWorkflow(current)
    
    // Send completion notifications
    this.sendCompletionNotifications(current)
    
    gs.addInfoMessage(`Approval task completed with decision: ${decision}`)
  },

  /**
   * Handle committee workflow specifics
   */
  handleCommitteeWorkflow: function(current) {
    const meetingDate = current.getValue('committee_meeting_date')
    const approvalType = current.getValue('approval_type')
    
    if (approvalType === 'ethics_committee' && meetingDate) {
      // Create calendar entry for committee meeting
      gs.eventQueue('x_1437368_gc_prtl.committee_meeting_scheduled', current, '', '')
      
      // Set vote required for complex cases
      const parentRequest = this.getParentRequest(current)
      if (parentRequest && parentRequest.getValue('reidentification_risk_assessment') === 'high') {
        current.setValue('vote_required', true)
      }
      
      const logEntry = `Committee meeting scheduled for ${meetingDate}. `
      logEntry += current.getValue('vote_required') ? 'Formal vote required.' : 'Chair approval sufficient.'
      this.addToNotificationLog(current, logEntry)
    }
  },

  /**
   * Handle task delegation
   */
  handleDelegation: function(current) {
    const originalApprover = current.getValue('assigned_approver')
    const newApprover = current.getValue('assigned_to')
    
    if (originalApprover && newApprover && originalApprover !== newApprover) {
      const delegationEntry = `Task delegated from ${gs.getUserDisplayName(originalApprover)} to ${gs.getUserDisplayName(newApprover)} on ${new GlideDateTime().getDisplayValue()}`
      
      const currentHistory = current.getValue('delegation_history') || ''
      current.setValue('delegation_history', currentHistory + '\\n' + delegationEntry)
      
      // Reset escalation if delegated
      current.setValue('escalation_sent', false)
      
      // Send delegation notification
      gs.eventQueue('x_1437368_gc_prtl.task_delegated', current, newApprover, '')
      
      this.addToNotificationLog(current, delegationEntry)
    }
  },

  /**
   * Handle all notification logic
   */
  handleNotifications: function(current, previous) {
    const approvalState = current.getValue('approval_state')
    const previousState = previous ? previous.getValue('approval_state') : ''
    
    // New task notification
    if (!previous) {
      this.sendTaskAssignmentNotification(current)
    }
    
    // State change notifications
    if (approvalState !== previousState) {
      switch (approvalState) {
        case 'in_progress':
          this.sendTaskStartedNotification(current)
          break
        case 'approved':
        case 'rejected':
          this.sendTaskCompletedNotification(current)
          break
        case 'delegated':
          this.sendTaskDelegatedNotification(current)
          break
        case 'expired':
          this.sendTaskExpiredNotification(current)
          break
      }
    }
  },

  /**
   * Update parent request status based on approval task outcomes
   */
  updateParentRequestStatus: function(current) {
    const parentRequestId = current.getValue('parent_request')
    const decision = current.getValue('decision')
    const approvalType = current.getValue('approval_type')
    
    if (!parentRequestId) return
    
    const requestGr = new GlideRecord('x_1437368_gc_prtl_data_request')
    if (requestGr.get(parentRequestId)) {
      const currentState = requestGr.getValue('request_state')
      
      // Handle approvals based on type and current request state
      if (decision === 'approved' || decision === 'conditionally_approved') {
        this.advanceRequestWorkflow(requestGr, approvalType, current)
      } else if (decision === 'rejected') {
        requestGr.setValue('request_state', 'rejected')
        const rationale = current.getValue('decision_rationale')
        requestGr.setValue('rejection_reason', `${approvalType.replace('_', ' ')} rejection: ${rationale}`)
        requestGr.update()
        gs.addInfoMessage(`Request rejected by ${approvalType.replace('_', ' ')}`)
      } else if (decision === 'more_info_required') {
        // Send back to researcher for more information
        requestGr.setValue('request_state', 'draft')
        requestGr.update()
        gs.addInfoMessage('Request returned to researcher for additional information')
      }
    }
  },

  /**
   * Advance request workflow to next stage
   */
  advanceRequestWorkflow: function(requestGr, approvalType, approvalTask) {
    const currentState = requestGr.getValue('request_state')
    const conditions = approvalTask.getValue('conditions_attached')
    
    switch (approvalType) {
      case 'ethics_committee':
        if (currentState === 'ethics_review') {
          requestGr.setValue('request_state', 'privacy_review')
          requestGr.setValue('ethics_committee_approval_date', new GlideDateTime().getDisplayValue())
          // Create next approval task for privacy officer
          this.createNextApprovalTask(requestGr.getUniqueValue(), 'privacy_officer')
        }
        break
        
      case 'privacy_officer':
        if (currentState === 'privacy_review') {
          requestGr.setValue('request_state', 'data_custodian_review')
          requestGr.setValue('privacy_officer_approval_date', new GlideDateTime().getDisplayValue())
          // Create next approval task for data custodian
          this.createNextApprovalTask(requestGr.getUniqueValue(), 'data_custodian')
        }
        break
        
      case 'data_custodian':
        if (currentState === 'data_custodian_review') {
          requestGr.setValue('request_state', 'approved')
          requestGr.setValue('data_custodian_approval_date', new GlideDateTime().getDisplayValue())
          requestGr.setValue('final_approval_date', new GlideDateTime().getDisplayValue())
          
          // Set approval expiry date (typically 1 year)
          const expiryDate = new GlideDateTime()
          expiryDate.addYears(1)
          requestGr.setValue('approval_expiry_date', expiryDate.getDisplayValue())
        }
        break
        
      case 'technical_review':
      case 'legal_review':
        // These are supplementary reviews that don't change main workflow
        gs.addInfoMessage(`${approvalType.replace('_', ' ')} completed successfully`)
        break
    }
    
    // Add conditions to request if any
    if (conditions) {
      const currentConditions = requestGr.getValue('security_measures_description') || ''
      requestGr.setValue('security_measures_description', 
        currentConditions + '\\n\\nAPPROVAL CONDITIONS (' + approvalType.toUpperCase() + '):\\n' + conditions)
    }
    
    requestGr.update()
  },

  /**
   * Create next approval task in workflow sequence
   */
  createNextApprovalTask: function(parentRequestId, approvalType) {
    const taskGr = new GlideRecord('x_1437368_gc_prtl_approval_task')
    taskGr.initialize()
    taskGr.setValue('parent_request', parentRequestId)
    taskGr.setValue('approval_type', approvalType)
    
    // Set due date based on approval type
    const dueDate = new GlideDateTime()
    const dueDays = {
      'ethics_committee': 14,
      'privacy_officer': 7,
      'data_custodian': 5,
      'technical_review': 3,
      'legal_review': 10
    }
    dueDate.addDays(dueDays[approvalType] || 7)
    taskGr.setValue('required_due_date', dueDate.getDisplayValue())
    
    taskGr.insert()
    gs.addInfoMessage(`Created ${approvalType.replace('_', ' ')} approval task`)
  },

  /**
   * Utility functions for notifications
   */
  sendTaskAssignmentNotification: function(current) {
    gs.eventQueue('x_1437368_gc_prtl.approval_task_assigned', current, 
                  current.getValue('assigned_to'), current.getValue('approver_role'))
    this.addToNotificationLog(current, `Task assigned notification sent`)
  },

  sendEscalationNotification: function(current) {
    gs.eventQueue('x_1437368_gc_prtl.approval_task_escalation', current, 
                  current.getValue('assigned_to'), current.getValue('approver_role'))
    this.addToNotificationLog(current, `Escalation notification sent`)
  },

  sendCompletionNotifications: function(current) {
    const parentRequestId = current.getValue('parent_request')
    gs.eventQueue('x_1437368_gc_prtl.approval_task_completed', current, '', parentRequestId)
    this.addToNotificationLog(current, `Completion notification sent`)
  },

  addToNotificationLog: function(current, message) {
    const timestamp = new GlideDateTime().getDisplayValue()
    const currentLog = current.getValue('notification_log') || ''
    current.setValue('notification_log', 
      currentLog + `\\n[${timestamp}] ${message}`)
  },

  getParentRequest: function(current) {
    const parentRequestId = current.getValue('parent_request')
    if (parentRequestId) {
      const requestGr = new GlideRecord('x_1437368_gc_prtl_data_request')
      if (requestGr.get(parentRequestId)) {
        return requestGr
      }
    }
    return null
  },

  handleOverdueTask: function(current) {
    gs.addErrorMessage(`Approval task overdue: ${current.getValue('short_description')}`)
    gs.eventQueue('x_1437368_gc_prtl.approval_task_overdue', current, 
                  current.getValue('assigned_to'), current.getValue('approver_role'))
    this.addToNotificationLog(current, 'Task marked as overdue')
  }
}