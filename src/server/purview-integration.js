import { gs, GlideRecord, GlideDateTime, GlideEncrypter } from '@servicenow/glide'

export const purviewIntegrationManager = {

  /**
   * Create a new Purview Integration Record
   */
  createIntegrationRecord: function(parentRequestId, integrationType, apiEndpoint, payload) {
    try {
      const integrationGr = new GlideRecord('x_1437368_gc_prtl_purview_integration_record')
      integrationGr.initialize()
      
      // Generate integration record number
      const recordNumber = this.generateIntegrationNumber()
      integrationGr.setValue('integration_record_number', recordNumber)
      
      integrationGr.setValue('parent_request', parentRequestId)
      integrationGr.setValue('integration_type', integrationType)
      integrationGr.setValue('integration_state', 'queued')
      integrationGr.setValue('purview_api_endpoint', apiEndpoint)
      
      // Encrypt and store payload
      const encryptedPayload = this.encryptPayload(JSON.stringify(payload))
      integrationGr.setValue('request_payload', encryptedPayload)
      
      integrationGr.setValue('queued_time', new GlideDateTime())
      integrationGr.setValue('retry_count', 0)
      
      const integrationId = integrationGr.insert()
      
      this.logIntegrationEvent(integrationId, 'Integration record created and queued')
      
      return integrationId
    } catch (error) {
      gs.error('Failed to create Purview integration record: ' + error.message)
      return null
    }
  },

  /**
   * Process Purview integration with retry logic
   */
  processIntegration: function(integrationId) {
    const integrationGr = new GlideRecord('x_1437368_gc_prtl_purview_integration_record')
    if (!integrationGr.get(integrationId)) {
      gs.error('Integration record not found: ' + integrationId)
      return false
    }

    try {
      // Update state to processing
      integrationGr.setValue('integration_state', 'processing')
      integrationGr.setValue('sent_time', new GlideDateTime())
      integrationGr.update()

      this.logIntegrationEvent(integrationId, 'Starting integration processing')

      // Decrypt payload
      const encryptedPayload = integrationGr.getValue('request_payload')
      const payload = this.decryptPayload(encryptedPayload)
      const payloadObj = JSON.parse(payload)

      // Mock API call to Purview
      const apiResult = this.mockPurviewAPICall(
        integrationGr.getValue('purview_api_endpoint'),
        integrationGr.getValue('integration_type'),
        payloadObj
      )

      // Process result
      if (apiResult.success) {
        this.handleSuccessfulIntegration(integrationId, apiResult)
      } else {
        this.handleFailedIntegration(integrationId, apiResult)
      }

      return apiResult.success

    } catch (error) {
      this.handleIntegrationError(integrationId, error)
      return false
    }
  },

  /**
   * Mock Purview API call with realistic responses
   */
  mockPurviewAPICall: function(endpoint, integrationType, payload) {
    // Simulate processing delay
    gs.sleep(1000 + Math.random() * 2000) // 1-3 seconds

    // Simulate success rate (85% success, 15% failure)
    const success = Math.random() > 0.15

    if (success) {
      const purviewRequestId = `PURVIEW-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      
      return {
        success: true,
        httpStatusCode: 200,
        purviewRequestId: purviewRequestId,
        response: {
          requestId: purviewRequestId,
          status: 'created',
          createdAt: new GlideDateTime().getDisplayValue(),
          message: 'Data access request created successfully in Purview',
          tracking: {
            stage: 'initial_validation',
            estimatedProcessingTime: '2-5 business days'
          }
        }
      }
    } else {
      // Simulate various failure scenarios
      const errorScenarios = [
        {
          httpStatusCode: 400,
          errorCode: 'INVALID_PAYLOAD',
          errorMessage: 'Request payload validation failed'
        },
        {
          httpStatusCode: 401,
          errorCode: 'AUTHENTICATION_FAILED',
          errorMessage: 'API authentication credentials invalid'
        },
        {
          httpStatusCode: 429,
          errorCode: 'RATE_LIMIT_EXCEEDED',
          errorMessage: 'API rate limit exceeded, retry after 60 seconds'
        },
        {
          httpStatusCode: 500,
          errorCode: 'INTERNAL_SERVER_ERROR',
          errorMessage: 'Purview service temporary unavailable'
        },
        {
          httpStatusCode: 503,
          errorCode: 'SERVICE_UNAVAILABLE',
          errorMessage: 'Purview maintenance in progress'
        }
      ]

      const errorScenario = errorScenarios[Math.floor(Math.random() * errorScenarios.length)]

      return {
        success: false,
        ...errorScenario,
        response: {
          error: errorScenario.errorCode,
          message: errorScenario.errorMessage,
          timestamp: new GlideDateTime().getDisplayValue()
        }
      }
    }
  },

  /**
   * Handle successful integration
   */
  handleSuccessfulIntegration: function(integrationId, apiResult) {
    const integrationGr = new GlideRecord('x_1437368_gc_prtl_purview_integration_record')
    if (!integrationGr.get(integrationId)) return

    integrationGr.setValue('integration_state', 'success')
    integrationGr.setValue('response_time', new GlideDateTime())
    integrationGr.setValue('http_status_code', apiResult.httpStatusCode)
    integrationGr.setValue('success_flag', true)
    integrationGr.setValue('purview_request_id', apiResult.purviewRequestId)

    // Encrypt and store response
    const encryptedResponse = this.encryptPayload(JSON.stringify(apiResult.response))
    integrationGr.setValue('response_payload', encryptedResponse)

    integrationGr.update()

    this.logIntegrationEvent(integrationId, 
      `Integration successful. Purview Request ID: ${apiResult.purviewRequestId}`)

    // Update parent request with Purview details
    this.updateParentRequestWithPurviewInfo(
      integrationGr.getValue('parent_request'),
      apiResult.purviewRequestId,
      'approved'
    )
  },

  /**
   * Handle failed integration with retry logic
   */
  handleFailedIntegration: function(integrationId, apiResult) {
    const integrationGr = new GlideRecord('x_1437368_gc_prtl_purview_integration_record')
    if (!integrationGr.get(integrationId)) return

    const currentRetryCount = parseInt(integrationGr.getValue('retry_count') || '0')
    const maxRetries = 3

    integrationGr.setValue('response_time', new GlideDateTime())
    integrationGr.setValue('http_status_code', apiResult.httpStatusCode)
    integrationGr.setValue('success_flag', false)
    integrationGr.setValue('error_code', apiResult.errorCode)
    integrationGr.setValue('error_message', apiResult.errorMessage)

    // Encrypt and store error response
    const encryptedResponse = this.encryptPayload(JSON.stringify(apiResult.response))
    integrationGr.setValue('response_payload', encryptedResponse)

    if (currentRetryCount < maxRetries && this.shouldRetry(apiResult.httpStatusCode)) {
      // Calculate exponential backoff retry time
      const retryDelay = Math.pow(2, currentRetryCount) * 60 * 1000 // Minutes in milliseconds
      const nextRetryTime = new GlideDateTime()
      nextRetryTime.add(retryDelay)

      integrationGr.setValue('integration_state', 'retry')
      integrationGr.setValue('retry_count', currentRetryCount + 1)
      integrationGr.setValue('next_retry_time', nextRetryTime)

      this.logIntegrationEvent(integrationId, 
        `Integration failed (${apiResult.errorCode}). Retry ${currentRetryCount + 1}/${maxRetries} scheduled for ${nextRetryTime.getDisplayValue()}`)

      // Schedule retry
      this.scheduleRetry(integrationId, nextRetryTime)
    } else {
      integrationGr.setValue('integration_state', 'failed')
      
      this.logIntegrationEvent(integrationId, 
        `Integration permanently failed after ${currentRetryCount + 1} attempts. Error: ${apiResult.errorMessage}`)

      // Create technical support task
      this.createTechnicalSupportTask(integrationGr.getValue('parent_request'), 
        'Purview Integration Failed', apiResult.errorMessage)

      // Update parent request
      this.updateParentRequestWithPurviewInfo(
        integrationGr.getValue('parent_request'),
        null,
        'failed'
      )
    }

    integrationGr.update()
  },

  /**
   * Handle integration processing errors
   */
  handleIntegrationError: function(integrationId, error) {
    const integrationGr = new GlideRecord('x_1437368_gc_prtl_purview_integration_record')
    if (!integrationGr.get(integrationId)) return

    integrationGr.setValue('integration_state', 'failed')
    integrationGr.setValue('response_time', new GlideDateTime())
    integrationGr.setValue('success_flag', false)
    integrationGr.setValue('error_message', error.message)
    integrationGr.setValue('error_code', 'PROCESSING_ERROR')
    integrationGr.update()

    this.logIntegrationEvent(integrationId, `Integration processing error: ${error.message}`)

    gs.error(`Purview integration processing error for ${integrationId}: ${error.message}`)
  },

  /**
   * Determine if integration should be retried based on HTTP status
   */
  shouldRetry: function(httpStatusCode) {
    // Retry on server errors and rate limiting, not on client errors
    const retryableStatuses = [429, 500, 502, 503, 504]
    return retryableStatuses.includes(httpStatusCode)
  },

  /**
   * Schedule integration retry
   */
  scheduleRetry: function(integrationId, retryTime) {
    // Create scheduled script job for retry
    const scheduleGr = new GlideRecord('sysauto_script')
    scheduleGr.initialize()
    scheduleGr.setValue('name', `Purview Integration Retry - ${integrationId}`)
    scheduleGr.setValue('script', `
      var purviewIntegrationManager = new x_1437368_gc_prtl.PurviewIntegrationManager();
      purviewIntegrationManager.processIntegration('${integrationId}');
    `)
    scheduleGr.setValue('run_start', retryTime)
    scheduleGr.setValue('active', true)
    scheduleGr.insert()
  },

  /**
   * Update parent request with Purview information
   */
  updateParentRequestWithPurviewInfo: function(requestId, purviewRequestId, status) {
    const requestGr = new GlideRecord('x_1437368_gc_prtl_data_request')
    if (!requestGr.get(requestId)) return

    if (purviewRequestId) {
      requestGr.setValue('purview_request_id', purviewRequestId)
    }
    requestGr.setValue('purview_status', status)
    requestGr.update()
  },

  /**
   * Create technical support task for failed integrations
   */
  createTechnicalSupportTask: function(requestId, issue, details) {
    const taskGr = new GlideRecord('task')
    taskGr.initialize()
    taskGr.setValue('short_description', `Purview Integration: ${issue}`)
    taskGr.setValue('description', `Request: ${requestId}\\nIssue: ${issue}\\nDetails: ${details}`)
    taskGr.setValue('priority', '2')
    taskGr.setValue('urgency', '2')
    taskGr.setValue('assignment_group', 'Integration Support')
    taskGr.setValue('category', 'Data Integration')
    return taskGr.insert()
  },

  /**
   * Generate unique integration record number
   */
  generateIntegrationNumber: function() {
    const currentYear = new GlideDateTime().getNumericValue().toString().substring(0, 4)
    const gr = new GlideRecord('x_1437368_gc_prtl_purview_integration_record')
    gr.addQuery('integration_record_number', 'STARTSWITH', `PIR-${currentYear}-`)
    gr.orderByDesc('integration_record_number')
    gr.setLimit(1)
    gr.query()
    
    let nextNumber = 1
    if (gr.next()) {
      const lastNumber = gr.integration_record_number.toString().split('-')[2]
      nextNumber = parseInt(lastNumber) + 1
    }
    
    const paddedNumber = nextNumber.toString().padStart(4, '0')
    return `PIR-${currentYear}-${paddedNumber}`
  },

  /**
   * Log integration events
   */
  logIntegrationEvent: function(integrationId, message) {
    const integrationGr = new GlideRecord('x_1437368_gc_prtl_purview_integration_record')
    if (!integrationGr.get(integrationId)) return

    const currentLog = integrationGr.getValue('integration_log') || ''
    const timestamp = new GlideDateTime().getDisplayValue()
    const newLogEntry = `[${timestamp}] ${message}`
    
    integrationGr.setValue('integration_log', currentLog + '\\n' + newLogEntry)
    integrationGr.update()

    gs.info(`PURVIEW INTEGRATION [${integrationId}]: ${message}`)
  },

  /**
   * Encrypt sensitive payload data
   */
  encryptPayload: function(payload) {
    try {
      const encrypter = new GlideEncrypter()
      return encrypter.encrypt(payload)
    } catch (error) {
      gs.warn('Failed to encrypt payload, storing as-is: ' + error.message)
      return payload
    }
  },

  /**
   * Decrypt sensitive payload data
   */
  decryptPayload: function(encryptedPayload) {
    try {
      const encrypter = new GlideEncrypter()
      return encrypter.decrypt(encryptedPayload)
    } catch (error) {
      gs.warn('Failed to decrypt payload, returning as-is: ' + error.message)
      return encryptedPayload
    }
  },

  /**
   * Get integration statistics for monitoring
   */
  getIntegrationStatistics: function(requestId) {
    const stats = {
      total: 0,
      queued: 0,
      processing: 0,
      success: 0,
      failed: 0,
      retry: 0
    }

    const gr = new GlideRecord('x_1437368_gc_prtl_purview_integration_record')
    if (requestId) {
      gr.addQuery('parent_request', requestId)
    }
    gr.query()

    while (gr.next()) {
      stats.total++
      const state = gr.getValue('integration_state')
      stats[state] = (stats[state] || 0) + 1
    }

    return stats
  }
}