import {once} from 'node:events';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

import chain from 'stream-chain';
import parseFile from 'stream-chain/jsonl/file/parser.js';
import stringerToFile from 'stream-chain/jsonl/file/stringer.js';

// stands in for a database or a service
const lookupPlan = async id => (id === 3 ? 'pro' : 'free');

const dir = await mkdtemp(join(tmpdir(), 'stream-chain-readme-'));
const input = join(dir, 'users.jsonl'),
  output = join(dir, 'active-users.jsonl');

try {
  await writeFile(
    input,
    '{"id":1,"active":true}\n{"id":2,"active":false}\n{"id":3,"active":true}\n'
  );

  const pipeline = chain([
    parseFile(), // read line-by-line -> {key, value} per record
    ({value}) => (value.active ? value : chain.none), // drop inactive records
    async user => ({...user, plan: await lookupPlan(user.id)}), // enrich asynchronously
    stringerToFile(output) // write results back out
  ]);

  const finished = once(pipeline, 'finish');
  pipeline.end(input);
  await finished;

  console.log(await readFile(output, 'utf8'));
} finally {
  await rm(dir, {recursive: true, force: true});
}
