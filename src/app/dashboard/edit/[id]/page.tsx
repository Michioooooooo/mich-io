import EditGameClient from '@/components/EditGameClient';

export async function generateStaticParams() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    try {
      const res = await fetch(`${url}/rest/v1/games?select=id`, {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
        },
      });
      if (res.ok) {
        const rows = (await res.json()) as { id: string }[];
        if (Array.isArray(rows) && rows.length > 0) {
          return rows.map((r) => ({ id: r.id }));
        }
      }
    } catch {}
  }
  return [{ id: 'demo' }];
}

export default function EditGamePage() {
  return <EditGameClient />;
}
