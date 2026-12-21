'use strict';

import test from 'tape-six';

import {chunks, runChain} from '../web-helpers.js';

import fixUtf8Stream, {whenReady} from '../../src/utils/fixUtf8Stream.js';

const encoder = new TextEncoder(),
  REPLACEMENT = String.fromCodePoint(0xfffd);

const checkEverySplit = async (t, input, expected, options) => {
  for (let size = 1; size <= input.length; ++size) {
    const out = await runChain([fixUtf8Stream(options)], [...chunks(input, size)]);
    t.equal(out.join(''), expected, 'chunk size ' + size);
  }
};

test.asPromise('fixUtf8Stream: a multi-byte character split across chunks', async (t, resolve) => {
  await whenReady();
  await checkEverySplit(t, encoder.encode('aé€😀b'), 'aé€😀b');
  resolve();
});

test.asPromise('fixUtf8Stream: strings pass through', async (t, resolve) => {
  await whenReady();
  await checkEverySplit(t, 'aé€😀b', 'aé€😀b');
  resolve();
});

test.asPromise(
  'fixUtf8Stream: an incomplete sequence at the end is flushed',
  async (t, resolve) => {
    await whenReady();
    const bytes = encoder.encode('a€');
    await checkEverySplit(t, bytes.subarray(0, 2), 'a' + REPLACEMENT);
    resolve();
  }
);

test('fixUtf8Stream: rejects other chunk types', t => {
  t.throws(() => fixUtf8Stream()(42), TypeError);
});

const withBOM = text => new Uint8Array([0xef, 0xbb, 0xbf, ...encoder.encode(text)]);

test.asPromise('fixUtf8Stream: a leading BOM is dropped', async (t, resolve) => {
  await whenReady();
  await checkEverySplit(t, withBOM('ab'), 'ab');
  resolve();
});

test.asPromise('fixUtf8Stream: an empty first chunk does not hide a BOM', async (t, resolve) => {
  await whenReady();
  const out = await runChain([fixUtf8Stream()], [new Uint8Array(0), withBOM('a')]);
  t.equal(out.join(''), 'a');
  resolve();
});

test.asPromise('fixUtf8Stream: only the leading BOM is dropped', async (t, resolve) => {
  await whenReady();
  await checkEverySplit(t, withBOM('\u{FEFF}a'), '\u{FEFF}a');
  await checkEverySplit(t, encoder.encode('a\u{FEFF}b'), 'a\u{FEFF}b');
  resolve();
});

test.asPromise('fixUtf8Stream: ignoreBOM keeps the BOM', async (t, resolve) => {
  await whenReady();
  await checkEverySplit(t, withBOM('ab'), '\u{FEFF}ab', {ignoreBOM: true});
  resolve();
});

test.asPromise('fixUtf8Stream: a string stream drops its leading BOM too', async (t, resolve) => {
  await whenReady();
  await checkEverySplit(t, '\u{FEFF}ab', 'ab');
  await checkEverySplit(t, 'a\u{FEFF}b', 'a\u{FEFF}b');
  await checkEverySplit(t, '\u{FEFF}ab', '\u{FEFF}ab', {ignoreBOM: true});
  resolve();
});
