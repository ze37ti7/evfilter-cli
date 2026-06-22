import { pathToFileURL } from 'node:url';
import { buildFilters, parseBlockRange } from './filter.ts';

export interface CliOptions {
  range: string;
  topics: string[];
  address?: string;
  chunkSize: number;
  format: 'jsonl' | 'json';
}

const USAGE = `usage: evfilter <from>-<to> [options]

Options:
  --topic <hex>      topic filter, repeatable
  --address <hex>    contract address, 40 hex characters
  --chunk <n>        maximum blocks per filter (default 1000)
  --format <name>    jsonl or json (default jsonl)
  -h, --help         show this help
`;

export function parseArgs(argv: string[]): CliOptions | null {
  const topics: string[] = [];
  let range: string | undefined;
  let address: string | undefined;
  let chunkSize = 1000;
  let format: 'jsonl' | 'json' = 'jsonl';

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '-h' || arg === '--help') {
      return null;
    }
    if (arg === '--topic') {
      const value = argv[index + 1];
      if (value === undefined) {
        throw new Error('--topic requires a value');
      }
      topics.push(value);
      index += 1;
      continue;
    }
    if (arg === '--address') {
      const value = argv[index + 1];
      if (value === undefined) {
        throw new Error('--address requires a value');
      }
      address = value;
      index += 1;
      continue;
    }
    if (arg === '--chunk') {
      const value = argv[index + 1];
      if (value === undefined) {
        throw new Error('--chunk requires a value');
      }
      const parsed = Number.parseInt(value, 10);
      if (!Number.isSafeInteger(parsed) || parsed <= 0) {
        throw new Error('--chunk must be a positive integer');
      }
      chunkSize = parsed;
      index += 1;
      continue;
    }
    if (arg === '--format') {
      const value = argv[index + 1];
      if (value !== 'jsonl' && value !== 'json') {
        throw new Error('--format must be jsonl or json');
      }
      format = value;
      index += 1;
      continue;
    }
    if (arg.startsWith('--')) {
      throw new Error(`unknown option: ${arg}`);
    }
    if (range !== undefined) {
      throw new Error(`unexpected argument: ${arg}`);
    }
    range = arg;
  }

  if (range === undefined) {
    throw new Error('missing block range');
  }
  return { range, topics, address, chunkSize, format };
}

export function run(
  argv: string[],
  stdout: (text: string) => void,
  stderr: (text: string) => void,
): number {
  try {
    const options = parseArgs(argv);
    if (options === null) {
      stdout(USAGE);
      return 0;
    }
    const range = parseBlockRange(options.range);
    const filters = buildFilters(range, {
      chunkSize: options.chunkSize,
      topics: options.topics,
      address: options.address,
    });
    if (options.format === 'json') {
      stdout(`${JSON.stringify(filters)}\n`);
    } else {
      for (const filter of filters) {
        stdout(`${JSON.stringify(filter)}\n`);
      }
    }
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    stderr(`evfilter: ${message}\n`);
    return 2;
  }
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const code = run(
    process.argv.slice(2),
    (text) => process.stdout.write(text),
    (text) => process.stderr.write(text),
  );
  process.exitCode = code;
}
