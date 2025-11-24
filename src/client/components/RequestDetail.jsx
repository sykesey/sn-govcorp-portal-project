import React, { useState, useEffect } from 'react';
import { DataRequestService } from '../services/DataRequestService.js';
import './RequestDetail.css';

export default function RequestDetail({ requestId, userProfile, onEdit, onBack }) {
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [showRevokeModal, setShowRevokeModal] = useState(false);
  const [revokeReason, setRevokeReason] = useState('');

  const service = new DataRequestService();

  useEffect(() => {
    loadRequest();
  }, [requestId]);

  const loadRequest = async () => {
    try {
      setLoading(true);
      const requestData = await service.getRequest(requestId);
      setRequest(requestData);
    } catch (error) {
      alert('Failed to load request: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const getFieldValue = (field) => {
    if (!request || !request[field]) return '';
    const value = request[field];
    return typeof value === 'object' ? (value.display_value || value.value || value) : value;
  };

  const handleApprove = async () => {
    try {
      setActionLoading(true);
      await service.approveRequest(requestId, 'Approved from detail view');
      alert('Request approved successfully');
      loadRequest();
    } catch (error) {
      alert('Failed to approve request: ' + error.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      alert('Please provide a reason for rejection');
      return;
    }

    try {
      setActionLoading(true);
      await service.rejectRequest(requestId, rejectReason);
      alert('Request rejected successfully');
      setShowRejectModal(false);
      setRejectReason('');
      loadRequest();
    } catch (error) {
      alert('Failed to reject request: ' + error.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRevoke = async () => {
    if (!revokeReason.trim()) {
      alert('Please provide a reason for revocation');
      return;
    }

    try {
      setActionLoading(true);
      await service.updateRequest(requestId, { 
        state: 'revoked', 
        rejection_reason: revokeReason 
      });
      alert('Request access revoked successfully');
      setShowRevokeModal(false);
      setRevokeReason('');
      loadRequest();
    } catch (error) {
      alert('Failed to revoke request: ' + error.message);
    } finally {
      setActionLoading(false);
    }
  };

  const canApprove = () => {
    const state = getFieldValue('state');
    const userRoles = userProfile?.roles || [];
    
    if (userRoles.includes('x_1437368_gc_prtl.admin')) return true;
    
    if (state === 'privacy_review' && userRoles.includes('x_1437368_gc_prtl.privacy_officer')) return true;
    if (state === 'ethics_review' && userRoles.includes('x_1437368_gc_prtl.ethics_committee')) return true;
    if (state === 'data_custodian_review' && userRoles.includes('x_1437368_gc_prtl.data_custodian')) return true;
    
    return false;
  };

  const canReject = () => {
    const state = getFieldValue('state');
    const userRoles = userProfile?.roles || [];
    
    return (state !== 'approved' && state !== 'rejected' && state !== 'withdrawn' && state !== 'revoked') &&
           (userRoles.includes('x_1437368_gc_prtl.admin') ||
            userRoles.includes('x_1437368_gc_prtl.privacy_officer') ||
            userRoles.includes('x_1437368_gc_prtl.ethics_committee') ||
            userRoles.includes('x_1437368_gc_prtl.data_custodian'));
  };

  const canRevoke = () => {
    const state = getFieldValue('state');
    const userRoles = userProfile?.roles || [];
    
    return state === 'approved' &&
           (userRoles.includes('x_1437368_gc_prtl.admin') ||
            userRoles.includes('x_1437368_gc_prtl.data_custodian') ||
            userRoles.includes('x_1437368_gc_prtl.privacy_officer'));
  };

  const getStateColor = (state) => {
    const colorMap = {
      'draft': '#6c757d',
      'submitted': '#007bff',
      'app_assessment': '#17a2b8',
      'privacy_review': '#fd7e14',
      'reidentification_assessment': '#6f42c1',
      'ethics_review': '#6f42c1',
      'data_custodian_review': '#e83e8c',
      'approved': '#28a745',
      'rejected': '#dc3545',
      'withdrawn': '#6c757d',
      'revoked': '#dc3545'
    };
    return colorMap[state] || '#6c757d';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not specified';
    return new Date(dateString).toLocaleDateString('en-AU', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="detail-loading">
        <div className="loading-spinner"></div>
        <p>Loading request details...</p>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="detail-error">
        <p>Request not found</p>
        <button onClick={onBack} className="btn-back">Back to List</button>
      </div>
    );
  }

  const state = getFieldValue('state');
  const stateColor = getStateColor(state);

  return (
    <div className="request-detail">
      {/* Header */}
      <div className="detail-header">
        <div className="header-left">
          <button onClick={onBack} className="btn-back">← Back</button>
          <div className="header-info">
            <h1>{getFieldValue('title')}</h1>
            <div className="header-meta">
              <span className="request-number">#{getFieldValue('number')}</span>
              <span 
                className="request-state" 
                style={{ backgroundColor: stateColor }}
              >
                {getFieldValue('state')}
              </span>
            </div>
          </div>
        </div>
        <div className="header-actions">
          <button onClick={() => onEdit(request)} className="btn-edit">
            Edit Request
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="detail-content">
        {/* Basic Information */}
        <div className="detail-section">
          <h2>Basic Information</h2>
          <div className="detail-grid">
            <div className="detail-field">
              <label>Research Project:</label>
              <span>{getFieldValue('research_project')}</span>
            </div>
            <div className="detail-field">
              <label>Research Institution:</label>
              <span>{getFieldValue('research_institution')}</span>
            </div>
            <div className="detail-field">
              <label>Principal Investigator:</label>
              <span>{getFieldValue('principal_investigator')}</span>
            </div>
            <div className="detail-field">
              <label>Priority:</label>
              <span>{getFieldValue('priority')}</span>
            </div>
          </div>
        </div>

        {/* NHMRC Compliance */}
        <div className="detail-section">
          <h2>NHMRC Research Requirements</h2>
          <div className="detail-grid">
            <div className="detail-field">
              <label>Research Category:</label>
              <span>{getFieldValue('nhmrc_research_category')}</span>
            </div>
            <div className="detail-field full-width">
              <label>Research Purpose & Justification:</label>
              <div className="text-content">{getFieldValue('research_purpose')}</div>
            </div>
            <div className="detail-field full-width">
              <label>Scientific Merit Justification:</label>
              <div className="text-content">{getFieldValue('scientific_merit_justification')}</div>
            </div>
            <div className="detail-field full-width">
              <label>Public Benefit Statement:</label>
              <div className="text-content">{getFieldValue('public_benefit_statement')}</div>
            </div>
          </div>
        </div>

        {/* Data Requirements */}
        <div className="detail-section">
          <h2>Data Requirements</h2>
          <div className="detail-grid">
            <div className="detail-field full-width">
              <label>Data Required:</label>
              <div className="text-content">{getFieldValue('data_required')}</div>
            </div>
            <div className="detail-field full-width">
              <label>Patient Cohort:</label>
              <div className="text-content">{getFieldValue('patient_cohort')}</div>
            </div>
            <div className="detail-field">
              <label>Data Period From:</label>
              <span>{formatDate(getFieldValue('data_period_from'))}</span>
            </div>
            <div className="detail-field">
              <label>Data Period To:</label>
              <span>{formatDate(getFieldValue('data_period_to'))}</span>
            </div>
            <div className="detail-field">
              <label>Estimated Record Count:</label>
              <span>{getFieldValue('estimated_record_count') || 'Not specified'}</span>
            </div>
          </div>
        </div>

        {/* Privacy & Compliance */}
        <div className="detail-section">
          <h2>Privacy & Compliance (Australian Privacy Principles)</h2>
          <div className="detail-grid">
            <div className="detail-field">
              <label>Privacy Impact Level:</label>
              <span className={`privacy-level ${getFieldValue('privacy_impact_level')}`}>
                {getFieldValue('privacy_impact_level')}
              </span>
            </div>
            <div className="detail-field">
              <label>Security Classification:</label>
              <span>{getFieldValue('security_classification')}</span>
            </div>
            <div className="detail-field">
              <label>Data Processing Location:</label>
              <span>{getFieldValue('data_processing_location')}</span>
            </div>
            <div className="detail-field">
              <label>De-identification Method:</label>
              <span>{getFieldValue('de_identification_method')}</span>
            </div>
            
            {getFieldValue('cross_border_transfer_required') === 'true' && (
              <>
                <div className="detail-field app8-section">
                  <h3>APP 8 Cross-border Transfer</h3>
                </div>
                <div className="detail-field">
                  <label>Overseas Jurisdiction:</label>
                  <span>{getFieldValue('overseas_jurisdiction')}</span>
                </div>
                <div className="detail-field">
                  <label>APP 8 Assessment Completed:</label>
                  <span className={getFieldValue('app8_assessment_completed') === 'true' ? 'status-yes' : 'status-no'}>
                    {getFieldValue('app8_assessment_completed') === 'true' ? 'Yes' : 'No'}
                  </span>
                </div>
                <div className="detail-field full-width">
                  <label>Adequate Protection Measures:</label>
                  <div className="text-content">{getFieldValue('adequate_protection_measures')}</div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Approvals & Ethics */}
        <div className="detail-section">
          <h2>Approvals & Ethics</h2>
          <div className="detail-grid">
            <div className="detail-field">
              <label>Ethics Approval Number:</label>
              <span>{getFieldValue('ethics_approval_number') || 'Not provided'}</span>
            </div>
            <div className="detail-field">
              <label>Ethics Approval Expiry:</label>
              <span>{formatDate(getFieldValue('ethics_approval_expiry'))}</span>
            </div>
            <div className="detail-field">
              <label>AIHW Approval Number:</label>
              <span>{getFieldValue('aihw_approval_number') || 'Not provided'}</span>
            </div>
            <div className="detail-field">
              <label>NHMRC Funding Reference:</label>
              <span>{getFieldValue('nhmrc_funding_reference') || 'Not provided'}</span>
            </div>
          </div>
        </div>

        {/* Workflow Information */}
        <div className="detail-section">
          <h2>Workflow Information</h2>
          <div className="detail-grid">
            <div className="detail-field">
              <label>Assigned Privacy Officer:</label>
              <span>{getFieldValue('assigned_privacy_officer') || 'Not assigned'}</span>
            </div>
            <div className="detail-field">
              <label>Assigned Ethics Committee:</label>
              <span>{getFieldValue('assigned_ethics_committee') || 'Not assigned'}</span>
            </div>
            <div className="detail-field">
              <label>Assigned Data Custodian:</label>
              <span>{getFieldValue('assigned_data_custodian') || 'Not assigned'}</span>
            </div>
            <div className="detail-field">
              <label>Expected Completion:</label>
              <span>{formatDate(getFieldValue('expected_completion_date'))}</span>
            </div>
            {getFieldValue('actual_completion_date') && (
              <div className="detail-field">
                <label>Actual Completion:</label>
                <span>{formatDate(getFieldValue('actual_completion_date'))}</span>
              </div>
            )}
          </div>
        </div>

        {/* Notes & Documentation */}
        {(getFieldValue('work_notes') || getFieldValue('compliance_notes') || getFieldValue('rejection_reason')) && (
          <div className="detail-section">
            <h2>Notes & Documentation</h2>
            {getFieldValue('compliance_notes') && (
              <div className="detail-field full-width">
                <label>Compliance Notes:</label>
                <div className="text-content">{getFieldValue('compliance_notes')}</div>
              </div>
            )}
            {getFieldValue('work_notes') && (
              <div className="detail-field full-width">
                <label>Work Notes:</label>
                <div className="text-content">{getFieldValue('work_notes')}</div>
              </div>
            )}
            {getFieldValue('rejection_reason') && (
              <div className="detail-field full-width">
                <label>Rejection/Revocation Reason:</label>
                <div className="text-content rejection-reason">{getFieldValue('rejection_reason')}</div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="detail-actions">
        {canApprove() && (
          <button 
            onClick={handleApprove} 
            disabled={actionLoading}
            className="btn-approve"
          >
            {actionLoading ? 'Processing...' : 'Approve'}
          </button>
        )}
        
        {canReject() && (
          <button 
            onClick={() => setShowRejectModal(true)} 
            disabled={actionLoading}
            className="btn-reject"
          >
            Reject
          </button>
        )}
        
        {canRevoke() && (
          <button 
            onClick={() => setShowRevokeModal(true)} 
            disabled={actionLoading}
            className="btn-revoke"
          >
            Revoke Access
          </button>
        )}
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Reject Request</h3>
            <p>Please provide a reason for rejecting this request:</p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows="4"
              placeholder="Enter rejection reason..."
              className="modal-textarea"
            />
            <div className="modal-actions">
              <button onClick={() => setShowRejectModal(false)} className="btn-cancel">
                Cancel
              </button>
              <button onClick={handleReject} disabled={actionLoading} className="btn-reject">
                {actionLoading ? 'Processing...' : 'Reject Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Revoke Modal */}
      {showRevokeModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Revoke Data Access</h3>
            <p><strong>Warning:</strong> This will revoke approved data access and may require data destruction.</p>
            <p>Please provide a reason for revoking access:</p>
            <textarea
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
              rows="4"
              placeholder="Enter revocation reason..."
              className="modal-textarea"
            />
            <div className="modal-actions">
              <button onClick={() => setShowRevokeModal(false)} className="btn-cancel">
                Cancel
              </button>
              <button onClick={handleRevoke} disabled={actionLoading} className="btn-revoke">
                {actionLoading ? 'Processing...' : 'Revoke Access'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}