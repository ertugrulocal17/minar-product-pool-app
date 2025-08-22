import jwt from "jsonwebtoken";
import "dotenv/config";

export function signJwt(payload, opts = {}) {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: "365d",
    ...opts,
  });
}

export function verifyJwt(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}
