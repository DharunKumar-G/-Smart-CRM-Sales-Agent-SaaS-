import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  phone: {
    type: String,
    trim: true
  },
  company: {
    type: String,
    trim: true
  },
  industry: {
    type: String,
    enum: ['Technology', 'Healthcare', 'Finance', 'Retail', 'Manufacturing', 'Education', 'Real Estate', 'Consulting', 'Other'],
    default: 'Other'
  },
  tier: {
    type: String,
    enum: ['enterprise', 'mid-market', 'small-business', 'startup'],
    default: 'small-business'
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'churned', 'prospect'],
    default: 'prospect'
  },
  acquisitionDate: {
    type: Date,
    default: Date.now
  },
  lastContactDate: {
    type: Date
  },
  assignedRep: {
    type: String,
    trim: true
  },
  tags: [{
    type: String,
    trim: true
  }],
  metadata: {
    source: {
      type: String,
      enum: ['referral', 'website', 'trade-show', 'cold-outreach', 'partner', 'social-media', 'other'],
      default: 'other'
    },
    notes: {
      type: String
    }
  },
  churnRiskScore: {
    type: Number,
    min: 1,
    max: 100,
    default: 50
  }
}, {
  timestamps: true
});

// Indexes for common queries
customerSchema.index({ email: 1 });
customerSchema.index({ tier: 1, status: 1 });
customerSchema.index({ churnRiskScore: -1 });
customerSchema.index({ lastContactDate: 1 });

export const Customer = mongoose.model('Customer', customerSchema);
