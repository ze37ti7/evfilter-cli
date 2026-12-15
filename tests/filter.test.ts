import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFilters, parseBlockRange, parseTopics, toHexQuantity } from '../src/filter.ts';

test('parseBlockRange accepts windows and single blocks', () => {
  assert.deepEqual(parseBlockRange('100-102'), { fromBlock: 100, toBlock: 102 });
  assert.deepEqual(parseBlockRange(' 7 '), { fromBlock: 7, toBlock: 7 });
});

test('parseBlockRange rejects inverted and malformed ranges', () => {
  assert.throws(() => parseBlockRange('9-3'), /before start/);
  assert.throws(() => parseBlockRange('abc'), /must be/);
});

test('buildFilters splits an inclusive window', () => {
  const filters = buildFilters({ fromBlock: 100, toBlock: 105 }, { chunkSize: 2 });
  assert.equal(filters.length, 3);
  assert.deepEqual(filters[0], { fromBlock: '0x64', toBlock: '0x65' });
  assert.deepEqual(filters[2], { fromBlock: '0x68', toBlock: '0x69' });
});

test('buildFilters carries normalized topics and address', () => {
  const filters = buildFilters(
    { fromBlock: 16, toBlock: 17 },
    {
      chunkSize: 10,
      topics: ['0xDD'],
      address: '0x00000000000000000000000000000000000000AA',
    },
  );
  assert.deepEqual(filters[0], {
    fromBlock: '0x10',
    toBlock: '0x11',
    topics: ['0xdd'],
    address: '0x00000000000000000000000000000000000000aa',
  });
});

test('parseTopics rejects non-hex values', () => {
  assert.deepEqual(parseTopics(['0xAB']), ['0xab']);
  assert.throws(() => parseTopics(['topic']), /invalid topic/);
});

test('toHexQuantity formats safe integers', () => {
  assert.equal(toHexQuantity(0), '0x0');
  assert.equal(toHexQuantity(255), '0xff');
  assert.throws(() => toHexQuantity(-1), /non-negative/);
});

test('buildFilters rejects zero chunk sizes', () => {
  assert.throws(() => buildFilters({ fromBlock: 1, toBlock: 2 }, { chunkSize: 0 }), /chunk size/);
});
