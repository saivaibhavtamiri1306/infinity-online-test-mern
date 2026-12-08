const express = require('express');
const mongoose = require('mongoose');
const Question = require('../models/Question');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, requireAdmin);

function validateQuestionPayload({ text, options, correctOption }) {
  if (!text || typeof text !== 'string' || !text.trim()) {
    return 'Question text is required.';
  }
  if (
    !Array.isArray(options) ||
    options.length !== 4 ||
    options.some((opt) => typeof opt !== 'string' || !opt.trim())
  ) {
    return 'Exactly 4 non-empty options are required.';
  }
  const idx = Number(correctOption);
  if (!Number.isInteger(idx) || idx < 0 || idx > 3) {
    return 'correctOption must be an integer between 0 and 3.';
  }
  return null;
}

router.get('/questions', async (req, res, next) => {
  try {
    const questions = await Question.find().sort({ createdAt: -1 });
    res.json({ questions });
  } catch (err) {
    next(err);
  }
});

router.post('/questions', async (req, res, next) => {
  try {
    const error = validateQuestionPayload(req.body);
    if (error) return res.status(400).json({ message: error });

    const question = await Question.create({
      text: req.body.text.trim(),
      options: req.body.options.map((o) => o.trim()),
      correctOption: Number(req.body.correctOption),
      createdBy: req.user.id,
    });

    res.status(201).json({ question });
  } catch (err) {
    next(err);
  }
});

router.put('/questions/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid question ID.' });
    }

    const error = validateQuestionPayload(req.body);
    if (error) return res.status(400).json({ message: error });

    const question = await Question.findByIdAndUpdate(
      req.params.id,
      {
        text: req.body.text.trim(),
        options: req.body.options.map((o) => o.trim()),
        correctOption: Number(req.body.correctOption),
      },
      { new: true, runValidators: true }
    );

    if (!question) {
      return res.status(404).json({ message: 'Question not found.' });
    }

    res.json({ question });
  } catch (err) {
    next(err);
  }
});

router.delete('/questions/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid question ID.' });
    }

    const deleted = await Question.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Question not found.' });
    }

    res.json({ message: 'Question deleted.', id: req.params.id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
