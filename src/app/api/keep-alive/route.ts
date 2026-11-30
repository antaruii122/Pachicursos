import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { NextResponse, type NextRequest } from "next/server";

// Keep-alive (2026-12-01): Supabase Free pausa el proyecto tras 7 días sin
// actividad. Vercel Cron (vercel.json) llama esto una vez al día con una
// consulta real a la base de datos, para que nunca se pause.
// Vercel envía `Authorization: Bearer $CRON_SECRET` si CRON_SECRET existe.
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const supabase = createServiceRoleClient();
  const { error } = await supabase.from("profiles").select("id", { head: true, count: "exact" }).limit(1);
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, at: new Date().toISOString() });
}
