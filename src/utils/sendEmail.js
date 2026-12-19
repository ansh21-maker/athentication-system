import nodemailer from "nodemailer";
import config from "../config/config.js";

const transporter = nodemailer.createTransport({
  service: "gmail",

  auth: {
    user: config.EMAIL_USER,
    pass: config.EMAIL_PASS,
  },
});

export const sendVerificationEmail = async (email, username, token) => {
  const verificationLink = `${process.env.FRONTEND_URL}/verify-email?token=${token}&email=${encodeURIComponent(email)}`;

  await transporter.sendMail({
    from: `"Auth App" <${config.EMAIL_USER}>`,

    to: email,

    subject: "Verify Your Email Address",

    html: `
              <h2>Hello ${username}!</h2>

              <p>Thank you for registering.</p>

              <p>Please verify your email address.</p>

              <a href="${verificationLink}">
                  Verify Email
              </a>

              <p>This link expires in 15 minutes.</p>
          `,
  });
};

export const sendPasswordResetEmail = async (email, username, token) => {
  const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${token}&email=${encodeURIComponent(email)}`;

  await transporter.sendMail({
    from: `"Auth App" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Reset Your Password",

    html: `
      <h2>Hello ${username}!</h2>

      <p>We received a request to reset your password.</p>

      <p>Click below to reset your password:</p>

      <a href="${resetLink}">Reset Password</a>

      <p>This link expires in 15 minutes.</p>

      <p>If you did not request this, ignore this email.</p>
    `,
  });
};
