import { hashPassword, comparePassword } from "../src/utils/password.js";

const password = "Ansh@32";

const hashedPassword = await hashPassword(password);

console.log(`Orginal ${password}`);
console.log(`HashPassword ${hashedPassword}`);

const isMatch = await comparePassword(password, hashedPassword);

console.log(`password Match: ${isMatch}`);
