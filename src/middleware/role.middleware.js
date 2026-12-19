import UserModel from "../model/user.model.js";

export const authorizeAdmin = async (req, res, next) => {
  try {
    // User ID authenticateUser middleware se milegi
    const user = await UserModel.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Check admin role
    if (user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
    }

    next();
  } catch (error) {
    console.error("Admin Authorization Error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};
