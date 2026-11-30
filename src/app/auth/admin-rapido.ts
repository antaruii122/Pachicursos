"use server";

import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { redirect } from "next/navigation";

// TEMPORAL (pedido de Ricardo 2026-12-01): botón "Entrar como admin" sin
// contraseña mientras el login normal da problemas. Solo funciona si la
// variable de entorno ADMIN_QUICK_LOGIN=true. Si se activa en Vercel,
// CUALQUIERA que abra el sitio puede entrar como admin: apagarla (borrar la
// variable) apenas el login normal funcione. Opcional: ADMIN_QUICK_LOGIN_EMAIL
// para elegir qué admin; si no, se usa el primer perfil con role=admin.
export async function entrarComoAdmin() {
  if (process.env.ADMIN_QUICK_LOGIN !== "true") {
    throw new Error("Acceso rápido de admin desactivado.");
  }

  const service = createServiceRoleClient();

  let email = process.env.ADMIN_QUICK_LOGIN_EMAIL;
  if (!email) {
    const { data, error } = await service
      .from("profiles")
      .select("email")
      .eq("role", "admin")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(`No se pudo buscar el admin: ${error.message}`);
    email = data?.email ?? undefined;
  }
  if (!email) throw new Error("No hay ningún usuario admin.");

  const { data: link, error: linkError } = await service.auth.admin.generateLink({
    type: "magiclink",
    email,
  });
  const tokenHash = link?.properties?.hashed_token;
  if (linkError || !tokenHash) {
    throw new Error(`No se pudo generar el acceso: ${linkError?.message ?? "sin token"}`);
  }

  const supabase = await createClient();
  const { error: verifyError } = await supabase.auth.verifyOtp({
    type: "magiclink",
    token_hash: tokenHash,
  });
  if (verifyError) throw new Error(`No se pudo iniciar sesión: ${verifyError.message}`);

  redirect("/admin");
}
