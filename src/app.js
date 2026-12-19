import express from "express";
import AuthRouter from "./router/auth.route.js";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import AdminRouter from "./router/admin.route.js";

const app = express();
//body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(helmet());

//Routes
app.use("/api/auth", AuthRouter);
app.use("/api/admin", AdminRouter);

export default app;
