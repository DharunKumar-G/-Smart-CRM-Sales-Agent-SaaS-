import mongoose from 'mongoose';

const emailStepSchema = new mongoose.Schema({
  stepNumber: {
    type: Number,
    required: true
  },
  dayOffset: {
    type: Number,
    required: true,
    default: 0
  },
  subject: {
    type: String,
    required: true
  },
  body: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'sent', 'opened', 'clicked', 'replied'],
    default: 'pending'
  },
  sentAt: {
    type: Date
  }
}, { _id: false });

const emailSequenceSchema = new mongoose.Schema({
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    required: true
  },
  sequenceName: {
    type: String,
    required: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['active', 'paused', 'completed', 'cancelled'],
    default: 'active'
  },
  steps: [emailStepSchema],
  startedAt: {
    type: Date,
    default: Date.now
  },
  completedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Indexes
emailSequenceSchema.index({ customerId: 1 });
emailSequenceSchema.index({ status: 1 });
emailSequenceSchema.index({ startedAt: -1 });

export const EmailSequence = mongoose.model('EmailSequence', emailSequenceSchema);
