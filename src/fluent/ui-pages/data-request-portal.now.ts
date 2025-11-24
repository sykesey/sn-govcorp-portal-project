import '@servicenow/sdk/global';
import { UiPage } from '@servicenow/sdk/core';
import dataRequestPortal from '../../client/index.html';

export const data_request_portal_page = UiPage({
  $id: Now.ID['data_request_portal'],
  endpoint: 'x_1437368_gc_prtl_data_request_portal.do',
  description: 'GovCorp Data Request Portal - Comprehensive medical research data access management system compliant with Australian Privacy Act 1988, AIHW Act 1987, and NHMRC Guidelines',
  category: 'general',
  html: dataRequestPortal,
  direct: true
});