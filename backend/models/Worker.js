const mongoose = require('mongoose');

const workerSchema = new mongoose.Schema({
  _id: {
    type: String,
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  phone: {
    type: String,
    trim: true
  },
  ashaId: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  state: {
    type: String,
    trim: true
  },
  district: {
    type: String,
    trim: true
  },
  block: {
    type: String,
    trim: true
  },
  villages: [{
    type: String,
    trim: true
  }],
  languages: [{
    type: String,
    enum: [
      'en', 'english', 'hindi', 'marathi', 'bengali', 'telugu', 'tamil',
      'gujarati', 'kannada', 'malayalam', 'punjabi', 'odia',
      'assamese', 'urdu', 'sanskrit', 'nepali', 'sinhala', 'myanmar'
    ]
  }],
  specializations: [{
    type: String,
    enum: [
      'diabetes', 'hypertension', 'maternal_health', 'child_health',
      'mental_health', 'nutrition', 'immunization', 'family_planning',
      'tuberculosis', 'malaria', 'dengue', 'general_health'
    ]
  }],
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  totalRatings: {
    type: Number,
    default: 0,
    min: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  availableHours: {
    start: {
      type: String,
      default: "09:00",
      match: /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/
    },
    end: {
      type: String,
      default: "18:00",
      match: /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/
    }
  },
  connectedUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  experience: {
    type: String,
    trim: true
  },
  certification: {
    type: String,
    trim: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true,
  _id: false
});

workerSchema.index({ ashaId: 1 });
workerSchema.index({ state: 1, district: 1 });
workerSchema.index({ isActive: 1 });

module.exports = mongoose.model('Worker', workerSchema);