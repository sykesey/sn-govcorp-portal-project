import '@servicenow/sdk/global';
import { List, Record, default_view } from '@servicenow/sdk/core';

// Main list view for all data requests
export const data_request_list = List({
  table: 'x_1437368_gc_prtl_data_request',
  view: default_view,
  columns: [
    { element: 'number', position: 0 },
    { element: 'short_description', position: 1 },
    { element: 'state', position: 2 },
    { element: 'primary_researcher', position: 3 },
    { element: 'research_organization', position: 4 },
    { element: 'reidentification_risk_assessment', position: 5 },
    { element: 'requested_start_date', position: 6 },
    { element: 'sys_updated_on', position: 7 }
  ]
});

// My requests view for researchers
export const my_requests_view = Record({
  $id: Now.ID['my_requests_view'],
  table: 'sys_ui_view',
  data: {
    name: 'my_requests',
    title: 'My Requests'
  }
});

export const my_requests_list = List({
  table: 'x_1437368_gc_prtl_data_request',
  view: my_requests_view,
  columns: [
    { element: 'number', position: 0 },
    { element: 'project_title', position: 1 },
    { element: 'state', position: 2 },
    { element: 'research_organization', position: 3 },
    { element: 'requested_start_date', position: 4 },
    { element: 'purview_status', position: 5 },
    { element: 'sys_updated_on', position: 6 }
  ]
});

// Ethics review queue
export const ethics_queue_view = Record({
  $id: Now.ID['ethics_queue_view'],
  table: 'sys_ui_view',
  data: {
    name: 'ethics_queue',
    title: 'Ethics Review Queue'
  }
});

export const ethics_review_list = List({
  table: 'x_1437368_gc_prtl_data_request',
  view: ethics_queue_view,
  columns: [
    { element: 'number', position: 0 },
    { element: 'project_title', position: 1 },
    { element: 'primary_researcher', position: 2 },
    { element: 'research_organization', position: 3 },
    { element: 'ethics_committee_name', position: 4 },
    { element: 'ethics_approval_number', position: 5 },
    { element: 'requested_start_date', position: 6 },
    { element: 'sys_updated_on', position: 7 }
  ]
});

// Privacy review queue
export const privacy_queue_view = Record({
  $id: Now.ID['privacy_queue_view'],
  table: 'sys_ui_view',
  data: {
    name: 'privacy_queue',
    title: 'Privacy Review Queue'
  }
});

export const privacy_review_list = List({
  table: 'x_1437368_gc_prtl_data_request',
  view: privacy_queue_view,
  columns: [
    { element: 'number', position: 0 },
    { element: 'project_title', position: 1 },
    { element: 'primary_researcher', position: 2 },
    { element: 'reidentification_risk_assessment', position: 3 },
    { element: 'data_linkage_required', position: 4 },
    { element: 'data_storage_location', position: 5 },
    { element: 'requested_start_date', position: 6 },
    { element: 'sys_updated_on', position: 7 }
  ]
});

// Data custodian approval queue
export const custodian_queue_view = Record({
  $id: Now.ID['custodian_queue_view'],
  table: 'sys_ui_view',
  data: {
    name: 'custodian_queue',
    title: 'Data Custodian Queue'
  }
});

export const custodian_approval_list = List({
  table: 'x_1437368_gc_prtl_data_request',
  view: custodian_queue_view,
  columns: [
    { element: 'number', position: 0 },
    { element: 'project_title', position: 1 },
    { element: 'primary_researcher', position: 2 },
    { element: 'reidentification_risk_assessment', position: 3 },
    { element: 'ethics_committee_approval_date', position: 4 },
    { element: 'privacy_officer_approval_date', position: 5 },
    { element: 'purview_status', position: 6 },
    { element: 'sys_updated_on', position: 7 }
  ]
});

// High risk requests view
export const high_risk_view = Record({
  $id: Now.ID['high_risk_view'],
  table: 'sys_ui_view',
  data: {
    name: 'high_risk',
    title: 'High Risk Requests'
  }
});

export const high_risk_list = List({
  table: 'x_1437368_gc_prtl_data_request',
  view: high_risk_view,
  columns: [
    { element: 'number', position: 0 },
    { element: 'project_title', position: 1 },
    { element: 'state', position: 2 },
    { element: 'reidentification_risk_assessment', position: 3 },
    { element: 'data_types_requested', position: 4 },
    { element: 'data_linkage_required', position: 5 },
    { element: 'primary_researcher', position: 6 },
    { element: 'sys_created_on', position: 7 }
  ]
});

// Approved requests with expiry tracking
export const approved_requests_view = Record({
  $id: Now.ID['approved_requests_view'],
  table: 'sys_ui_view',
  data: {
    name: 'approved_requests',
    title: 'Approved Requests'
  }
});

export const approved_requests_list = List({
  table: 'x_1437368_gc_prtl_data_request',
  view: approved_requests_view,
  columns: [
    { element: 'number', position: 0 },
    { element: 'project_title', position: 1 },
    { element: 'primary_researcher', position: 2 },
    { element: 'final_approval_date', position: 3 },
    { element: 'approval_expiry_date', position: 4 },
    { element: 'data_destruction_date', position: 5 },
    { element: 'purview_request_id', position: 6 },
    { element: 'purview_status', position: 7 }
  ]
});