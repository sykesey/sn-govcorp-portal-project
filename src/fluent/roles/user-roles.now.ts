import '@servicenow/sdk/global';
import { Role } from '@servicenow/sdk/core';

// Base researcher role - for medical researchers submitting requests
export const researcher_role = Role({
  name: 'x_1437368_gc_prtl.researcher',
  description: 'Medical researchers who can submit data access requests',
  can_delegate: false,
  elevated_privilege: false,
  grantable: true
});

// Privacy officer role - for privacy impact assessment and compliance
export const privacy_officer_role = Role({
  name: 'x_1437368_gc_prtl.privacy_officer',
  description: 'Privacy officers responsible for privacy impact assessments and compliance review',
  can_delegate: true,
  elevated_privilege: true,
  grantable: true
});

// Ethics committee member role - for ethics review and approval
export const ethics_committee_role = Role({
  name: 'x_1437368_gc_prtl.ethics_committee',
  description: 'Ethics committee members responsible for ethical review and approval of research requests',
  can_delegate: false,
  elevated_privilege: true,
  grantable: true
});

// Data custodian role - for final approval and data release
export const data_custodian_role = Role({
  name: 'x_1437368_gc_prtl.data_custodian',
  description: 'Data custodians responsible for final approval and data release decisions',
  can_delegate: true,
  elevated_privilege: true,
  grantable: true,
  contains_roles: [privacy_officer_role] // Data custodians can also perform privacy officer functions
});

// System administrator role - for application administration
export const govcorp_admin_role = Role({
  name: 'x_1437368_gc_prtl.admin',
  description: 'GovCorp Request System administrators with full access to all functions',
  can_delegate: true,
  elevated_privilege: true,
  grantable: true,
  scoped_admin: true,
  contains_roles: [researcher_role, privacy_officer_role, ethics_committee_role, data_custodian_role]
});