import '@servicenow/sdk/global';
import { BusinessRule } from '@servicenow/sdk/core';

// Ethics Review Immutability Business Rule
export const ethics_review_immutability = BusinessRule({
  $id: Now.ID['ethics_review_immutability_br'],
  name: 'Ethics Review Immutability Control',
  table: 'x_govcorp_dar_ethics_review',
  when: 'before',
  action: ['update', 'delete'],
  script: `
    try {
      // Check if the review is locked (completed)
      if (current.getValue('review_locked') == 'true') {
        gs.addErrorMessage('This ethics review is locked and cannot be modified. Reviews become immutable after completion.');
        current.setAbortAction(true);
        return;
      }
      
      // For delete operations, check if review is completed
      if (current.operation() == 'delete') {
        var completedStates = ['approved', 'rejected', 'recused'];
        var currentState = current.getValue('review_state');
        
        if (completedStates.indexOf(currentState) !== -1) {
          gs.addErrorMessage('Cannot delete completed ethics reviews. Reviews must be retained for audit compliance.');
          current.setAbortAction(true);
          return;
        }
      }
      
      // Lock the review when state changes to completed
      var completedStates = ['approved', 'rejected', 'recused'];
      var currentState = current.getValue('review_state');
      var previousState = previous ? previous.getValue('review_state') : '';
      
      if (completedStates.indexOf(currentState) !== -1 && currentState !== previousState) {
        // Set completion date if not already set
        if (!current.getValue('completed_date')) {
          current.setValue('completed_date', new GlideDateTime().getDisplayValue());
        }
        
        // Lock the review
        current.setValue('review_locked', 'true');
        
        gs.addInfoMessage('Ethics review completed and locked. Record is now immutable for audit compliance.');
      }
      
    } catch (error) {
      gs.error('Ethics review immutability control failed: ' + error.message);
    }
  `,
  order: 10,
  active: true,
  description: 'Ensures ethics reviews become immutable after completion for audit compliance'
});

// Ethics Review Workflow Automation
export const ethics_review_workflow = BusinessRule({
  $id: Now.ID['ethics_review_workflow_br'],
  name: 'Ethics Review Workflow Automation',
  table: 'x_govcorp_dar_ethics_review',
  when: 'before',
  action: ['insert', 'update'],
  script: `
    try {
      var currentState = current.getValue('review_state');
      var previousState = previous ? previous.getValue('review_state') : '';
      
      // Auto-set due date if not provided (14 days from assignment for standard reviews, 7 days for chair reviews)
      if (!current.getValue('due_date') && current.operation() == 'insert') {
        var dueDate = new GlideDateTime();
        var reviewType = current.getValue('review_type');
        
        if (reviewType == 'chair_review') {
          dueDate.addDaysUTC(7); // Chair reviews get 7 days
        } else {
          dueDate.addDaysUTC(14); // Primary and secondary reviews get 14 days
        }
        
        current.setValue('due_date', dueDate.getDisplayValue());
      }
      
      // Validation for recusal
      if (currentState == 'recused' && !current.getValue('recusal_reason')) {
        gs.addErrorMessage('Recusal reason must be provided when recusing from a review');
        current.setAbortAction(true);
        return;
      }
      
      // Validation for rejection
      if (currentState == 'rejected' && currentState !== previousState) {
        if (!current.getValue('concerns_description') && !current.getValue('additional_comments')) {
          gs.addErrorMessage('Concerns description or additional comments must be provided for rejection');
          current.setAbortAction(true);
          return;
        }
      }
      
      // Validation for approval with conditions
      if (current.getValue('recommendation') == 'approve_with_conditions' && !current.getValue('conditions_for_approval')) {
        gs.addErrorMessage('Conditions for approval must be specified when recommending approval with conditions');
        current.setAbortAction(true);
        return;
      }
      
      // Auto-set scientific merit and privacy assessment requirements
      if (currentState == 'approved' || currentState == 'rejected') {
        if (!current.getValue('scientific_merit_rating')) {
          gs.addErrorMessage('Scientific merit rating is required for completed reviews');
          current.setAbortAction(true);
          return;
        }
        
        if (!current.getValue('privacy_risk_assessment')) {
          gs.addErrorMessage('Privacy risk assessment is required for completed reviews');
          current.setAbortAction(true);
          return;
        }
        
        if (!current.getValue('recommendation')) {
          gs.addErrorMessage('Recommendation is required for completed reviews');
          current.setAbortAction(true);
          return;
        }
      }
      
    } catch (error) {
      gs.error('Ethics review workflow automation failed: ' + error.message);
    }
  `,
  order: 50,
  active: true,
  description: 'Automates ethics review workflow and validates required fields'
});

// Ethics Review Notification Management
export const ethics_review_notifications = BusinessRule({
  $id: Now.ID['ethics_review_notifications_br'],
  name: 'Ethics Review Notification Management',
  table: 'x_govcorp_dar_ethics_review',
  when: 'after',
  action: ['insert', 'update'],
  script: `
    try {
      var currentState = current.getValue('review_state');
      var previousState = previous ? previous.getValue('review_state') : '';
      
      // Send notification when review is assigned
      if (current.operation() == 'insert') {
        sendReviewAssignmentNotification(current);
        current.setValue('notification_sent', 'true');
      }
      
      // Send notification when review state changes
      if (currentState !== previousState && previousState !== '') {
        sendReviewStatusNotification(current, previousState, currentState);
      }
      
      // Check for overdue reviews and escalate
      if (!current.getValue('completed_date')) {
        var dueDate = new GlideDateTime(current.getValue('due_date'));
        var now = new GlideDateTime();
        
        if (dueDate.compareTo(now) < 0 && !current.getValue('escalation_flag')) {
          // Review is overdue
          current.setValue('escalation_flag', 'true');
          sendOverdueReviewEscalation(current);
        }
      }
      
    } catch (error) {
      gs.error('Ethics review notification management failed: ' + error.message);
    }
    
    function sendReviewAssignmentNotification(reviewRecord) {
      try {
        var committeeMember = reviewRecord.getValue('committee_member');
        var parentRequest = reviewRecord.getDisplayValue('parent_request');
        var dueDate = reviewRecord.getDisplayValue('due_date');
        var reviewType = reviewRecord.getDisplayValue('review_type');
        
        var subject = 'Ethics Review Assignment: ' + parentRequest;
        var message = 'You have been assigned an ethics review.\\n\\n' +
                     'Request: ' + parentRequest + '\\n' +
                     'Review Type: ' + reviewType + '\\n' +
                     'Due Date: ' + dueDate + '\\n\\n' +
                     'Please complete your review by the due date.';
        
        // Send notification (simplified - in real implementation would use proper notification system)
        gs.info('NOTIFICATION: Ethics review assigned to ' + reviewRecord.getDisplayValue('committee_member') + 
               ' for request ' + parentRequest);
               
      } catch (error) {
        gs.warn('Failed to send review assignment notification: ' + error.message);
      }
    }
    
    function sendReviewStatusNotification(reviewRecord, oldState, newState) {
      try {
        var parentRequest = reviewRecord.getDisplayValue('parent_request');
        var committeeMember = reviewRecord.getDisplayValue('committee_member');
        
        gs.info('NOTIFICATION: Ethics review status changed from ' + oldState + ' to ' + newState + 
               ' by ' + committeeMember + ' for request ' + parentRequest);
               
      } catch (error) {
        gs.warn('Failed to send review status notification: ' + error.message);
      }
    }
    
    function sendOverdueReviewEscalation(reviewRecord) {
      try {
        var parentRequest = reviewRecord.getDisplayValue('parent_request');
        var committeeMember = reviewRecord.getDisplayValue('committee_member');
        var dueDate = reviewRecord.getDisplayValue('due_date');
        
        gs.warn('ESCALATION: Ethics review overdue - ' + parentRequest + 
               ', assigned to ' + committeeMember + ', due ' + dueDate);
               
      } catch (error) {
        gs.warn('Failed to send overdue review escalation: ' + error.message);
      }
    }
  `,
  order: 100,
  active: true,
  description: 'Manages notifications and escalations for ethics reviews'
});

// Parent Request Integration
export const ethics_review_parent_integration = BusinessRule({
  $id: Now.ID['ethics_review_parent_integration_br'],
  name: 'Ethics Review Parent Request Integration',
  table: 'x_govcorp_dar_ethics_review',
  when: 'after',
  action: ['update'],
  script: `
    try {
      var currentState = current.getValue('review_state');
      var previousState = previous ? previous.getValue('review_state') : '';
      
      // Update parent request when review is completed
      if ((currentState == 'approved' || currentState == 'rejected') && currentState !== previousState) {
        updateParentRequestStatus(current);
      }
      
    } catch (error) {
      gs.error('Ethics review parent integration failed: ' + error.message);
    }
    
    function updateParentRequestStatus(reviewRecord) {
      try {
        var parentRequestId = reviewRecord.getValue('parent_request');
        var parentRequest = new GlideRecord('x_1437368_gc_prtl_data_request');
        
        if (parentRequest.get(parentRequestId)) {
          // Check if all required ethics reviews are complete
          var allReviews = new GlideRecord('x_govcorp_dar_ethics_review');
          allReviews.addQuery('parent_request', parentRequestId);
          allReviews.addQuery('review_state', 'IN', 'approved,rejected,recused');
          allReviews.query();
          
          var approvedCount = 0;
          var rejectedCount = 0;
          var totalRequired = 3; // Assume minimum 3 reviews required
          
          while (allReviews.next()) {
            if (allReviews.getValue('review_state') == 'approved') {
              approvedCount++;
            } else if (allReviews.getValue('review_state') == 'rejected') {
              rejectedCount++;
            }
          }
          
          // Update parent request status based on review outcomes
          if (rejectedCount > 0) {
            // Any rejection means the request is rejected
            parentRequest.setValue('state', 'rejected');
            parentRequest.setValue('rejection_reason', 'Ethics committee review rejected the request');
          } else if (approvedCount >= totalRequired) {
            // All required reviews approved, move to next stage
            parentRequest.setValue('state', 'privacy_review');
            parentRequest.setValue('ethics_committee_approval_date', new GlideDateTime().getDisplayValue());
          }
          
          parentRequest.update();
          
          gs.info('Parent request ' + parentRequest.getValue('number') + ' updated based on ethics review completion');
        }
        
      } catch (error) {
        gs.warn('Failed to update parent request status: ' + error.message);
      }
    }
  `,
  order: 200,
  active: true,
  condition: 'review_state.changes()',
  description: 'Updates parent data request status based on ethics review outcomes'
});