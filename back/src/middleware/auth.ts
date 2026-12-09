import type { NextFunction, Request, Response } from 'express';
import { pool } from '../db';

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; email: string | null };
    }
  }
}

function fail(res: Response, status: number, code: string, message: string) {
  return res.status(status).json({ code, message });
}

// Pseudo conforme à RG01 : 3 à 20 caractères, lettres, chiffres, point, tiret bas
function makeUsername(email: string | null) {
  let base = (email ?? 'user').split('@')[0].replace(/[^A-Za-z0-9._]/g, '').slice(0, 15);
  if (base.length < 3) base = 'user';
  return `${base}_${Math.floor(1000 + Math.random() * 9000)}`;
}

// Crée la ligne users à la première connexion. Renvoie false si le compte est supprimé.
async function ensureUser(id: string, email: string | null): Promise<boolean> {
  const found = await pool.query('select deleted_at from users where id = $1', [id]);
  if (found.rowCount) return found.rows[0].deleted_at === null;

  for (let i = 0; i < 5; i++) {
    try {
      await pool.query(
        'insert into users (id, email, username) values ($1, $2, $3) on conflict (id) do nothing',
        [id, email, makeUsername(email)],
      );
      return true;
    } catch (e: any) {
      if (e.code !== '23505') throw e; // pseudo déjà pris : on réessaie
    }
  }
  throw new Error('Impossible de générer un pseudo unique');
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? '';
  if (!header.startsWith('Bearer ')) return fail(res, 401, 'UNAUTHENTICATED', 'Jeton manquant.');

  const r = await fetch(`${process.env.SUPABASE_URL}/auth/v1/user`, {
    headers: { Authorization: header, apikey: process.env.SUPABASE_ANON_KEY! },
  });
  if (!r.ok) return fail(res, 401, 'UNAUTHENTICATED', 'Jeton invalide ou expiré.');

  const u = (await r.json()) as { id: string; email?: string };
  if (!(await ensureUser(u.id, u.email ?? null))) return fail(res, 403, 'FORBIDDEN', 'Compte supprimé.');

  req.user = { id: u.id, email: u.email ?? null };
  next();
}