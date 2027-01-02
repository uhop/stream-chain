// @ts-self-types="./webStreamPuller.d.ts"

// Wraps a Web Streams ReadableStream as an async iterator. Built on the
// native `stream[Symbol.asyncIterator]({preventCancel: true})` plus a
// `cancel(reason)` extension — the protocol's `return()` can't carry a
// cancel reason cleanly, so cancel-with-reason is a separate method.

const makeWebStreamPuller = stream => {
  const iter = stream[Symbol.asyncIterator]({preventCancel: true});
  let returned = false;
  return {
    next: () => iter.next(),
    return: value => {
      returned = true;
      return iter.return(value);
    },
    async cancel(reason) {
      // After return() the stream may belong to another reader.
      if (returned) return;
      await iter.return();
      return stream.cancel(reason);
    },
    [Symbol.asyncIterator]() {
      return this;
    }
  };
};

export default makeWebStreamPuller;
export {makeWebStreamPuller};
