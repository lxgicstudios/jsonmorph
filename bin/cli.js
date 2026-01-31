#!/usr/bin/env node

const fs = require('fs');
const {
  query, flatten, unflatten, diff, merge,
  pick, omit, transform, validate, minify, prettify
} = require('../src/index');

const args = process.argv.slice(2);
const command = args[0];

const HELP = `
jsonmorph - JSON Transformation Tool

COMMANDS
  query <file> <path>           Extract data using path expression
  flatten <file>                Flatten nested objects
  unflatten <file>              Unflatten dot-notation keys
  diff <file1> <file2>          Show differences between JSON files
  merge <file1> <file2>         Deep merge JSON files
  pick <file> <keys...>         Pick specific keys
  omit <file> <keys...>         Omit specific keys
  transform <file> <mapping>    Transform structure
  validate <file> <schema>      Validate against JSON schema
  minify <file>                 Minify JSON
  prettify <file>               Prettify JSON

PATH SYNTAX
  .key          Access object key
  [0]           Access array index
  [*]           All array elements
  ..key         Deep search for key

OPTIONS
  -o, --output <file>    Output file (default: stdout)
  -c, --compact          Compact output (no pretty print)
  -h, --help             Show help

EXAMPLES
  jsonmorph query data.json ".users[*].name"
  jsonmorph flatten nested.json
  jsonmorph diff old.json new.json
  jsonmorph pick config.json host port database
  jsonmorph transform data.json "id:_id,name:title"

LXGIC Studios | https://lxgicstudios.com
`;

function getOption(flag, short) {
  const idx = args.indexOf(flag);
  const shortIdx = args.indexOf(short);
  const i = idx !== -1 ? idx : shortIdx;
  return i !== -1 && args[i + 1] ? args[i + 1] : null;
}

function readJSON(file) {
  const content = file === '-' 
    ? fs.readFileSync(0, 'utf-8')
    : fs.readFileSync(file, 'utf-8');
  return JSON.parse(content);
}

function output(data, compact = false) {
  const outputFile = getOption('--output', '-o');
  const isCompact = compact || args.includes('-c') || args.includes('--compact');
  const json = isCompact ? JSON.stringify(data) : JSON.stringify(data, null, 2);
  
  if (outputFile) {
    fs.writeFileSync(outputFile, json);
    console.error(`✓ Written to ${outputFile}`);
  } else {
    console.log(json);
  }
}

async function main() {
  if (!command || command === '-h' || command === '--help' || command === 'help') {
    console.log(HELP);
    process.exit(0);
  }

  try {
    switch (command) {
      case 'query': {
        const [, file, path] = args;
        if (!file || !path) {
          console.error('Usage: jsonmorph query <file> <path>');
          process.exit(1);
        }
        const data = readJSON(file);
        const result = query(data, path);
        output(result);
        break;
      }

      case 'flatten': {
        const [, file] = args;
        if (!file) {
          console.error('Usage: jsonmorph flatten <file>');
          process.exit(1);
        }
        const data = readJSON(file);
        output(flatten(data));
        break;
      }

      case 'unflatten': {
        const [, file] = args;
        if (!file) {
          console.error('Usage: jsonmorph unflatten <file>');
          process.exit(1);
        }
        const data = readJSON(file);
        output(unflatten(data));
        break;
      }

      case 'diff': {
        const [, file1, file2] = args;
        if (!file1 || !file2) {
          console.error('Usage: jsonmorph diff <file1> <file2>');
          process.exit(1);
        }
        const data1 = readJSON(file1);
        const data2 = readJSON(file2);
        const result = diff(data1, data2);
        
        if (result.added.length === 0 && result.removed.length === 0 && result.changed.length === 0) {
          console.log('No differences found');
        } else {
          if (result.added.length) {
            console.log('\n+ Added:');
            result.added.forEach(p => console.log(`  ${p}`));
          }
          if (result.removed.length) {
            console.log('\n- Removed:');
            result.removed.forEach(p => console.log(`  ${p}`));
          }
          if (result.changed.length) {
            console.log('\n~ Changed:');
            result.changed.forEach(c => console.log(`  ${c.path}: ${JSON.stringify(c.from)} → ${JSON.stringify(c.to)}`));
          }
        }
        break;
      }

      case 'merge': {
        const [, file1, file2] = args;
        if (!file1 || !file2) {
          console.error('Usage: jsonmorph merge <file1> <file2>');
          process.exit(1);
        }
        const data1 = readJSON(file1);
        const data2 = readJSON(file2);
        output(merge(data1, data2));
        break;
      }

      case 'pick': {
        const [, file, ...keys] = args.filter(a => !a.startsWith('-'));
        if (!file || keys.length === 0) {
          console.error('Usage: jsonmorph pick <file> <key1> <key2> ...');
          process.exit(1);
        }
        const data = readJSON(file);
        output(pick(data, keys));
        break;
      }

      case 'omit': {
        const [, file, ...keys] = args.filter(a => !a.startsWith('-'));
        if (!file || keys.length === 0) {
          console.error('Usage: jsonmorph omit <file> <key1> <key2> ...');
          process.exit(1);
        }
        const data = readJSON(file);
        output(omit(data, keys));
        break;
      }

      case 'transform': {
        const [, file, mapping] = args;
        if (!file || !mapping) {
          console.error('Usage: jsonmorph transform <file> "old:new,old2:new2"');
          process.exit(1);
        }
        const data = readJSON(file);
        output(transform(data, mapping));
        break;
      }

      case 'validate': {
        const [, file, schemaFile] = args;
        if (!file || !schemaFile) {
          console.error('Usage: jsonmorph validate <file> <schema.json>');
          process.exit(1);
        }
        const data = readJSON(file);
        const schema = readJSON(schemaFile);
        const errors = validate(data, schema);
        
        if (errors.length === 0) {
          console.log('✓ Valid');
        } else {
          console.log('✗ Validation errors:');
          errors.forEach(e => console.log(`  - ${e}`));
          process.exit(1);
        }
        break;
      }

      case 'minify': {
        const [, file] = args;
        if (!file) {
          console.error('Usage: jsonmorph minify <file>');
          process.exit(1);
        }
        const data = readJSON(file);
        output(data, true);
        break;
      }

      case 'prettify': {
        const [, file] = args;
        if (!file) {
          console.error('Usage: jsonmorph prettify <file>');
          process.exit(1);
        }
        const data = readJSON(file);
        output(data, false);
        break;
      }

      default:
        console.error(`Unknown command: ${command}`);
        console.log('Run "jsonmorph --help" for usage');
        process.exit(1);
    }

  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}

main();
