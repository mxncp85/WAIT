import "dotenv/config";
import express, { ErrorRequestHandler } from "express";
import cors from "cors";

import { profileRouter } from './routes/profile';

const app = express();

app.use(cors());
app.use(express.json());

app.use('/profile', profileRouter);

app.get("/health", (_req, res) => {
  res.json({ status: "ok", app: "WAIT!" });
});

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ code: 'BAD_REQUEST', message: 'JSON invalide.' });
  }
  console.error(err);
  res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Erreur serveur.' });
};
app.use(errorHandler);

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`API WAIT! lancée sur http://localhost:${port}`);
});