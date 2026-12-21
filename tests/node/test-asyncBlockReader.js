'use strict';

import test from 'tape-six';

import {mkdtemp, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

import asyncBlockReader from '../../src/utils/asyncBlockReader.js';

const BOM = [0xef, 0xbb, 0xbf];
const encode = text => [...new TextEncoder().encode(text)];

const readAll = async (path, options) => {
  let out = '';
  for await (const s of asyncBlockReader(options)(path)) out += s;
  return out;
};

const withFile = async (bytes, fn) => {
  const dir = await mkdtemp(join(tmpdir(), 'stream-chain-reader-'));
  try {
    const path = join(dir, 'in.txt');
    await writeFile(path, Uint8Array.from(bytes));
    await fn(path);
  } finally {
    await rm(dir, {recursive: true, force: true});
  }
};

// a block of N bytes puts the first split at byte N
const checkEveryBlockSize = (t, bytes, expected, options) =>
  withFile(bytes, async path => {
    t.equal(await readAll(path, options), expected, 'default block size');
    for (let size = 1; size <= bytes.length; ++size) {
      const text = await readAll(path, {...options, readBlockSize: size});
      t.equal(text, expected, 'block size ' + size);
    }
  });

test.asPromise(
  'asyncBlockReader: a multi-byte character split across blocks',
  async (t, resolve) => {
    await checkEveryBlockSize(t, encode('aé€😀b'), 'aé€😀b');
    resolve();
  }
);

test.asPromise('asyncBlockReader: a leading BOM is dropped', async (t, resolve) => {
  await checkEveryBlockSize(t, [...BOM, ...encode('ab')], 'ab');
  resolve();
});

test.asPromise('asyncBlockReader: only the leading BOM is dropped', async (t, resolve) => {
  const bytes = [...BOM, ...BOM, ...encode('a'), ...BOM, ...encode('b')];
  await checkEveryBlockSize(t, bytes, '\u{FEFF}a\u{FEFF}b');
  resolve();
});

test.asPromise('asyncBlockReader: ignoreBOM keeps the BOM', async (t, resolve) => {
  await checkEveryBlockSize(t, [...BOM, ...encode('ab')], '\u{FEFF}ab', {ignoreBOM: true});
  resolve();
});
