import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, "Username is required"],
    trim: true,
    minLength: [3, "Username must be at least 3 characters"],
    maxLength: [30, "Username connot exceed 30 characters"],
  },
  email: {
    type: String,
    required: [true, "Email is required"],
    unique: true,
    lowercase: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email address"],
  },

  isEmailVerified: {
    type: Boolean,
    default: false,
  },

  emailVerificationToken: {
    type: String,
    select: false,
  },

  emailVerificationExpires: {
    type: Date,
    select: false,
  },

  password: {
    type: String,
    required: [true, "Password is required"],
    minLength: [8, "Password must be at lest 8 characters"],
    select: false,
  },

  passwordResetToken: {
    type: String,
    select: false,
  },

  passwordResetExpires: {
    type: Date,
    select: false,
  },

  failedLoginAttempts: {
    type: Number,
    default: 0,
    select: false,
  },

  lockUntil: {
    type: Date,
    select: false,
  },

  refreshToken: {
    type: String,
    select: false,
  },

  refreshTokenExpires: {
    type: Date,
    select: false,
  },

  failedLoginAttempts: {
    type: Number,
    default: 0,
    select: false,
  },

  lockUntil: {
    type: Date,
    select: false,
  },

  role: {
    type: String,
    enum: ["user", "admin"],
    default: "user",
  },
});

const UserModel = mongoose.model("UserModel", userSchema);

export default UserModel;
