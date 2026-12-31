'use strict';

import test from 'tape-six';

import {Readable, Writable, Transform} from 'node:stream';
import {finished, pipeline} from 'node:stream/promises';

import {readString, writeToArray} from '../helpers.js';

import parserStream from '../../src/jsonl/parserStream.js';
import stringerStream from '../../src/jsonl/stringerStream.js';

test.asPromise('jsonl stringerStream: smoke test', (t, resolve) => {
  const pattern = {
      a: [[[]]],
      b: {a: 1},
      c: {a: 1, b: 2},
      d: [true, 1, "'x\"y'", null, false, true, {}, [], ''],
      e: 1,
      f: '',
      g: true,
      h: false,
      i: null,
      j: [],
      k: {}
    },
    string = JSON.stringify(pattern);

  let buffer = '';
  readString(string)
    .pipe(parserStream())
    .pipe(
      new Transform({
        writableObjectMode: true,
        readableObjectMode: true,
        transform(chunk, _, callback) {
          this.push(chunk.value);
          callback(null);
        }
      })
    )
    .pipe(stringerStream())
    .pipe(
      new Writable({
        write(chunk, _, callback) {
          buffer += chunk;
          callback(null);
        },
        final(callback) {
          t.deepEqual(string, buffer);
          resolve();
          callback(null);
        }
      })
    );
});

test.asPromise('jsonl stringerStream: multiple', (t, resolve) => {
  const pattern = {
    a: [[[]]],
    b: {a: 1},
    c: {a: 1, b: 2},
    d: [true, 1, "'x\"y'", null, false, true, {}, [], ''],
    e: 1,
    f: '',
    g: true,
    h: false,
    i: null,
    j: [],
    k: {}
  };

  let string = JSON.stringify(pattern),
    buffer = '';
  string = string + '\n' + string + '\n' + string;

  readString(string + '\n')
    .pipe(parserStream())
    .pipe(
      new Transform({
        writableObjectMode: true,
        readableObjectMode: true,
        transform(chunk, _, callback) {
          this.push(chunk.value);
          callback(null);
        }
      })
    )
    .pipe(stringerStream())
    .pipe(
      new Writable({
        write(chunk, _, callback) {
          buffer += chunk;
          callback(null);
        },
        final(callback) {
          t.deepEqual(string, buffer);
          resolve();
          callback(null);
        }
      })
    );
});

test.asPromise('jsonl stringerStream: custom separators - one value', (t, resolve) => {
  const output = [],
    stringer = stringerStream({emptyValue: '{}', prefix: '[', suffix: ']', separator: ','}),
    pipeline = stringer.pipe(writeToArray(output));

  pipeline.on('finish', () => {
    t.equal(output.join(''), '[1]');
    resolve();
  });

  stringer.end(1);
});

test.asPromise('jsonl stringerStream: custom separators - two value', (t, resolve) => {
  const output = [],
    stringer = stringerStream({emptyValue: '{}', prefix: '[', suffix: ']', separator: ','}),
    pipeline = stringer.pipe(writeToArray(output));

  pipeline.on('finish', () => {
    t.equal(output.join(''), '[2,1]');
    resolve();
  });

  stringer.write(2);
  stringer.end(1);
});

test.asPromise('jsonl stringerStream: custom separators - no value', (t, resolve) => {
  const output = [],
    stringer = stringerStream({emptyValue: '{}', prefix: '[', suffix: ']', separator: ','}),
    pipeline = stringer.pipe(writeToArray(output));

  pipeline.on('finish', () => {
    t.equal(output.join(''), '{}');
    resolve();
  });

  stringer.end();
});

test.asPromise('jsonl stringerStream: custom separators - no value (default)', (t, resolve) => {
  const output = [],
    stringer = stringerStream({prefix: '[', suffix: ']', separator: ','}),
    pipeline = stringer.pipe(writeToArray(output));

  pipeline.on('finish', () => {
    t.equal(output.join(''), '[]');
    resolve();
  });

  stringer.end();
});

for (const kind of ['circular', 'bigint', 'toJSON', 'replacer']) {
  test(`jsonl stringerStream: reports ${kind} errors through the stream`, async t => {
    const expected = new Error(kind);
    const options = {prefix: '[', suffix: ']', separator: ','};
    let value;
    switch (kind) {
      case 'circular':
        value = {};
        value.self = value;
        break;
      case 'bigint':
        value = {number: 1n};
        break;
      case 'toJSON':
        value = {
          toJSON() {
            throw expected;
          }
        };
        break;
      case 'replacer':
        value = {fail: true};
        options.replacer = (_key, item) => {
          if (item === value) throw expected;
          return item;
        };
        break;
    }
    const stream = stringerStream(options);
    const output = [];
    const errors = [];
    const callbacks = [];
    stream.on('data', chunk => output.push(chunk.toString()));
    stream.on('error', error => errors.push(error));
    const completion = finished(stream).catch(error => error);
    try {
      stream.write({ok: true});
      stream.write(value, error => callbacks.push(error));
      const error = await completion;
      t.ok(error instanceof (kind === 'circular' || kind === 'bigint' ? TypeError : Error));
      if (kind === 'toJSON' || kind === 'replacer') t.equal(error, expected);
      t.equal(errors.length, 1);
      t.equal(errors[0], error);
      t.equal(callbacks.length, 1);
      t.equal(callbacks[0], error);
      t.equal(output.join(''), '[{"ok":true}');
      t.ok(stream.destroyed);
    } finally {
      stream.destroy();
    }
  });
}

test('jsonl stringerStream: skips a record with no JSON', async t => {
  const record = {toJSON: () => undefined};
  const options = {emptyValue: 'empty', prefix: '[', suffix: ']', separator: ','};
  const write = async (values, options) => {
    const output = [];
    await pipeline(Readable.from(values), stringerStream(options), writeToArray(output));
    return output.join('');
  };
  t.equal(await write([record, 1, record, 2, record]), '1\n2');
  t.equal(await write([record, 1, record, 2, record], options), '[1,2]');
  t.equal(await write([record], options), 'empty');
});

test('jsonl stringerStream: throwOnUndefined errors the stream', async t => {
  const output = [];
  await t.rejects(
    pipeline(
      Readable.from([1, {toJSON: () => undefined}, 2]),
      stringerStream({throwOnUndefined: true}),
      writeToArray(output)
    ),
    TypeError
  );
  t.notOk(output.join('').includes('undefined'));
});
