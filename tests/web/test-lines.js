'use strict';

import test from 'tape-six';

import {chunks, writeAndCollect} from '../web-helpers.js';
import asWebStream from '../../src/asWebStream.js';
import lines from '../../src/utils/lines.js';

test.asPromise('lines on Web Streams: a split at every Unicode character', async (t, resolve) => {
  // U+0085, U+2028, and U+2029 are Unicode line breaks, but lines() splits on LF and CRLF only
  const input = 'é\r\r\n日本\r\n😀\r\r\r\ne\u{301}\u{85}a\u{2028}b\u{2029}c\r😀\n\r\nпривет\r';
  const expected = [
    'é\r',
    '日本',
    '😀\r\r',
    'e\u{301}\u{85}a\u{2028}b\u{2029}c\r😀',
    '',
    'привет\r'
  ];

  for (let size = 1; size <= input.length; ++size) {
    const out = await writeAndCollect(asWebStream(lines()), [...chunks(input, size)]);
    t.deepEqual(out, expected, 'chunk size ' + size);
  }
  resolve();
});
