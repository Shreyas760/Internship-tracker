process.env.JWT_SECRET = 'test_secret_for_jest';
process.env.JWT_EXPIRES_IN = '1d';

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../app');
const User = require('../models/User');
const db = require('./db');

const validUser = { name: 'Test User', email: 'test@example.com', password: 'password123' };

beforeAll(async () => {
  await db.connect();
  await User.init(); // make sure the unique email index exists
});
afterEach(async () => db.clear());
afterAll(async () => db.close());

describe('POST /api/auth/register', () => {
  it('registers a user and never returns the password hash', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);
    expect(res.statusCode).toBe(201);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.email).toBe('test@example.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('stores a hash, not the plain password', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const stored = await User.findOne({ email: validUser.email }).select('+passwordHash');
    expect(stored.passwordHash).not.toBe(validUser.password);
    expect(stored.passwordHash.length).toBeGreaterThan(20);
  });

  it('rejects a duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app).post('/api/auth/register').send(validUser);
    expect(res.statusCode).toBe(409);
  });

  it('rejects an invalid email with 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'not-an-email' });
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects a short password with 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, password: '123' });
    expect(res.statusCode).toBe(400);
  });

  it('rejects a missing body with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({});
    expect(res.statusCode).toBe(400);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send(validUser);
  });

  it('logs in with correct credentials and returns a token', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: validUser.password });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.token).toBeDefined();
  });

  it('rejects a wrong password with 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'wrongpassword' });
    expect(res.statusCode).toBe(401);
  });

  it('gives the same error for an unknown email as for a wrong password', async () => {
    const wrongPw = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'wrongpassword' });
    const noUser = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'password123' });
    expect(noUser.statusCode).toBe(401);
    expect(noUser.body.message).toBe(wrongPw.body.message);
  });
});

describe('GET /api/auth/me', () => {
  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.statusCode).toBe(401);
  });

  it('returns 401 for a tampered token', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);
    const tampered = reg.body.data.token.slice(0, -3) + 'abc';
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tampered}`);
    expect(res.statusCode).toBe(401);
  });

  it('returns 401 for an expired token', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);
    const id = reg.body.data.user._id;
    const expired = jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '-10s' });
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expired}`);
    expect(res.statusCode).toBe(401);
  });

  it('returns the user for a valid token', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.data.token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.user.email).toBe('test@example.com');
  });
});