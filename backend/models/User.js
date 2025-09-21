const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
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
  passwordHash: {
    type: String,
    required: function() {
      return this.provider === 'local';
    }
  },
  provider: {
    type: String,
    enum: ['local', 'google'],
    default: 'local'
  },
  role: {
    type: String,
    enum: ['user', 'worker', 'admin'],
    default: 'user'
  },
  googleId: {
    type: String,
    sparse: true
  },
  isEmailVerified: {
    type: Boolean,
    default: false
  },
  language: {
    type: String,
    enum: [
      'en',    // English
      'hi',    // Hindi
      'mr',    // Marathi
      'bn',    // Bengali
      'te',    // Telugu
      'ta',    // Tamil
      'gu',    // Gujarati
      'kn',    // Kannada
      'ml',    // Malayalam
      'pa',    // Punjabi
      'or',    // Odia
      'as',    // Assamese
      'ur',    // Urdu
      'sa',    // Sanskrit
      'ne',    // Nepali
      'si',    // Sinhala
      'my'     // Myanmar
    ],
    default: 'en'
  },

  // Profile completion tracking
  profileCompletion: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },

  // Contact Information
  phoneNumber: {
    type: String,
    trim: true
  },

  // Personal Details
  gender: {
    type: String,
    enum: ['male', 'female', 'other']
  },
  age: {
    type: Number,
    min: 0,
    max: 150
  },
  dateOfBirth: {
    type: Date
  },
  weight: {
    type: Number,
    min: 0
  },
  height: {
    type: Number,
    min: 0
  },

  // Health Conditions
  existingConditions: [{
    type: String,
    enum: ['diabetes', 'hypertension', 'none', 'others']
  }],
  familyHistory: [{
    type: String,
    enum: ['diabetes', 'hypertension', 'heart_disease']
  }],
  allergies: {
    type: String,
    trim: true
  },
  medications: [{
    type: String,
    trim: true
  }],

  // Lifestyle
  dietType: {
    type: String,
    enum: ['vegetarian', 'non_vegetarian', 'vegan', 'other']
  },
  smokingStatus: {
    type: String,
    enum: ['yes', 'no', 'occasionally']
  },
  alcoholConsumption: {
    type: String,
    enum: ['yes', 'no', 'occasionally']
  },
  physicalActivity: {
    type: String,
    enum: ['sedentary', 'moderate', 'active']
  },

  // Location
  location: {
    state: {
      type: String,
      trim: true
    },
    district: {
      type: String,
      trim: true
    },
    village: {
      type: String,
      trim: true
    },
    pinCode: {
      type: String,
      trim: true
    }
  },

  // Emergency Contact
  emergencyContact: {
    name: {
      type: String,
      trim: true
    },
    phone: {
      type: String,
      trim: true
    },
    relationship: {
      type: String,
      enum: ['father', 'mother', 'spouse', 'friend', 'other'],
      trim: true
    }
  },

  // App-specific fields
  profilePhoto: {
    type: String,
    trim: true
  },
  preferredAshaLanguage: {
    type: String,
    enum: [
      'en', 'hi', 'mr', 'bn', 'te', 'ta', 'gu', 'kn', 'ml', 'pa', 'or', 'as', 'ur', 'sa', 'ne', 'si', 'my'
    ]
  },

  emailVerificationToken: String,
  resetPasswordToken: String,
  resetPasswordExpires: Date
}, {
  timestamps: true
});

// Method to calculate profile completion percentage
userSchema.methods.calculateProfileCompletion = function() {
  const requiredFields = [
    'phoneNumber',
    'gender',
    'age',
    'weight',
    'height',
    'existingConditions',
    'dietType',
    'smokingStatus',
    'alcoholConsumption',
    'physicalActivity',
    'location.state',
    'location.district',
    'emergencyContact.name',
    'emergencyContact.phone',
    'emergencyContact.relationship'
  ];

  let completedFields = 0;
  const totalFields = requiredFields.length;

  requiredFields.forEach(field => {
    const fieldParts = field.split('.');
    let value = this;

    for (const part of fieldParts) {
      value = value?.[part];
    }

    if (value !== undefined && value !== null && value !== '' &&
        (Array.isArray(value) ? value.length > 0 : true)) {
      completedFields++;
    }
  });

  const percentage = Math.round((completedFields / totalFields) * 100);
  this.profileCompletion = percentage;
  return percentage;
};

// Update profile completion before saving
userSchema.pre('save', function(next) {
  this.calculateProfileCompletion();
  next();
});

module.exports = mongoose.model('User', userSchema);