import { apiFetch, isAuthenticationError } from './api';

describe('apiFetch resilience', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.restoreAllMocks();
  });

  test('classifies network failures without deleting session state', async () => {
    localStorage.setItem('reviewly_token', 'still-valid');
    global.fetch = jest.fn().mockRejectedValue(new TypeError('offline'));

    await expect(apiFetch('/auth/me')).rejects.toMatchObject({
      status: 0,
      isNetworkError: true,
    });
    expect(localStorage.getItem('reviewly_token')).toBe('still-valid');
  });

  test('preserves HTTP status when a gateway returns non-JSON content', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 502,
      text: async () => '<html>Bad gateway</html>',
    });

    await expect(apiFetch('/exams/attempts/123/submit', { method: 'POST' }))
      .rejects.toMatchObject({ status: 502 });
  });

  test('only treats a confirmed 401 as an authentication failure', () => {
    expect(isAuthenticationError({ status: 401 })).toBe(true);
    expect(isAuthenticationError({ status: 429 })).toBe(false);
    expect(isAuthenticationError({ status: 500 })).toBe(false);
    expect(isAuthenticationError({ status: 0 })).toBe(false);
  });
});
