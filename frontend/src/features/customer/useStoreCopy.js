import { createContext, useContext } from 'react';
import defaults from './storefrontFields.json';

export const StorefrontContext = createContext(null);

export function fieldError(key, value, original) {
  if (typeof original === 'boolean') return typeof value === 'boolean' ? '' : 'Choose on or off';
  if (typeof value !== 'string' || !value.trim() || value.length > 3000)
    return 'Enter 1 to 3000 characters';
  if (/^color[A-Z]/.test(key) && !/^#[a-f0-9]{6}$/i.test(value)) return 'Use a six-digit hex color';
  if (key.startsWith('route') || key.startsWith('image')) {
    const local = /^\/(?!\/)/.test(value);
    if (/[\s\\"'<>]/.test(value)) return 'Remove spaces or invalid URL characters';
    if (!local && key.startsWith('route')) return 'Use a store path starting with /';
    if (!local && !/^https:\/\/[^/]+/i.test(value))
      return 'Use an HTTPS image URL or a local /images/ path';
    try {
      new URL(value, 'https://example.com');
    } catch {
      return 'Invalid URL';
    }
  }
  return '';
}

export function resolveCopy(group, overrides) {
  const fields = defaults[group];
  if (!overrides) return fields;
  const result = { ...fields };
  for (const [key, value] of Object.entries(overrides)) {
    if (Object.hasOwn(fields, key) && !fieldError(key, value, fields[key])) result[key] = value;
  }
  return result;
}

export function useStoreCopy(group) {
  const cms = useContext(StorefrontContext);
  return resolveCopy(group, cms?.storefrontContent?.[group]);
}
