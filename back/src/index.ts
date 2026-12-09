import "dotenv/config";
import express from "express";
import cors from "cors";

import { pool } from "./db";
import { requireAuth } from "./middleware/auth";
import { meRouter } from "./routes/me";

const app = express();

app.use(cors());
app.use(express.json());

app.use('/me', meRouter);

app.get("/health", (_req, res) => {
  res.json({ status: "ok", app: "WAIT!" });
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`API WAIT! lancée sur http://localhost:${port}`);
});