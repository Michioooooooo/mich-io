import GameSlugClient from '@/components/GameSlugClient';

interface GamePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    try {
      const res = await fetch(`${url}/rest/v1/games?select=slug&is_published=eq.true`, {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
        },
      });
      if (res.ok) {
        const rows = (await res.json()) as { slug: string }[];
        if (Array.isArray(rows) && rows.length > 0) {
          return rows.map((r) => ({ slug: r.slug }));
        }
      }
    } catch {}
  }
  return [{ slug: 'mineblock' }];
}

export default async function GameDetailPage({ params }: GamePageProps) {
  const { slug } = await params;
  return <GameSlugClient slug={slug} />;
}
