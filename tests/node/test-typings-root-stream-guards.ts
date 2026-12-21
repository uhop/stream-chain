import test from 'tape-six';
import {
  isReadableWebStream,
  isWritableWebStream,
  isDuplexWebStream,
  isReadableNodeStream,
  isWritableNodeStream,
  isDuplexNodeStream
} from 'stream-chain';
import {PassThrough} from 'node:stream';

test('typings: root entry exports stream guards', t => {
  const web: unknown = new TransformStream();
  if (isDuplexWebStream(web)) {
    t.ok(isReadableWebStream(web.readable));
    t.ok(isWritableWebStream(web.writable));
  } else {
    t.fail('should be a web duplex stream');
  }

  const duplex = new PassThrough();
  try {
    t.ok(isReadableNodeStream(duplex));
    t.ok(isWritableNodeStream(duplex));
    t.ok(isDuplexNodeStream(duplex));
  } finally {
    duplex.destroy();
  }
});
