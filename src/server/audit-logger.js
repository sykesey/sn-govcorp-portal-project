import { gs, GlideRecord, GlideDateTime, GlideSession, GlideEncrypter } from '@servicenow/glide'

export const auditLogger = {

  /**
   * Log an audit event (main entry point)
   */
  logEvent: function(parentRequestId, eventType, options = {}) {
    try {
      const auditGr = new GlideRecord('x_1437368_gc_prtl_request_audit_log')
      auditGr.initialize()

      // Generate log entry number
      const entryNumber = this.generateLogEntryNumber()
      auditGr.setValue('log_entry_number', entryNumber)

      // Core fields
      auditGr.setValue('parent_request', parentRequestId)
      auditGr.setValue('timestamp', new GlideDateTime())
      auditGr.setValue('user', gs.getUserID())
      auditGr.setValue('event_type', eventType)

      // Session and network information
      this.setSessionInformation(auditGr)

      // Event-specific fields
      if (options.fieldChanged) auditGr.setValue('field_changed', options.fieldChanged)
      if (options.oldValue) auditGr.setValue('old_value', this.encryptSensitiveData(options.oldValue))
      if (options.newValue) auditGr.setValue('new_value', this.encryptSensitiveData(options.newValue))
      if (options.changeDescription) auditGr.setValue('change_description', options.changeDescription)
      if (options.businessJustification) auditGr.setValue('business_justification', options.businessJustification)
      if (options.relatedRecord) auditGr.setValue('related_record', options.relatedRecord)
      if (options.relatedRecordType) auditGr.setValue('related_record_type', options.relatedRecordType)
      if (options.workflowStage) auditGr.setValue('workflow_stage', options.workflowStage)

      // Compliance information
      this.setComplianceInformation(auditGr, eventType, options)

      // Additional context
      if (options.actionSource) auditGr.setValue('action_source', options.actionSource)
      if (options.riskLevel) auditGr.setValue('risk_level', options.riskLevel)

      // Browser information
      this.setBrowserInformation(auditGr)

      const auditId = auditGr.insert()

      gs.info(`AUDIT LOG: ${entryNumber} - ${eventType} by ${gs.getUserDisplayName()} for request ${parentRequestId}`)

      return auditId

    } catch (error) {
      gs.error('Failed to create audit log entry: ' + error.message)
      return null
    }
  },

  /**
   * Log field modification events
   */
  logFieldChange: function(parentRequestId, fieldName, oldValue, newValue, description) {
    return this.logEvent(parentRequestId, 'modified', {
      fieldChanged: fieldName,
      oldValue: oldValue,
      newValue: newValue,
      changeDescription: description,
      complianceEventFlag: this.isComplianceSignificantField(fieldName),
      riskLevel: this.assessChangeRiskLevel(fieldName, oldValue, newValue)
    })
  },

  /**
   * Log state change events
   */
  logStateChange: function(parentRequestId, fromState, toState, justification) {
    return this.logEvent(parentRequestId, 'state_changed', {
      fieldChanged: 'request_state',
      oldValue: fromState,
      newValue: toState,
      changeDescription: `Request state changed from ${fromState} to ${toState}`,
      businessJustification: justification,
      complianceEventFlag: true,
      riskLevel: this.assessStateChangeRisk(fromState, toState),
      workflowStage: toState
    })
  },

  /**
   * Log approval/rejection events
   */
  logApprovalEvent: function(parentRequestId, decision, approverRole, comments, conditions = null) {
    const eventType = decision === 'approved' ? 'approved' : 'rejected'
    
    return this.logEvent(parentRequestId, eventType, {
      changeDescription: `${decision} by ${approverRole}`,
      businessJustification: comments,
      complianceEventFlag: true,
      riskLevel: decision === 'rejected' ? 'high' : 'medium',
      workflowStage: approverRole + '_decision'
    })
  },

  /**
   * Log document events
   */
  logDocumentEvent: function(parentRequestId, documentName, eventType, documentId) {
    return this.logEvent(parentRequestId, eventType, {
      changeDescription: `Document: ${documentName}`,
      relatedRecord: documentId,
      relatedRecordType: 'sys_attachment',
      complianceEventFlag: true,
      riskLevel: 'medium'
    })
  },

  /**
   * Log integration events
   */
  logIntegrationEvent: function(parentRequestId, integrationType, status, details) {
    return this.logEvent(parentRequestId, 'integration_event', {
      changeDescription: `${integrationType} integration: ${status}`,
      businessJustification: details,
      complianceEventFlag: true,
      riskLevel: status === 'failed' ? 'high' : 'low',
      actionSource: 'integration'
    })
  },

  /**
   * Log data export events (high compliance significance)
   */
  logDataExport: function(parentRequestId, exportType, recipient, purpose) {
    return this.logEvent(parentRequestId, 'exported', {
      changeDescription: `Data exported via ${exportType} to ${recipient}`,
      businessJustification: purpose,
      complianceEventFlag: true,
      riskLevel: 'critical',
      regulatoryBasis: 'AIHW Act, Privacy Act, APP 6, APP 8, APP 11'
    })
  },

  /**
   * Generate unique log entry number
   */
  generateLogEntryNumber: function() {
    const currentYear = new GlideDateTime().getNumericValue().toString().substring(0, 4)
    const currentMonth = new GlideDateTime().getMonth().toString().padStart(2, '0')
    
    const gr = new GlideRecord('x_1437368_gc_prtl_request_audit_log')
    gr.addQuery('log_entry_number', 'STARTSWITH', `AUDIT-${currentYear}${currentMonth}-`)
    gr.orderByDesc('log_entry_number')
    gr.setLimit(1)
    gr.query()
    
    let nextNumber = 1
    if (gr.next()) {
      const lastNumber = gr.log_entry_number.toString().split('-')[1].substring(6) // Remove YYYYMM
      nextNumber = parseInt(lastNumber) + 1
    }
    
    const paddedNumber = nextNumber.toString().padStart(6, '0')
    return `AUDIT-${currentYear}${currentMonth}-${paddedNumber}`
  },

  /**
   * Set session and network information
   */
  setSessionInformation: function(auditRecord) {
    try {
      const session = gs.getSession()
      auditRecord.setValue('session_id', session.getSessionToken())
      auditRecord.setValue('user_ip_address', session.getClientIP())
    } catch (error) {
      gs.warn('Could not capture session information: ' + error.message)
    }
  },

  /**
   * Set browser and user agent information
   */
  setBrowserInformation: function(auditRecord) {
    try {
      const userAgent = gs.getSession().getClientUA()
      if (userAgent) {
        auditRecord.setValue('browser_info', userAgent.substring(0, 200)) // Truncate to fit field
      }
    } catch (error) {
      gs.warn('Could not capture browser information: ' + error.message)
    }
  },

  /**
   * Set compliance information based on event type
   */
  setComplianceInformation: function(auditRecord, eventType, options) {
    let complianceFlag = false
    let regulatoryBasis = []
    let retentionYears = 7 // Default retention period

    // Determine compliance significance
    const highComplianceEvents = [
      'approved', 'rejected', 'state_changed', 'exported', 
      'document_attached', 'integration_event'
    ]
    
    if (highComplianceEvents.includes(eventType)) {
      complianceFlag = true
    }

    // Set regulatory basis
    switch (eventType) {
      case 'created':
      case 'submitted':
        regulatoryBasis = ['AIHW Act', 'APP 1', 'APP 3']
        break
      case 'approved':
      case 'rejected':
        regulatoryBasis = ['AIHW Act', 'Privacy Act', 'APP 6']
        retentionYears = 10 // Extended retention for decisions
        break
      case 'exported':
        regulatoryBasis = ['AIHW Act', 'Privacy Act', 'APP 6', 'APP 8', 'APP 11']
        retentionYears = 15 // Maximum retention for data exports
        break
      case 'state_changed':
        regulatoryBasis = ['AIHW Act', 'Privacy Act']
        break
      case 'document_attached':
      case 'document_viewed':
        regulatoryBasis = ['Privacy Act', 'APP 11']
        break
    }

    // Override with provided compliance information
    if (options.complianceEventFlag !== undefined) {
      complianceFlag = options.complianceEventFlag
    }
    if (options.regulatoryBasis) {
      regulatoryBasis = options.regulatoryBasis.split(',').map(s => s.trim())
    }

    auditRecord.setValue('compliance_event_flag', complianceFlag)
    auditRecord.setValue('regulatory_basis', regulatoryBasis.join(', '))

    // Set retention date
    const retentionDate = new GlideDateTime()
    retentionDate.addYears(retentionYears)
    auditRecord.setValue('retention_required_until', retentionDate.getDate())
  },

  /**
   * Encrypt sensitive data values
   */
  encryptSensitiveData: function(value) {
    if (!value) return value
    
    try {
      // Check if value contains sensitive patterns
      const sensitivePatterns = [
        /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/, // Credit card
        /\b\d{3}[-\s]?\d{2}[-\s]?\d{4}\b/, // SSN pattern
        /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/, // Email
        /\b\d{10,}\b/ // Long numbers (potential IDs)
      ]

      const containsSensitiveData = sensitivePatterns.some(pattern => pattern.test(value))
      
      if (containsSensitiveData) {
        const encrypter = new GlideEncrypter()
        return encrypter.encrypt(value.toString())
      }
      
      return value
    } catch (error) {
      gs.warn('Failed to encrypt sensitive data: ' + error.message)
      return value // Return unencrypted if encryption fails
    }
  },

  /**
   * Assess if a field change is compliance-significant
   */
  isComplianceSignificantField: function(fieldName) {
    const complianceFields = [
      'request_state', 'primary_researcher', 'research_purpose', 
      'data_types_requested', 'patient_population_description',
      'reidentification_risk_assessment', 'data_linkage_required',
      'ethics_approval_number', 'purview_request_id', 'rejection_reason'
    ]
    
    return complianceFields.includes(fieldName)
  },

  /**
   * Assess risk level of a field change
   */
  assessChangeRiskLevel: function(fieldName, oldValue, newValue) {
    // Critical risk fields
    const criticalFields = ['request_state', 'primary_researcher', 'data_types_requested']
    if (criticalFields.includes(fieldName)) return 'critical'

    // High risk fields
    const highRiskFields = ['research_purpose', 'patient_population_description', 'reidentification_risk_assessment']
    if (highRiskFields.includes(fieldName)) return 'high'

    // Medium risk for other compliance fields
    if (this.isComplianceSignificantField(fieldName)) return 'medium'

    return 'low'
  },

  /**
   * Assess risk level of state changes
   */
  assessStateChangeRisk: function(fromState, toState) {
    // High risk state transitions
    const highRiskTransitions = [
      { from: 'submitted', to: 'rejected' },
      { from: 'ethics_review', to: 'rejected' },
      { from: 'privacy_review', to: 'rejected' },
      { from: 'approved', to: 'withdrawn' }
    ]

    const isHighRisk = highRiskTransitions.some(transition => 
      transition.from === fromState && transition.to === toState
    )

    if (isHighRisk) return 'critical'
    
    // Approval is medium risk
    if (toState === 'approved') return 'medium'
    
    return 'low'
  },

  /**
   * Prevent updates to audit records (immutable enforcement)
   */
  preventUpdates: function(current) {
    gs.addErrorMessage('Audit log records are immutable and cannot be updated')
    current.setAbortAction(true)
  },

  /**
   * Prevent deletion of audit records (immutable enforcement)
   */
  preventDeletes: function(current) {
    gs.addErrorMessage('Audit log records are immutable and cannot be deleted')
    current.setAbortAction(true)
  },

  /**
   * Get audit trail for a specific request
   */
  getAuditTrail: function(parentRequestId, options = {}) {
    const auditGr = new GlideRecord('x_1437368_gc_prtl_request_audit_log')
    auditGr.addQuery('parent_request', parentRequestId)
    
    if (options.eventType) {
      auditGr.addQuery('event_type', options.eventType)
    }
    
    if (options.complianceOnly) {
      auditGr.addQuery('compliance_event_flag', true)
    }
    
    auditGr.orderByDesc('timestamp')
    auditGr.query()

    const trail = []
    while (auditGr.next()) {
      trail.push({
        logEntryNumber: auditGr.getValue('log_entry_number'),
        timestamp: auditGr.getValue('timestamp'),
        user: auditGr.getDisplayValue('user'),
        eventType: auditGr.getValue('event_type'),
        changeDescription: auditGr.getValue('change_description'),
        fieldChanged: auditGr.getValue('field_changed'),
        workflowStage: auditGr.getValue('workflow_stage'),
        complianceFlag: auditGr.getValue('compliance_event_flag'),
        riskLevel: auditGr.getValue('risk_level')
      })
    }

    return trail
  },

  /**
   * Generate compliance report for a request
   */
  generateComplianceReport: function(parentRequestId) {
    const trail = this.getAuditTrail(parentRequestId, { complianceOnly: true })
    
    const report = {
      requestId: parentRequestId,
      generatedAt: new GlideDateTime().getDisplayValue(),
      totalComplianceEvents: trail.length,
      eventSummary: {},
      riskSummary: {},
      regulatoryCompliance: {
        aihwAct: false,
        privacyAct: false,
        appCompliance: []
      }
    }

    // Analyze events
    trail.forEach(event => {
      // Count event types
      report.eventSummary[event.eventType] = (report.eventSummary[event.eventType] || 0) + 1
      
      // Count risk levels
      report.riskSummary[event.riskLevel] = (report.riskSummary[event.riskLevel] || 0) + 1
    })

    return report
  }
}