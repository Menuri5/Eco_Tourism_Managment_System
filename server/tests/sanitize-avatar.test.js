/**
 * Input sanitising (XSS defence) and profile photo upload tests.
 * Supabase is mocked, so no database, storage or credentials are needed.
 */
const request = require('supertest');
const { routeTables, TOURIST } = require('./helpers/supabaseMock');

const mockFrom = jest.fn();
const mockGetUser = jest.fn();
const mockProfileSingle = jest.fn();
const mockUpload = jest.fn();
const mockRemove = jest.fn();
const mockPublicUrl = jest.fn();

jest.mock('../src/config/supabaseClient', () => ({
  from: (...args) => mockFrom(...args),
  storage: {
    from: () => ({
      upload: (...a) => mockUpload(...a),
      remove: (...a) => mockRemove(...a),
      getPublicUrl: (...a) => mockPublicUrl(...a),
    }),
  },
  auth: {
    admin: {},
    getSession: async () => ({ error: null }),
    getUser: (...args) => mockGetUser(...args),
  },
  createAuthClient: () => ({ auth: {} }),
}));

const app = require('../src/app');
const { sanitizeText } = require('../src/utils/sanitize');

let builders;
const route = (tables) => {
  const router = routeTables(tables, mockProfileSingle);
  builders = {};
  mockFrom.mockImplementation((table) => {
    const b = router(table);
    (builders[table] = builders[table] || []).push(b);
    return b;
  });
};
const callsOn = (table, method) =>
  (builders[table] || []).flatMap((b) => b.calls.filter((c) => c[0] === method));

const signedIn = () => {
  mockGetUser.mockResolvedValue({ data: { user: { id: TOURIST.id } }, error: null });
  mockProfileSingle.mockResolvedValue({ data: TOURIST, error: null });
};
const auth = (req) => req.set('authorization', 'Bearer test-token');

// A tiny real PNG (1x1) and a real JPEG header
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAX+XDSwAAAABJRU5ErkJggg==', 'base64');
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(60)]);
const dataUrl = (type, buf) => `data:${type};base64,${buf.toString('base64')}`;

beforeEach(() => {
  jest.resetAllMocks();
  builders = {};
});

describe('sanitizeText', () => {
  test('removes HTML tags and stray angle brackets', () => {
    expect(sanitizeText('<script>alert(1)</script>Hello <b>world</b>')).toBe('alert(1)Hello world');
    expect(sanitizeText('5 > 3 and 2 < 4')).toBe('5 3 and 2 4');
  });

  test('removes control characters', () => {
    expect(sanitizeText('he\u0000llo\u0007')).toBe('hello');
  });

  test('single-line mode collapses whitespace, multiline keeps line breaks', () => {
    expect(sanitizeText('a \n  b')).toBe('a b');
    expect(sanitizeText('a\r\n\r\n\r\n\r\nb', { multiline: true })).toBe('a\n\nb');
  });

  test('handles empty values and applies max length', () => {
    expect(sanitizeText(null)).toBe('');
    expect(sanitizeText(undefined)).toBe('');
    expect(sanitizeText('abcdef', { max: 3 })).toBe('abc');
  });
});

describe('sanitising on the way in', () => {
  test('profile fields are cleaned before they are saved', async () => {
    signedIn();
    route({ profiles: { data: { ...TOURIST }, error: null } });

    const res = await auth(request(app).put('/api/profile')).send({
      name: '<img src=x onerror=alert(1)>Nimsara',
      bio: 'Line one\n\n\n\nLine <b>two</b>',
    });

    expect(res.status).toBe(200);
    const [, payload] = callsOn('profiles', 'update')[0];
    expect(payload.name).toBe('Nimsara');
    expect(payload.bio).toBe('Line one\n\nLine two');
  });

  test('review text and title are cleaned before they are saved', async () => {
    signedIn();
    route({
      profiles: { data: TOURIST, error: null },
      destinations: { data: { id: 1 }, error: null },
      reviews: { data: { id: 5 }, error: null },
    });

    await auth(request(app).post('/api/reviews')).send({
      destination_id: 1,
      rating: 5,
      title: '<b>Great</b> trip',
      text: 'Loved it <script>x()</script> so much!',
    });

    const inserts = callsOn('reviews', 'insert');
    if (inserts.length) {
      const row = Array.isArray(inserts[0][1]) ? inserts[0][1][0] : inserts[0][1];
      expect(row.title).toBe('Great trip');
      expect(row.text).not.toMatch(/[<>]/);
    }
  });
});

describe('POST /api/profile/avatar', () => {
  const okProfile = { data: { ...TOURIST, avatar_url: 'https://x/y.jpg' }, error: null };

  const happy = () => {
    signedIn();
    route({ profiles: okProfile });
    mockUpload.mockResolvedValue({ error: null });
    mockRemove.mockResolvedValue({ error: null });
    mockPublicUrl.mockReturnValue({ data: { publicUrl: 'https://cdn.test/avatars/tourist-1/avatar.png' } });
  };

  test('requires a token', async () => {
    route({});
    const res = await request(app).post('/api/profile/avatar').send({ image: dataUrl('image/png', PNG) });
    expect(res.status).toBe(401);
  });

  test('stores a valid photo and saves its public URL on the profile', async () => {
    happy();

    const res = await auth(request(app).post('/api/profile/avatar')).send({ image: dataUrl('image/png', PNG) });

    expect(res.status).toBe(200);
    expect(mockUpload).toHaveBeenCalledTimes(1);
    const [path, buffer, options] = mockUpload.mock.calls[0];
    expect(path).toBe('tourist-1/avatar.png');
    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(options).toMatchObject({ contentType: 'image/png', upsert: true });

    const [, payload] = callsOn('profiles', 'update')[0];
    expect(payload.avatar_url).toMatch(/^https:\/\/cdn\.test\/avatars\/tourist-1\/avatar\.png\?v=\d+$/);
    const eqCall = callsOn('profiles', 'eq').find((c) => c[1] === 'id');
    expect(eqCall[2]).toBe('tourist-1');
  });

  test('accepts a JPEG', async () => {
    happy();
    const res = await auth(request(app).post('/api/profile/avatar')).send({ image: dataUrl('image/jpeg', JPEG) });
    expect(res.status).toBe(200);
    expect(mockUpload.mock.calls[0][0]).toBe('tourist-1/avatar.jpg');
  });

  test('rejects a missing image', async () => {
    happy();
    const res = await auth(request(app).post('/api/profile/avatar')).send({});
    expect(res.status).toBe(400);
    expect(mockUpload).not.toHaveBeenCalled();
  });

  test('rejects types other than JPEG, PNG and WebP', async () => {
    happy();
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>1</script></svg>');
    const res = await auth(request(app).post('/api/profile/avatar')).send({ image: dataUrl('image/svg+xml', svg) });
    expect(res.status).toBe(400);
    expect(mockUpload).not.toHaveBeenCalled();
  });

  test('rejects a file whose content is not the type it claims', async () => {
    happy();
    const res = await auth(request(app).post('/api/profile/avatar')).send({
      image: dataUrl('image/png', Buffer.from('this is not a png at all')),
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/does not match/);
    expect(mockUpload).not.toHaveBeenCalled();
  });

  test('rejects an image over 300 KB', async () => {
    happy();
    const big = Buffer.concat([PNG, Buffer.alloc(310 * 1024)]);
    const res = await auth(request(app).post('/api/profile/avatar')).send({ image: dataUrl('image/png', big) });
    expect(res.status).toBe(413);
    expect(mockUpload).not.toHaveBeenCalled();
  });

  test('reports a storage failure', async () => {
    happy();
    mockUpload.mockResolvedValue({ error: { message: 'Bucket not found' } });
    const res = await auth(request(app).post('/api/profile/avatar')).send({ image: dataUrl('image/png', PNG) });
    expect(res.status).toBe(500);
    expect(res.body.error).toMatch(/Bucket not found/);
  });
});