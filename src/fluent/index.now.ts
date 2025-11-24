// GovCorp Data Request System - Main Application Index
// Comprehensive medical research data access management system
// Compliant with Australian Privacy Act 1988, AIHW Act 1987, and NHMRC Guidelines

import '@servicenow/sdk/global';

// Core Data Model
export * from './tables/data-request.now';
export * from './tables/compliance-tables.now';

// Security & Access Control
export * from './roles/user-roles.now';
export * from './acls/data-request-acls.now';

// Business Logic & Compliance
export * from './business-rules/data-request-workflow.now';

// User Interface
export * from './ui-pages/data-request-portal.now';
export * from './lists/data-request-lists.now';

// Configuration
export * from './properties/system-properties.now';