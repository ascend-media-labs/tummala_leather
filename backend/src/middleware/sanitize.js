function sanitizeValue(value) {
  if (typeof value === 'string') {
    return value.replace(/\0/g, '');
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value && typeof value === 'object' && value.constructor === Object) {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = sanitizeValue(val);
    }
    return clean;
  }
  return value;
}

function sanitizeInPlace(target) {
  if (!target || typeof target !== 'object') return;
  for (const key of Object.keys(target)) {
    if (key.startsWith('$') || key.includes('.')) {
      delete target[key];
    } else {
      target[key] = sanitizeValue(target[key]);
    }
  }
}

export const sanitizeRequest = (req, _res, next) => {
  if (req.body && !Buffer.isBuffer(req.body)) {
    sanitizeInPlace(req.body);
  }
  if (req.query) {
    sanitizeInPlace(req.query);
  }
  if (req.params) {
    sanitizeInPlace(req.params);
  }
  next();
};
