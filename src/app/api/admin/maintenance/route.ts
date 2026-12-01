import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequestAuthenticated } from '@/lib/adminAuth';
import { readMaintenanceState, writeMaintenanceState } from '@/lib/maintenanceStore';

export async function GET() {
  const state = readMaintenanceState();
  const isAdmin = await isAdminRequestAuthenticated();
  return NextResponse.json({ ...state, isAdmin });
}

export async function POST(req: NextRequest) {
  const isAdmin = await isAdminRequestAuthenticated();
  if (!isAdmin) {
    return NextResponse.json({ error: 'Nicht autorisiert.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const updated = writeMaintenanceState({
      enabled: body.enabled,
      message: body.message,
      estimatedEnd: body.estimatedEnd,
    });
    return NextResponse.json({ ...updated, isAdmin: true });
  } catch {
    return NextResponse.json(
      { error: 'Fehler beim Speichern des Wartungsmodus.' },
      { status: 400 }
    );
  }
}
