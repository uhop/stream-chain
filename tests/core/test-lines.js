'use strict';

import test from 'tape-six';

import {chunks, runChain} from '../web-helpers.js';

import lines from '../../src/utils/lines.js';

const checkEverySplit = async (t, input, expected) => {
  for (let size = 1; size <= input.length; ++size) {
    t.deepEqual(
      await runChain([lines()], [...chunks(input, size)]),
      expected,
      'chunk size ' + size
    );
  }
};

test.asPromise('lines: LF and CRLF', async (t, resolve) => {
  await checkEverySplit(t, 'a\nb\r\nc', ['a', 'b', 'c']);
  resolve();
});

test.asPromise('lines: a line across chunks', async (t, resolve) => {
  await checkEverySplit(t, 'abc\nde\n', ['abc', 'de']);
  resolve();
});

test.asPromise('lines: CRLF split across chunks', async (t, resolve) => {
  await checkEverySplit(t, 'abc\r\ndef\r\n', ['abc', 'def']);
  resolve();
});

test.asPromise('lines: a lone CR stays in the line', async (t, resolve) => {
  await checkEverySplit(t, 'a\rb\n', ['a\rb']);
  resolve();
});

test.asPromise('lines: extra CRs before CRLF survive every chunk split', async (t, resolve) => {
  await checkEverySplit(t, 'a\r\r\nb\r\r\r\nc\rd\r\nlast\r', ['a\r', 'b\r\r', 'c\rd', 'last\r']);
  resolve();
});

test.asPromise('lines: empty lines and text outside ASCII', async (t, resolve) => {
  await checkEverySplit(t, 'é\r\n\r\n字\n\n😀\r\r\n', ['é', '', '字', '', '😀\r']);
  resolve();
});
