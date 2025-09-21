const User = require('../models/User');
const Worker = require('../models/Worker');
const bcrypt = require('bcryptjs');

// Create new ASHA worker by admin
const createAshaWorker = async (req, res) => {
  try {
    const {
      name, email, password, phone, state, district, block,
      villages, languages, specializations, experience, certification
    } = req.body;

    // Validation
    if (!name || !email || !password || !phone || !state || !district || !block) {
      return res.status(400).json({
        message: 'Name, email, password, phone, state, district, and block are required'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user
    const user = new User({
      name,
      email,
      passwordHash,
      role: 'worker',
      language: languages && languages.length > 0 ? languages[0] : 'en',
      isEmailVerified: true // Admin created accounts are pre-verified
    });

    await user.save();

    // Create worker profile
    const workerId = `worker_${user._id}`;
    const worker = new Worker({
      _id: workerId,
      name: user.name,
      phone,
      ashaId: `ASHA-${user._id.toString().slice(-6).toUpperCase()}`,
      state,
      district,
      block,
      villages: villages || [],
      languages: languages || ['english'],
      specializations: specializations || [],
      rating: 0,
      totalRatings: 0,
      isActive: true,
      availableHours: {
        start: '09:00',
        end: '18:00'
      },
      connectedUsers: [],
      experience: experience || '',
      certification: certification || '',
      userId: user._id
    });

    await worker.save();

    // Populate the response
    const populatedWorker = await Worker.findById(workerId).populate('userId', 'name email role');

    res.status(201).json({
      message: 'ASHA worker created successfully',
      worker: populatedWorker
    });
  } catch (error) {
    console.error('Error creating ASHA worker:', error);
    res.status(500).json({ message: 'Server error while creating ASHA worker' });
  }
};

// Get all ASHA workers (admin view)
const getAllAshaWorkers = async (req, res) => {
  try {
    const { page = 1, limit = 10, state, district, isActive } = req.query;

    const filter = {};
    if (state) filter.state = new RegExp(state, 'i');
    if (district) filter.district = new RegExp(district, 'i');
    if (isActive !== undefined) filter.isActive = isActive === 'true';

    const workers = await Worker.find(filter)
      .populate('userId', 'name email isEmailVerified createdAt')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Worker.countDocuments(filter);

    res.json({
      message: 'ASHA workers retrieved successfully',
      workers,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error fetching ASHA workers:', error);
    res.status(500).json({ message: 'Server error while fetching ASHA workers' });
  }
};

// Update ASHA worker by admin
const updateAshaWorker = async (req, res) => {
  try {
    const { workerId } = req.params;
    const updateData = req.body;

    // Remove fields that shouldn't be updated directly
    delete updateData._id;
    delete updateData.userId;
    delete updateData.ashaId;
    delete updateData.rating;
    delete updateData.totalRatings;

    const worker = await Worker.findByIdAndUpdate(
      workerId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).populate('userId', 'name email');

    if (!worker) {
      return res.status(404).json({ message: 'Worker not found' });
    }

    res.json({
      message: 'ASHA worker updated successfully',
      worker
    });
  } catch (error) {
    console.error('Error updating ASHA worker:', error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        message: 'Validation error',
        errors: Object.values(error.errors).map(e => e.message)
      });
    }
    res.status(500).json({ message: 'Server error while updating ASHA worker' });
  }
};

// Delete ASHA worker by admin
const deleteAshaWorker = async (req, res) => {
  try {
    const { workerId } = req.params;

    const worker = await Worker.findById(workerId);
    if (!worker) {
      return res.status(404).json({ message: 'Worker not found' });
    }

    // Delete worker profile
    await Worker.findByIdAndDelete(workerId);

    // Delete associated user account
    await User.findByIdAndDelete(worker.userId);

    res.json({ message: 'ASHA worker deleted successfully' });
  } catch (error) {
    console.error('Error deleting ASHA worker:', error);
    res.status(500).json({ message: 'Server error while deleting ASHA worker' });
  }
};

// Toggle ASHA worker active status
const toggleWorkerStatus = async (req, res) => {
  try {
    const { workerId } = req.params;

    const worker = await Worker.findById(workerId);
    if (!worker) {
      return res.status(404).json({ message: 'Worker not found' });
    }

    worker.isActive = !worker.isActive;
    await worker.save();

    res.json({
      message: `Worker ${worker.isActive ? 'activated' : 'deactivated'} successfully`,
      worker: {
        _id: worker._id,
        name: worker.name,
        isActive: worker.isActive
      }
    });
  } catch (error) {
    console.error('Error toggling worker status:', error);
    res.status(500).json({ message: 'Server error while updating worker status' });
  }
};

// Get admin dashboard stats
const getAdminStats = async (req, res) => {
  try {
    const totalWorkers = await Worker.countDocuments();
    const activeWorkers = await Worker.countDocuments({ isActive: true });
    const totalUsers = await User.countDocuments({ role: 'user' });

    // Get workers by state
    const workersByState = await Worker.aggregate([
      { $group: { _id: '$state', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    // Get top rated workers
    const topWorkers = await Worker.find({ totalRatings: { $gt: 0 } })
      .populate('userId', 'name')
      .sort({ rating: -1, totalRatings: -1 })
      .limit(5)
      .select('name ashaId rating totalRatings state district');

    res.json({
      message: 'Admin stats retrieved successfully',
      stats: {
        totalWorkers,
        activeWorkers,
        inactiveWorkers: totalWorkers - activeWorkers,
        totalUsers,
        workersByState,
        topWorkers
      }
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({ message: 'Server error while fetching admin stats' });
  }
};

module.exports = {
  createAshaWorker,
  getAllAshaWorkers,
  updateAshaWorker,
  deleteAshaWorker,
  toggleWorkerStatus,
  getAdminStats
};