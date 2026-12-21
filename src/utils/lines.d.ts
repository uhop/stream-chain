import {none} from '../defs.js';

/**
 * The flushable function that splits strings into lines.
 */
type LinesOutput = (value: string | typeof none) => Generator<string, void, unknown>;

/**
 * Creates a flushable function that splits a stream of strings into lines.
 * @returns a splitter function
 * @remarks A line ends at LF or CRLF, which is dropped. Every other character stays in the line,
 *   a lone CR included. The text after the last line end is emitted at the end, unless it is empty.
 *   The result does not depend on where the input is split. For bytes, put `fixUtf8Stream()` first.
 */
declare function lines(): LinesOutput;

export default lines;
export {lines};
