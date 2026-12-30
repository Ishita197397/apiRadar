import nodemailer from 'nodemailer';
import pool from '../config/db.js';

// Configure Nodemailer transporter using environment variables (e.g. SMTP or Resend SMTP)
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.example.com',
  port: Number(process.env.SMTP_PORT) || 587,
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
});

export const sendEmailNotification = async ({ recipientEmail, subject, htmlContent }) => {
  if (!recipientEmail) {
    console.log('[Notification] No recipient email configured, skipping email delivery.');
    return;
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.ALERT_FROM_EMAIL || '"apiRadar Alerts" <alerts@apiradar.com>',
      to: recipientEmail,
      subject,
      html: htmlContent,
    });
    console.log('[Notification] Email sent successfully:', info.messageId);
  } catch (err) {
    console.error('[Notification] Failed to send email:', err.message);
    throw err;
  }
};

export const sendWebhookNotification = async (webhookUrl, payload) => {
  if (!webhookUrl) {
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000); // 10s timeout

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'apiRadar-Webhook-Notifier',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Webhook delivered returned non-2xx status: ${response.status}`);
    }

    console.log('[Notification] Webhook delivered successfully to:', webhookUrl);
  } catch (err) {
    console.error('[Notification] Webhook delivery failed:', err.message);
    throw err;
  } finally {
    clearTimeout(timeout);
  }
};

export const dispatchNotification = async (jobData) => {
  const { eventType, incidentId, endpointId, incidentType, timestamp } = jobData;

  // Fetch incident and endpoint details from DB
  const client = await pool.connect();
  try {
    const incRes = await client.query('SELECT * FROM incidents WHERE id = $1', [incidentId]);
    const epRes = await client.query('SELECT * FROM endpoints WHERE id = $1', [endpointId]);

    if (incRes.rows.length === 0 || epRes.rows.length === 0) {
      console.error('[Notification] Incident or endpoint not found for notification dispatch.');
      return;
    }

    const incident = incRes.rows[0];
    const endpoint = epRes.rows[0];

    const subject = eventType === 'INCIDENT_CREATED'
      ? `[apiRadar] ${incidentType} DETECTED — ${endpoint.name}`
      : `[apiRadar] INCIDENT RESOLVED — ${endpoint.name}`;

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
        <h2 style="color: ${eventType === 'INCIDENT_CREATED' ? '#e74c3c' : '#2ecc71'};">
          ${eventType === 'INCIDENT_CREATED' ? `🚨 ${incidentType} DETECTED` : '✅ INCIDENT RESOLVED'}
        </h2>
        <p><strong>Endpoint Name:</strong> ${endpoint.name}</p>
        <p><strong>URL:</strong> <a href="${endpoint.url}" target="_blank">${endpoint.url}</a></p>
        <p><strong>Incident Type:</strong> ${incidentType}</p>
        <p><strong>Started At:</strong> ${incident.started_at}</p>
        ${incident.resolved_at ? `<p><strong>Resolved At:</strong> ${incident.resolved_at}</p>` : ''}
        <p><strong>Details:</strong> ${incident.details || 'N/A'}</p>
        <hr style="border: none; border-top: 1px solid #eaeaea;" />
        <p style="font-size: 12px; color: #7f8c8d;">Sent by apiRadar Uptime Monitor</p>
      </div>
    `;

    // Dispatch email to monitor owner (skip cleanly if SMTP is not configured)
    const userRes = await client.query('SELECT email FROM users WHERE id = $1', [endpoint.user_id]);
    const recipientEmail = userRes.rows[0]?.email || process.env.DEFAULT_ALERT_EMAIL;
    const smtpConfigured = Boolean(
      process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
    );

    const deliveryErrors = [];

    if (smtpConfigured) {
      await sendEmailNotification({ recipientEmail, subject, htmlContent }).catch((e) => {
        console.error('Email delivery error:', e.message);
        deliveryErrors.push(`email: ${e.message}`);
      });
    } else {
      console.log(
        '[Notification] SMTP credentials not configured (SMTP_HOST/SMTP_USER/SMTP_PASS); skipping email delivery.'
      );
    }

    // Dispatch webhook (if configured on endpoint or env)
    const webhookUrl = endpoint.webhook_url || process.env.DEFAULT_WEBHOOK_URL;
    if (webhookUrl) {
      await sendWebhookNotification(webhookUrl, {
        eventType,
        incidentId,
        endpointId,
        endpointName: endpoint.name,
        endpointUrl: endpoint.url,
        incidentType,
        status: incident.status,
        startedAt: incident.started_at,
        resolvedAt: incident.resolved_at,
        details: incident.details,
        timestamp,
      }).catch((e) => {
        console.error('Webhook delivery error:', e.message);
        deliveryErrors.push(`webhook: ${e.message}`);
      });
    }

    // Rethrow so BullMQ applies configured retry/backoff attempts
    if (deliveryErrors.length > 0) {
      throw new Error(`Notification delivery failed (${deliveryErrors.join('; ')})`);
    }

  } finally {
    client.release();
  }
};
