'use strict';

import {Readable, Writable} from 'node:stream';

import {chunks} from './web-helpers.js';

export {delay, webStreamToArray, writeAndCollect} from './web-helpers.js';

export const streamToArray = array =>
  new Writable({
    objectMode: true,
    write(chunk, _, callback) {
      array.push(chunk);
      callback(null);
    }
  });

export const readString = (string, quant) =>
  new Readable({
    read() {
      for (const chunk of chunks(string, quant)) this.push(chunk);
      this.push(null);
    }
  });

export const writeToArray = array =>
  new Writable({
    write(chunk, _, callback) {
      if (typeof chunk == 'string') {
        array.push(chunk);
      } else {
        array.push(chunk.toString('utf8'));
      }
      callback(null);
    }
  });
