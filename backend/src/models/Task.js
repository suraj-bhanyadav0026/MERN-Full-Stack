const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  input: { type: String, required: true },
  operation: { type: String, enum: ['uppercase', 'lowercase', 'reverse', 'word_count'], required: true },
  status: { type: String, enum: ['pending', 'running', 'success', 'failed'], default: 'pending' },
  result: { type: mongoose.Schema.Types.Mixed, default: null },
  processingTimeMs: { type: Number, default: null },
  workerPid: { type: String, default: null },
  terminalMetricCounted: { type: Boolean, default: false },
  logs: [{ timestamp: { type: Date, default: Date.now }, level: { type: String, default: 'info' }, message: String }],
}, { timestamps: true });

taskSchema.index({ userId: 1, createdAt: -1 });
taskSchema.index({ status: 1, createdAt: 1 });

module.exports = mongoose.model('Task', taskSchema);
