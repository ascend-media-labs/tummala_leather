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

export async function sendVerificationEmail({ to, name, token }) {
  const verifyUrl = `${env.frontendUrl}/verify-email?token=${encodeURIComponent(token)}`;
  return sendMail({
    to,
    subject: 'Verify your Tummala Group account',
    text: `Hello ${name}, verify your email by visiting: ${verifyUrl}`,
    html: `<p>Hello ${name},</p><p>Welcome to <strong>Tummala Group</strong>. Please verify your email address:</p><p><a href="${verifyUrl}">Verify Email</a></p>`,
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
