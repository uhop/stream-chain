// @ts-self-types="./stringerStream.d.ts"

import {Transform} from 'node:stream';

const stringer = options => {
  let first = true,
    prefix = '',
    suffix = '',
    separator = '\n',
    emptyValue,
    replacer,
    space,
    throwOnUndefined = false;
  if (options) {
    if (typeof options.prefix == 'string') prefix = options.prefix;
    if (typeof options.suffix == 'string') suffix = options.suffix;
    if (typeof options.separator == 'string') separator = options.separator;
    if (typeof options.emptyValue == 'string') emptyValue = options.emptyValue;
    replacer = options.replacer;
    space = options.space;
    throwOnUndefined = !!options.throwOnUndefined;
  }
  return new Transform({
    writableObjectMode: true,
    ...options,
    transform(value, _, callback) {
      let result;
      try {
        result = JSON.stringify(value, replacer, space);
      } catch (error) {
        callback(error);
        return;
      }
      if (result === undefined) {
        callback(throwOnUndefined ? new TypeError('JSON.stringify() returned undefined') : null);
        return;
      }
      if (first) {
        first = false;
        result = prefix + result;
      } else {
        result = separator + result;
      }
      this.push(result);
      callback(null);
    },
    flush(callback) {
      let output;
      if (first) {
        output = typeof emptyValue == 'string' ? emptyValue : prefix + suffix;
      } else {
        output = suffix;
      }
      output && this.push(output);
      callback(null);
    }
  });
};

export default stringer;
export {stringer as stringerStream};
