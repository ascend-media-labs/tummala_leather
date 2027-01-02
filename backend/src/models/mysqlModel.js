import crypto from 'node:crypto';
import { getPool } from '../config/db.js';
import ApiError from '../utils/ApiError.js';

const modelRegistry = new Map();

export function registerModel(name, model) {
  modelRegistry.set(name, model);
}

export function generateId() {
  return crypto.randomBytes(12).toString('hex');
}

function getByPath(obj, pathStr) {
  if (!obj || !pathStr) return undefined;
  const parts = pathStr.split('.');
  let cur = obj;
  for (const part of parts) {
    if (cur === null || cur === undefined) return undefined;
    if (Array.isArray(cur)) {
      return cur.map((item) => getByPath(item, parts.slice(parts.indexOf(part)).join('.')));
    }
    cur = cur[part];
  }
  return cur;
}

function setByPath(obj, pathStr, val) {
  const parts = pathStr.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i += 1) {
    const key = parts[i];
    if (!cur[key] || typeof cur[key] !== 'object') {
      cur[key] = {};
    }
    cur = cur[key];
  }
  cur[parts[parts.length - 1]] = val;
}

function deleteByPath(obj, pathStr) {
  const parts = pathStr.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i += 1) {
    cur = cur?.[parts[i]];
    if (!cur || typeof cur !== 'object') return;
  }
  delete cur[parts[parts.length - 1]];
}

function normalizeVal(v) {
  if (v === null || v === undefined) return v;
  if (v instanceof Date) return v.getTime();
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) {
    const ts = Date.parse(v);
    if (!Number.isNaN(ts)) return ts;
  }
  if (typeof v === 'object' && typeof v.toHexString === 'function') return v.toHexString();
  if (typeof v === 'object' && v._id && Object.keys(v).length === 1) return String(v._id);
  return v;
}

function valuesEqual(a, b) {
  const na = normalizeVal(a);
  const nb = normalizeVal(b);
  if (na === nb) return true;
  if (na !== null && nb !== null && typeof na !== 'object' && typeof nb !== 'object') {
    return String(na) === String(nb);
  }
  return false;
}

function evalExpr(doc, expr) {
  if (!expr || typeof expr !== 'object') return true;
  if (expr.$gte) {
    const [left, right] = expr.$gte;
    return Number(resolveExprOperand(doc, left) || 0) >= Number(resolveExprOperand(doc, right) || 0);
  }
  if (expr.$lte) {
    const [left, right] = expr.$lte;
    return Number(resolveExprOperand(doc, left) || 0) <= Number(resolveExprOperand(doc, right) || 0);
  }
  if (expr.$lt) {
    const [left, right] = expr.$lt;
    return Number(resolveExprOperand(doc, left) || 0) < Number(resolveExprOperand(doc, right) || 0);
  }
  if (expr.$gt) {
    const [left, right] = expr.$gt;
    return Number(resolveExprOperand(doc, left) || 0) > Number(resolveExprOperand(doc, right) || 0);
  }
  return true;
}

function resolveExprOperand(doc, operand) {
  if (typeof operand === 'string' && operand.startsWith('$')) {
    return getByPath(doc, operand.slice(1));
  }
  if (operand && typeof operand === 'object' && operand.$subtract) {
    const [a, b] = operand.$subtract;
    return Number(resolveExprOperand(doc, a) || 0) - Number(resolveExprOperand(doc, b) || 0);
  }
  return operand;
}

function matchCondition(val, cond) {
  if (cond === null) return val === null || val === undefined;
  if (cond instanceof RegExp) return typeof val === 'string' && cond.test(val);
  if (typeof cond !== 'object' || cond instanceof Date || typeof cond.toHexString === 'function') {
    if (Array.isArray(val)) return val.some((item) => valuesEqual(item, cond));
    return valuesEqual(val, cond);
  }

  const keys = Object.keys(cond);
  const isOperatorObj = keys.some((k) => k.startsWith('$'));
  if (!isOperatorObj) {
    return valuesEqual(val, cond);
  }

  for (const op of keys) {
    const target = cond[op];
    if (op === '$ne') {
      if (valuesEqual(val, target)) return false;
    } else if (op === '$in') {
      const list = Array.isArray(target) ? target : [];
      if (Array.isArray(val)) {
        if (!val.some((item) => list.some((t) => valuesEqual(item, t)))) return false;
      } else if (!list.some((t) => valuesEqual(val, t))) {
        return false;
      }
    } else if (op === '$nin') {
      const list = Array.isArray(target) ? target : [];
      if (list.some((t) => valuesEqual(val, t))) return false;
    } else if (op === '$gt') {
      if (val === undefined || val === null || !(normalizeVal(val) > normalizeVal(target))) return false;
    } else if (op === '$gte') {
      if (val === undefined || val === null || !(normalizeVal(val) >= normalizeVal(target))) return false;
    } else if (op === '$lt') {
      if (val === undefined || val === null || !(normalizeVal(val) < normalizeVal(target))) return false;
    } else if (op === '$lte') {
      if (val === undefined || val === null || !(normalizeVal(val) <= normalizeVal(target))) return false;
    } else if (op === '$exists') {
      const exists = val !== undefined && val !== null;
      if (Boolean(target) !== exists) return false;
    } else if (op === '$regex') {
      const regex = target instanceof RegExp ? target : new RegExp(target, cond.$options || '');
      if (typeof val !== 'string' || !regex.test(val)) return false;
    } else if (op === '$options') {
      // handled with $regex
    } else if (op === '$elemMatch') {
      if (!Array.isArray(val) || !val.some((item) => matchesFilter(item, target))) return false;
    }
  }
  return true;
}

export function matchesFilter(doc, filter = {}) {
  if (!filter || Object.keys(filter).length === 0) return true;

  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$or') {
      if (!Array.isArray(cond) || !cond.some((sub) => matchesFilter(doc, sub))) return false;
    } else if (key === '$and') {
      if (!Array.isArray(cond) || !cond.every((sub) => matchesFilter(doc, sub))) return false;
    } else if (key === '$expr') {
      if (!evalExpr(doc, cond)) return false;
    } else if (key === '$text') {
      const search = String(cond?.$search || '').toLowerCase();
      if (search && !JSON.stringify(doc).toLowerCase().includes(search)) return false;
    } else {
      const val = getByPath(doc, key);
      if (Array.isArray(val) && key.includes('.')) {
        if (!val.some((v) => matchCondition(v, cond))) return false;
      } else if (!matchCondition(val, cond)) {
        return false;
      }
    }
  }
  return true;
}

function applySelect(doc, selectStr) {
  if (!selectStr || !doc) return doc;
  const tokens = String(selectStr).trim().split(/\s+/).filter(Boolean);
  const exclusions = tokens.filter((t) => t.startsWith('-')).map((t) => t.slice(1));
  const inclusions = tokens.filter((t) => !t.startsWith('-') && !t.startsWith('+'));
  const explicitIncludes = tokens.filter((t) => t.startsWith('+')).map((t) => t.slice(1));

  if (inclusions.length > 0) {
    const out = { _id: doc._id, id: doc._id };
    for (const f of inclusions) {
      if (doc[f] !== undefined) out[f] = doc[f];
    }
    return out;
  }

  const out = { ...doc };
  for (const ex of exclusions) {
    if (!explicitIncludes.includes(ex)) {
      delete out[ex];
    }
  }
  return out;
}

function applyUpdateDoc(doc, update = {}, filter = {}) {
  const next = JSON.parse(JSON.stringify(doc));
  const hasOperators = Object.keys(update).some((k) => k.startsWith('$'));

  if (!hasOperators) {
    Object.assign(next, update);
  } else {
    if (update.$set) {
      for (const [k, v] of Object.entries(update.$set)) {
        setByPath(next, k, v);
      }
    }
    if (update.$unset) {
      for (const k of Object.keys(update.$unset)) {
        deleteByPath(next, k);
      }
    }
    if (update.$inc) {
      for (const [k, delta] of Object.entries(update.$inc)) {
        if (k.includes('.$.')) {
          const [arrField, subField] = k.split('.$.');
          const arr = next[arrField];
          if (Array.isArray(arr)) {
            const elemFilter = filter[arrField]?.$elemMatch || { sku: filter[`${arrField}.sku`] };
            const targetItem = arr.find((item) => matchesFilter(item, elemFilter));
            if (targetItem) {
              targetItem[subField] = Number(targetItem[subField] || 0) + Number(delta);
            }
          }
        } else {
          const cur = Number(getByPath(next, k) || 0);
          setByPath(next, k, cur + Number(delta));
        }
      }
    }
    if (update.$push) {
      for (const [k, val] of Object.entries(update.$push)) {
        const arr = Array.isArray(getByPath(next, k)) ? getByPath(next, k) : [];
        if (val && typeof val === 'object' && Array.isArray(val.$each)) {
          arr.push(...val.$each);
        } else {
          arr.push(val);
        }
        setByPath(next, k, arr);
      }
    }
    if (update.$pull) {
      for (const [k, cond] of Object.entries(update.$pull)) {
        const arr = getByPath(next, k);
        if (Array.isArray(arr)) {
          setByPath(
            next,
            k,
            arr.filter((item) => !matchesFilter(item, cond))
          );
        }
      }
    }
  }

  next.updatedAt = new Date().toISOString();
  return next;
}

function hydrateRow(row, ModelClass, hiddenFields = []) {
  const raw = typeof row.data === 'string' ? JSON.parse(row.data) : row.data;
  const doc = {
    ...raw,
    _id: row.id,
    id: row.id,
    createdAt: row.created_at ? new Date(row.created_at) : raw.createdAt ? new Date(raw.createdAt) : new Date(),
    updatedAt: row.updated_at ? new Date(row.updated_at) : raw.updatedAt ? new Date(raw.updatedAt) : new Date(),
  };
  return new ModelClass(doc, { fromDb: true, hiddenFields });
}

class MySqlQuery {
  constructor(model, mode, filter = {}) {
    this.model = model;
    this.mode = mode;
    this.filter = filter;
    this._select = '';
    this._sort = null;
    this._skip = 0;
    this._limit = null;
    this._lean = false;
    this._populates = [];
  }

  select(fields) {
    this._select = fields;
    return this;
  }

  sort(sortObj) {
    this._sort = sortObj;
    return this;
  }

  skip(n) {
    this._skip = Math.max(0, Number(n) || 0);
    return this;
  }

  limit(n) {
    this._limit = Math.max(0, Number(n) || 0);
    return this;
  }

  lean() {
    this._lean = true;
    return this;
  }

  session() {
    return this;
  }

  populate(path, select) {
    if (typeof path === 'string') {
      this._populates.push({ path, select });
    } else if (path && typeof path === 'object') {
      this._populates.push(path);
    }
    return this;
  }

  async exec() {
    const pool = getPool();
    if (!pool) {
      throw new ApiError(503, 'Database is not connected');
    }

    // Narrow exact lookups before hydration. Still apply the complete filter below,
    // including ownership, status and any other constraints.
    const table = this.model.tableName;
    let sql = `SELECT * FROM \`${table}\``;
    const params = [];
    if (typeof this.filter?._id === 'string') {
      sql += ' WHERE id = ?';
      params.push(this.filter._id);
    } else if (table === 'payments' && typeof this.filter?.razorpayOrderId === 'string') {
      sql += ' WHERE razorpay_order_id = ?';
      params.push(this.filter.razorpayOrderId);
    } else if (['payments', 'shipments', 'stock_reservations'].includes(table) &&
               typeof this.filter?.order === 'string') {
      sql += ' WHERE order_id = ?';
      params.push(this.filter.order);
    }
    const [rows] = await pool.query(sql, params);
    let docs = rows
      .map((r) => hydrateRow(r, this.model, this.model.hiddenFields))
      .filter((d) => matchesFilter(d, this.filter));

    if (this._sort) {
      const entries = Object.entries(this._sort);
      docs.sort((a, b) => {
        for (const [k, dir] of entries) {
          const av = normalizeVal(getByPath(a, k)) ?? 0;
          const bv = normalizeVal(getByPath(b, k)) ?? 0;
          if (av < bv) return dir >= 0 ? -1 : 1;
          if (av > bv) return dir >= 0 ? 1 : -1;
        }
        return 0;
      });
    }

    if (this._skip > 0) docs = docs.slice(this._skip);
    if (this._limit !== null) docs = docs.slice(0, this._limit);

    if (this.mode === 'one') {
      let item = docs[0] || null;
      if (!item) return null;
      item = await this._applyPopulates(item);
      item = this._applySelect(item);
      return this._lean ? { ...item } : new this.model(item, { fromDb: true });
    }

    if (this.mode === 'count') {
      return docs.length;
    }

    const populated = await Promise.all(docs.map((d) => this._applyPopulates(d)));
    return populated.map((d) => {
      const selected = this._applySelect(d);
      return this._lean ? { ...selected } : new this.model(selected, { fromDb: true });
    });
  }

  _applySelect(doc) {
    const hidden = this.model.hiddenFields || [];
    const tokens = String(this._select || '').trim().split(/\s+/).filter(Boolean);
    const explicitlyIncluded = tokens.filter((t) => t.startsWith('+')).map((t) => t.slice(1));
    let result = doc;

    if (this._select) {
      result = applySelect(result, this._select);
    }

    for (const field of hidden) {
      if (!explicitlyIncluded.includes(field)) {
        delete result[field];
      }
    }
    return result;
  }

  async _applyPopulates(doc) {
    for (const pop of this._populates) {
      const refName = this.model.refs?.[pop.path];
      if (!refName) continue;
      const RefModel = modelRegistry.get(refName);
      if (!RefModel) continue;

      if (pop.path.includes('.')) {
        const [arrKey, subKey] = pop.path.split('.');
        const arr = doc[arrKey];
        if (Array.isArray(arr)) {
          for (const entry of arr) {
            const refId = entry?.[subKey];
            if (refId && typeof refId !== 'object') {
              const found = await RefModel.findById(refId).select(pop.select || '').lean();
              if (found) entry[subKey] = found;
            }
          }
        }
      } else {
        const refId = doc[pop.path];
        if (refId && typeof refId !== 'object') {
          const found = await RefModel.findById(refId).select(pop.select || '').lean();
          if (found) doc[pop.path] = found;
        }
      }
    }
    return doc;
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }

  catch(reject) {
    return this.exec().catch(reject);
  }

  finally(cb) {
    return this.exec().finally(cb);
  }
}

export function createMySqlModel({
  name,
  tableName,
  defaults = {},
  hiddenFields = [],
  refs = {},
  extractColumns,
  prepareDoc,
  validateDoc,
}) {
  class Model {
    constructor(input = {}, options = {}) {
      const now = new Date();
      const base = typeof defaults === 'function' ? defaults() : JSON.parse(JSON.stringify(defaults));
      const merged = {
        ...base,
        ...input,
        _id: input._id ? String(input._id) : input.id ? String(input.id) : generateId(),
      };
      merged.id = merged._id;
      if (!merged.createdAt) merged.createdAt = now;
      if (!merged.updatedAt) merged.updatedAt = now;

      if (!options.fromDb && prepareDoc) {
        prepareDoc(merged);
      }
      Object.assign(this, merged);
    }

    toObject() {
      // Keep audit snapshots independent of subsequent edits to nested fields.
      return structuredClone({ ...this });
    }

    async validate() {
      if (validateDoc) {
        await validateDoc(this);
      }
    }

    async save() {
      const pool = getPool();
      if (!pool) throw new ApiError(503, 'Database is not connected');

      if (prepareDoc) prepareDoc(this);
      this.updatedAt = new Date();
      if (!this.createdAt) this.createdAt = this.updatedAt;

      const id = String(this._id || this.id || generateId());
      this._id = id;
      this.id = id;

      const cols = extractColumns ? extractColumns(this) : {};
      const payload = { ...this };
      delete payload._id;
      delete payload.id;

      // Preserve hiddenFields (e.g., passwordHash, mfaSecret) if this instance was loaded without +select
      if (hiddenFields.length > 0 && hiddenFields.some((f) => payload[f] === undefined)) {
        try {
          const [existingRows] = await pool.query(
            `SELECT data FROM \`${tableName}\` WHERE id = ? LIMIT 1`,
            [id]
          );
          if (existingRows?.[0]?.data) {
            const existingData =
              typeof existingRows[0].data === 'string'
                ? JSON.parse(existingRows[0].data)
                : existingRows[0].data;
            for (const f of hiddenFields) {
              if (payload[f] === undefined && existingData?.[f] !== undefined) {
                payload[f] = existingData[f];
              }
            }
          }
        } catch {
          // ignore if row doesn't exist yet
        }
      }

      const allCols = {
        id,
        ...cols,
        data: JSON.stringify(payload),
        created_at: new Date(this.createdAt),
        updated_at: new Date(this.updatedAt),
      };

      const colNames = Object.keys(allCols);
      const placeholders = colNames.map(() => '?').join(', ');
      const updateClause = colNames
        .filter((c) => c !== 'id' && c !== 'created_at')
        .map((c) => `\`${c}\` = VALUES(\`${c}\`)`)
        .join(', ');

      try {
        await pool.query(
          `INSERT INTO \`${tableName}\` (${colNames.map((c) => `\`${c}\``).join(', ')}) VALUES (${placeholders}) ON DUPLICATE KEY UPDATE ${updateClause}`,
          Object.values(allCols)
        );
      } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          throw new ApiError(409, 'Duplicate value violates unique constraint');
        }
        throw err;
      }

      return this;
    }
  }

  Model.modelName = name;
  Model.tableName = tableName;
  Model.hiddenFields = hiddenFields;
  Model.refs = refs;

  Model.find = (filter = {}) => new MySqlQuery(Model, 'many', filter);
  Model.findOne = (filter = {}) => new MySqlQuery(Model, 'one', filter);
  Model.findById = (id) => new MySqlQuery(Model, 'one', { _id: String(id) });
  Model.countDocuments = (filter = {}) => new MySqlQuery(Model, 'count', filter);

  Model.create = async (input) => {
    if (Array.isArray(input)) {
      const created = [];
      for (const item of input) {
        const inst = new Model(item);
        await inst.save();
        created.push(inst);
      }
      return created;
    }
    const inst = new Model(input);
    await inst.save();
    return inst;
  };

  Model.findOneAndUpdate = async (filter, update, options = {}) => {
    const existing = await Model.findOne(filter).select(hiddenFields.map((f) => `+${f}`).join(' '));
    if (!existing) {
      if (!options.upsert) return null;
      const baseDoc = {};
      for (const [k, v] of Object.entries(filter || {})) {
        if (!k.startsWith('$') && (typeof v !== 'object' || v === null)) {
          baseDoc[k] = v;
        }
      }
      const next = applyUpdateDoc(baseDoc, update, filter);
      const created = new Model(next);
      await created.save();
      return created;
    }
    const next = applyUpdateDoc(existing, update, filter);
    const updated = new Model(next, { fromDb: true });
    await updated.save();
    return updated;
  };

  Model.findByIdAndUpdate = (id, update, options = {}) =>
    Model.findOneAndUpdate({ _id: String(id) }, update, options);

  Model.updateOne = async (filter, update) => {
    const existing = await Model.findOne(filter).select(hiddenFields.map((f) => `+${f}`).join(' '));
    if (!existing) return { modifiedCount: 0 };
    const next = applyUpdateDoc(existing, update, filter);
    const updated = new Model(next, { fromDb: true });
    await updated.save();
    return { modifiedCount: 1 };
  };

  Model.updateMany = async (filter, update) => {
    const matches = await Model.find(filter).select(hiddenFields.map((f) => `+${f}`).join(' '));
    for (const item of matches) {
      const next = applyUpdateDoc(item, update, filter);
      const updated = new Model(next, { fromDb: true });
      await updated.save();
    }
    return { modifiedCount: matches.length };
  };

  Model.findByIdAndDelete = async (id) => {
    const pool = getPool();
    if (!pool) throw new ApiError(503, 'Database is not connected');
    const existing = await Model.findById(id);
    if (!existing) return null;
    await pool.query(`DELETE FROM \`${tableName}\` WHERE id = ?`, [String(id)]);
    return existing;
  };

  Model.deleteMany = async (filter = {}) => {
    const pool = getPool();
    if (!pool) throw new ApiError(503, 'Database is not connected');
    const matches = await Model.find(filter);
    for (const item of matches) {
      await pool.query(`DELETE FROM \`${tableName}\` WHERE id = ?`, [String(item._id)]);
    }
    return { deletedCount: matches.length };
  };

  Model.aggregate = async (pipeline = []) => {
    let docs = await Model.find({}).lean();
    for (const stage of pipeline) {
      if (stage.$match) {
        docs = docs.filter((d) => matchesFilter(d, stage.$match));
      } else if (stage.$unwind) {
        const pathKey = String(stage.$unwind).replace(/^\$/, '');
        const expanded = [];
        for (const d of docs) {
          const arr = getByPath(d, pathKey);
          if (Array.isArray(arr)) {
            for (const el of arr) {
              expanded.push({ ...d, [pathKey]: el });
            }
          }
        }
        docs = expanded;
      } else if (stage.$group) {
        const groups = new Map();
        const idSpec = stage.$group._id;
        for (const d of docs) {
          let groupKey = 'all';
          if (typeof idSpec === 'string' && idSpec.startsWith('$')) {
            groupKey = getByPath(d, idSpec.slice(1));
          } else if (idSpec && typeof idSpec === 'object' && idSpec.$dateToString) {
            const dt = new Date(getByPath(d, idSpec.$dateToString.date.slice(1)));
            groupKey = Number.isNaN(dt.getTime()) ? 'unknown' : dt.toISOString().slice(0, 7);
          }
          const mapKey = JSON.stringify(groupKey);
          if (!groups.has(mapKey)) {
            const init = { _id: groupKey };
            for (const [field, op] of Object.entries(stage.$group)) {
              if (field !== '_id') init[field] = 0;
            }
            groups.set(mapKey, init);
          }
          const acc = groups.get(mapKey);
          for (const [field, op] of Object.entries(stage.$group)) {
            if (field === '_id') continue;
            if (op.$sum === 1) {
              acc[field] += 1;
            } else if (typeof op.$sum === 'string' && op.$sum.startsWith('$')) {
              acc[field] += Number(getByPath(d, op.$sum.slice(1)) || 0);
            } else if (op.$first && typeof op.$first === 'string' && op.$first.startsWith('$')) {
              if (!acc[field]) acc[field] = getByPath(d, op.$first.slice(1));
            }
          }
        }
        docs = Array.from(groups.values());
      } else if (stage.$sort) {
        const entries = Object.entries(stage.$sort);
        docs.sort((a, b) => {
          for (const [k, dir] of entries) {
            const av = getByPath(a, k) ?? 0;
            const bv = getByPath(b, k) ?? 0;
            if (av < bv) return dir >= 0 ? -1 : 1;
            if (av > bv) return dir >= 0 ? 1 : -1;
          }
          return 0;
        });
      } else if (stage.$limit) {
        docs = docs.slice(0, stage.$limit);
      }
    }
    return docs;
  };

  registerModel(name, Model);
  return Model;
}
