'use strict';

import test from 'tape-six';

import pipe from '../../src/utils/pipe.js';
import stringer from '../../src/jsonl/stringer.js';

const stringify = async (values, options) => {
  let text = '';
  for await (const chunk of pipe(items => items.values(), stringer(options))(values)) text += chunk;
  return text;
};

const frame = {prefix: '[', suffix: ']', separator: ',', emptyValue: 'empty'};

const records = {
  undefined: undefined,
  'a function': () => {},
  'a symbol': Symbol('record'),
  'toJSON() that returns undefined': {toJSON: () => undefined}
};

for (const [name, record] of Object.entries(records)) {
  test(`jsonl stringer: skips ${name}`, async t => {
    t.equal(await stringify([record, 1, record, 2, record]), '1\n2');
    t.equal(await stringify([record, 1, record, 2, record], frame), '[1,2]');
    t.equal(await stringify([record], frame), 'empty');
  });

  test(`jsonl stringer: throwOnUndefined rejects ${name}`, async t => {
    await t.rejects(stringify([1, record], {throwOnUndefined: true}), TypeError);
  });
}

test('jsonl stringer: a replacer that returns undefined drops the record', async t => {
  const replacer = (_key, value) => (value === 2 ? undefined : value);
  t.equal(await stringify([1, 2, 3], {replacer}), '1\n3');
  t.equal(await stringify([1, {a: 2, b: 3}], {replacer, throwOnUndefined: true}), '1\n{"b":3}');
});

test('jsonl stringer: throwOnUndefined keeps null', async t => {
  t.equal(await stringify([1, null, 2], {throwOnUndefined: true}), '1\nnull\n2');
});
