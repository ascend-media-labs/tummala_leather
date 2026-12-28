import axios from 'axios';

/**
 * Official WhatsApp Business Cloud API helper (consent-based transactional messages only).
 * Never uses unofficial automation.
 */
export async function sendWhatsAppTemplateMessage({
  toPhone,
  templateName,
  languageCode = 'en',
  components = [],
  consent = false,
}) {
  if (!consent) {
    return { sent: false, reason: 'no_user_consent' };
  }

  const token = process.env.WHATSAPP_CLOUD_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!token || !phoneNumberId) {
    return { sent: false, reason: 'whatsapp_cloud_not_configured' };
  }

  const normalizedPhone = String(toPhone || '').replace(/\D/g, '');
  const e164Phone = normalizedPhone.length === 10 ? `91${normalizedPhone}` : normalizedPhone;

  const res = await axios.post(
    `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
    {
      messaging_product: 'whatsapp',
      to: e164Phone,
      type: 'template',
      template: {
        name: templateName,
        language: { code: languageCode },
        ...(components.length ? { components } : {}),
      },
    },
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      timeout: 8000,
    }
  );

  return { sent: true, messageId: res.data?.messages?.[0]?.id };
}
