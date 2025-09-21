const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Worker = require('../models/Worker');
const { sendVerificationEmail } = require('../utils/emailService');

// JWT Helper Functions
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.SESSION_SECRET, { expiresIn: '7d' });
};

// Register Controller
const register = async (req, res) => {
  try {
    const { name, email, password, role, language } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Generate email verification token
    const emailVerificationToken = jwt.sign({ email }, process.env.SESSION_SECRET, { expiresIn: '24h' });

    // Create user
    const user = new User({
      name,
      email,
      passwordHash,
      role: role || 'user',
      language: language || 'en',
      emailVerificationToken
    });

    await user.save();

    // If user role is worker, create a worker entry
    if (role === 'worker') {
      const workerId = `worker_${user._id}`;

      // Map user language to worker language format
      let workerLanguage = 'english'; // default
      if (language) {
        switch (language) {
          case 'en':
            workerLanguage = 'english';
            break;
          case 'hi':
            workerLanguage = 'hindi';
            break;
          case 'mr':
            workerLanguage = 'marathi';
            break;
          case 'bn':
            workerLanguage = 'bengali';
            break;
          case 'te':
            workerLanguage = 'telugu';
            break;
          case 'ta':
            workerLanguage = 'tamil';
            break;
          case 'gu':
            workerLanguage = 'gujarati';
            break;
          case 'kn':
            workerLanguage = 'kannada';
            break;
          case 'ml':
            workerLanguage = 'malayalam';
            break;
          case 'pa':
            workerLanguage = 'punjabi';
            break;
          case 'or':
            workerLanguage = 'odia';
            break;
          case 'as':
            workerLanguage = 'assamese';
            break;
          case 'ur':
            workerLanguage = 'urdu';
            break;
          default:
            workerLanguage = 'english';
        }
      }

      const worker = new Worker({
        _id: workerId,
        name: user.name,
        ashaId: `ASHA-${user._id.toString().slice(-6).toUpperCase()}`,
        villages: [],
        languages: [workerLanguage],
        specializations: [],
        rating: 0,
        totalRatings: 0,
        isActive: true,
        availableHours: {
          start: '09:00',
          end: '18:00'
        },
        connectedUsers: [],
        userId: user._id
      });
      await worker.save();
    }

    // Send verification email
    await sendVerificationEmail(email, emailVerificationToken);

    res.status(201).json({
      message: 'User registered successfully. Please check your email for verification.',
      userId: user._id,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        language: user.language,
        isEmailVerified: user.isEmailVerified
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
};

// Login Controller
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // Find user
    const user = await User.findOne({ email });
    if (!user || user.provider !== 'local') {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = generateToken(user._id);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        language: user.language,
        isEmailVerified: user.isEmailVerified
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
};

// Google OAuth Success Controller
const googleCallback = async (req, res) => {
  try {
    const token = generateToken(req.user._id);

    // Redirect to frontend with token
    res.redirect(`http://localhost:3000/auth/success?token=${token}`);
  } catch (error) {
    console.error('Google OAuth callback error:', error);
    res.redirect('http://localhost:3000/auth/error');
  }
};

// Email Verification Controller
const verifyEmail = async (req, res) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({ message: 'Verification token required' });
    }

    const decoded = jwt.verify(token, process.env.SESSION_SECRET);
    const user = await User.findOne({
      email: decoded.email,
      emailVerificationToken: token
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired verification token' });
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    await user.save();

    res.json({ message: 'Email verified successfully' });
  } catch (error) {
    console.error('Email verification error:', error);
    res.status(400).json({ message: 'Invalid or expired verification token' });
  }
};

// Get Profile Controller
const getProfile = async (req, res) => {
  res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      language: req.user.language,
      provider: req.user.provider,
      isEmailVerified: req.user.isEmailVerified,
      profileCompletion: req.user.profileCompletion,
      phoneNumber: req.user.phoneNumber,
      gender: req.user.gender,
      age: req.user.age,
      dateOfBirth: req.user.dateOfBirth,
      weight: req.user.weight,
      height: req.user.height,
      existingConditions: req.user.existingConditions,
      familyHistory: req.user.familyHistory,
      allergies: req.user.allergies,
      medications: req.user.medications,
      dietType: req.user.dietType,
      smokingStatus: req.user.smokingStatus,
      alcoholConsumption: req.user.alcoholConsumption,
      physicalActivity: req.user.physicalActivity,
      location: req.user.location,
      emergencyContact: req.user.emergencyContact,
      profilePhoto: req.user.profilePhoto,
      preferredAshaLanguage: req.user.preferredAshaLanguage
    }
  });
};

// Update Profile Controller
const updateProfile = async (req, res) => {
  try {
    const userId = req.user._id;
    const allowedUpdates = [
      'phoneNumber', 'gender', 'age', 'dateOfBirth', 'weight', 'height',
      'existingConditions', 'familyHistory', 'allergies', 'medications',
      'dietType', 'smokingStatus', 'alcoholConsumption', 'physicalActivity',
      'location', 'emergencyContact', 'profilePhoto', 'preferredAshaLanguage'
    ];

    const updates = {};
    Object.keys(req.body).forEach(key => {
      if (allowedUpdates.includes(key)) {
        // Filter out empty strings for enum fields to prevent validation errors
        if (req.body[key] !== '') {
          updates[key] = req.body[key];
        }
      }
    });

    // Find user and update
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Calculate new profile completion
    const completionPercentage = user.calculateProfileCompletion();
    await user.save();

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        language: user.language,
        provider: user.provider,
        isEmailVerified: user.isEmailVerified,
        profileCompletion: user.profileCompletion,
        phoneNumber: user.phoneNumber,
        gender: user.gender,
        age: user.age,
        dateOfBirth: user.dateOfBirth,
        weight: user.weight,
        height: user.height,
        existingConditions: user.existingConditions,
        familyHistory: user.familyHistory,
        allergies: user.allergies,
        medications: user.medications,
        dietType: user.dietType,
        smokingStatus: user.smokingStatus,
        alcoholConsumption: user.alcoholConsumption,
        physicalActivity: user.physicalActivity,
        location: user.location,
        emergencyContact: user.emergencyContact,
        profilePhoto: user.profilePhoto,
        preferredAshaLanguage: user.preferredAshaLanguage
      }
    });
  } catch (error) {
    console.error('Profile update error:', error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        message: 'Validation error',
        errors: Object.values(error.errors).map(e => e.message)
      });
    }
    res.status(500).json({ message: 'Server error during profile update' });
  }
};

// Logout Controller
const logout = (req, res) => {
  req.logout((err) => {
    if (err) {
      return res.status(500).json({ message: 'Error during logout' });
    }
    res.json({ message: 'Logged out successfully' });
  });
};

module.exports = {
  register,
  login,
  googleCallback,
  verifyEmail,
  getProfile,
  updateProfile,
  logout
};