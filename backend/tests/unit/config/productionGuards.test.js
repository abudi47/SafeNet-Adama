const { getJwtSecret } = require('../../../src/config/jwt');
const assertDemoSeedAllowed = require('../../../src/seeds/assertDemoSeedAllowed');

describe('production guards', () => {
  it('refuses to start in production without JWT_SECRET', () => {
    expect(() => getJwtSecret({ NODE_ENV: 'production' })).toThrow(/JWT_SECRET/);
  });

  it('uses the configured JWT_SECRET', () => {
    expect(getJwtSecret({ NODE_ENV: 'production', JWT_SECRET: 'abc' })).toBe('abc');
  });

  it('falls back to a development secret outside production', () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    expect(getJwtSecret({ NODE_ENV: 'development' })).toBeTruthy();
  });

  it('blocks demo seeding in production unless explicitly allowed', () => {
    expect(() => assertDemoSeedAllowed({ NODE_ENV: 'production' })).toThrow(/disabled/);
    expect(() =>
      assertDemoSeedAllowed({ NODE_ENV: 'production', ALLOW_DEMO_SEED: 'true' })
    ).not.toThrow();
    expect(() => assertDemoSeedAllowed({ NODE_ENV: 'development' })).not.toThrow();
  });
});
