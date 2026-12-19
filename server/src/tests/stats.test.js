// stats.test.js – tests for GET /api/applications/stats
process.env.JWT_SECRET = 'test_secret_for_jest';

const request = require('supertest');
const app = require('../app');
const db = require('./db');

const { STATUSES } = require('../constants/statuses');

// Helper: generate auth header
const auth = (token) => ({ Authorization: `Bearer ${token}` });

// Helper: register a user and return token
const register = async (email) => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test User', email, password: 'password123' });
  return { token: res.body.data.token, id: res.body.data.user._id };
};

// Helper: create an application for a given user token
const createApp = (token, body = { company: 'TestCo', role: 'SWE Intern' }) => {
  return request(app).post('/api/applications').set(auth(token)).send(body);
};

describe('GET /api/applications/stats', () => {
  beforeAll(async () => {
    await db.connect();
    await require('../models/User').init();
    await require('../models/Application').init();
  });
  afterEach(async () => db.clear());
  afterAll(async () => db.close());

  test('401 without a token', async () => {
    const res = await request(app).get('/api/applications/stats').set(auth('')).expect(401);
    expect(res.body.success).toBe(false);
    expect(res.body.data).toBeUndefined();
  });

  test('new user with no applications returns zeros', async () => {
    const { token } = await register('noapps@example.com');
    const res = await request(app)
      .get('/api/applications/stats')
      .set(auth(token))
      .expect(200);

    const { total, byStatus, upcoming, overdue } = res.body.data;

    expect(total).toBe(0);

    // byStatus should have a count of 0 for every status in STATUSES
    const expectedCounts = {
      applied: 0,
      oa: 0,
      interview: 0,
      offer: 0,
      rejected: 0,
    };
    STATUSES.forEach((s) => {
      const entry = byStatus.find((b) => b.status === s);
      expect(entry).toBeDefined();
      expect(entry.count).toBe(expectedCounts[s]);
    });

    expect(upcoming).toHaveLength(0);
    expect(overdue).toHaveLength(0);
  });

  test('counts per status are correct and zero-filled', async () => {
    const { token } = await register('counts@example.com');

    await createApp(token, { status: 'applied', company: 'A', role: 'Intern', deadline: new Date(Date.now() + 3600 * 1000) });
    await createApp(token, { status: 'oa', company: 'B', role: 'Intern', deadline: new Date(Date.now() + 7200 * 1000) });
    await createApp(token, { status: 'interview', company: 'C', role: 'Intern', deadline: new Date(Date.now() + 5400 * 1000) });
    await createApp(token, { status: 'offer', company: 'D', role: 'Intern', deadline: new Date(Date.now() + 1800 * 1000) });
    await createApp(token, { status: 'rejected', company: 'E', role: 'Intern', deadline: new Date(Date.now() + 1800 * 1000) });

    const res = await request(app)
      .get('/api/applications/stats')
      .set(auth(token))
      .expect(200);

    const { total, byStatus, upcoming, overdue } = res.body.data;

    expect(total).toBe(5);

    // byStatus should have a count for each status in STATUSES
    const expectedCounts = {
      applied: 1,
      oa: 1,
      interview: 1,
      offer: 1,
      rejected: 1,
    };
    STATUSES.forEach((s) => {
      const entry = byStatus.find((b) => b.status === s);
      expect(entry).toBeDefined();
      expect(entry.count).toBe(expectedCounts[s]);
    });

    // upcoming should have 3 active-status apps with deadlines within 7 days
    expect(upcoming).toHaveLength(3);
    // ordering: earliest deadline first
    const deadlines = upcoming.map((u) => new Date(u.deadline).getTime());
    expect(deadlines[0]).toBeLessThanOrEqual(deadlines[1]);
    expect(deadlines[1]).toBeLessThanOrEqual(deadlines[2]);
  });

  test('user isolation: another user\'s apps are not counted', async () => {
    const { token: tokenA } = await register('userA@example.com');
    const { token: tokenB } = await register('userB@example.com');

    await createApp(tokenB, { status: 'applied', company: 'X', role: 'Intern', deadline: new Date() });
    await createApp(tokenB, { status: 'oa', company: 'Y', role: 'Intern', deadline: new Date() });

    const resA = await request(app)
      .get('/api/applications/stats')
      .set(auth(tokenA))
      .expect(200);

    const { total, byStatus } = resA.body.data;

    expect(total).toBe(0);
    STATUSES.forEach((s) => {
      const entry = byStatus.find((b) => b.status === s);
      expect(entry.count).toBe(0);
    });
  });

  test('upcoming includes deadline in 3 days, excludes 20 days out and past', async () => {
    const { token } = await register('upcoming@example.com');

    const now = new Date();
    const threeDays = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    const twentyDays = new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000);
    const past = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000);

    await createApp(token, { status: 'applied', company: 'Soon', role: 'Intern', deadline: threeDays });
    await createApp(token, { status: 'applied', company: 'Later', role: 'Intern', deadline: twentyDays });
    await createApp(token, { status: 'applied', company: 'Past', role: 'Intern', deadline: past });

    const res = await request(app)
      .get('/api/applications/stats')
      .set(auth(token))
      .expect(200);

    const { upcoming } = res.body.data;

    expect(upcoming).toHaveLength(1);
    expect(new Date(upcoming[0].deadline).getTime()).toBe(threeDays.getTime());
    const deadlines = upcoming.map((u) => new Date(u.deadline).getTime());
    expect(deadlines).not.toContain(twentyDays.getTime());
    expect(deadlines).not.toContain(past.getTime());
  });

  test('overdue includes past deadline and excludes future', async () => {
    const { token } = await register('overdue@example.com');

    const now = new Date();
    const past1 = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
    const past2 = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000);
    const future = new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000);

    await createApp(token, { status: 'applied', company: 'Past1', role: 'Intern', deadline: past1 });
    await createApp(token, { status: 'oa', company: 'Past2', role: 'Intern', deadline: past2 });
    await createApp(token, { status: 'applied', company: 'Future1', role: 'Intern', deadline: future });

    const res = await request(app)
      .get('/api/applications/stats')
      .set(auth(token))
      .expect(200);

    const { overdue } = res.body.data;

    expect(overdue).toHaveLength(2);
    // most overdue first (earliest deadline first)
    expect(new Date(overdue[0].deadline).getTime()).toBeLessThanOrEqual(
      new Date(overdue[1].deadline).getTime()
    );

    const overdueDeadlines = overdue.map((o) => new Date(o.deadline).getTime());
    expect(overdueDeadlines).not.toContain(future.getTime());
  });

  test('offer and rejected applications never appear in upcoming or overdue', async () => {
    const { token } = await register('offerrejected@example.com');

    const now = new Date();
    const soon = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    const past = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);

    // offer with deadline in upcoming window — should NOT appear in upcoming
    await createApp(token, {
      status: 'offer',
      company: 'OfferCo',
      role: 'Intern',
      deadline: soon,
    });
    // rejected with deadline in overdue window — should NOT appear in overdue
    await createApp(token, {
      status: 'rejected',
      company: 'RejectCo',
      role: 'Intern',
      deadline: past,
    });

    const res = await request(app)
      .get('/api/applications/stats')
      .set(auth(token))
      .expect(200);

    const { upcoming, overdue } = res.body.data;

    const upcomingStatuses = upcoming.map((u) => u.status);
    const overdueStatuses = overdue.map((o) => o.status);
    expect(upcomingStatuses).not.toContain('offer');
    expect(upcomingStatuses).not.toContain('rejected');
    expect(overdueStatuses).not.toContain('offer');
    expect(overdueStatuses).not.toContain('rejected');
  });
});