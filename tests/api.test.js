import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import request from 'supertest';
import { createApp } from '../server/app.js';
import { createDb, DEMO_PASSWORD } from '../server/db.js';

let db;
let alice;
let bob;

async function signIn(app, email) {
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ email, password: DEMO_PASSWORD }).expect(200);
  return agent;
}

before(async () => {
  db = await createDb(); // in-memory Postgres
  const app = createApp({ db, sessionSecret: 'test' });
  alice = await signIn(app, 'alice@example.com');
  bob = await signIn(app, 'bob@example.com');
});

after(() => db.close());

describe('sharing and access control', () => {
  test('access follows the granted role and can be revoked', async () => {
    const { body: doc } = await alice.post('/api/documents').send({ title: 'Plan' }).expect(201);
    const url = `/api/documents/${doc.id}`;

    await bob.get(url).expect(404);

    const share = await alice.put(`${url}/shares`).send({ email: 'bob@example.com', role: 'viewer' }).expect(200);
    const seen = await bob.get(url).expect(200);
    assert.equal(seen.body.role, 'viewer');
    await bob.patch(url).send({ content: '<p>nope</p>', version: 1 }).expect(403);

    await alice.put(`${url}/shares`).send({ email: 'bob@example.com', role: 'editor' }).expect(200);
    await bob.patch(url).send({ content: '<p>from Bob</p>', version: 1 }).expect(200);
    await bob.delete(url).expect(403);
    await bob.put(`${url}/shares`).send({ email: 'carol@example.com', role: 'editor' }).expect(403);

    await alice.delete(`${url}/shares/${share.body.user_id}`).expect(204);
    await bob.get(url).expect(404);
  });
});

describe('saving', () => {
  test('keeps formatting, strips unsafe HTML and rejects stale writes', async () => {
    const { body: doc } = await alice.post('/api/documents').send({}).expect(201);
    const url = `/api/documents/${doc.id}`;
    const content = '<h1>Title</h1><p><strong>b</strong> <em>i</em> <u>u</u></p><ul><li><p>one</p></li></ul>';

    await alice.patch(url).send({ content: `${content}<script>alert(1)</script>`, version: 1 }).expect(200);
    const saved = await alice.get(url).expect(200);
    assert.equal(saved.body.content, content);

    await alice.patch(url).send({ title: 'Stale', version: 1 }).expect(409);
    await alice.patch(url).send({ title: '   ', version: 2 }).expect(400);
  });
});

describe('file import', () => {
  test('turns markdown into a formatted document', async () => {
    const res = await alice
      .post('/api/documents/import')
      .attach('file', Buffer.from('# Notes\n\n- **first**\n- second\n'), 'notes.md')
      .expect(201);
    assert.equal(res.body.title, 'notes');
    assert.match(res.body.content, /<h1>Notes<\/h1>/);
    assert.match(res.body.content, /<li><strong>first<\/strong><\/li>/);
  });

  test('keeps formatting from .docx and paragraphs from .txt', async () => {
    const docx = await alice.post('/api/documents/import').attach('file', 'sample-files/project-brief.docx').expect(201);
    assert.match(docx.body.content, /<h1>Project brief<\/h1>/);
    assert.match(docx.body.content, /<strong>bold<\/strong>.*<em>italic<\/em>.*<u>underlined<\/u>/);
    const txt = await alice.post('/api/documents/import').attach('file', 'sample-files/todo.txt').expect(201);
    assert.match(txt.body.content, /<p>Prepare the demo<br \/>Share the plan with Bob<\/p>/);
  });

  test('rejects unsupported, damaged and oversized files', async () => {
    const send = (buffer, name) => alice.post('/api/documents/import').attach('file', buffer, name);
    await send(Buffer.from('x'), 'image.png').expect(415);
    await send(Buffer.from('not a zip'), 'broken.docx').expect(400);
    await send(Buffer.alloc(1024 * 1024 + 1, 'a'), 'big.txt').expect(413);
  });
});

test('requires sign-in', async () => {
  const app = createApp({ db, sessionSecret: 'test' });
  await request(app).get('/api/documents').expect(401);
});
