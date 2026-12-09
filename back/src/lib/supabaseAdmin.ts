// Supprime le compte dans Supabase Auth (email + mot de passe + connexion).
export async function deleteSupabaseUser(id: string) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const r = await fetch(`${process.env.SUPABASE_URL}/auth/v1/admin/users/${id}`, {
    method: 'DELETE',
    headers: { apikey: key, ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}) },
  });
  if (!r.ok && r.status !== 404) throw new Error(`Suppression Supabase refusée (${r.status})`);
}