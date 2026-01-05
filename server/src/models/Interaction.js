import mongoose from 'mongoose';

const interactionSchema = new mongoose.Schema({
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    required: true
  },
  type: {
    type: String,
    enum: ['email', 'call', 'meeting', 'demo', 'support'],
    required: true
  },
  subject: {
    type: String,
    required: true,
    trim: true
  },
  summary: {
    type: String,
    trim: true
  },
  outcome: {
    type: String,
    enum: ['positive', 'neutral', 'negative', 'pending'],
    default: 'pending'
  },
  scheduledAt: {
    type: Date,
    default: Date.now
  },
  duration: {
    type: Number,
    min: 0
  },
  performedBy: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Indexes
interactionSchema.index({ customerId: 1 });
interactionSchema.index({ type: 1 });
interactionSchema.index({ scheduledAt: -1 });

export const Interaction = mongoose.model('Interaction', interactionSchema);
