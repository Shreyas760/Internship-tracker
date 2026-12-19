process.env.JWT_SECRET = 'test_secret_for_jest';
process.env.JWT_EXPIRES_IN = '1d';

const request = require('supertest');
const app = require('../app');
const User = require('../models/User');
const Application = require('../models/Application');
const db = require('./db');

const auth = (token) => ({ Authorization: `Bearer ${token}` });
const sample = { company: 'Google', role: 'SWE Intern' };

const register = async (email) => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test User', email, password: 'password123' });
  return { token: res.body.data.token, id: res.body.data.user._id };
};

const createApp = (token, body = sample) =>
  request(app).post('/api/applications').set(auth(token)).send(body);

let userA;
let userB;

beforeAll(async () => {
  await db.connect();
  await User.init();
  await Application.init();
});
beforeEach(async () => {
  userA = await register('a@example.com');
  userB = await register('b@example.com');
});
afterEach(async () => db.clear());
afterAll(async () => db.close());

describe('auth required', () => {
  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/applications');
    expect(res.statusCode).toBe(401);
  });
});

describe('create', () => {
  it('creates an application with default status and first history entry', async () => {
    const res = await createApp(userA.token);
    expect(res.statusCode).toBe(201);
    const a = res.body.data.application;
    expect(a.status).toBe('applied');
    expect(a.statusHistory).toHaveLength(1);
    expect(a.statusHistory[0].status).toBe('applied');
  });

  it('rejects a missing company with 400', async () => {
    const res = await createApp(userA.token, { role: 'SWE Intern' });
    expect(res.statusCode).toBe(400);
  });

  it('rejects an invalid status with 400', async () => {
    const res = await createApp(userA.token, { ...sample, status: 'hired' });
    expect(res.statusCode).toBe(400);
  });

  it('ignores a "user" field sent in the body (mass assignment)', async () => {
    const res = await createApp(userA.token, { ...sample, user: userB.id });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.application.user).toBe(userA.id);
  });
});

describe('list', () => {
  it('returns only the logged-in user\'s applications', async () => {
    await createApp(userA.token);
    await createApp(userB.token, { company: 'Meta', role: 'Intern' });
    const res = await request(app).get('/api/applications').set(auth(userA.token));
    expect(res.body.total).toBe(1);
    expect(res.body.data[0].company).toBe('Google');
  });

  it('filters by status', async () => {
    await createApp(userA.token);
    await createApp(userA.token, { company: 'Meta', role: 'Intern', status: 'oa' });
    const res = await request(app)
      .get('/api/applications?status=oa')
      .set(auth(userA.token));
    expect(res.body.total).toBe(1);
    expect(res.body.data[0].company).toBe('Meta');
  });

  it('searches company and role, case-insensitive', async () => {
    await createApp(userA.token);
    await createApp(userA.token, { company: 'Meta', role: 'Intern' });
    const res = await request(app).get('/api/applications?q=goo').set(auth(userA.token));
    expect(res.body.total).toBe(1);
  });

  it('treats regex characters in the search as plain text', async () => {
    await createApp(userA.token);
    const res = await request(app).get('/api/applications?q=.*').set(auth(userA.token));
    expect(res.body.total).toBe(0);
  });

  it('paginates', async () => {
    for (const c of ['A', 'B', 'C']) {
      await createApp(userA.token, { company: c, role: 'Intern' });
    }
    const res = await request(app)
      .get('/api/applications?limit=2&page=2')
      .set(auth(userA.token));
    expect(res.body.data).toHaveLength(1);
    expect(res.body.total).toBe(3);
    expect(res.body.totalPages).toBe(2);
  });

  it('rejects an invalid status filter with 400', async () => {
    const res = await request(app)
      .get('/api/applications?status=nope')
      .set(auth(userA.token));
    expect(res.statusCode).toBe(400);
  });
});

describe('get, update, delete', () => {
  let id;
  beforeEach(async () => {
    id = (await createApp(userA.token)).body.data.application._id;
  });

  it('gets one application', async () => {
    const res = await request(app).get(`/api/applications/${id}`).set(auth(userA.token));
    expect(res.statusCode).toBe(200);
  });

  it('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/applications/abc').set(auth(userA.token));
    expect(res.statusCode).toBe(400);
  });

  it('updates fields but cannot change status through PUT', async () => {
    const res = await request(app)
      .put(`/api/applications/${id}`)
      .set(auth(userA.token))
      .send({ role: 'Backend Intern', status: 'offer' });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.application.role).toBe('Backend Intern');
    expect(res.body.data.application.status).toBe('applied');
  });

  it('rejects an empty update with 400', async () => {
    const res = await request(app)
      .put(`/api/applications/${id}`)
      .set(auth(userA.token))
      .send({});
    expect(res.statusCode).toBe(400);
  });

  it('deletes, then returns 404', async () => {
    const del = await request(app).delete(`/api/applications/${id}`).set(auth(userA.token));
    expect(del.statusCode).toBe(204);
    const get = await request(app).get(`/api/applications/${id}`).set(auth(userA.token));
    expect(get.statusCode).toBe(404);
  });

  it('hides another user\'s record: GET, PUT, DELETE and PATCH all return 404', async () => {
    const get = await request(app).get(`/api/applications/${id}`).set(auth(userB.token));
    const put = await request(app)
      .put(`/api/applications/${id}`)
      .set(auth(userB.token))
      .send({ role: 'Hacked' });
    const del = await request(app).delete(`/api/applications/${id}`).set(auth(userB.token));
    const patch = await request(app)
      .patch(`/api/applications/${id}/status`)
      .set(auth(userB.token))
      .send({ status: 'offer' });
    expect([get.statusCode, put.statusCode, del.statusCode, patch.statusCode]).toEqual([
      404, 404, 404, 404,
    ]);
    // and the record is untouched
    const still = await Application.findById(id);
    expect(still.role).toBe('SWE Intern');
  });
});

describe('status change and history', () => {
  let id;
  beforeEach(async () => {
    id = (await createApp(userA.token)).body.data.application._id;
  });

  const patch = (body) =>
    request(app).patch(`/api/applications/${id}/status`).set(auth(userA.token)).send(body);

  it('changes status and appends to history', async () => {
    const res = await patch({ status: 'interview', note: 'Round 1 on Monday' });
    expect(res.statusCode).toBe(200);
    const a = res.body.data.application;
    expect(a.status).toBe('interview');
    expect(a.statusHistory).toHaveLength(2);
    expect(a.statusHistory[1].status).toBe('interview');
    expect(a.statusHistory[1].note).toBe('Round 1 on Monday');
  });

  it('rejects an invalid status with 400', async () => {
    const res = await patch({ status: 'hired' });
    expect(res.statusCode).toBe(400);
  });

  it('rejects setting the same status again with 400', async () => {
    const res = await patch({ status: 'applied' });
    expect(res.statusCode).toBe(400);
  });
});

describe('extra edge cases', () => {
  it('rejects a missing role with 400', async () => {
    const res = await createApp(userA.token, { company: 'Google' });
    expect(res.statusCode).toBe(400);
  });

  it('returns an empty page when the page is beyond the last one', async () => {
    await createApp(userA.token);
    const res = await request(app).get('/api/applications?page=5').set(auth(userA.token));
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveLength(0);
    expect(res.body.total).toBe(1);
  });

  it('uses default page and limit when omitted', async () => {
    const res = await request(app).get('/api/applications').set(auth(userA.token));
    expect(res.body.page).toBe(1);
    expect(res.body.limit).toBe(10);
  });

  it('rejects a limit above the maximum with 400', async () => {
    const res = await request(app).get('/api/applications?limit=1000').set(auth(userA.token));
    expect(res.statusCode).toBe(400);
  });

  it('combines status filter, search and pagination', async () => {
    await createApp(userA.token, { company: 'Google', role: 'SWE', status: 'oa' });
    await createApp(userA.token, { company: 'Google Cloud', role: 'SRE', status: 'oa' });
    await createApp(userA.token, { company: 'Google', role: 'PM', status: 'applied' });
    const res = await request(app)
      .get('/api/applications?status=oa&q=google&limit=1&page=2')
      .set(auth(userA.token));
    expect(res.body.total).toBe(2);
    expect(res.body.totalPages).toBe(2);
    expect(res.body.data).toHaveLength(1);
  });

  it('ignores a ?user= query parameter', async () => {
    await createApp(userB.token, { company: 'Meta', role: 'Intern' });
    const res = await request(app)
      .get(`/api/applications?user=${userB.id}`)
      .set(auth(userA.token));
    expect(res.statusCode).toBe(200);
    expect(res.body.total).toBe(0);
  });

  it('ignores a "user" field in a PUT body', async () => {
    const created = await createApp(userA.token);
    const id = created.body.data.application._id;
    const res = await request(app)
      .put(`/api/applications/${id}`)
      .set(auth(userA.token))
      .send({ role: 'New Role', user: userB.id });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.application.user).toBe(userA.id);
  });

  it('rejects a status note over 300 characters with 400', async () => {
    const created = await createApp(userA.token);
    const id = created.body.data.application._id;
    const res = await request(app)
      .patch(`/api/applications/${id}/status`)
      .set(auth(userA.token))
      .send({ status: 'oa', note: 'x'.repeat(301) });
    expect(res.statusCode).toBe(400);
  });

  it('accepts a status change without a note', async () => {
    const created = await createApp(userA.token);
    const id = created.body.data.application._id;
    const res = await request(app)
      .patch(`/api/applications/${id}/status`)
      .set(auth(userA.token))
      .send({ status: 'oa' });
    expect(res.statusCode).toBe(200);
  });

  it('rejects an id of the wrong length with 400', async () => {
    const res = await request(app)
      .get('/api/applications/507f1f77bcf86cd79943901') // 23 characters, one short
      .set(auth(userA.token));
    expect(res.statusCode).toBe(400);
  });
});