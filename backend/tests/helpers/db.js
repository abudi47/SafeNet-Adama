const mongoose = require('mongoose');

let connected = false;

async function connectTestDb() {
  if (connected) return mongoose.connection;
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI not set — run tests via jest globalSetup');
  await mongoose.connect(uri);
  connected = true;
  return mongoose.connection;
}

async function clearDatabase() {
  const { collections } = mongoose.connection;
  await Promise.all(
    Object.values(collections).map((col) => col.deleteMany({})),
  );
}

async function disconnectTestDb() {
  if (!connected) return;
  await mongoose.disconnect();
  connected = false;
}

module.exports = { connectTestDb, clearDatabase, disconnectTestDb };
