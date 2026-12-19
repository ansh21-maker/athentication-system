import { Router } from "express";

import { getAllUsers } from "../controller/admin.controller.js";

import { authenticateUser } from "../middleware/auth.middleware.js";

import { authorizeAdmin } from "../middleware/role.middleware.js";

const AdminRouter = Router();

AdminRouter.get(
  "/users",
  authenticateUser,
  authorizeAdmin,
  getAllUsers
);

export default AdminRouter;