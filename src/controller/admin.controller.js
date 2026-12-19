import UserModel from "../model/user.model.js";

export const getAllUsers = async (req, res) => {
  try {
    const users = await UserModel.find().select(
      "username email role isEmailVerified",
    );

    return res.status(200).json({
      success: true,
      totalUsers: users.length,
      users,
    });
  } catch (error) {
    console.error("Get All Users Error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};
