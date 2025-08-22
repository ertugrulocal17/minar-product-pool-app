import cors from "cors";
import { env } from "./env.js";
export const corsMw = cors({ origin: env.corsOrigin, credentials: true });
