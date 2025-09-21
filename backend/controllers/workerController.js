const Worker = require('../models/Worker');
const User = require('../models/User');
const { createConnectionNotification } = require('./notificationController');

// Get Worker Profile
const getWorkerProfile = async (req, res) => {
  try {
    const userId = req.user._id;
    const user = req.user;

    // Check if user is a worker
    if (user.role !== 'worker') {
      return res.status(403).json({ message: 'Access denied. Worker role required.' });
    }

    // Find worker by userId and populate connected users
    let worker = await Worker.findOne({ userId })
      .populate('userId', 'name email')
      .populate('connectedUsers', 'name email location language');

    // If worker profile doesn't exist, create one
    if (!worker) {
      const workerId = `worker_${userId}`;

      // Map user language to worker language format
      let workerLanguage = 'english'; // default
      if (user.language) {
        switch (user.language) {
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

      worker = new Worker({
        _id: workerId,
        name: user.name,
        ashaId: `ASHA-${userId.toString().slice(-6).toUpperCase()}`,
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
        userId: userId
      });
      await worker.save();

      // Populate the userId field and connected users
      worker = await Worker.findById(workerId)
        .populate('userId', 'name email')
        .populate('connectedUsers', 'name email location language');
    }

    res.json({
      message: 'Worker profile retrieved successfully',
      worker
    });
  } catch (error) {
    console.error('Error fetching worker profile:', error);
    res.status(500).json({ message: 'Server error while fetching worker profile' });
  }
};

// Update Worker Profile
const updateWorkerProfile = async (req, res) => {
  try {
    const userId = req.user._id;
    const updateData = req.body;

    // Remove fields that shouldn't be updated directly
    delete updateData._id;
    delete updateData.userId;
    delete updateData.ashaId;
    delete updateData.rating;
    delete updateData.totalRatings;
    delete updateData.connectedUsers;

    // Find and update worker
    const worker = await Worker.findOneAndUpdate(
      { userId },
      { $set: updateData },
      { new: true, runValidators: true }
    ).populate('userId', 'name email');

    if (!worker) {
      return res.status(404).json({ message: 'Worker profile not found' });
    }

    res.json({
      message: 'Worker profile updated successfully',
      worker
    });
  } catch (error) {
    console.error('Error updating worker profile:', error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        message: 'Validation error',
        errors: Object.values(error.errors).map(e => e.message)
      });
    }
    res.status(500).json({ message: 'Server error while updating worker profile' });
  }
};

// Get All Workers (for users to find ASHA workers)
const getAllWorkers = async (req, res) => {
  try {
    const { state, district, specialization, isActive = true } = req.query;

    const filter = { isActive };

    if (state) filter.state = new RegExp(state, 'i');
    if (district) filter.district = new RegExp(district, 'i');
    if (specialization) filter.specializations = { $in: [specialization] };

    const workers = await Worker.find(filter)
      .populate('userId', 'name')
      .select('-connectedUsers') // Don't expose connected users list
      .sort({ rating: -1, totalRatings: -1 });

    res.json({
      message: 'Workers retrieved successfully',
      workers
    });
  } catch (error) {
    console.error('Error fetching workers:', error);
    res.status(500).json({ message: 'Server error while fetching workers' });
  }
};

// Get Worker by ID (public info only)
const getWorkerById = async (req, res) => {
  try {
    const { workerId } = req.params;

    const worker = await Worker.findById(workerId)
      .populate('userId', 'name')
      .select('-connectedUsers -phone'); // Don't expose sensitive info

    if (!worker) {
      return res.status(404).json({ message: 'Worker not found' });
    }

    res.json({
      message: 'Worker retrieved successfully',
      worker
    });
  } catch (error) {
    console.error('Error fetching worker by ID:', error);
    res.status(500).json({ message: 'Server error while fetching worker' });
  }
};

// Connect user to worker
const connectToWorker = async (req, res) => {
  try {
    const userId = req.user._id;
    const { workerId } = req.params;

    const worker = await Worker.findById(workerId);
    if (!worker) {
      return res.status(404).json({ message: 'Worker not found' });
    }

    // Check if user is already connected
    if (worker.connectedUsers.includes(userId)) {
      return res.status(400).json({ message: 'Already connected to this worker' });
    }

    // Add user to worker's connected users
    worker.connectedUsers.push(userId);
    await worker.save();

    // Create connection notification
    await createConnectionNotification(userId, workerId, 'connection_accepted');

    res.json({
      message: 'Successfully connected to worker',
      worker: {
        _id: worker._id,
        name: worker.name,
        ashaId: worker.ashaId,
        specializations: worker.specializations
      }
    });
  } catch (error) {
    console.error('Error connecting to worker:', error);
    res.status(500).json({ message: 'Server error while connecting to worker' });
  }
};

// Disconnect from worker
const disconnectFromWorker = async (req, res) => {
  try {
    const userId = req.user._id;
    const { workerId } = req.params;

    const worker = await Worker.findById(workerId);
    if (!worker) {
      return res.status(404).json({ message: 'Worker not found' });
    }

    // Remove user from worker's connected users
    worker.connectedUsers = worker.connectedUsers.filter(
      connectedUserId => !connectedUserId.equals(userId)
    );
    await worker.save();

    res.json({ message: 'Successfully disconnected from worker' });
  } catch (error) {
    console.error('Error disconnecting from worker:', error);
    res.status(500).json({ message: 'Server error while disconnecting from worker' });
  }
};

// Rate a worker
const rateWorker = async (req, res) => {
  try {
    const userId = req.user._id;
    const { workerId } = req.params;
    const { rating } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    const worker = await Worker.findById(workerId);
    if (!worker) {
      return res.status(404).json({ message: 'Worker not found' });
    }

    // Check if user is connected to this worker
    if (!worker.connectedUsers.includes(userId)) {
      return res.status(403).json({ message: 'You must be connected to this worker to rate them' });
    }

    // Calculate new rating
    const currentTotal = worker.rating * worker.totalRatings;
    const newTotalRatings = worker.totalRatings + 1;
    const newRating = (currentTotal + rating) / newTotalRatings;

    worker.rating = Math.round(newRating * 10) / 10; // Round to 1 decimal place
    worker.totalRatings = newTotalRatings;
    await worker.save();

    res.json({
      message: 'Rating submitted successfully',
      worker: {
        _id: worker._id,
        rating: worker.rating,
        totalRatings: worker.totalRatings
      }
    });
  } catch (error) {
    console.error('Error rating worker:', error);
    res.status(500).json({ message: 'Server error while rating worker' });
  }
};

module.exports = {
  getWorkerProfile,
  updateWorkerProfile,
  getAllWorkers,
  getWorkerById,
  connectToWorker,
  disconnectFromWorker,
  rateWorker
};