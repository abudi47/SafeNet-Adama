const { validateApiKey } = require('../../src/middleware/apiKey');

describe('validateApiKey middleware', () => {
  const originalKey = process.env.API_KEY;

  const mockRes = () => {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
  };

  afterEach(() => {
    process.env.API_KEY = originalKey;
  });

  it('returns 401 when X-API-Key header is missing', () => {
    process.env.API_KEY = 'secret-key';
    const req = { headers: {} };
    const res = mockRes();
    const next = jest.fn();

    validateApiKey(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining('Missing') }),
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 for wrong API key', () => {
    process.env.API_KEY = 'secret-key';
    const req = { headers: { 'x-api-key': 'wrong-key' } };
    const res = mockRes();
    const next = jest.fn();

    validateApiKey(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('calls next for valid API key', () => {
    process.env.API_KEY = 'secret-key';
    const req = { headers: { 'x-api-key': 'secret-key' } };
    const res = mockRes();
    const next = jest.fn();

    validateApiKey(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('returns 503 when API_KEY env is not configured', () => {
    delete process.env.API_KEY;
    const req = { headers: { 'x-api-key': 'any' } };
    const res = mockRes();
    const next = jest.fn();

    validateApiKey(req, res, next);

    expect(res.status).toHaveBeenCalledWith(503);
    expect(next).not.toHaveBeenCalled();
  });
});
