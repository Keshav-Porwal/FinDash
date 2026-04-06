require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Record = require('../models/Record');

const seed = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI is missing in .env');
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    await User.deleteMany({ email: { $in: ['admin@demo.com', 'analyst@demo.com', 'viewer@demo.com'] } });

    const admin = await User.create({
      username: 'admin',
      email: 'admin@demo.com',
      password: 'Admin@123',
      role: 'Admin',
    });

    const analyst = await User.create({
      username: 'analyst',
      email: 'analyst@demo.com',
      password: 'Analyst@123',
      role: 'Analyst',
    });

    await User.create({
      username: 'viewer',
      email: 'viewer@demo.com',
      password: 'Viewer@123',
      role: 'Viewer',
    });

    await Record.deleteMany({ createdBy: { $in: [admin._id, analyst._id] } });

    await Record.insertMany([
      { amount: 5000, type: 'income', category: 'salary', notes: 'Monthly salary', createdBy: admin._id },
      { amount: 1200, type: 'expense', category: 'rent', notes: 'House rent', createdBy: admin._id },
      { amount: 300, type: 'expense', category: 'food', notes: 'Groceries', createdBy: admin._id },
      { amount: 2500, type: 'income', category: 'freelance', notes: 'Client payout', createdBy: analyst._id },
    ]);

    console.log('Seed complete');
    console.log('Demo users:');
    console.log('Admin   -> admin@demo.com / Admin@123');
    console.log('Analyst -> analyst@demo.com / Analyst@123');
    console.log('Viewer  -> viewer@demo.com / Viewer@123');
  } catch (error) {
    console.error('Seed failed:', error.message);
  } finally {
    await mongoose.disconnect();
  }
};

seed();
