# evfilter-cli

Small TypeScript utility for turning a block window and a topic list into one or more `eth_getLogs` filter objects. It is aimed at scripts that need predictable chunking before sending JSON-RPC requests.

## Motivation

- RPC providers often cap the block span accepted by `eth_getLogs`.
- Hand-built ranges drift when the window is not an exact multiple of the chunk size.
- Keeping filters as JSONL makes them easy to pipe into a request runner or review by hand.

## Behavior

- Accepts a decimal range such as `18000000-18001000` or a single block.
- `--chunk` sets the inclusive block count per filter; the default is `1000`.
- `--topic` may be repeated; values must start with `0x`.
- `--address` accepts a 40-character hex address and is copied to every filter.
- Ranges are converted to hex quantities, as expected by `eth_getLogs`.
- Output defaults to one JSON object per line; `--format json` emits an array.

## Usage

```sh
node --experimental-strip-types src/cli.ts 18000000-18000002 --topic 0xdd --chunk 2
```

Sample output:

```json
{"fromBlock":"0x112a880","toBlock":"0x112a881","topics":["0xdd"]}
{"fromBlock":"0x112a882","toBlock":"0x112a882","topics":["0xdd"]}
```

## Caveats

- Topic values are validated as hex strings but not padded to 32 bytes; add padding upstream if your client requires it.
- Block numbers are parsed as JavaScript safe integers, not `bigint`.
- The tool only builds filters; it does not perform JSON-RPC calls.
- No retry or provider-specific range discovery is included.

## Tests

```sh
npm test
```
