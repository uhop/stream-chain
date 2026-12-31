import test from 'tape-six';
import {Buffer} from 'node:buffer';
import {mkdtemp, open, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

import asyncBlockWriter from '../../src/utils/asyncBlockWriter.js';
import {none} from '../../src/defs.js';

const withShortWrites = async (limit, run, failAt = Infinity, failure = null) => {
  const dir = await mkdtemp(join(tmpdir(), 'stream-chain-short-write-'));
  const probe = await open(join(dir, 'probe'), 'w');
  const prototype = Object.getPrototypeOf(probe),
    write = prototype.write;
  await probe.close();
  const state = {calls: 0, handle: null};
  prototype.write = async function (data, offset = 0, length) {
    state.handle = this;
    if (++state.calls === failAt) {
      if (failure) throw failure;
      return {bytesWritten: 0, buffer: data};
    }
    const buffer = typeof data === 'string' ? Buffer.from(data) : data;
    const remaining = length ?? buffer.length - offset;
    return write.call(this, buffer, offset, Math.min(limit, remaining), null);
  };
  try {
    await run(join(dir, 'out.txt'), state);
  } finally {
    prototype.write = write;
    if (state.handle?.fd !== -1) await state.handle?.close();
    await rm(dir, {recursive: true, force: true});
  }
};

test.asPromise('asyncBlockWriter: completes short block and tail writes', async (t, resolve) => {
  for (const blockSize of [1, 1024]) {
    for (const limit of [1, 2, 3]) {
      await withShortWrites(limit, async (path, state) => {
        const sink = asyncBlockWriter(path, {writeBlockSize: blockSize});
        const input = ['aé字😀', 'bc\uD83D', '\uDE00z', '\uD83D'];
        await Promise.all([...input.map(chunk => sink(chunk)), sink(none)]);
        t.deepEqual(
          await readFile(path),
          Buffer.from(input.join('')),
          `block size ${blockSize}, at most ${limit} bytes per write`
        );
        t.equal(state.handle.fd, -1, 'flush closes the handle');
      });
    }
  }
  resolve();
});

test.asPromise(
  'asyncBlockWriter: a stalled write fails and releases its handle',
  async (t, resolve) => {
    for (const blockSize of [1, 1024]) {
      for (const failAt of [1, 2]) {
        await withShortWrites(
          2,
          async (path, state) => {
            const sink = asyncBlockWriter(path, {writeBlockSize: blockSize});
            let caught;
            try {
              await sink('abcdef');
              await sink(none);
              t.fail('a zero-byte write must fail');
            } catch (error) {
              caught = error;
            }
            t.ok(caught instanceof Error, 'reports a failure instead of dropping the remainder');
            t.equal(state.handle.fd, -1, 'failure closes the handle');
            t.equal(await readFile(path, 'utf8'), failAt === 1 ? '' : 'ab');
            if (caught) {
              t.throws(() => sink('later'), 'later input is refused');
              try {
                await sink(none);
                t.fail('a later flush must fail');
              } catch (error) {
                t.equal(error.cause, caught, 'retains the original failure');
              }
            }
          },
          failAt
        );
      }
    }
    resolve();
  }
);

test.asPromise(
  'asyncBlockWriter: an error after a short write preserves the prefix',
  async (t, resolve) => {
    const failure = new Error('write failed after partial progress');
    for (const blockSize of [1, 1024]) {
      await withShortWrites(
        2,
        async (path, state) => {
          const sink = asyncBlockWriter(path, {writeBlockSize: blockSize});
          let caught;
          try {
            await sink('abcdef');
            await sink(none);
          } catch (error) {
            caught = error;
          }
          t.equal(caught, failure, 'propagates the write error');
          t.equal(state.handle.fd, -1, 'failure closes the handle');
          t.equal(await readFile(path, 'utf8'), 'ab', 'does not duplicate the written prefix');
        },
        2,
        failure
      );
    }
    resolve();
  }
);
