import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import sendEmail from '../utils/email.js';

// Generate Token
export const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

// ✅ REGISTER
export const register = async (req, res) => {
  try {
    console.log("🔥 Register API hit");

    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists',
      });
    }

    const user = new User({
      email: email.toLowerCase(),
      password,
    });

    await user.save();

    console.log("✅ User saved in DB");

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        user: {
          id: user._id,
          email: user.email,
          role: user.role,
        },
        token,
      },
    });

  } catch (error) {
    console.error("❌ Register Error:", error);
    res.status(500).json({
      success: false,
      message: 'Error registering user',
      error: error.message,
    });
  }
};

// ✅ LOGIN
export const login = async (req, res) => {
  try {
    console.log("🔥 Login API hit");

    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    user.otpCode = otp;
    user.otpExpires = Date.now() + 10 * 60 * 1000;

    await user.save();

    await sendEmail({
      to: user.email,
      subject: 'Your OTP Code',
      html: `<h1>${otp}</h1>`,
    });

    res.status(200).json({
      success: true,
      message: 'OTP sent',
      require2FA: true,
      userId: user._id,
    });

  } catch (error) {
    console.error("❌ Login Error:", error);
    res.status(500).json({
      success: false,
      message: 'Error during login',
    });
  }
};

// ✅ VERIFY OTP
export const verify2FA = async (req, res) => {
  try {
    const { userId, code } = req.body;

    const user = await User.findById(userId).select('+otpCode +otpExpires');

    if (!user || user.otpCode !== code) {
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP',
      });
    }

    if (user.otpExpires < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'OTP expired',
      });
    }

    user.otpCode = undefined;
    user.otpExpires = undefined;

    await user.save();

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
    });

  } catch (error) {
    console.error("❌ OTP Error:", error);
    res.status(500).json({
      success: false,
      message: 'Error verifying OTP',
    });
  }
};