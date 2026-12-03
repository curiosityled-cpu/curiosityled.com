import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { escapeHtml } from '../../shared/safeResponses.ts';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { request_id, notification_type, recipient_email, custom_message } = await req.json();

    if (!request_id || !notification_type || !recipient_email) {
      return Response.json({ 
        error: 'request_id, notification_type, and recipient_email are required' 
      }, { status: 400 });
    }

    // Fetch the request
    const requests = await base44.asServiceRole.entities.DevelopmentRequest.filter({ 
      id: request_id 
    });
    
    if (requests.length === 0) {
      return Response.json({ error: 'Request not found' }, { status: 404 });
    }

    const request = requests[0];

    // Security: Only allow recipients who are participants on the request
    // (requested_by or assigned_to) or verified app users. The caller must be
    // a participant or an admin on the request.
    const isAdmin = ['Platform Admin', 'Super Administrator', 'Admin Level 2', 'Partner Business Administrator'].includes(user.app_role);
    const isParticipant = request.requested_by_email === user.email ||
        (request.assigned_to_email && request.assigned_to_email === user.email) ||
        (request.sponsor_email && request.sponsor_email === user.email);
    if (!isAdmin && !isParticipant) {
      return Response.json({ error: 'Forbidden — you must be a participant on this request to send notifications.' }, { status: 403 });
    }

    // Security: Restrict recipient to emails associated with the request.
    const allowedRecipients = new Set([
      request.requested_by_email,
      request.assigned_to_email,
      request.sponsor_email
    ].filter(Boolean).map(e => e.toLowerCase().trim()));

    if (!allowedRecipients.has(recipient_email.toLowerCase().trim())) {
      return Response.json({ error: 'Recipient must be a participant on this request.' }, { status: 403 });
    }

    // Build email content based on notification type
    let subject = '';
    let body = '';
    const appUrl = 'https://curiosity-led.base44.app';

    // Security: HTML-escape all user-supplied / request-derived values before
    // interpolation into the email body to prevent XSS / content spoofing.
    const safeTitle = escapeHtml(request.title);
    const safeType = escapeHtml(request.request_type?.replace(/_/g, ' ') || '');
    const safePriority = escapeHtml(request.priority?.toUpperCase() || '');
    const safeRequestedBy = escapeHtml(request.requested_by_email || '');
    const safeDescription = escapeHtml(request.description || '');
    const safeStatus = escapeHtml(request.status?.replace(/_/g, ' ').toUpperCase() || '');
    const safeCustomMessage = escapeHtml(custom_message || '');
    const safeAssignedTo = escapeHtml(request.assigned_to_email || 'System');
    const safeApprovalStatus = escapeHtml(request.approval_status?.toUpperCase() || '');
    const safeDueDate = escapeHtml(request.due_date || '');
    const safeBudget = request.budget_amount ? escapeHtml(request.budget_amount.toLocaleString()) : '';
    const safeEffort = escapeHtml(request.estimated_effort_hours || 'N/A');

    switch (notification_type) {
      case 'new_request':
        subject = `New Development Request: ${request.title}`;
        body = `
          <h2>New Development Request Submitted</h2>
          <p><strong>Title:</strong> ${safeTitle}</p>
          <p><strong>Type:</strong> ${safeType}</p>
          <p><strong>Priority:</strong> ${safePriority}</p>
          <p><strong>Requested by:</strong> ${safeRequestedBy}</p>
          <p><strong>Description:</strong></p>
          <p>${safeDescription}</p>
          ${safeBudget ? `<p><strong>Budget:</strong> $${safeBudget}</p>` : ''}
          ${safeDueDate ? `<p><strong>Due Date:</strong> ${safeDueDate}</p>` : ''}
          <p><a href="${appUrl}/RequestDashboard">View Request Dashboard</a></p>
        `;
        break;

      case 'assignment':
        subject = `You've been assigned: ${request.title}`;
        body = `
          <h2>Request Assigned to You</h2>
          <p><strong>Title:</strong> ${safeTitle}</p>
          <p><strong>Type:</strong> ${safeType}</p>
          <p><strong>Priority:</strong> ${safePriority}</p>
          <p><strong>Requested by:</strong> ${safeRequestedBy}</p>
          <p><strong>Description:</strong></p>
          <p>${safeDescription}</p>
          ${safeDueDate ? `<p><strong>Due Date:</strong> ${safeDueDate}</p>` : ''}
          <p><a href="${appUrl}/RequestDashboard">View Request Dashboard</a></p>
        `;
        break;

      case 'status_change':
        subject = `Request Status Updated: ${request.title}`;
        body = `
          <h2>Request Status Changed</h2>
          <p><strong>Title:</strong> ${safeTitle}</p>
          <p><strong>New Status:</strong> ${safeStatus}</p>
          <p><strong>Priority:</strong> ${safePriority}</p>
          ${safeCustomMessage ? `<p><strong>Notes:</strong> ${safeCustomMessage}</p>` : ''}
          <p><a href="${appUrl}/RequestDashboard">View Request Dashboard</a></p>
        `;
        break;

      case 'approval_needed':
        subject = `Approval Required: ${request.title}`;
        body = `
          <h2>Request Requires Your Approval</h2>
          <p><strong>Title:</strong> ${safeTitle}</p>
          <p><strong>Type:</strong> ${safeType}</p>
          <p><strong>Requested by:</strong> ${safeRequestedBy}</p>
          <p><strong>Budget:</strong> $${safeBudget || 'N/A'}</p>
          <p><strong>Estimated Effort:</strong> ${safeEffort} hours</p>
          <p><strong>Description:</strong></p>
          <p>${safeDescription}</p>
          <p><a href="${appUrl}/RequestDashboard">Review & Approve</a></p>
        `;
        break;

      case 'approval_decision':
        const decision = custom_message || 'decided';
        subject = `Request ${decision}: ${request.title}`;
        body = `
          <h2>Approval Decision Made</h2>
          <p><strong>Title:</strong> ${safeTitle}</p>
          <p><strong>Decision:</strong> ${escapeHtml(decision.toUpperCase())}</p>
          <p><strong>Approval Status:</strong> ${safeApprovalStatus}</p>
          <p><a href="${appUrl}/RequestDashboard">View Request Details</a></p>
        `;
        break;

      case 'rejection':
        subject = `Coaching Request Update: ${request.title}`;
        body = `
          <h2>Coaching Request Update</h2>
          <p><strong>Title:</strong> ${safeTitle}</p>
          <p>Your coaching request was not approved at this time.</p>
          ${safeCustomMessage ? `<p><strong>Reason:</strong> ${safeCustomMessage}</p>` : ''}
          <p>If you have questions, please contact your Program Administrator.</p>
          <p><a href="${appUrl}/DevelopmentManager">View Request Details</a></p>
        `;
        break;

      case 'completion':
        subject = `Request Completed: ${request.title}`;
        body = `
          <h2>Request Completed Successfully</h2>
          <p><strong>Title:</strong> ${safeTitle}</p>
          <p><strong>Completed by:</strong> ${safeAssignedTo}</p>
          <p>Your request has been completed. Please review the outcome and provide feedback if needed.</p>
          <p><a href="${appUrl}/RequestDashboard">View Request Details</a></p>
        `;
        break;

      case 'sla_breach':
        subject = `⚠️ SLA Breach Alert: ${request.title}`;
        body = `
          <h2>SLA Breach Detected</h2>
          <p><strong>Title:</strong> ${safeTitle}</p>
          <p><strong>Status:</strong> ${safeStatus}</p>
          <p><strong>Created:</strong> ${escapeHtml(new Date(request.created_date).toLocaleDateString())}</p>
          <p>This request has not received a response within the 72-hour SLA window.</p>
          <p><strong>Action Required:</strong> Please review and respond immediately.</p>
          <p><a href="${appUrl}/RequestDashboard">View Request Dashboard</a></p>
        `;
        break;

      default:
        return Response.json({ error: 'Invalid notification type' }, { status: 400 });
    }

    // Send email
    await base44.asServiceRole.integrations.Core.SendEmail({
      from_name: 'Curiosity Led - Request Management',
      to: recipient_email,
      subject: subject,
      body: body
    });

    return Response.json({ 
      success: true, 
      message: 'Notification sent successfully' 
    });

  } catch (error) {
    console.error('Notification error:', error);
    return Response.json({ error: 'Failed to send notification.' }, { status: 500 });
  }
});