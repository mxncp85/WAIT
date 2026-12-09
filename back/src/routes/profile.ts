import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db';
import { requireAuth } from '../middleware/auth';

export const profileRouter = Router();
profileRouter.use(requireAuth);

const PROFILE_SQL = `select id, username as pseudo, display_name as "displayName",
  email, created_at as "createdAt" from users where id = $1`;

const updateSchema = z
  .object({
    pseudo: z.string().regex(/^[A-Za-z0-9._]{3,20}$/).optional(), // RG01
    displayName: z.string().trim().min(1).max(50).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'Aucun champ à modifier' });

profileRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(PROFILE_SQL, [req.user!.id]);
  res.json(rows[0]);
});

profileRouter.patch('/', async (req, res) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({
      code: 'VALIDATION_ERROR',
      message: 'Données invalides.',
      details: parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
  }
  const { pseudo, displayName } = parsed.data;
  try {
    await pool.query(
      `update users set username = coalesce($2, username),
                        display_name = coalesce($3, display_name)
       where id = $1`,
      [req.user!.id, pseudo ?? null, displayName ?? null],
    );
  } catch (e: any) {
    if (e.code === '23505') {
      return res.status(409).json({ code: 'PSEUDO_ALREADY_USED', message: 'Ce pseudo est déjà pris.' });
    }
    throw e;
  }
  const { rows } = await pool.query(PROFILE_SQL, [req.user!.id]);
  res.json(rows[0]);
});