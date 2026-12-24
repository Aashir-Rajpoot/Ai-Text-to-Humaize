import test from 'node:test'; import assert from 'node:assert';
import { countWords, improve } from '../public/engine.js';
import { onRequestPost } from '../functions/api/verify.js';
const env = { ACCESS_CODE: 'test-code', TOKEN_SECRET: 'test-secret' };
const call = async b => (await onRequestPost({ env, request: new Request('http://x', { method: 'POST', body: JSON.stringify(b) }) })).json();
test('word counts', () => { for (const n of [500, 1000, 1001, 50000, 50001]) assert.equal(countWords('a '.repeat(n)), n); });
test('rules and protected quotes', () => {
  assert.equal(improve('In order to win, "in order to" stays.').out, 'To win, "in order to" stays.');
  assert.equal(improve('It is important to note that sales rose 5%.').out, 'Sales rose 5%.');
});
test('access', async () => {
  assert.ok(!(await call({ code: 'bad' })).ok);
  const { token } = await call({ code: 'test-code' });
  assert.ok((await call({ token })).ok);
  assert.ok(!(await call({ token: token + '0' })).ok);
});
