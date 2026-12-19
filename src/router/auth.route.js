import { Router } from "express";
import { authenticateUser } from "../middleware/auth.middleware.js";
import authLimiter from "../middleware/rateLimite.middleware.js";
import {
  getMe,
  Register,
  VerifyEmail,
  Login,
  RefreshAccessToken,
  Logout,
  ResetPassword,
  ForgotPassword,
} from "../controller/auth.controller.js";

import { registerSchema, loginSchema } from "../validators/auth.validator.js";
import { validate } from "../middleware/validate.middleware.js";

const AuthRouter = Router();

// Register
AuthRouter.post("/register", authLimiter, validate(registerSchema), Register);

// Email Verification
AuthRouter.post("/verify-email", VerifyEmail);

// Get User
AuthRouter.get("/get-me", getMe);

//Login User
AuthRouter.post("/login", authLimiter, validate(loginSchema), Login);

AuthRouter.get("/profile", authenticateUser, getMe);

AuthRouter.post("/refresh-token", RefreshAccessToken);

AuthRouter.post("/logout", Logout);

AuthRouter.post("/reset-password", authLimiter, ResetPassword);

AuthRouter.post("/forgot-password", authLimiter, ForgotPassword);

export default AuthRouter;
