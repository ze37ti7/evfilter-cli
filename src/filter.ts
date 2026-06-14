export interface BlockRange {
  fromBlock: number;
  toBlock: number;
}

export interface LogFilter {
  fromBlock: string;
  toBlock: string;
  topics?: string[];
  address?: string;
}

export interface BuildOptions {
  chunkSize?: number;
  topics?: string[];
  address?: string;
}

const TOPIC_PATTERN = /^0x[0-9a-fA-F]+$/;
const ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/;

export function parseBlockRange(input: string): BlockRange {
  const text = input.trim();
  const match = /^(\d+)(?:-(\d+))?$/.exec(text);
  if (match === null) {
    throw new Error('block range must be <from>-<to> or a single block');
  }
  const fromBlock = Number.parseInt(match[1], 10);
  const toBlock = match[2] === undefined ? fromBlock : Number.parseInt(match[2], 10);
  if (!Number.isSafeInteger(fromBlock) || !Number.isSafeInteger(toBlock)) {
    throw new Error('block numbers must be safe integers');
  }
  if (fromBlock < 0 || toBlock < 0) {
    throw new Error('block numbers must be non-negative');
  }
  if (toBlock < fromBlock) {
    throw new Error('block range end must not be before start');
  }
  return { fromBlock, toBlock };
}

export function parseTopics(values: string[]): string[] {
  return values.map((value) => {
    const topic = value.trim();
    if (!TOPIC_PATTERN.test(topic)) {
      throw new Error(`invalid topic: ${value}`);
    }
    return topic.toLowerCase();
  });
}

export function parseAddress(value: string): string {
  const address = value.trim();
  if (!ADDRESS_PATTERN.test(address)) {
    throw new Error('address must be a 40-character hex string');
  }
  return address.toLowerCase();
}

export function toHexQuantity(value: number): string {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error('quantity must be a non-negative safe integer');
  }
  return `0x${value.toString(16)}`;
}

export function buildFilters(range: BlockRange, options: BuildOptions = {}): LogFilter[] {
  const chunkSize = options.chunkSize ?? 1000;
  if (!Number.isSafeInteger(chunkSize) || chunkSize <= 0) {
    throw new Error('chunk size must be a positive integer');
  }
  if (!Number.isSafeInteger(range.fromBlock) || !Number.isSafeInteger(range.toBlock)) {
    throw new Error('range bounds must be safe integers');
  }
  if (range.toBlock < range.fromBlock) {
    throw new Error('range end must not be before start');
  }
  const topics = options.topics && options.topics.length > 0 ? parseTopics(options.topics) : undefined;
  const address = options.address === undefined ? undefined : parseAddress(options.address);
  const filters: LogFilter[] = [];
  let start = range.fromBlock;
  while (start <= range.toBlock) {
    const remaining = range.toBlock - start + 1;
    const end = start + Math.min(chunkSize, remaining) - 1;
    const filter: LogFilter = {
      fromBlock: toHexQuantity(start),
      toBlock: toHexQuantity(end),
    };
    if (topics !== undefined) {
      filter.topics = topics;
    }
    if (address !== undefined) {
      filter.address = address;
    }
    filters.push(filter);
    start = end + 1;
  }
  return filters;
}
