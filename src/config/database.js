import config from "./config.js";
import mongoose from "mongoose";

async function Database() {
  try {
    await mongoose.connect(config.MONGO_URI);
    console.log("database connected successfully");
  } catch (error) {
    console.log(error);
  }
}

export default Database;
