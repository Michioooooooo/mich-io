import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequestAuthenticated } from '@/lib/adminAuth';
import { readSiteConfig, writeSiteConfig } from '@/lib/siteConfigStore';

export async function GET() {
  const config = readSiteConfig();
  return NextResponse.json(config);
}

export async function POST(req: NextRequest) {
  const isAdmin = await isAdminRequestAuthenticated();
  if (!isAdmin) {
    return NextResponse.json({ error: 'Nicht autorisiert.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const updated = writeSiteConfig(body);
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json(
      { error: 'Fehler beim Speichern der Site-Konfiguration.' },
      { status: 400 }
    );
  }
}
