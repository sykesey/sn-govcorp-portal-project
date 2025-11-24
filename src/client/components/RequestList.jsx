import React, { useState, useEffect } from 'react';
import { DataRequestService } from '../services/DataRequestService.js';
import './RequestList.css';

export default function RequestList({ requests, userProfile, onEdit, onView, onRefresh }) {
  const [filteredRequests, setFilteredRequests] = useState([]);
  const [filters, setFilters] = useState({
    state: '',
    priority: '',
    search: ''
  });
  const [loading, setLoading] = useState(false);

  const service = new DataRequestService();

  useEffect(() => {
    applyFilters();
  }, [requests, filters]);

  const applyFilters = () => {
    let filtered = [...requests];

    if (filters.state) {
      filtered = filtered.filter(req => {
        const state = typeof req.state === 'object' ? req.state.value : req.state;
        return state === filters.state;
      });
    }

    if (filters.priority) {
      filtered = filtered.filter(req => {
        const priority = typeof req.priority === 'object' ? req.priority.value : req.priority;
        return priority === filters.priority;
      });
    }

    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(req => {
        const title = typeof req.title === 'object' ? req.title.display_value : req.title;
        const number = typeof req.number === 'object' ? req.number.display_value : req.number;
        const researcher = typeof req.principal_investigator === 'object' ? 
          req.principal_investigator.display_value : req.principal_investigator;
        
        return (title && title.toLowerCase().includes(searchLower)) ||
               (number && number.toLowerCase().includes(searchLower)) ||
               (researcher && researcher.toLowerCase().includes(searchLower));
      });
    }

    setFilteredRequests(filtered);
  };

  const handleFilterChange = (filterName, value) => {
    setFilters(prev => ({
      ...prev,
      [filterName]: value
    }));
  };

  const handleQuickAction = async (requestId, action) => {
    try {
      setLoading(true);
      
      switch (action) {
        case 'submit':
          await service.submitRequest(requestId);
          break;
        case 'approve':
          await service.approveRequest(requestId, 'Quick approval from list view');
          break;
        case 'reject':
          const reason = prompt('Enter rejection reason:');
          if (reason) {
            await service.rejectRequest(requestId, reason);
          } else {
            return;
          }
          break;
      }
      
      onRefresh();
    } catch (error) {
      alert('Action failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const getStateColor = (state) => {
    const stateValue = typeof state === 'object' ? state.value : state;
    const colorMap = {
      'draft': '#6c757d',
      'submitted': '#007bff',
      'privacy_review': '#fd7e14',
      'ethics_review': '#6f42c1',
      'data_custodian_review': '#e83e8c',
      'approved': '#28a745',
      'rejected': '#dc3545',
      'withdrawn': '#6c757d'
    };
    return colorMap[stateValue] || '#6c757d';
  };

  const getPriorityIcon = (priority) => {
    const priorityValue = typeof priority === 'object' ? priority.value : priority;
    const iconMap = {
      'low': '🔵',
      'medium': '🟡',
      'high': '🟠',
      'urgent': '🔴'
    };
    return iconMap[priorityValue] || '';
  };

  const canEditRequest = (request) => {
    const state = typeof request.state === 'object' ? request.state.value : request.state;
    const piId = typeof request.principal_investigator === 'object' ? 
      request.principal_investigator.value : request.principal_investigator;
    
    // Researchers can edit their own draft requests
    if (userProfile?.roles?.includes('x_1437368_gc_prtl.researcher') && 
        state === 'draft' && piId === userProfile.sys_id) {
      return true;
    }
    
    // Reviewers can edit requests in their review phase
    if (userProfile?.roles?.includes('x_1437368_gc_prtl.privacy_officer') && 
        state === 'privacy_review') {
      return true;
    }
    
    if (userProfile?.roles?.includes('x_1437368_gc_prtl.ethics_committee') && 
        state === 'ethics_review') {
      return true;
    }
    
    if (userProfile?.roles?.includes('x_1437368_gc_prtl.data_custodian') && 
        state === 'data_custodian_review') {
      return true;
    }
    
    // Admins can edit any request
    return userProfile?.roles?.includes('x_1437368_gc_prtl.admin');
  };

  return (
    <div className="request-list">
      <div className="list-header">
        <h2>Data Access Requests</h2>
        <button onClick={onRefresh} className="refresh-btn" disabled={loading}>
          {loading ? '🔄' : '↻'} Refresh
        </button>
      </div>

      <div className="list-filters">
        <div className="filter-group">
          <label>State:</label>
          <select 
            value={filters.state} 
            onChange={(e) => handleFilterChange('state', e.target.value)}
          >
            <option value="">All States</option>
            <option value="draft">Draft</option>
            <option value="submitted">Submitted</option>
            <option value="privacy_review">Privacy Review</option>
            <option value="ethics_review">Ethics Review</option>
            <option value="data_custodian_review">Data Custodian Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Priority:</label>
          <select 
            value={filters.priority} 
            onChange={(e) => handleFilterChange('priority', e.target.value)}
          >
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Search:</label>
          <input
            type="text"
            placeholder="Search by title, number, or researcher..."
            value={filters.search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
      </div>

      <div className="list-content">
        {filteredRequests.length === 0 ? (
          <div className="no-requests">
            <p>No requests match your current filters.</p>
          </div>
        ) : (
          <div className="requests-grid">
            {filteredRequests.map(request => {
              const sysId = typeof request.sys_id === 'object' ? request.sys_id.value : request.sys_id;
              const number = typeof request.number === 'object' ? request.number.display_value : request.number;
              const title = typeof request.title === 'object' ? request.title.display_value : request.title;
              const state = typeof request.state === 'object' ? request.state.display_value : request.state;
              const priority = typeof request.priority === 'object' ? request.priority.display_value : request.priority;
              const researcher = typeof request.principal_investigator === 'object' ? 
                request.principal_investigator.display_value : request.principal_investigator;
              const institution = typeof request.research_institution === 'object' ? 
                request.research_institution.display_value : request.research_institution;
              const updatedOn = typeof request.sys_updated_on === 'object' ? 
                request.sys_updated_on.display_value : request.sys_updated_on;

              return (
                <div key={sysId} className="request-card">
                  <div className="card-header">
                    <div className="request-number">
                      {getPriorityIcon(request.priority)} {number}
                    </div>
                    <div 
                      className="request-state" 
                      style={{ backgroundColor: getStateColor(request.state) }}
                    >
                      {state}
                    </div>
                  </div>

                  <h3 className="request-title" onClick={() => onView(request)}>
                    {title}
                  </h3>

                  <div className="request-details">
                    <p><strong>Researcher:</strong> {researcher}</p>
                    <p><strong>Institution:</strong> {institution}</p>
                    <p><strong>Updated:</strong> {new Date(updatedOn).toLocaleDateString()}</p>
                  </div>

                  <div className="card-actions">
                    <button 
                      onClick={() => onView(request)}
                      className="btn-view"
                    >
                      View
                    </button>
                    
                    {canEditRequest(request) && (
                      <button 
                        onClick={() => onEdit(request)}
                        className="btn-edit"
                      >
                        Edit
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}