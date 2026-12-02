import { AccountMenu } from "@/components/account/AccountMenu";
import { CampusTabs, type CampusTab } from "@/components/campus/CampusTabs";
import { CampusLogo } from "@/components/campus/ui";
import { PROGRAMA } from "@/lib/programa";
import { getSesion } from "@/lib/sesion";
import Link from "next/link";

// Header del campus privado (diseño NUTFEM 2027, Pachi 2026-10-16): fila de
// marca (logo a la izquierda, nombre y generación + avatar a la derecha) y
// debajo las pestañas Inicio · Mis programas.
export async function CampusHeader() {
  const sesion = await getSesion();
  const user = sesion;
  const isAdmin = sesion?.role === "admin";
  const nombre = sesion ? sesion.nombre || sesion.email?.split("@")[0] || "Cuenta" : "";
  const email = sesion ? (sesion.perfilEmail ?? sesion.email) : null;

  const tabs: CampusTab[] = [
    { href: "/inicio", label: "Inicio" },
    // Sin pestaña "Módulos" (pedido de Ricardo 2026-12-02): las clases y módulos
    // se alcanzan desde Mis programas / Inicio, y esta pestaña queda activa
    // mientras la alumna está dentro de un programa.
    { href: "/programas", label: "Mis programas", activoEn: ["/cursos/", "/modulos"] },
  ];

  return (
    <>
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-[var(--vino)] focus:px-4 focus:py-2 focus:text-white"
      >
        Saltar al contenido
      </a>
      <header className="sticky top-0 z-20 border-b border-[var(--linea)] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex w-[min(1180px,92vw)] items-center justify-between gap-4 py-3.5">
          {/* El logo SIEMPRE lleva a la página principal, en todo el sitio. */}
          <Link href="/" aria-label="NUTFEM — inicio">
            <CampusLogo />
          </Link>
          {user ? (
            <div className="flex items-center gap-3">
              {isAdmin && (
                <Link
                  href="/admin"
                  className="hidden rounded-full border border-[var(--linea)] px-3.5 py-1.5 font-[family-name:var(--font-ui)] text-[.78rem] font-medium text-[var(--vino)] transition-colors hover:bg-[var(--rosa)] lg:inline-flex"
                >
                  Panel admin
                </Link>
              )}
              <AccountMenu
                nombre={nombre}
                email={email}
                isAdmin={isAdmin}
                variante="campus"
                subtitulo={isAdmin ? "Equipo NUTFEM" : `Alumna · ${PROGRAMA.generacion}`}
              />
            </div>
          ) : (
            <Link
              href="/cuenta/login"
              className="rounded-full bg-[var(--vino)] px-5 py-2 font-[family-name:var(--font-ui)] text-[.82rem] font-medium text-white hover:bg-[var(--vino-claro)]"
            >
              Ingresar
            </Link>
          )}
        </div>
        {user && (
          <div className="border-t border-[var(--linea)]">
            <div className="mx-auto w-[min(1180px,92vw)]">
              <CampusTabs tabs={tabs} />
            </div>
          </div>
        )}
      </header>
    </>
  );
}
