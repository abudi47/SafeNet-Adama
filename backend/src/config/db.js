const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect('mongodb+srv://abduselamt47_db_user:wsxpeRdGAfgRxXzx@safenet.aievb8f.mongodb.net/safenet_upiis?retryWrites=true&w=majority&appName=safenet', {
      autoIndex: process.env.NODE_ENV !== 'production',
    });
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
