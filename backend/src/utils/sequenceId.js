const memoryCounters = new Map();

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function formatSequenceId(prefix, seq) {
  return `${prefix}-${String(seq).padStart(3, '0')}`;
}

export function getNextMemorySequenceId(prefix) {
  const next = (memoryCounters.get(prefix) || 0) + 1;
  memoryCounters.set(prefix, next);
  return formatSequenceId(prefix, next);
}

/**
 * Generates the next sequential ID (e.g. TG-ORD-001, TG-ORD-002) by inspecting
 * existing records in `model` for `field` matching `<prefix>-<digits>`.
 * Works across both Mongoose and the custom MySQL model wrapper.
 */
export async function getNextSequenceId({ model, field, prefix }) {
  const pattern = new RegExp(`^${escapeRegex(prefix)}-(\\d+)$`, 'i');
  let maxSeq = 0;

  if (model && typeof model.find === 'function') {
    try {
      const rows = await model.find({}).select(field).lean();
      for (const row of rows || []) {
        const val = row?.[field];
        if (typeof val !== 'string') continue;
        const match = val.trim().match(pattern);
        if (match) {
          const num = Number.parseInt(match[1], 10);
          if (Number.isFinite(num) && num > maxSeq) {
            maxSeq = num;
          }
        }
      }
    } catch {
      // Fallback to in-memory sequence when DB is not connected (e.g., unit tests)
    }
  }

  const memMax = memoryCounters.get(prefix) || 0;
  const next = Math.max(maxSeq, memMax) + 1;
  memoryCounters.set(prefix, next);
  return formatSequenceId(prefix, next);
}
