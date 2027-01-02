import nodemailer from 'nodemailer';
import env from '../config/env.js';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!env.smtp.host || !env.smtp.user || !env.smtp.pass) {
    return null;
  }

  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
  });

  return transporter;
}

export async function sendMail({ to, subject, html, text, replyTo }) {
  const mailer = getTransporter();
  if (!mailer) {
    if (env.nodeEnv !== 'test') {
      console.log(`[MAIL:DEV] To: ${to} | Subject: ${subject}`);
    }
    return { delivered: false, preview: true };
  }

  const info = await mailer.sendMail({
    from: env.smtp.from,
    replyTo,
    to,
    subject,
    text,
    html,
  });

  return { delivered: true, messageId: info.messageId };
}

function formatInr(paise) {
  return `₹${Math.round(Number(paise || 0) / 100).toLocaleString('en-IN')}`;
}

export async function sendVerificationEmail({ to, name, token }) {
  const verifyUrl = `${env.frontendUrl}/verify-email?token=${encodeURIComponent(token)}`;
  return sendMail({
    to,
    subject: 'Welcome to Tummala Leather Atelier — Verify your email',
    text: `Hello ${name},\n\nWelcome to Tummala Group! Please verify your email address by visiting:\n${verifyUrl}\n\nThank you,\nTummala Leather Atelier`,
    html: `
      <div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;padding:24px;background:#fffaf5;color:#2c1810;border:1px solid #eadbc8;border-radius:12px;">
        <p style="font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#803b16;margin:0 0 8px;">Tummala Leather Atelier</p>
        <h2 style="margin:0 0 12px;font-size:22px;">Welcome, ${name}</h2>
        <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;margin:0 0 18px;">
          Thank you for registering with <strong>Tummala Group</strong>. Please verify your email address to complete your account setup.
        </p>
        <p style="margin:0 0 20px;">
          <a href="${verifyUrl}" style="display:inline-block;padding:11px 22px;background:#3a1d10;color:#ffffff;text-decoration:none;border-radius:999px;font-family:Arial,sans-serif;font-size:13px;font-weight:600;">Verify Email</a>
        </p>
        <p style="font-family:Arial,sans-serif;font-size:12px;color:#6c615b;margin:0;">
          If the button does not work, copy this link: <a href="${verifyUrl}" style="color:#803b16;">${verifyUrl}</a>
        </p>
      </div>
    `,
  });
}

export async function sendOrderEmail({ to, name, order, event = 'placed' }) {
  if (!to || !order) return { delivered: false, skipped: true };

  const isConfirmed = event === 'confirmed' || order.status === 'confirmed';
  const orderUrl = `${env.frontendUrl}/orders/${encodeURIComponent(String(order._id || ''))}`;
  const items = Array.isArray(order.items) ? order.items : [];
  const grandTotal = formatInr(order.pricing?.grandTotalPaise);
  const itemsText = items
    .map((item) => `- ${item.productName} x ${item.quantity} (${formatInr(item.lineTotalPaise)})`)
    .join('\n');
  const itemsHtml = items
    .map(
      (item) => `
        <tr>
          <td style="padding:8px 0;border-bottom:1px solid #efe3d4;font-family:Arial,sans-serif;font-size:13px;">
            <strong>${item.productName}</strong>${item.variantLabel ? ` <span style="color:#6c615b;">(${item.variantLabel})</span>` : ''}
          </td>
          <td style="padding:8px 0;border-bottom:1px solid #efe3d4;font-family:Arial,sans-serif;font-size:13px;text-align:center;">× ${item.quantity}</td>
          <td style="padding:8px 0;border-bottom:1px solid #efe3d4;font-family:Arial,sans-serif;font-size:13px;text-align:right;">${formatInr(item.lineTotalPaise)}</td>
        </tr>`
    )
    .join('');

  const subject = isConfirmed
    ? `Order Confirmed: ${order.orderNumber} — Tummala Group`
    : `Order Received: ${order.orderNumber} — Tummala Group`;

  const headline = isConfirmed ? 'Your Order is Confirmed' : 'Order Placed — Pending Payment';
  const intro = isConfirmed
    ? `Thank you for shopping with Tummala Group. Your order <strong>${order.orderNumber}</strong> is confirmed and being prepared.`
    : `We have received your order <strong>${order.orderNumber}</strong>. Complete your payment to confirm your order.`;

  const addr = order.shippingAddress || {};
  const addressLine = [addr.fullName, addr.line1, addr.city, addr.state, addr.pincode]
    .filter(Boolean)
    .join(', ');

  return sendMail({
    to,
    subject,
    text: `Hello ${name || addr.fullName || 'Customer'},\n\n${headline} (${order.orderNumber})\n\nItems:\n${itemsText}\n\nTotal: ${grandTotal}\nShipping To: ${addressLine}\n\nView your order: ${orderUrl}`,
    html: `
      <div style="font-family:Georgia,serif;max-width:580px;margin:0 auto;padding:24px;background:#fffaf5;color:#2c1810;border:1px solid #eadbc8;border-radius:12px;">
        <p style="font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#803b16;margin:0 0 8px;">Tummala Leather Atelier</p>
        <h2 style="margin:0 0 10px;font-size:22px;">${headline}</h2>
        <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;margin:0 0 16px;">
          Hello ${name || addr.fullName || 'Customer'},<br/>${intro}
        </p>
        <table style="width:100%;border-collapse:collapse;margin:0 0 14px;">
          <tbody>${itemsHtml}</tbody>
        </table>
        <p style="font-family:Arial,sans-serif;font-size:14px;margin:0 0 8px;"><strong>Total:</strong> ${grandTotal}</p>
        ${addressLine ? `<p style="font-family:Arial,sans-serif;font-size:13px;color:#5a463a;margin:0 0 18px;"><strong>Delivery Address:</strong> ${addressLine}</p>` : ''}
        <p style="margin:0;">
          <a href="${orderUrl}" style="display:inline-block;padding:11px 22px;background:#3a1d10;color:#ffffff;text-decoration:none;border-radius:999px;font-family:Arial,sans-serif;font-size:13px;font-weight:600;">View Order</a>
        </p>
      </div>
    `,
  });
}

export async function sendPasswordResetEmail({ to, name, token }) {
  const resetUrl = `${env.frontendUrl}/reset-password?token=${encodeURIComponent(token)}`;
  return sendMail({
    to,
    subject: 'Reset your Tummala Group password',
    text: `Hello ${name}, reset your password here (valid for 30 minutes): ${resetUrl}`,
    html: `<p>Hello ${name},</p><p>Click below to reset your password (valid for 30 minutes):</p><p><a href="${resetUrl}">Reset Password</a></p>`,
  });
}
