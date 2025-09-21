const mongoose = require('mongoose');

const healthConditionSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  severity: {
    type: String,
    enum: ['mild', 'moderate', 'severe'],
    default: 'mild'
  },
  diagnosedDate: Date,
  status: {
    type: String,
    enum: ['active', 'inactive', 'managed'],
    default: 'active'
  },
  medications: [{
    name: String,
    dosage: String,
    frequency: String,
    startDate: Date,
    endDate: Date
  }]
});

const allergySchema = new mongoose.Schema({
  allergen: {
    type: String,
    required: true
  },
  severity: {
    type: String,
    enum: ['mild', 'moderate', 'severe'],
    default: 'mild'
  },
  reaction: String,
  lastReaction: Date
});

const vitalSignsSchema = new mongoose.Schema({
  date: {
    type: Date,
    default: Date.now
  },
  bloodPressure: {
    systolic: Number,
    diastolic: Number
  },
  heartRate: Number,
  temperature: Number,
  weight: Number,
  height: Number,
  bmi: Number,
  bloodSugar: Number,
  oxygenSaturation: Number
});

const lifestyleSchema = new mongoose.Schema({
  exerciseFrequency: {
    type: String,
    enum: ['never', 'rarely', 'weekly', 'daily'],
    default: 'rarely'
  },
  smokingStatus: {
    type: String,
    enum: ['never', 'former', 'current'],
    default: 'never'
  },
  alcoholConsumption: {
    type: String,
    enum: ['never', 'occasional', 'moderate', 'frequent'],
    default: 'never'
  },
  sleepHours: {
    type: Number,
    min: 0,
    max: 24
  },
  dietType: {
    type: String,
    enum: ['omnivore', 'vegetarian', 'vegan', 'other'],
    default: 'omnivore'
  },
  stressLevel: {
    type: String,
    enum: ['low', 'moderate', 'high'],
    default: 'moderate'
  }
});

const healthProfileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  personalInfo: {
    dateOfBirth: Date,
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer_not_to_say']
    },
    bloodType: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
    },
    emergencyContact: {
      name: String,
      relationship: String,
      phone: String
    }
  },
  medicalHistory: {
    conditions: [healthConditionSchema],
    allergies: [allergySchema],
    surgeries: [{
      procedure: String,
      date: Date,
      hospital: String,
      complications: String
    }],
    familyHistory: [{
      relationship: String,
      condition: String,
      ageOfOnset: Number
    }]
  },
  currentMedications: [{
    name: {
      type: String,
      required: true
    },
    dosage: String,
    frequency: String,
    prescribedBy: String,
    startDate: Date,
    purpose: String
  }],
  vitalSigns: [vitalSignsSchema],
  lifestyle: lifestyleSchema,
  preferences: {
    preferredLanguage: {
      type: String,
      default: 'en'
    },
    communicationMethod: {
      type: String,
      enum: ['text', 'voice', 'both'],
      default: 'both'
    },
    healthGoals: [String],
    dietaryRestrictions: [String],
    exercisePreferences: [String]
  },
  aiInsights: {
    riskFactors: [String],
    recommendations: [String],
    lastAnalysis: Date
  },
  privacy: {
    shareWithProviders: {
      type: Boolean,
      default: false
    },
    anonymizeData: {
      type: Boolean,
      default: true
    },
    dataRetentionPeriod: {
      type: Number,
      default: 365 // days
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt field before saving
healthProfileSchema.pre('save', function(next) {
  this.updatedAt = Date.now();

  // Calculate BMI if height and weight are available
  if (this.vitalSigns && this.vitalSigns.length > 0) {
    const latestVitals = this.vitalSigns[this.vitalSigns.length - 1];
    if (latestVitals.height && latestVitals.weight) {
      const heightInMeters = latestVitals.height / 100;
      latestVitals.bmi = (latestVitals.weight / (heightInMeters * heightInMeters)).toFixed(2);
    }
  }

  next();
});

// Index for efficient queries
healthProfileSchema.index({ userId: 1 });
healthProfileSchema.index({ 'preferences.preferredLanguage': 1 });
healthProfileSchema.index({ updatedAt: -1 });

module.exports = mongoose.model('HealthProfile', healthProfileSchema);