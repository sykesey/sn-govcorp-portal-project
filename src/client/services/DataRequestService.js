export class DataRequestService {
  constructor() {
    this.tableName = 'x_1437368_gc_prtl_data_request';
    this.baseUrl = '/api/now/table/';
  }

  // Get current user profile and roles (mock for demo)
  async getUserProfile() {
    try {
      // Check for stored user profile first
      const savedProfile = localStorage.getItem('govcorp_user_profile');
      if (savedProfile) {
        return JSON.parse(savedProfile);
      }

      // Default fallback profile
      return {
        sys_id: 'demo_user_' + Date.now(),
        name: 'Demo User',
        email: 'demo@example.com',
        roles: ['x_1437368_gc_prtl.researcher'],
        primaryRole: 'Researcher',
        isAuthenticated: false
      };
    } catch (error) {
      console.error('Failed to get user profile:', error);
      throw error;
    }
  }

  determinePrimaryRole(roles) {
    if (roles.includes('x_1437368_gc_prtl.admin')) return 'Administrator';
    if (roles.includes('x_1437368_gc_prtl.data_custodian')) return 'Data Custodian';
    if (roles.includes('x_1437368_gc_prtl.ethics_committee')) return 'Ethics Committee';
    if (roles.includes('x_1437368_gc_prtl.privacy_officer')) return 'Privacy Officer';
    if (roles.includes('x_1437368_gc_prtl.researcher')) return 'Researcher';
    return 'User';
  }

  // Mock data for demo purposes
  getMockRequests() {
    return [
      {
        sys_id: { value: 'req001', display_value: 'req001' },
        request_number: { value: 'DAR-2024-0001', display_value: 'DAR-2024-0001' },
        short_description: { value: 'COVID-19 vaccination effectiveness study', display_value: 'COVID-19 vaccination effectiveness study' },
        project_title: { value: 'Analysis of COVID-19 vaccine effectiveness in elderly population', display_value: 'Analysis of COVID-19 vaccine effectiveness in elderly population' },
        request_state: { value: 'draft', display_value: 'Draft' },
        primary_researcher: { value: 'user_1234', display_value: 'Dr. Sarah Johnson' },
        research_organization: { value: 'University of Melbourne', display_value: 'University of Melbourne' },
        contact_email: { value: 'researcher@unimelb.edu.au', display_value: 'researcher@unimelb.edu.au' },
        requested_start_date: { value: '2024-01-15', display_value: '2024-01-15' },
        requested_end_date: { value: '2024-12-31', display_value: '2024-12-31' },
        sys_created_on: { value: '2024-01-01 10:00:00', display_value: '2024-01-01 10:00:00' },
        sys_updated_on: { value: '2024-01-05 14:30:00', display_value: '2024-01-05 14:30:00' }
      },
      {
        sys_id: { value: 'req002', display_value: 'req002' },
        request_number: { value: 'DAR-2024-0002', display_value: 'DAR-2024-0002' },
        short_description: { value: 'Mental health outcomes post-pandemic', display_value: 'Mental health outcomes post-pandemic' },
        project_title: { value: 'Long-term mental health impacts following COVID-19 pandemic', display_value: 'Long-term mental health impacts following COVID-19 pandemic' },
        request_state: { value: 'privacy_review', display_value: 'Privacy Review' },
        primary_researcher: { value: 'user_5678', display_value: 'Prof. Michael Chen' },
        research_organization: { value: 'Monash University', display_value: 'Monash University' },
        contact_email: { value: 'privacy.officer@health.gov.au', display_value: 'privacy.officer@health.gov.au' },
        requested_start_date: { value: '2024-02-01', display_value: '2024-02-01' },
        requested_end_date: { value: '2024-11-30', display_value: '2024-11-30' },
        sys_created_on: { value: '2024-01-10 09:15:00', display_value: '2024-01-10 09:15:00' },
        sys_updated_on: { value: '2024-01-12 16:45:00', display_value: '2024-01-12 16:45:00' }
      },
      {
        sys_id: { value: 'req003', display_value: 'req003' },
        request_number: { value: 'DAR-2024-0003', display_value: 'DAR-2024-0003' },
        short_description: { value: 'Diabetes management in rural communities', display_value: 'Diabetes management in rural communities' },
        project_title: { value: 'Effectiveness of telehealth diabetes management in rural Australian communities', display_value: 'Effectiveness of telehealth diabetes management in rural Australian communities' },
        request_state: { value: 'ethics_review', display_value: 'Ethics Review' },
        primary_researcher: { value: 'user_9101', display_value: 'Dr. Emma Wilson' },
        research_organization: { value: 'Australian National University', display_value: 'Australian National University' },
        contact_email: { value: 'ethics.chair@ethics.org.au', display_value: 'ethics.chair@ethics.org.au' },
        requested_start_date: { value: '2024-03-01', display_value: '2024-03-01' },
        requested_end_date: { value: '2025-02-28', display_value: '2025-02-28' },
        sys_created_on: { value: '2024-01-15 11:20:00', display_value: '2024-01-15 11:20:00' },
        sys_updated_on: { value: '2024-01-18 13:10:00', display_value: '2024-01-18 13:10:00' }
      },
      {
        sys_id: { value: 'req004', display_value: 'req004' },
        request_number: { value: 'DAR-2024-0004', display_value: 'DAR-2024-0004' },
        short_description: { value: 'Childhood obesity prevention interventions', display_value: 'Childhood obesity prevention interventions' },
        project_title: { value: 'Evaluating community-based childhood obesity prevention programs', display_value: 'Evaluating community-based childhood obesity prevention programs' },
        request_state: { value: 'approved', display_value: 'Approved' },
        primary_researcher: { value: 'user_1121', display_value: 'Dr. Robert Taylor' },
        research_organization: { value: 'Queensland University of Technology', display_value: 'Queensland University of Technology' },
        contact_email: { value: 'data.custodian@aihw.gov.au', display_value: 'data.custodian@aihw.gov.au' },
        requested_start_date: { value: '2024-01-01', display_value: '2024-01-01' },
        requested_end_date: { value: '2024-06-30', display_value: '2024-06-30' },
        sys_created_on: { value: '2023-12-01 08:45:00', display_value: '2023-12-01 08:45:00' },
        sys_updated_on: { value: '2024-01-20 10:00:00', display_value: '2024-01-20 10:00:00' }
      }
    ];
  }

  // Get all data access requests
  async getAllRequests(filters = {}) {
    try {
      // For demo, return mock data
      let mockRequests = this.getMockRequests();
      
      // Apply filters if any
      if (filters.sysparm_query) {
        const query = filters.sysparm_query;
        mockRequests = mockRequests.filter(request => {
          if (query.includes('request_state=')) {
            const stateMatch = query.match(/request_state=([^&]*)/);
            if (stateMatch) {
              const targetState = stateMatch[1];
              return request.request_state.value === targetState;
            }
          }
          if (query.includes('primary_researcher=')) {
            const userMatch = query.match(/primary_researcher=([^&]*)/);
            if (userMatch) {
              const targetUser = userMatch[1];
              return request.primary_researcher.value === targetUser;
            }
          }
          return true;
        });
      }

      return mockRequests;
    } catch (error) {
      console.error('Failed to get all requests:', error);
      throw error;
    }
  }

  // Get requests for current user (researcher's own requests)
  async getMyRequests() {
    try {
      const userProfile = await this.getUserProfile();
      
      // Map demo emails to user IDs for filtering
      const emailToUserId = {
        'researcher@unimelb.edu.au': 'user_1234',
        'privacy.officer@health.gov.au': 'user_5678',
        'ethics.chair@ethics.org.au': 'user_9101',
        'data.custodian@aihw.gov.au': 'user_1121'
      };
      
      const userId = emailToUserId[userProfile.email] || userProfile.sys_id;
      
      return await this.getAllRequests({
        sysparm_query: `primary_researcher=${userId}`
      });
    } catch (error) {
      console.error('Failed to get my requests:', error);
      throw error;
    }
  }

  // Get review queue based on user role
  async getReviewQueue(role) {
    try {
      let query = '';

      switch (role) {
        case 'x_1437368_gc_prtl.privacy_officer':
          query = 'request_state=privacy_review';
          break;
        case 'x_1437368_gc_prtl.ethics_committee':
          query = 'request_state=ethics_review';
          break;
        case 'x_1437368_gc_prtl.data_custodian':
          query = 'request_state=data_custodian_review';
          break;
        default:
          return await this.getAllRequests();
      }

      return await this.getAllRequests({ sysparm_query: query });
    } catch (error) {
      console.error('Failed to get review queue:', error);
      throw error;
    }
  }

  // Get single request by ID
  async getRequest(sysId) {
    try {
      const allRequests = this.getMockRequests();
      const request = allRequests.find(r => r.sys_id.value === sysId);
      
      if (!request) {
        throw new Error('Request not found');
      }
      
      return request;
    } catch (error) {
      console.error('Failed to get request:', error);
      throw error;
    }
  }

  // Create new request
  async createRequest(requestData) {
    try {
      // For demo, simulate creation
      const newRequest = {
        sys_id: { value: 'req_' + Date.now(), display_value: 'req_' + Date.now() },
        request_number: { value: `DAR-2024-${String(Date.now()).slice(-4)}`, display_value: `DAR-2024-${String(Date.now()).slice(-4)}` },
        request_state: { value: 'draft', display_value: 'Draft' },
        sys_created_on: { value: new Date().toISOString(), display_value: new Date().toLocaleString() },
        sys_updated_on: { value: new Date().toISOString(), display_value: new Date().toLocaleString() },
        ...requestData
      };
      
      return newRequest;
    } catch (error) {
      console.error('Failed to create request:', error);
      throw error;
    }
  }

  // Update existing request
  async updateRequest(sysId, requestData) {
    try {
      // For demo, simulate update
      const existing = await this.getRequest(sysId);
      const updated = {
        ...existing,
        ...requestData,
        sys_updated_on: { value: new Date().toISOString(), display_value: new Date().toLocaleString() }
      };
      
      return updated;
    } catch (error) {
      console.error('Failed to update request:', error);
      throw error;
    }
  }

  // Submit request for review (change state to submitted)
  async submitRequest(sysId) {
    return await this.updateRequest(sysId, { request_state: { value: 'submitted', display_value: 'Submitted' } });
  }

  // Approve request (for reviewers)
  async approveRequest(sysId, notes = '') {
    const request = await this.getRequest(sysId);
    const currentState = typeof request.request_state === 'object' ? request.request_state.value : request.request_state;
    
    let newState;
    switch (currentState) {
      case 'ethics_review':
        newState = { value: 'privacy_review', display_value: 'Privacy Review' };
        break;
      case 'privacy_review':
        newState = { value: 'data_custodian_review', display_value: 'Data Custodian Review' };
        break;
      case 'data_custodian_review':
        newState = { value: 'approved', display_value: 'Approved' };
        break;
      default:
        throw new Error('Request is not in a reviewable state');
    }
    
    return await this.updateRequest(sysId, { request_state: newState });
  }

  // Reject request
  async rejectRequest(sysId, reason) {
    return await this.updateRequest(sysId, { 
      request_state: { value: 'rejected', display_value: 'Rejected' },
      rejection_reason: reason
    });
  }

  // Get data types options
  getDataTypesOptions() {
    return [
      { value: 'Demographics', label: 'Demographics' },
      { value: 'Diagnoses', label: 'Diagnoses' },
      { value: 'Procedures', label: 'Procedures' },
      { value: 'Medications', label: 'Medications' },
      { value: 'Laboratory Results', label: 'Laboratory Results' },
      { value: 'Imaging', label: 'Imaging' },
      { value: 'Genomic Data', label: 'Genomic Data' }
    ];
  }

  // Get risk assessment options
  getRiskAssessmentOptions() {
    return [
      { value: 'low', label: 'Low' },
      { value: 'medium', label: 'Medium' },
      { value: 'high', label: 'High' },
      { value: 'critical', label: 'Critical' }
    ];
  }

  // Get geographic scope options
  getGeographicScopeOptions() {
    return [
      { value: 'national', label: 'National' },
      { value: 'state_specific', label: 'State-specific' },
      { value: 'regional', label: 'Regional' }
    ];
  }
}