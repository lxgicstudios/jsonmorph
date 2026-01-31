# jsonmorph

Transform JSON like a pro. Query, reshape, flatten, diff, and convert JSON data. A jq alternative for Node.

## Installation

```bash
npm install -g @lxgicstudios/jsonmorph
```

Or use directly:

```bash
npx @lxgicstudios/jsonmorph query data.json ".users[*].name"
```

## Commands

### Query with path expressions

```bash
# Get nested value
jsonmorph query data.json ".config.database.host"

# Get all items in array
jsonmorph query data.json ".users[*].name"

# Get specific index
jsonmorph query data.json ".items[0]"

# Deep search (find key anywhere)
jsonmorph query data.json "..email"
```

### Flatten / Unflatten

```bash
# Flatten nested object to dot notation
jsonmorph flatten nested.json
# { "user.name": "John", "user.address.city": "NYC" }

# Unflatten back to nested
jsonmorph unflatten flat.json
```

### Diff two files

```bash
jsonmorph diff old.json new.json
```

Output:
```
+ Added:
  users[2].name

- Removed:
  config.debug

~ Changed:
  version: "1.0.0" → "2.0.0"
```

### Merge files

```bash
jsonmorph merge base.json overrides.json -o merged.json
```

### Pick / Omit keys

```bash
# Keep only specific keys
jsonmorph pick user.json name email

# Remove specific keys
jsonmorph omit user.json password ssn
```

### Transform structure

```bash
# Rename keys
jsonmorph transform data.json "id:_id,name:title"
```

### Validate against schema

```bash
jsonmorph validate data.json schema.json
```

### Minify / Prettify

```bash
jsonmorph minify data.json -o data.min.json
jsonmorph prettify data.min.json
```

## Path Syntax

| Syntax | Description |
|--------|-------------|
| `.key` | Access object property |
| `[0]` | Access array index |
| `[*]` | All array elements |
| `..key` | Deep search for key |

## Programmatic Usage

```javascript
const { query, flatten, diff, merge } = require('@lxgicstudios/jsonmorph');

// Query
const names = query(data, '.users[*].name');

// Flatten
const flat = flatten({ user: { name: 'John' } });
// { 'user.name': 'John' }

// Diff
const changes = diff(oldData, newData);

// Merge
const merged = merge(defaults, userConfig);
```

## Why jsonmorph?

- **Zero dependencies** - Pure JavaScript
- **Intuitive syntax** - Similar to jq but simpler
- **Powerful diffing** - See exactly what changed
- **Schema validation** - Catch errors early

---

**Built by [LXGIC Studios](https://lxgicstudios.com)**

🔗 [GitHub](https://github.com/lxgicstudios/jsonmorph) · [Twitter](https://x.com/lxgicstudios)
