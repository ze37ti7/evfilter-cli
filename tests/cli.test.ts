import test from 'node:test';
import assert from 'node:assert/strict';
import { parseArgs, run } from '../src/cli.ts';

test('parseArgs collects repeatable topics and defaults', () => {
  const options = parseArgs(['18000000-18000002', '--topic', '0xaa', '--topic', '0xbb']);
  assert.notEqual(options, null);
  assert.equal(options?.range, '18000000-18000002');
  assert.deepEqual(options?.topics, ['0xaa', '0xbb']);
  assert.equal(options?.chunkSize, 1000);
  assert.equal(options?.format, 'jsonl');
});

test('run emits one JSON object per line', () => {
  const out: string[] = [];
  const err: string[] = [];
  const code = run(['16-18', '--topic', '0xdd', '--chunk', '2'], (text) => out.push(text), (text) => err.push(text));
  assert.equal(code, 0);
  assert.deepEqual(err, []);
  assert.equal(out.length, 2);
  assert.deepEqual(JSON.parse(out[0]), { fromBlock: '0x10', toBlock: '0x11', topics: ['0xdd'] });
  assert.deepEqual(JSON.parse(out[1]), { fromBlock: '0x12', toBlock: '0x12', topics: ['0xdd'] });
});

test('run emits a JSON array when requested', () => {
  const out: string[] = [];
  const code = run(['16-16', '--format', 'json'], (text) => out.push(text), () => {});
  assert.equal(code, 0);
  assert.equal(out.length, 1);
  assert.deepEqual(JSON.parse(out[0]), [{ fromBlock: '0x10', toBlock: '0x10' }]);
});

test('run reports bad options with exit code 2', () => {
  const err: string[] = [];
  const code = run(['16-18', '--chunk', '0'], () => {}, (text) => err.push(text));
  assert.equal(code, 2);
  assert.match(err.join(''), /chunk must be a positive integer/);
});
