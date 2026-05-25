const { MongoMemoryServer } = require('mongodb-memory-server');

module.exports = async function globalSetup() {
  const mongod = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongod.getUri();
  process.env.JWT_SECRET = 'test-jwt-secret-for-safenet';
  process.env.NODE_ENV = 'test';
  global.__MONGOD__ = mongod;
};
