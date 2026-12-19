import UserModel from "../model/user.model.js";
import { generateAccessToken } from "../utils/token.js";
import { sendVerificationEmail } from "../utils/sendEmail.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import { generateToken, hashToken } from "../utils/token.js";
import { sendPasswordResetEmail } from "../utils/sendEmail.js";

// ================= VERIFY EMAIL =================

export const VerifyEmail = async (req, res) => {
  try {
    const { email, token } = req.body || {};

    console.log("Request Body:", req.body);

    // Check required fields
    if (!email || !token) {
      return res.status(400).json({
        success: false,
        message: "Email and token are required",
      });
    }

    // Normalize email
    const normalizedEmail = email.toLowerCase().trim();

    // Hash received token
    const hashedToken = hashToken(token);

    // Find user with valid token
    const user = await UserModel.findOne({
      email: normalizedEmail,
      emailVerificationToken: hashedToken,
      emailVerificationExpires: {
        $gt: new Date(),
      },
    }).select("+emailVerificationToken +emailVerificationExpires");

    console.log("VERIFY DATABASE:", UserModel.db.name);
    console.log("VERIFY COLLECTION:", UserModel.collection.name);

    const checkUser = await UserModel.findOne({
      email: normalizedEmail,
    });

    console.log("VERIFY READBACK:", Boolean(checkUser));

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification link",
      });
    }

    // Verify email
    user.isEmailVerified = true;

    // Remove verification token
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Email verified successfully",
    });
  } catch (error) {
    console.error("Verify Email Error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

// ================= REGISTER =================

export const Register = async (req, res) => {
  try {
    // Step 1: Get user data
    const { username, email, password } = req.body;

    // Step 2: Normalize email
    const normalizedEmail = email.toLowerCase().trim();

    // Step 3: Check existing user
    const existingUser = await UserModel.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Unable to register with these details",
      });
    }

    // Step 4: Hash password
    const hashedPassword = await hashPassword(password);

    // Step 5: Generate verification token
    const token = generateToken();

    // Step 6: Hash verification token
    const hashedToken = hashToken(token);

    // Step 7: Save user in MongoDB
    const data = await UserModel.create({
      username: username.trim(),
      email: normalizedEmail,
      password: hashedPassword,

      emailVerificationToken: hashedToken,

      emailVerificationExpires: new Date(Date.now() + 15 * 60 * 1000),
    });

    console.log("REGISTER DATABASE:", UserModel.db.name);
    console.log("REGISTER COLLECTION:", UserModel.collection.name);

    const savedUser = await UserModel.findOne({
      email: normalizedEmail,
    });

    console.log("REGISTER READBACK:", Boolean(savedUser));

    console.log(data);

    // Step 8: Send verification email
    let emailSent = false;

    try {
      await sendVerificationEmail(normalizedEmail, username, token);

      emailSent = true;
    } catch (emailError) {
      console.error("Email sending failed:", emailError.message);
    }

    // Step 9: Response
    return res.status(201).json({
      success: true,

      message: emailSent
        ? "Registration successful. Please verify your email."
        : "Account created, but verification email could not be sent.",

      emailSent,
    });
  } catch (error) {
    // Handle duplicate email
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Unable to register with these details",
      });
    }

    console.error("Register Error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

// ================= GET ME =================

export const getMe = async (req, res) => {
  try {
    const user = await UserModel.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        isEmailVerified: user.isEmailVerified,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

// ================= LOGIN =================

export const Login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const normalizedEmail = email.toLowerCase().trim();

    // Find user
    const user = await UserModel.findOne({
      email: normalizedEmail,
    }).select("+password +failedLoginAttempts +lockUntil");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Step 1: Check account lock
    if (user.lockUntil && user.lockUntil > new Date()) {
      return res.status(423).json({
        success: false,
        message: "Account locked. Try again after 15 minutes.",
      });
    }

    // Step 2: Reset expired lock
    if (user.lockUntil && user.lockUntil <= new Date()) {
      user.failedLoginAttempts = 0;
      user.lockUntil = undefined;
    }

    // Step 3: Check email verification
    if (!user.isEmailVerified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email first",
      });
    }

    // Step 4: Compare password
    const isPasswordValid = await comparePassword(password, user.password);

    if (!isPasswordValid) {
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;

      // Lock after 5 failed attempts
      if (user.failedLoginAttempts >= 5) {
        user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
      }

      await user.save();

      return res.status(401).json({
        success: false,
        message:
          user.failedLoginAttempts >= 5
            ? "Account locked for 15 minutes"
            : "Invalid email or password",
      });
    }

    // Step 5: Reset failed attempts after successful login
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;

    // Generate Access Token
    const accessToken = generateAccessToken(user._id);

    // Generate Refresh Token
    const refreshToken = generateToken();

    const hashedRefreshToken = hashToken(refreshToken);

    user.refreshToken = hashedRefreshToken;

    user.refreshTokenExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await user.save();

    // Set HTTP-only cookie
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/api/auth",
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        isEmailVerified: user.isEmailVerified,
      },
      accessToken,
    });
  } catch (error) {
    console.error("Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};
// ================= REFRESH TOKEN =================

export const RefreshAccessToken = async (req, res) => {
  try {
    // Step 1: Get refresh token from cookie
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: "Refresh token is required",
      });
    }

    // Step 2: Hash received refresh token
    const hashedToken = hashToken(refreshToken);

    // Step 3: Find user with valid refresh token
    const user = await UserModel.findOne({
      refreshToken: hashedToken,
      refreshTokenExpires: {
        $gt: new Date(),
      },
    }).select("+refreshToken +refreshTokenExpires");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired refresh token",
      });
    }

    // Step 4: Generate new access token
    const accessToken = generateAccessToken(user._id);

    // Step 5: Generate new refresh token (rotation)
    const newRefreshToken = generateToken();

    // Step 6: Hash new refresh token
    user.refreshToken = hashToken(newRefreshToken);

    // Step 7: Update expiry
    user.refreshTokenExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await user.save();

    // Step 8: Set new HTTP-only cookie
    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/api/auth",
    });

    // Step 9: Return new access token
    return res.status(200).json({
      success: true,
      message: "Access token refreshed successfully",
      accessToken,
    });
  } catch (error) {
    console.error("Refresh Token Error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

// ================= LOG OUT =================

export const Logout = async (req, res) => {
  try {
    // Step 1: Get refresh token from cookie
    const refreshToken = req.cookies?.refreshToken;

    if (refreshToken) {
      // Step 2: Hash refresh token
      const hashedToken = hashToken(refreshToken);

      // Step 3: Find user
      const user = await UserModel.findOne({
        refreshToken: hashedToken,
      }).select("+refreshToken +refreshTokenExpires");

      // Step 4: Remove refresh token from database
      if (user) {
        user.refreshToken = undefined;
        user.refreshTokenExpires = undefined;

        await user.save();
      }
    }

    // Step 5: Clear cookie
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/auth",
    });

    return res.status(200).json({
      success: true,
      message: "Logout successful",
    });
  } catch (error) {
    console.error("Logout Error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

// ================= RESET PASSWORD =================
export const ResetPassword = async (req, res) => {
  try {
    const { email, token, newPassword } = req.body;

    // Step 1: Validate required fields
    if (!email || !token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Email, token and new password are required",
      });
    }

    // Step 2: Normalize email
    const normalizedEmail = email.toLowerCase().trim();

    // Step 3: Hash received token
    const hashedToken = hashToken(token);

    // Step 4: Find user with valid reset token
    const user = await UserModel.findOne({
      email: normalizedEmail,
      passwordResetToken: hashedToken,
      passwordResetExpires: {
        $gt: new Date(),
      },
    }).select("+passwordResetToken +passwordResetExpires");

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset link",
      });
    }

    // Step 5: Hash new password
    const hashedPassword = await hashPassword(newPassword);

    // Step 6: Update password
    user.password = hashedPassword;

    // Step 7: Remove reset token
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;

    // Invalidate existing refresh token
    user.refreshToken = undefined;
    user.refreshTokenExpires = undefined;

    await user.save();

    // Clear refresh token cookie
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/auth",
    });

    return res.status(200).json({
      success: true,
      message: "Password reset successfully",
    });
  } catch (error) {
    console.error("Reset Password Error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

export const ForgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const user = await UserModel.findOne({
      email: normalizedEmail,
    });

    // Account exist na hone par bhi same response
    if (!user) {
      return res.status(200).json({
        success: true,
        message: "If the account exists, a reset link will be sent.",
      });
    }

    // Generate original token
    const resetToken = generateToken();

    // Hash token before saving in database
    const hashedToken = hashToken(resetToken);

    user.passwordResetToken = hashedToken;

    // Token expiry: 15 minutes
    user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);

    await user.save();

    // Send original token through email
    try {
      await sendPasswordResetEmail(normalizedEmail, user.username, resetToken);
    } catch (emailError) {
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;

      await user.save();

      throw emailError;
    }

    return res.status(200).json({
      success: true,
      message: "If the account exists, a reset link will be sent.",
    });
  } catch (error) {
    console.error("Forgot Password Error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};
