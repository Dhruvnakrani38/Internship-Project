import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Vendor from '../models/Vendor.js';

// Helper to generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'supersecretkeyvendorbridge123', {
    expiresIn: '30d',
  });
};

// @desc    Register a new user
// @route   POST /api/auth/signup
// @access  Public
export const registerUser = async (req, res) => {
  const { name, email, password, role, companyDetails } = req.body;

  try {
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    let vendorId = null;

    // If role is vendor, register a vendor record first
    if (role === 'vendor') {
      if (!companyDetails) {
        return res.status(400).json({ message: 'Vendor company details are required for vendor registration' });
      }

      const { companyName, category, gstNumber, contactName, phone, address } = companyDetails;
      
      const vendorExists = await Vendor.findOne({ gstNumber });
      if (vendorExists) {
        return res.status(400).json({ message: 'Vendor with this GST number already exists' });
      }

      const vendor = await Vendor.create({
        companyName,
        category,
        gstNumber,
        contactName,
        phone,
        email, // matches user email
        address,
        status: 'pending' // starts as pending approval
      });

      vendorId = vendor._id;
    }

    const user = await User.create({
      name,
      email,
      password,
      role,
      vendorId
    });

    if (user) {
      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        vendorId: user.vendorId,
        token: generateToken(user._id)
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
export const authUser = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        vendorId: user.vendorId,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Forgot Password Mock
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = async (req, res) => {
  const { email } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'User not found with this email' });
    }
    // In production, send email. Here we just return mock success
    res.json({ message: 'Password reset link sent to your email (Mocked)' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
