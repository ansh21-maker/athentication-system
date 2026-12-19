import crypto from "crypto";
import jwt from "jsonwebtoken";

//generate secure random token

export const generateToken = () => {
  return crypto.randomBytes(32).toString("hex");
};

//Hash token

export const hashToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

// JWT Access Token
export const generateAccessToken = (userId) => {
  if (!process.env.JWT_ACCESS_SECRET) {
    throw new Error("JWT_ACCESS_SECRET is missing");
  }
  return jwt.sign({ sub: userId.toString() }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
  });
};
