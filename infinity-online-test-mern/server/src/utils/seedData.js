const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Question = require('../models/Question');

const SEED_QUESTIONS = [
  {
    text: 'Which HTTP status code best represents a duplicate test submission conflict?',
    options: ['200 OK', '401 Unauthorized', '409 Conflict', '502 Bad Gateway'],
    correctOption: 2,
  },
  {
    text: 'In MongoDB, which operator atomically updates specific fields without replacing the entire document?',
    options: ['$replace', '$set', '$assign', '$modify'],
    correctOption: 1,
  },
  {
    text: 'Which React hook is used to perform side effects such as fetching data or syncing timers?',
    options: ['useMemo', 'useRef', 'useEffect', 'useCallback'],
    correctOption: 2,
  },
  {
    text: 'Why should passwords be hashed with bcrypt instead of plain SHA-256?',
    options: [
      'bcrypt produces shorter strings',
      'bcrypt is intentionally slow and includes a per-password salt',
      'SHA-256 cannot run in Node.js',
      'bcrypt is reversible for password recovery',
    ],
    correctOption: 1,
  },
  {
    text: 'What does res.status(403) indicate in a REST API?',
    options: [
      'Resource not found',
      'Authenticated user lacks permission for the action',
      'Request body is malformed JSON',
      'Server timed out waiting for database',
    ],
    correctOption: 1,
  },
  {
    text: 'In Express.js, what is the purpose of calling next() inside middleware?',
    options: [
      'It immediately terminates the HTTP response',
      'It restarts the Node.js event loop',
      'It passes control to the next middleware or route handler',
      'It retries a failed database query',
    ],
    correctOption: 2,
  },
  {
    text: 'Which Mongoose query method prevents a sensitive field like passwordHash from being returned?',
    options: [
      '.hide("passwordHash")',
      '.select("-passwordHash")',
      '.omit("passwordHash")',
      '.strip("passwordHash")',
    ],
    correctOption: 1,
  },
  {
    text: 'What happens if a client-side countdown timer only relies on React state without server timestamps?',
    options: [
      'The timer resets whenever the browser refreshes',
      'The browser blocks setInterval after 1 minute',
      'MongoDB rejects incoming requests',
      'JWT tokens automatically expire',
    ],
    correctOption: 0,
  },
  {
    text: 'Which JavaScript array method returns a new array containing only elements that pass a condition?',
    options: ['map()', 'forEach()', 'filter()', 'reduce()'],
    correctOption: 2,
  },
  {
    text: 'In JWT authentication, which part of the token contains the user claims such as user ID and role?',
    options: ['Header', 'Payload', 'Signature', 'Salt'],
    correctOption: 1,
  },
  {
    text: 'What is the time complexity of looking up a key in a JavaScript Map on average?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctOption: 0,
  },
  {
    text: 'Which HTTP method is most appropriate for partially updating a single saved answer on an active test attempt?',
    options: ['GET', 'PATCH', 'HEAD', 'OPTIONS'],
    correctOption: 1,
  },
  {
    text: 'In React, why must each item in a rendered list have a stable unique key prop?',
    options: [
      'To encrypt the DOM nodes',
      'To help React efficiently identify which items changed, were added, or removed',
      'To allow CSS flexbox to align items',
      'To prevent CORS errors during API calls',
    ],
    correctOption: 1,
  },
  {
    text: 'What does CORS stand for in web security?',
    options: [
      'Cross-Origin Resource Sharing',
      'Client-Origin Request Signing',
      'Centralized Object Routing System',
      'Cross-Object Runtime Sandbox',
    ],
    correctOption: 0,
  },
  {
    text: 'Which Node.js global object provides access to environment variables like MONGO_URI?',
    options: ['window.env', 'global.config', 'process.env', 'node.vars'],
    correctOption: 2,
  },
];

// Idempotent startup seeder: ensures demo accounts exist and seeds 15 MCQs if bank is empty
async function ensureSeeded({ forceQuestions = false } = {}) {
  let admin = await User.findOne({ email: 'admin@infinityclasses.demo' });
  if (!admin) {
    const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
    admin = await User.create({
      name: 'Demo Admin',
      email: 'admin@infinityclasses.demo',
      passwordHash: adminPasswordHash,
      role: 'admin',
    });
    console.log('Seeded Demo Admin account');
  }

  const student = await User.findOne({ email: 'student@infinityclasses.demo' });
  if (!student) {
    const studentPasswordHash = await bcrypt.hash('Student@123', 10);
    await User.create({
      name: 'Demo Student',
      email: 'student@infinityclasses.demo',
      passwordHash: studentPasswordHash,
      role: 'student',
    });
    console.log('Seeded Demo Student account');
  }

  const existingCount = await Question.countDocuments();
  let inserted = 0;

  if (existingCount === 0 || forceQuestions) {
    for (const q of SEED_QUESTIONS) {
      const exists = await Question.findOne({ text: q.text });
      if (!exists) {
        await Question.create({ ...q, createdBy: admin._id });
        inserted += 1;
      }
    }
    if (inserted > 0) {
      console.log(`Seeded ${inserted} MCQ questions into MongoDB`);
    }
  }

  return { inserted };
}

module.exports = { SEED_QUESTIONS, ensureSeeded };
