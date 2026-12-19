const request = require('supertest');
const { builder, TOURIST, SUSPENDED } = require('./helpers/supabaseMock');

const mockFrom = jest.fn();
const mockGetUser = jest.fn();

jest.mock('../src/config/supabaseClient', () => ({
  from: (...args) => mockFrom(...args),
  auth: {
    admin: {},
    getSession: async () => ({ error: null }),
    getUser: (...args) => mockGetUser(...args),
  },
  createAuthClient: () => ({ auth: {} }),
}));

jest.mock('../src/services/chatService', () => ({
  reply: jest.fn(),
  isConfigured: jest.fn(() => true),
  MODEL: 'gemini-test',
}));

const app = require('../src/app');
const chatService = require('../src/services/chatService');

beforeEach(() => {
  jest.resetAllMocks();
  chatService.isConfigured.mockReturnValue(true);
});

describe('Chat History - Authentication', () => {

  test('GET history rejects missing token', async () => {
    const res = await request(app)
      .get('/api/chat/history');

    expect(res.status).toBe(401);
    expect(mockFrom).not.toHaveBeenCalled();
  });

  test('POST message rejects missing token', async () => {
    const res = await request(app)
      .post('/api/chat/message')
      .send({ message: 'Hello' });

    expect(res.status).toBe(401);
    expect(chatService.reply).not.toHaveBeenCalled();
    expect(mockFrom).not.toHaveBeenCalled();
  });

  test('DELETE history rejects missing token', async () => {
    const res = await request(app)
      .delete('/api/chat/history');

    expect(res.status).toBe(401);
    expect(mockFrom).not.toHaveBeenCalled();
  });

  test('GET history rejects invalid token', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: null },
      error: { message: 'Invalid token' },
    });

    const res = await request(app)
      .get('/api/chat/history')
      .set('Authorization', 'Bearer invalid-token');

    expect(res.status).toBe(401);
    expect(mockFrom).not.toHaveBeenCalled();
  });

  test('GET history rejects missing user profile', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: TOURIST.id } },
      error: null,
    });

    mockFrom.mockReturnValue(
      builder({ data: null, error: null })
    );

    const res = await request(app)
      .get('/api/chat/history')
      .set('Authorization', 'Bearer test-token');

    expect(res.status).toBe(401);
    expect(mockFrom).not.toHaveBeenCalledWith('chat_messages');
  });

  test('GET history rejects suspended account', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: SUSPENDED.id } },
      error: null,
    });

    mockFrom.mockReturnValue(
      builder({ data: SUSPENDED, error: null })
    );

    const res = await request(app)
      .get('/api/chat/history')
      .set('Authorization', 'Bearer test-token');

    expect(res.status).toBe(403);
    expect(mockFrom).not.toHaveBeenCalledWith('chat_messages');
  });

});
describe('Chat History - Retrieval', () => {

  const olderMessage = {
    id: 'message-1',
    sender: 'user',
    message: 'Recommend a destination in Sri Lanka.',
    created_at: '2026-12-18T10:00:00.000Z',
  };

  const newerMessage = {
    id: 'message-2',
    sender: 'bot',
    message: 'Visit Sinharaja Rainforest.',
    created_at: '2026-12-18T10:00:01.000Z',
  };

  const setupAuthenticatedUser = (historyResult) => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: TOURIST.id } },
      error: null,
    });

    const profileQuery = builder({
      data: TOURIST,
      error: null,
    });

    const historyQuery = builder(historyResult);

    mockFrom.mockImplementation((table) => {
      if (table === 'profiles') {
        return profileQuery;
      }

      if (table === 'chat_messages') {
        return historyQuery;
      }

      throw new Error(`Unexpected table: ${table}`);
    });

    return historyQuery;
  };

  test('GET history returns saved messages', async () => {
    setupAuthenticatedUser({
      data: [{ ...olderMessage }],
      error: null,
    });

    const res = await request(app)
      .get('/api/chat/history')
      .set('Authorization', 'Bearer test-token');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([olderMessage]);
  });

  test('GET history returns empty array for new user', async () => {
    setupAuthenticatedUser({
      data: [],
      error: null,
    });

    const res = await request(app)
      .get('/api/chat/history')
      .set('Authorization', 'Bearer test-token');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  test('GET history filters by authenticated user ID', async () => {
    const historyQuery = setupAuthenticatedUser({
      data: [],
      error: null,
    });

    const res = await request(app)
      .get('/api/chat/history')
      .set('Authorization', 'Bearer test-token');

    expect(res.status).toBe(200);
    expect(mockFrom).toHaveBeenCalledWith('chat_messages');

    expect(historyQuery.eq).toHaveBeenCalledWith(
      'user_id',
      TOURIST.id
    );
  });

  test('GET history returns messages in chronological order', async () => {
    const historyQuery = setupAuthenticatedUser({
      data: [
        { ...newerMessage },
        { ...olderMessage },
      ],
      error: null,
    });

    const res = await request(app)
      .get('/api/chat/history')
      .set('Authorization', 'Bearer test-token');

    expect(res.status).toBe(200);

    expect(res.body.data).toEqual([
      olderMessage,
      newerMessage,
    ]);

    expect(historyQuery.order).toHaveBeenNthCalledWith(
      1,
      'created_at',
      { ascending: false }
    );

    expect(historyQuery.order).toHaveBeenNthCalledWith(
      2,
      'id',
      { ascending: false }
    );

    expect(historyQuery.limit).toHaveBeenCalledWith(100);
  });

  test('GET history handles database query failure', async () => {
    setupAuthenticatedUser({
      data: null,
      error: { message: 'Database unavailable' },
    });

    const res = await request(app)
      .get('/api/chat/history')
      .set('Authorization', 'Bearer test-token');

    expect(res.status).toBe(500);
    expect(res.body.error).toBe(
      'Failed to retrieve chat history'
    );
  });

});

describe('Chat History - Message Persistence', () => {

  const userMessage = 'Recommend an activity in Ella.';
  const botReply = 'Explore Ella Rock on a guided hike.';

  const setupAuthenticatedUser = () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: TOURIST.id } },
      error: null,
    });

    const profileQuery = builder({
      data: TOURIST,
      error: null,
    });

    const historyQuery = builder({
      data: [],
      error: null,
    });

    const insertQuery = builder({
      data: [
        {
          id: 'saved-user-message',
          user_id: TOURIST.id,
          sender: 'user',
          message: userMessage,
        },
        {
          id: 'saved-bot-message',
          user_id: TOURIST.id,
          sender: 'bot',
          message: botReply,
        },
      ],
      error: null,
    });

    let chatQueryCount = 0;

    mockFrom.mockImplementation((table) => {
      if (table === 'profiles') {
        return profileQuery;
      }

      if (table === 'chat_messages') {
        chatQueryCount += 1;

        return chatQueryCount === 1
          ? historyQuery
          : insertQuery;
      }

      throw new Error(`Unexpected table: ${table}`);
    });

    chatService.reply.mockResolvedValue({
      reply: botReply,
      refused: false,
      model: 'gemini-test',
    });

    return { historyQuery, insertQuery };
  };

  test('POST message returns assistant reply', async () => {
    setupAuthenticatedUser();

    const res = await request(app)
      .post('/api/chat/message')
      .set('Authorization', 'Bearer test-token')
      .send({ message: userMessage });

    expect(res.status).toBe(200);
    expect(res.body.data.reply).toBe(botReply);
    expect(chatService.reply).toHaveBeenCalledTimes(1);
  });

  test('POST message saves both messages for authenticated user', async () => {
    const { historyQuery, insertQuery } =
      setupAuthenticatedUser();

    const res = await request(app)
      .post('/api/chat/message')
      .set('Authorization', 'Bearer test-token')
      .send({
        message: userMessage,
        user_id: 'another-user-id',
      });

    expect(res.status).toBe(200);

    expect(historyQuery.eq).toHaveBeenCalledWith(
      'user_id',
      TOURIST.id
    );

    expect(insertQuery.insert).toHaveBeenCalledTimes(1);

    expect(insertQuery.insert).toHaveBeenCalledWith([
      expect.objectContaining({
        user_id: TOURIST.id,
        sender: 'user',
        message: userMessage,
      }),
      expect.objectContaining({
        user_id: TOURIST.id,
        sender: 'bot',
        message: botReply,
      }),
    ]);
  });

  test('POST message rejects empty message', async () => {
    setupAuthenticatedUser();

    const res = await request(app)
      .post('/api/chat/message')
      .set('Authorization', 'Bearer test-token')
      .send({ message: '   ' });

    expect(res.status).toBe(400);
    expect(chatService.reply).not.toHaveBeenCalled();
    expect(mockFrom).not.toHaveBeenCalledWith(
      'chat_messages'
    );
  });


  test('POST message handles AI service failure', async () => {
    const { insertQuery } = setupAuthenticatedUser();

    const aiError = new Error(
      'Chat assistant is unavailable'
    );

    aiError.status = 502;

    chatService.reply.mockRejectedValue(aiError);

    const res = await request(app)
      .post('/api/chat/message')
      .set('Authorization', 'Bearer test-token')
      .send({ message: userMessage });

    expect(res.status).toBe(502);

    expect(res.body.error).toBe(
      'Chat assistant is unavailable'
    );

    expect(chatService.reply).toHaveBeenCalledTimes(1);

    expect(insertQuery.insert).not.toHaveBeenCalled();
  });

  test('POST message handles database save failure', async () => {
    const { insertQuery } = setupAuthenticatedUser();

    const failedInsertQuery = builder({
      data: null,
      error: { message: 'Database insert failed' },
    });

    insertQuery.select.mockReturnValue(failedInsertQuery);

    const res = await request(app)
      .post('/api/chat/message')
      .set('Authorization', 'Bearer test-token')
      .send({ message: userMessage });

    expect(res.status).toBe(500);

    expect(res.body.error).toBe(
      'Failed to process chat message'
    );

    expect(chatService.reply).toHaveBeenCalledTimes(1);

    expect(insertQuery.insert).toHaveBeenCalledTimes(1);

    expect(res.body.data).toBeUndefined();
  });


});

describe('Chat History - Deletion', () => {

  const setupAuthenticatedUser = (deleteResult) => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: TOURIST.id } },
      error: null,
    });

    const profileQuery = builder({
      data: TOURIST,
      error: null,
    });

    const deleteQuery = builder(deleteResult);

    mockFrom.mockImplementation((table) => {
      if (table === 'profiles') {
        return profileQuery;
      }

      if (table === 'chat_messages') {
        return deleteQuery;
      }

      throw new Error(`Unexpected table: ${table}`);
    });

    return deleteQuery;
  };

  test('DELETE history clears saved messages', async () => {
    const deleteQuery = setupAuthenticatedUser({
      data: null,
      error: null,
    });

    const res = await request(app)
      .delete('/api/chat/history')
      .set('Authorization', 'Bearer test-token');

    expect(res.status).toBe(200);

    expect(res.body.success).toBe(true);

    expect(res.body.message).toBe(
      'Chat history cleared successfully'
    );

    expect(mockFrom).toHaveBeenCalledWith(
      'chat_messages'
    );

    expect(deleteQuery.delete).toHaveBeenCalledTimes(1);
  });

  test('DELETE history filters by authenticated user ID', async () => {
    const deleteQuery = setupAuthenticatedUser({
      data: null,
      error: null,
    });

    const res = await request(app)
      .delete('/api/chat/history')
      .set('Authorization', 'Bearer test-token')
      .send({ user_id: 'another-user-id' });

    expect(res.status).toBe(200);

    expect(deleteQuery.eq).toHaveBeenCalledTimes(1);

    expect(deleteQuery.eq).toHaveBeenCalledWith(
      'user_id',
      TOURIST.id
    );

    expect(deleteQuery.eq).not.toHaveBeenCalledWith(
      'user_id',
      'another-user-id'
    );
  });

  test('DELETE history succeeds when history is empty', async () => {
    const deleteQuery = setupAuthenticatedUser({
      data: [],
      error: null,
      count: 0,
    });

    const res = await request(app)
      .delete('/api/chat/history')
      .set('Authorization', 'Bearer test-token');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    expect(deleteQuery.eq).toHaveBeenCalledWith(
      'user_id',
      TOURIST.id
    );
  });

  test('DELETE history handles database deletion failure', async () => {
    setupAuthenticatedUser({
      data: null,
      error: { message: 'Database deletion failed' },
    });

    const res = await request(app)
      .delete('/api/chat/history')
      .set('Authorization', 'Bearer test-token');

    expect(res.status).toBe(500);

    expect(res.body.error).toBe(
      'Failed to clear chat history'
    );

    expect(res.body.success).not.toBe(true);
  });

});
describe('Chat History - Cross-user Isolation', () => {

  const userA = TOURIST;

  const userB = {
    ...TOURIST,
    id: 'tourist-3',
    name: 'Second Tourist',
    email: 'tourist-b@test.lk',
  };

  const messageA = {
    id: 'user-a-message',
    user_id: userA.id,
    sender: 'user',
    message: 'Recommend an activity in Ella.',
    created_at: '2026-12-18T10:00:00.000Z',
  };

  const messageB = {
    id: 'user-b-message',
    user_id: userB.id,
    sender: 'user',
    message: 'Recommend a beach in Sri Lanka.',
    created_at: '2026-12-18T10:01:00.000Z',
  };

  test('GET history isolates messages between two users', async () => {

    const storedMessages = [messageA, messageB];

    const setupUser = (user) => {
      mockGetUser.mockResolvedValue({
        data: { user: { id: user.id } },
        error: null,
      });

      const profileQuery = builder({
        data: user,
        error: null,
      });

      const historyQuery = builder();

      historyQuery.then = (resolve, reject) => {
        const filter = historyQuery.calls.find(
          ([method, column]) =>
            method === 'eq' && column === 'user_id'
        );

        const rows = filter
          ? storedMessages.filter(
              (item) => item.user_id === filter[2]
            )
          : storedMessages;

        const data = rows.map(({ user_id, ...item }) => item);

        return Promise.resolve({
          data,
          error: null,
        }).then(resolve, reject);
      };

      mockFrom.mockImplementation((table) => {
        if (table === 'profiles') {
          return profileQuery;
        }

        if (table === 'chat_messages') {
          return historyQuery;
        }

        throw new Error(`Unexpected table: ${table}`);
      });

      return historyQuery;
    };

    const queryA = setupUser(userA);

    const resA = await request(app)
      .get('/api/chat/history')
      .query({ user_id: userB.id })
      .set('Authorization', 'Bearer user-a-token');

    expect(resA.status).toBe(200);
    expect(resA.body.data).toHaveLength(1);
    expect(resA.body.data[0].id).toBe(messageA.id);

    expect(queryA.eq).toHaveBeenCalledWith(
      'user_id',
      userA.id
    );

    const queryB = setupUser(userB);

    const resB = await request(app)
      .get('/api/chat/history')
      .query({ user_id: userA.id })
      .set('Authorization', 'Bearer user-b-token');

    expect(resB.status).toBe(200);
    expect(resB.body.data).toHaveLength(1);
    expect(resB.body.data[0].id).toBe(messageB.id);

    expect(queryB.eq).toHaveBeenCalledWith(
      'user_id',
      userB.id
    );

  });


  test('DELETE history isolates messages between two users', async () => {

    let storedMessages = [messageA, messageB];

    const setupUser = (user) => {
      mockGetUser.mockResolvedValue({
        data: { user: { id: user.id } },
        error: null,
      });

      const profileQuery = builder({
        data: user,
        error: null,
      });

      const historyQuery = builder();

      historyQuery.then = (resolve, reject) => {
        const filter = historyQuery.calls.find(
          ([method, column]) =>
            method === 'eq' && column === 'user_id'
        );

        const isDelete = historyQuery.calls.some(
          ([method]) => method === 'delete'
        );

        if (isDelete) {
          storedMessages = filter
            ? storedMessages.filter(
                (item) => item.user_id !== filter[2]
              )
            : [];

          return Promise.resolve({
            data: null,
            error: null,
          }).then(resolve, reject);
        }

        const rows = filter
          ? storedMessages.filter(
              (item) => item.user_id === filter[2]
            )
          : storedMessages;

        const data = rows.map(
          ({ user_id, ...item }) => item
        );

        return Promise.resolve({
          data,
          error: null,
        }).then(resolve, reject);
      };

      mockFrom.mockImplementation((table) => {
        if (table === 'profiles') {
          return profileQuery;
        }

        if (table === 'chat_messages') {
          return historyQuery;
        }

        throw new Error(`Unexpected table: ${table}`);
      });

      return historyQuery;
    };

    const deleteQueryA = setupUser(userA);

    const deleteResA = await request(app)
      .delete('/api/chat/history')
      .query({ user_id: userB.id })
      .set('Authorization', 'Bearer user-a-token');

    expect(deleteResA.status).toBe(200);
    expect(deleteResA.body.success).toBe(true);

    expect(deleteQueryA.delete).toHaveBeenCalled();

    expect(deleteQueryA.eq).toHaveBeenCalledWith(
      'user_id',
      userA.id
    );

    expect(storedMessages).toEqual([messageB]);

    setupUser(userA);

    const resA = await request(app)
      .get('/api/chat/history')
      .set('Authorization', 'Bearer user-a-token');

    expect(resA.status).toBe(200);
    expect(resA.body.data).toEqual([]);

    setupUser(userB);

    const resB = await request(app)
      .get('/api/chat/history')
      .set('Authorization', 'Bearer user-b-token');

    expect(resB.status).toBe(200);
    expect(resB.body.data).toHaveLength(1);
    expect(resB.body.data[0].id).toBe(messageB.id);

  });


});
