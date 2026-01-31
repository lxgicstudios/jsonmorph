/**
 * Query JSON using path expression
 * Supports: .key, [0], [*], ..key
 */
function query(data, path) {
  if (!path || path === '.') return data;

  const tokens = tokenizePath(path);
  let current = [data];

  for (const token of tokens) {
    const next = [];
    
    for (const item of current) {
      if (token.type === 'key') {
        if (item && typeof item === 'object' && token.value in item) {
          next.push(item[token.value]);
        }
      } else if (token.type === 'index') {
        if (Array.isArray(item) && item[token.value] !== undefined) {
          next.push(item[token.value]);
        }
      } else if (token.type === 'wildcard') {
        if (Array.isArray(item)) {
          next.push(...item);
        } else if (item && typeof item === 'object') {
          next.push(...Object.values(item));
        }
      } else if (token.type === 'deep') {
        const found = deepSearch(item, token.value);
        next.push(...found);
      }
    }
    
    current = next;
  }

  return current.length === 1 ? current[0] : current;
}

function tokenizePath(path) {
  const tokens = [];
  let i = 0;

  while (i < path.length) {
    if (path[i] === '.') {
      if (path[i + 1] === '.') {
        // Deep search
        i += 2;
        let key = '';
        while (i < path.length && path[i] !== '.' && path[i] !== '[') {
          key += path[i++];
        }
        if (key) tokens.push({ type: 'deep', value: key });
      } else {
        i++;
        let key = '';
        while (i < path.length && path[i] !== '.' && path[i] !== '[') {
          key += path[i++];
        }
        if (key) tokens.push({ type: 'key', value: key });
      }
    } else if (path[i] === '[') {
      i++;
      if (path[i] === '*') {
        tokens.push({ type: 'wildcard' });
        i += 2; // skip *]
      } else {
        let idx = '';
        while (i < path.length && path[i] !== ']') {
          idx += path[i++];
        }
        i++; // skip ]
        tokens.push({ type: 'index', value: parseInt(idx) });
      }
    } else {
      i++;
    }
  }

  return tokens;
}

function deepSearch(obj, key, results = []) {
  if (!obj || typeof obj !== 'object') return results;

  if (key in obj) {
    results.push(obj[key]);
  }

  for (const value of Object.values(obj)) {
    if (value && typeof value === 'object') {
      deepSearch(value, key, results);
    }
  }

  return results;
}

/**
 * Flatten nested object to dot notation
 */
function flatten(obj, prefix = '', result = {}) {
  for (const [key, value] of Object.entries(obj)) {
    const newKey = prefix ? `${prefix}.${key}` : key;
    
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      flatten(value, newKey, result);
    } else if (Array.isArray(value)) {
      value.forEach((item, i) => {
        if (item && typeof item === 'object') {
          flatten(item, `${newKey}[${i}]`, result);
        } else {
          result[`${newKey}[${i}]`] = item;
        }
      });
    } else {
      result[newKey] = value;
    }
  }
  return result;
}

/**
 * Unflatten dot notation to nested object
 */
function unflatten(obj) {
  const result = {};

  for (const [key, value] of Object.entries(obj)) {
    const parts = key.split(/\.|\[|\]/).filter(Boolean);
    let current = result;

    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      const nextPart = parts[i + 1];
      const isNextArray = /^\d+$/.test(nextPart);

      if (!(part in current)) {
        current[part] = isNextArray ? [] : {};
      }
      current = current[part];
    }

    current[parts[parts.length - 1]] = value;
  }

  return result;
}

/**
 * Diff two JSON objects
 */
function diff(obj1, obj2, path = '') {
  const result = { added: [], removed: [], changed: [] };

  const flat1 = flatten(obj1);
  const flat2 = flatten(obj2);

  const keys1 = new Set(Object.keys(flat1));
  const keys2 = new Set(Object.keys(flat2));

  // Added in obj2
  for (const key of keys2) {
    if (!keys1.has(key)) {
      result.added.push(key);
    }
  }

  // Removed from obj1
  for (const key of keys1) {
    if (!keys2.has(key)) {
      result.removed.push(key);
    }
  }

  // Changed
  for (const key of keys1) {
    if (keys2.has(key) && JSON.stringify(flat1[key]) !== JSON.stringify(flat2[key])) {
      result.changed.push({
        path: key,
        from: flat1[key],
        to: flat2[key]
      });
    }
  }

  return result;
}

/**
 * Deep merge objects
 */
function merge(obj1, obj2) {
  const result = JSON.parse(JSON.stringify(obj1));

  function deepMerge(target, source) {
    for (const [key, value] of Object.entries(source)) {
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        if (!target[key] || typeof target[key] !== 'object') {
          target[key] = {};
        }
        deepMerge(target[key], value);
      } else {
        target[key] = value;
      }
    }
  }

  deepMerge(result, obj2);
  return result;
}

/**
 * Pick specific keys from object
 */
function pick(obj, keys) {
  if (Array.isArray(obj)) {
    return obj.map(item => pick(item, keys));
  }

  const result = {};
  for (const key of keys) {
    if (key in obj) {
      result[key] = obj[key];
    }
  }
  return result;
}

/**
 * Omit specific keys from object
 */
function omit(obj, keys) {
  if (Array.isArray(obj)) {
    return obj.map(item => omit(item, keys));
  }

  const result = { ...obj };
  for (const key of keys) {
    delete result[key];
  }
  return result;
}

/**
 * Transform object structure
 * mapping: "oldKey:newKey,oldKey2:newKey2"
 */
function transform(obj, mapping) {
  const map = {};
  mapping.split(',').forEach(pair => {
    const [from, to] = pair.split(':').map(s => s.trim());
    if (from && to) map[from] = to;
  });

  function transformObj(item) {
    if (Array.isArray(item)) {
      return item.map(transformObj);
    }
    if (!item || typeof item !== 'object') {
      return item;
    }

    const result = {};
    for (const [key, value] of Object.entries(item)) {
      const newKey = map[key] || key;
      result[newKey] = transformObj(value);
    }
    return result;
  }

  return transformObj(obj);
}

/**
 * Simple JSON schema validation
 */
function validate(data, schema, path = '', errors = []) {
  const { type, properties, required, items, minimum, maximum, minLength, maxLength, pattern, enum: enumValues } = schema;

  // Type check
  if (type) {
    const actualType = Array.isArray(data) ? 'array' : typeof data;
    if (type === 'integer' && (!Number.isInteger(data))) {
      errors.push(`${path || 'root'}: expected integer, got ${actualType}`);
    } else if (type !== 'integer' && actualType !== type) {
      errors.push(`${path || 'root'}: expected ${type}, got ${actualType}`);
    }
  }

  // Required properties
  if (required && Array.isArray(required)) {
    for (const prop of required) {
      if (!(prop in data)) {
        errors.push(`${path || 'root'}: missing required property "${prop}"`);
      }
    }
  }

  // Object properties
  if (properties && typeof data === 'object' && !Array.isArray(data)) {
    for (const [key, propSchema] of Object.entries(properties)) {
      if (key in data) {
        validate(data[key], propSchema, path ? `${path}.${key}` : key, errors);
      }
    }
  }

  // Array items
  if (items && Array.isArray(data)) {
    data.forEach((item, i) => {
      validate(item, items, `${path}[${i}]`, errors);
    });
  }

  // Number constraints
  if (typeof data === 'number') {
    if (minimum !== undefined && data < minimum) {
      errors.push(`${path}: ${data} is less than minimum ${minimum}`);
    }
    if (maximum !== undefined && data > maximum) {
      errors.push(`${path}: ${data} is greater than maximum ${maximum}`);
    }
  }

  // String constraints
  if (typeof data === 'string') {
    if (minLength !== undefined && data.length < minLength) {
      errors.push(`${path}: length ${data.length} is less than minLength ${minLength}`);
    }
    if (maxLength !== undefined && data.length > maxLength) {
      errors.push(`${path}: length ${data.length} is greater than maxLength ${maxLength}`);
    }
    if (pattern && !new RegExp(pattern).test(data)) {
      errors.push(`${path}: does not match pattern "${pattern}"`);
    }
  }

  // Enum
  if (enumValues && !enumValues.includes(data)) {
    errors.push(`${path}: must be one of [${enumValues.join(', ')}]`);
  }

  return errors;
}

module.exports = {
  query,
  flatten,
  unflatten,
  diff,
  merge,
  pick,
  omit,
  transform,
  validate
};
