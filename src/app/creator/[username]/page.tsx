import CreatorProfileClient from '@/components/CreatorProfileClient';

interface CreatorPageProps {
  params: Promise<{ username: string }>;
}

export async function generateStaticParams() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    try {
      const res = await fetch(`${url}/rest/v1/profiles?select=username`, {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
        },
      });
      if (res.ok) {
        const rows = (await res.json()) as { username: string }[];
        const valid = (rows || []).filter((r) => r.username);
        if (valid.length > 0) {
          return valid.map((r) => ({ username: r.username }));
        }
      }
    } catch {}
  }
  return [{ username: 'tim' }];
}

export default async function CreatorProfilePage({ params }: CreatorPageProps) {
  const { username } = await params;
  return <CreatorProfileClient username={username} />;
}
