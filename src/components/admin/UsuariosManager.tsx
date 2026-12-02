"use client";

import { grantAccessToUser, updatePurchaseEstado } from "@/app/admin/cursos/[id]/accesos/actions";
import { asignarContrasenaNueva, setUserRole, type ResultadoAcceso } from "@/app/admin/usuarios/actions";
import { DatosDeAcceso } from "@/components/admin/DatosDeAcceso";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface Usuario {
  id: string;
  nombre: string | null;
  email: string | null;
  role: string;
  created_at: string;
  accesos: { purchaseId: string; courseId: string; titulo: string }[];
}

interface Curso {
  id: string;
  titulo: string;
  estado: string;
}

const card = "rounded-[14px] bg-white shadow-[var(--sombra-md)]";

export function UsuariosManager({
  usuarios,
  cursos,
  currentUserId,
}: {
  usuarios: Usuario[];
  cursos: Curso[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [busqueda, setBusqueda] = useState("");
  const [cambiando, setCambiando] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [acceso, setAcceso] = useState<{ quien: string; datos: Extract<ResultadoAcceso, { ok: true }> } | null>(null);

  const filtrados = usuarios.filter((u) => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return true;
    return (u.nombre ?? "").toLowerCase().includes(q) || (u.email ?? "").toLowerCase().includes(q);
  });

  // Asignar / quitar curso directo desde la fila (pedido de Ricardo
  // 2026-09-30: "una forma más fácil de trabajar para el admin").
  const handleAsignar = async (u: Usuario, courseId: string) => {
    if (!courseId) return;
    setCambiando(u.id);
    setError(null);
    const result = await grantAccessToUser(courseId, u.id);
    setCambiando(null);
    if ("error" in result) setError(result.error);
    else router.refresh();
  };

  const handleQuitar = async (u: Usuario, a: Usuario["accesos"][number]) => {
    if (!confirm(`¿Quitarle a ${u.nombre || u.email} el acceso a "${a.titulo}"? No devuelve dinero, solo deja de ver el curso.`)) return;
    setCambiando(u.id);
    setError(null);
    const result = await updatePurchaseEstado(a.courseId, a.purchaseId, "revocado");
    setCambiando(null);
    if ("error" in result) setError(result.error);
    else router.refresh();
  };

  // Contraseña nueva sin depender del correo (el SMTP por defecto de Supabase
  // no le envía correos a las alumnas) — el admin se la envía copiando el mensaje.
  const handleContrasena = async (u: Usuario) => {
    if (!confirm(`¿Asignarle una contraseña nueva a ${u.nombre || u.email}? La actual dejará de funcionar.`)) return;
    setCambiando(u.id);
    setError(null);
    setAcceso(null);
    const r = await asignarContrasenaNueva(u.id);
    setCambiando(null);
    if ("error" in r) setError(r.error);
    else {
      setAcceso({ quien: u.nombre || u.email || "", datos: r });
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleCambiarRole = async (u: Usuario) => {
    const nuevoRole = u.role === "admin" ? "alumno" : "admin";
    const msg =
      nuevoRole === "admin"
        ? `¿Convertir a "${u.nombre || u.email}" en administrador? Va a tener acceso completo al panel admin.`
        : `¿Quitarle el rol de admin a "${u.nombre || u.email}"?`;
    if (!confirm(msg)) return;

    setCambiando(u.id);
    setError(null);
    const result = await setUserRole(u.id, nuevoRole);
    setCambiando(null);
    if ("error" in result) {
      setError(result.error);
      return;
    }
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-4">
      <input
        type="text"
        placeholder="Buscar por nombre o email..."
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        className="w-full max-w-sm rounded-lg border border-[var(--linea)] px-3 py-2 text-sm outline-none focus:border-[var(--carmin)]"
      />
      {error && <p role="alert" className="text-sm text-[var(--dorado-osc)]">{error}</p>}
      {acceso && (
        <div className="max-w-xl">
          <p className="mb-2 font-[family-name:var(--font-ui)] text-[.8rem] text-[var(--tinta-suave)]">
            Contraseña nueva para <b className="text-[var(--tinta)]">{acceso.quien}</b>:
          </p>
          <DatosDeAcceso {...acceso.datos} />
          <button type="button" onClick={() => setAcceso(null)} className="mt-2 text-[.78rem] text-[var(--tinta-suave)] underline">
            Listo, cerrar
          </button>
        </div>
      )}

      <ul className={`${card} divide-y divide-[var(--linea)]`}>
        {filtrados.map((u) => {
          const ocupado = cambiando === u.id;
          const esAdmin = u.role === "admin";
          const esYo = u.id === currentUserId && esAdmin;
          const disponibles = cursos.filter((c) => !u.accesos.some((a) => a.courseId === c.id));
          const quien = u.nombre || u.email || "usuario";
          return (
            <li
              key={u.id}
              className="grid gap-4 px-5 py-5 xl:grid-cols-[minmax(240px,1.1fr)_minmax(0,1.5fr)_auto] xl:items-start xl:gap-8"
            >
              {/* Persona */}
              <div className="flex min-w-0 items-start gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--rosa)] font-[family-name:var(--font-ui)] text-[.9rem] font-semibold text-[var(--vino)]"
                >
                  {quien.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[var(--tinta)]">{u.nombre || "Sin nombre"}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-[family-name:var(--font-ui)] text-[.68rem] font-semibold uppercase tracking-wide ${
                        esAdmin ? "bg-[var(--vino)] text-white" : "bg-[var(--crema-2)] text-[var(--tinta-suave)]"
                      }`}
                    >
                      {esAdmin ? "Admin" : "Alumna"}
                    </span>
                  </div>
                  <p className="mt-0.5 [overflow-wrap:anywhere] text-[.85rem] text-[var(--tinta-suave)]">{u.email || "—"}</p>
                  <p className="mt-0.5 font-[family-name:var(--font-ui)] text-[.75rem] text-[var(--tinta-suave)]">
                    Miembro desde{" "}
                    {new Date(u.created_at).toLocaleDateString("es-CL", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                </div>
              </div>

              {/* Cursos */}
              <div className="min-w-0">
                <p className="mb-2 font-[family-name:var(--font-ui)] text-[.68rem] font-semibold uppercase tracking-[.12em] text-[var(--tinta-suave)]">
                  Cursos con acceso
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {u.accesos.length === 0 && <span className="text-[.82rem] text-[var(--tinta-suave)]">Ninguno todavía</span>}
                  {u.accesos.map((a) => (
                    <span
                      key={a.purchaseId}
                      className="inline-flex max-w-full items-center gap-1 rounded-full bg-[var(--rosa)] py-1 pl-3 pr-1 font-[family-name:var(--font-ui)] text-[.75rem] text-[var(--vino)]"
                    >
                      <span className="min-w-0 truncate">{a.titulo}</span>
                      <button
                        type="button"
                        onClick={() => handleQuitar(u, a)}
                        disabled={ocupado}
                        aria-label={`Quitar acceso a ${a.titulo}`}
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full hover:bg-white disabled:opacity-40"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                {disponibles.length > 0 && (
                  <select
                    aria-label={`Asignar curso a ${quien}`}
                    value=""
                    disabled={ocupado}
                    onChange={(e) => handleAsignar(u, e.target.value)}
                    className="mt-2 w-full max-w-[260px] truncate rounded-full border border-dashed border-[var(--vino)] bg-white px-3 py-1.5 font-[family-name:var(--font-ui)] text-[.78rem] text-[var(--vino)] disabled:opacity-60"
                  >
                    <option value="">{ocupado ? "Guardando..." : "+ Asignar curso"}</option>
                    {disponibles.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.titulo}
                        {c.estado !== "publicado" ? " (borrador)" : ""}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Acciones */}
              <div className="flex flex-wrap gap-2 xl:w-[150px] xl:flex-col">
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={() => handleContrasena(u)}
                  className="whitespace-nowrap rounded-full border border-[var(--linea)] px-3.5 py-1.5 font-[family-name:var(--font-ui)] text-[.78rem] font-medium text-[var(--vino)] transition-colors hover:bg-[var(--rosa)] disabled:opacity-40"
                >
                  Nueva contraseña
                </button>
                <button
                  type="button"
                  disabled={ocupado || esYo}
                  onClick={() => handleCambiarRole(u)}
                  title={esYo ? "No puedes quitarte tu propio rol de admin" : ""}
                  className="whitespace-nowrap rounded-full border border-[var(--linea)] px-3.5 py-1.5 font-[family-name:var(--font-ui)] text-[.78rem] font-medium text-[var(--tinta)] transition-colors hover:bg-[var(--crema-2)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {ocupado ? "Guardando..." : esAdmin ? "Quitar admin" : "Hacer admin"}
                </button>
              </div>
            </li>
          );
        })}
        {filtrados.length === 0 && <li className="p-5 text-sm text-[var(--tinta-suave)]">Sin resultados.</li>}
      </ul>
    </div>
  );
}
