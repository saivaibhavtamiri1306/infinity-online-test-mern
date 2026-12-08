require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { ensureSeeded } = require('./utils/seedData');

async function run() {
  await connectDB();
  const { inserted } = await ensureSeeded({ forceQuestions: true });
  console.log(`Seed complete. Demo accounts ready. Inserted ${inserted} new questions.`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
