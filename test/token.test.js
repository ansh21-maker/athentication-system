import { generateToken, hashToken } from "../src/utils/token.js";

const token = generateToken();

const hashedToken = hashToken(token);

console.log(`Orginal Token: ${token}`);
console.log(`hashedToken: ${hashedToken}`);
console.log("Token Length:", token.length);
