const express = require('express');
const mongoose = require('mongoose');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

const TEST_DURATION_MS = 10 * 60 * 1000; // 10 minutes
const TEST_QUESTION_COUNT = 10;

router.use(authenticate);

function toPlainMap(source) {
  const result = new Map();
  if (!source) return result;
  if (typeof source.entries === 'function') {
    for (const [k, v] of source.entries()) {
      result.set(String(k), v);
    }
  } else if (typeof source === 'object') {
    for (const [k, v] of Object.entries(source)) {
      result.set(String(k), v);
    }
  }
  return result;
}

// Strict serializer for active tests: NEVER includes correctOption
function serializeActiveAttempt(attempt) {
  const now = Date.now();
  const remainingMs = Math.max(0, attempt.expiresAt.getTime() - now);
  const answersMap = toPlainMap(attempt.selectedAnswers);

  return {
    id: attempt._id.toString(),
    status: attempt.status,
    startedAt: attempt.startedAt,
    expiresAt: attempt.expiresAt,
    serverTime: new Date(now).toISOString(),
    remainingMs,
    totalQuestions: attempt.totalQuestions,
    selectedAnswers: Object.fromEntries(answersMap),
    questions: attempt.questions.map((q) => ({
      id: q.questionId.toString(),
      text: q.text,
      options: q.options,
    })),
  };
}

// Detailed serializer ONLY for submitted attempts
function serializeSubmittedResult(attempt) {
  const answersMap = toPlainMap(attempt.selectedAnswers);
  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;

  const breakdown = attempt.questions.map((q) => {
    const qId = q.questionId.toString();
    const hasAnswer = answersMap.has(qId);
    const selectedOption = hasAnswer ? answersMap.get(qId) : null;
    const isCorrect = selectedOption === q.correctOption;

    if (selectedOption === null) {
      unansweredCount += 1;
    } else if (isCorrect) {
      correctCount += 1;
    } else {
      wrongCount += 1;
    }

    return {
      questionId: qId,
      text: q.text,
      options: q.options,
      selectedOption,
      correctOption: q.correctOption,
      isCorrect,
    };
  });

  return {
    id: attempt._id.toString(),
    score: attempt.score,
    totalQuestions: attempt.totalQuestions,
    correctCount,
    wrongCount,
    unansweredCount,
    startedAt: attempt.startedAt,
    submittedAt: attempt.submittedAt,
    timeTakenSeconds: attempt.timeTakenSeconds,
    autoSubmitted: attempt.autoSubmitted,
    breakdown,
  };
}

// Atomic finalization: guarantees a test cannot be submitted twice
async function finalizeAttempt(attemptDoc, incomingAnswers = null, isAutoSubmit = false) {
  const merged = toPlainMap(attemptDoc.selectedAnswers);
  const validIds = new Set(attemptDoc.questions.map((q) => q.questionId.toString()));

  if (incomingAnswers && typeof incomingAnswers === 'object') {
    for (const [qId, opt] of Object.entries(incomingAnswers)) {
      if (!validIds.has(qId)) continue;
      if (opt === null || opt === undefined) {
        merged.delete(qId);
      } else if (Number.isInteger(opt) && opt >= 0 && opt <= 3) {
        merged.set(qId, opt);
      }
    }
  }

  let score = 0;
  for (const q of attemptDoc.questions) {
    const chosen = merged.get(q.questionId.toString());
    if (chosen === q.correctOption) {
      score += 1;
    }
  }

  const nowMs = Date.now();
  const expired = nowMs >= attemptDoc.expiresAt.getTime();
  const effectiveEndMs = Math.min(nowMs, attemptDoc.expiresAt.getTime());
  const submittedAt = new Date(effectiveEndMs);
  const timeTakenSeconds = Math.max(
    0,
    Math.round((effectiveEndMs - attemptDoc.startedAt.getTime()) / 1000)
  );

  // Atomic guard: succeeds ONLY if status is STILL 'in_progress'
  const updated = await Attempt.findOneAndUpdate(
    { _id: attemptDoc._id, userId: attemptDoc.userId, status: 'in_progress' },
    {
      $set: {
        status: 'submitted',
        selectedAnswers: Object.fromEntries(merged),
        score,
        submittedAt,
        timeTakenSeconds,
        autoSubmitted: Boolean(isAutoSubmit || expired),
      },
    },
    { new: true }
  );

  return updated;
}

// GET /api/attempts/active — resumes active test or auto-submits if expired while browser closed
router.get('/active', async (req, res, next) => {
  try {
    const active = await Attempt.findOne({
      userId: req.user.id,
      status: 'in_progress',
    }).sort({ startedAt: -1 });

    if (!active) {
      return res.json({ activeAttempt: null });
    }

    if (Date.now() >= active.expiresAt.getTime()) {
      await finalizeAttempt(active, null, true);
      return res.json({
        activeAttempt: null,
        autoSubmittedAttemptId: active._id.toString(),
      });
    }

    return res.json({ activeAttempt: serializeActiveAttempt(active) });
  } catch (err) {
    next(err);
  }
});

// POST /api/attempts/start — resumes existing active test or creates a new 10-MCQ attempt
router.post('/start', async (req, res, next) => {
  try {
    const existing = await Attempt.findOne({
      userId: req.user.id,
      status: 'in_progress',
    }).sort({ startedAt: -1 });

    if (existing) {
      if (Date.now() < existing.expiresAt.getTime()) {
        return res.json({
          resumed: true,
          attempt: serializeActiveAttempt(existing),
        });
      }
      await finalizeAttempt(existing, null, true);
    }

    const sampled = await Question.aggregate([{ $sample: { size: TEST_QUESTION_COUNT } }]);
    if (sampled.length === 0) {
      return res.status(400).json({ message: 'No questions available in the database yet.' });
    }

    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + TEST_DURATION_MS);

    const attempt = await Attempt.create({
      userId: req.user.id,
      questions: sampled.map((q) => ({
        questionId: q._id,
        text: q.text,
        options: q.options,
        correctOption: q.correctOption,
      })),
      selectedAnswers: {},
      status: 'in_progress',
      startedAt,
      expiresAt,
      totalQuestions: sampled.length,
    });

    res.status(201).json({
      resumed: false,
      attempt: serializeActiveAttempt(attempt),
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/attempts/:id/answer — persists each selection so refreshes never lose progress
router.patch('/:id/answer', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid attempt ID.' });
    }

    const { questionId, selectedOption } = req.body;
    const attempt = await Attempt.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!attempt) {
      return res.status(404).json({ message: 'Attempt not found.' });
    }
    if (attempt.status !== 'in_progress') {
      return res.status(409).json({ message: 'Attempt has already been submitted.' });
    }

    if (Date.now() >= attempt.expiresAt.getTime()) {
      await finalizeAttempt(attempt, null, true);
      return res.status(410).json({
        expired: true,
        attemptId: attempt._id.toString(),
        message: 'Time expired. Test was auto-submitted.',
      });
    }

    const validQuestion = attempt.questions.some(
      (q) => q.questionId.toString() === String(questionId)
    );
    if (!validQuestion) {
      return res.status(400).json({ message: 'Question does not belong to this attempt.' });
    }

    const updateOp =
      selectedOption === null || selectedOption === undefined
        ? { $unset: { [`selectedAnswers.${questionId}`]: '' } }
        : Number.isInteger(selectedOption) && selectedOption >= 0 && selectedOption <= 3
          ? { $set: { [`selectedAnswers.${questionId}`]: selectedOption } }
          : null;

    if (!updateOp) {
      return res.status(400).json({ message: 'selectedOption must be 0-3 or null.' });
    }

    const updated = await Attempt.findOneAndUpdate(
      { _id: attempt._id, userId: req.user.id, status: 'in_progress' },
      updateOp,
      { new: true }
    );

    if (!updated) {
      return res.status(409).json({ message: 'Attempt has already been submitted.' });
    }

    res.json({
      saved: true,
      remainingMs: Math.max(0, updated.expiresAt.getTime() - Date.now()),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/attempts/:id/submit — grades server-side and locks attempt atomically
router.post('/:id/submit', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid attempt ID.' });
    }

    const attempt = await Attempt.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!attempt) {
      return res.status(404).json({ message: 'Attempt not found.' });
    }
    if (attempt.status === 'submitted') {
      return res.status(409).json({ message: 'This test has already been submitted.' });
    }

    const updated = await finalizeAttempt(
      attempt,
      req.body?.answers || null,
      Boolean(req.body?.autoSubmit)
    );

    if (!updated) {
      return res.status(409).json({ message: 'This test has already been submitted.' });
    }

    res.json({ result: serializeSubmittedResult(updated) });
  } catch (err) {
    next(err);
  }
});

// GET /api/attempts/history — returns past submitted attempts
router.get('/history', async (req, res, next) => {
  try {
    const expiredAttempts = await Attempt.find({
      userId: req.user.id,
      status: 'in_progress',
      expiresAt: { $lte: new Date() },
    });
    for (const stale of expiredAttempts) {
      await finalizeAttempt(stale, null, true);
    }

    const attempts = await Attempt.find({
      userId: req.user.id,
      status: 'submitted',
    })
      .select('_id score totalQuestions startedAt submittedAt timeTakenSeconds autoSubmitted')
      .sort({ submittedAt: -1 });

    res.json({
      attempts: attempts.map((a) => ({
        id: a._id.toString(),
        score: a.score,
        totalQuestions: a.totalQuestions,
        startedAt: a.startedAt,
        submittedAt: a.submittedAt,
        timeTakenSeconds: a.timeTakenSeconds,
        autoSubmitted: a.autoSubmitted,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/attempts/:id/result — returns full review ONLY after submission
router.get('/:id/result', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid attempt ID.' });
    }

    let attempt = await Attempt.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!attempt) {
      return res.status(404).json({ message: 'Attempt not found.' });
    }

    if (attempt.status !== 'submitted') {
      if (Date.now() >= attempt.expiresAt.getTime()) {
        attempt = await finalizeAttempt(attempt, null, true);
        if (!attempt) {
          attempt = await Attempt.findOne({ _id: req.params.id, userId: req.user.id });
        }
      } else {
        return res
          .status(403)
          .json({ message: 'Results cannot be viewed before submitting the test.' });
      }
    }

    res.json({ result: serializeSubmittedResult(attempt) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
