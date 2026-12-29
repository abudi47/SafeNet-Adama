/**
 * Demo seeds create accounts with publicly documented passwords, and most of
 * them wipe the database first. Refuse to run them in production unless the
 * operator opts in, as the local Docker review stack does.
 */
module.exports = function assertDemoSeedAllowed(env = process.env) {
  if (env.NODE_ENV === 'production' && env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error(
      'Demo seeding is disabled in production. Set ALLOW_DEMO_SEED=true only for a local review stack.'
    );
  }
};
