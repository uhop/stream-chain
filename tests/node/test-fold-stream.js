'use strict';

import test from 'tape-six';
import {finished} from 'node:stream/promises';

import {delay} from '../web-helpers.js';
import readableFrom from '../../src/utils/readableFrom.js';
import reduceStream from '../../src/utils/reduceStream.js';

test.asPromise('fold: reduce stream', (t, resolve) => {
  const r = reduceStream((acc, x) => acc + x, 0);

  readableFrom([1, 2, 3]).pipe(r);

  r.on('finish', () => {
    t.deepEqual(r.accumulator, 6);
    resolve();
  });
});

test.asPromise('fold: reduce stream async', (t, resolve) => {
  const r = reduceStream({reducer: delay((acc, x) => acc + x), initial: 0});

  readableFrom([1, 2, 3]).pipe(r);

  r.on('finish', () => {
    t.deepEqual(r.accumulator, 6);
    resolve();
  });
});

for (const async of [false, true]) {
  test(`fold: reduce stream reports ${async ? 'rejected' : 'thrown'} errors`, async t => {
    const expected = new Error('reducer failed');
    const reducer = (acc, value) => {
      if (value === 2) throw expected;
      return acc + value;
    };
    const stream = reduceStream(async ? async (...args) => reducer(...args) : reducer, 0);
    const errors = [];
    const callbacks = [];
    stream.on('error', error => errors.push(error));
    const completion = finished(stream).catch(error => error);
    try {
      stream.write(1);
      stream.write(2, error => callbacks.push(error));
      t.equal(await completion, expected);
      t.deepEqual(errors, [expected]);
      t.deepEqual(callbacks, [expected]);
      t.equal(stream.accumulator, 1);
      t.ok(stream.destroyed);
    } finally {
      stream.destroy();
    }
  });
}

test('fold: reduce stream reports an error thrown after an asynchronous record', async t => {
  const expected = new Error('reducer failed');
  const stream = reduceStream((acc, value) => {
    if (value === 2) throw expected;
    return Promise.resolve(acc + value);
  }, 0);
  const completion = finished(stream).catch(error => error);
  stream.write(1);
  stream.write(2);
  t.equal(await completion, expected);
  t.equal(stream.accumulator, 1);
  t.ok(stream.destroyed);
});
