const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'currentpassword',
  'newpassword',
  'token',
  'accesstoken',
  'refreshtoken',
  'csrftoken',
  'secret',
  'key_secret',
  'razorpay_signature',
  'authorization',
  'cookie',
  'set-cookie',
  'mfasecret',
  'mfacode',
  'otp',
]);

export function redactSensitiveData(input, depth = 0) {
  if (depth > 6 || input === null || input === undefined) return input;
  if (typeof input !== 'object') return input;
  if (Array.isArray(input)) {
    return input.map((item) => redactSensitiveData(item, depth + 1));
  }

  const output = {};
  for (const [key, value] of Object.entries(input)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      output[key] = '[REDACTED]';
    } else if (value && typeof value === 'object') {
      output[key] = redactSensitiveData(value, depth + 1);
    } else {
      output[key] = value;
    }
  }
  return output;
}
