const express = require('express');
const { body, validationResult } = require('express-validator');
const Task = require('../models/Task');
const { getRedisClient } = require('../config/redis');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);
    const skip = (page - 1) * limit;
    const [tasks, total] = await Promise.all([
      Task.find({ userId: req.user._id }).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Task.countDocuments({ userId: req.user._id }),
    ]);
    return res.status(200).json({ tasks, pagination: { page, limit, total } });
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/analytics/summary', async (req, res) => {
  try {
    const match = { userId: req.user._id };
    const [statusAgg, operationAgg, perDay] = await Promise.all([
      Task.aggregate([{ $match: match }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Task.aggregate([{ $match: match }, { $group: { _id: '$operation', count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 1 }]),
      Task.aggregate([{ $match: { ...match, createdAt: { $gte: new Date(Date.now() - 7*24*60*60*1000) } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    ]);
    return res.json({ statusAgg, operationAgg, perDay });
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, userId: req.user._id });
    if (!task) return res.status(404).json({ error: 'Task not found' });
    if (task.status === 'success' && !task.terminalMetricCounted) {
      req.metrics.taskSuccessTotal.inc();
      task.terminalMetricCounted = true;
      await task.save();
    } else if (task.status === 'failed' && !task.terminalMetricCounted) {
      req.metrics.taskFailedTotal.inc();
      task.terminalMetricCounted = true;
      await task.save();
    }
    return res.status(200).json(task);
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', [
  body('title').trim().notEmpty().isLength({ max: 120 }),
  body('input').isString().notEmpty().isLength({ max: 10000 }),
  body('operation').isIn(['uppercase', 'lowercase', 'reverse', 'word_count']),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { title, input, operation } = req.body;
    const task = await Task.create({
      userId: req.user._id,
      title,
      input,
      operation,
      status: 'pending',
      logs: [{ level: 'info', message: 'Task created and queued' }],
    });
    const redis = getRedisClient();
    if (redis) {
      await redis.rPush('tasks', JSON.stringify({ taskId: String(task._id), operation, input }));
    }
    req.metrics.taskCreatedTotal.inc();
    return res.status(201).json(task);
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!task) return res.status(404).json({ error: 'Task not found' });
    return res.status(200).json({ message: 'Task deleted' });
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id/stream', async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, userId: req.user._id });
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    let lastCount = 0;
    const interval = setInterval(async () => {
      const fresh = await Task.findById(req.params.id);
      if (!fresh) return;
      const nextLogs = fresh.logs.slice(lastCount);
      nextLogs.forEach((log) => res.write(`data: ${JSON.stringify({ type: 'log', log })}

`));
      lastCount = fresh.logs.length;
      res.write(`data: ${JSON.stringify({ type: 'status', status: fresh.status })}

`);
      if (fresh.status === 'success' || fresh.status === 'failed') {
        clearInterval(interval);
        res.end();
      }
    }, 1500);

    req.on('close', () => clearInterval(interval));
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
