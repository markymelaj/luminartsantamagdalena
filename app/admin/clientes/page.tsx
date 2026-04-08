import Link from 'next/link';

import { CreateUserForm } from '@/components/admin/create-user-form';
import { StatusBadge } from '@/components/status-badge';
import { requireRole } from '@/lib/auth';
import { formatIdentifier } from '@/lib/format';
import { normalizeIdentifier } from '@/lib/rut';

function matchClient(profile: any, ficha: any, query: string) {
  if (!query) return true;
  const raw = query.toLowerCase();
  const normalized = normalizeIdentifier(query).toLowerCase();
  const candidates = [
    profile.nombre_completo,
    profile.rut,
    profile.parcela,
    ficha?.parcela,
    ficha?.numero_rol_parcela,
    ficha?.numero_parcela
  ]
    .filter(Boolean)
    .map((value) => String(value));

  return candidates.some((value) => value.toLowerCase().includes(raw) || normalizeIdentifier(value).toLowerCase().includes(normalized));
}

export default async function AdminClientesPage({ searchParams }: { searchParams?: Promise<{ q?: string }> }) {
  const { supabase } = await requireRole(['admin']);
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const query = String(resolvedSearchParams?.q ?? '').trim();

  const [{ data: clientesData }, { data: internosData }, { data: fichasData }] = await Promise.all([
    supabase.from('perfiles').select('*').eq('rol', 'cliente').order('created_at', { ascending: false }),
    supabase.from('perfiles').select('*').in('rol', ['admin', 'auditor']).order('created_at', { ascending: false }),
    supabase.from('fichas_cliente').select('perfil_id, parcela, numero_rol_parcela, numero_parcela')
  ]);

  const clientes: any[] = clientesData ?? [];
  const internos: any[] = internosData ?? [];
  const fichasByPerfil = new Map((fichasData ?? []).map((item: any) => [item.perfil_id, item]));
  const filteredClients = clientes.filter((profile) => matchClient(profile, fichasByPerfil.get(profile.id), query));

  return (
    <div className="grid gap-6">
      <CreateUserForm />

      <section className="card grid gap-4 p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-amber-300">Clientes</p>
            <h3 className="mt-2 text-xl font-bold text-white">Buscar por nombre, RUT, parcela o número de rol</h3>
          </div>
          <form className="flex w-full max-w-xl gap-3" method="get">
            <input className="input" defaultValue={query} name="q" placeholder="Buscar cliente..." />
            <button className="btn btn-secondary" type="submit">Buscar</button>
          </form>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {filteredClients.map((profile) => {
            const ficha: any = fichasByPerfil.get(profile.id);
            return (
              <article className="rounded-2xl border border-white/8 bg-slate-900/45 p-4" key={profile.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="break-words text-lg font-bold text-white">{profile.nombre_completo}</h3>
                    <p className="muted break-words text-sm">{formatIdentifier(profile.rut ?? profile.identificador)}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge label={profile.activo ? 'activo' : 'inactivo'} />
                  </div>
                </div>
                <div className="mt-3 grid gap-2 text-sm text-slate-200 sm:grid-cols-2">
                  <p>Parcela: {ficha?.parcela || profile.parcela || '—'}</p>
                  <p>Número de rol: {ficha?.numero_rol_parcela || '—'}</p>
                </div>
                <div className="mt-4">
                  <Link className="btn btn-secondary w-full sm:w-fit" href={`/admin/clientes/${profile.id}`}>
                    Abrir ficha
                  </Link>
                </div>
              </article>
            );
          })}
          {filteredClients.length === 0 ? <p className="muted text-sm">No encontramos clientes con esa búsqueda.</p> : null}
        </div>
      </section>

      <section className="card p-5">
        <p className="text-sm font-bold uppercase tracking-[0.22em] text-amber-300">Usuarios internos</p>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {internos.map((profile) => (
            <article className="rounded-2xl border border-white/8 bg-slate-900/45 p-4" key={profile.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="break-words text-lg font-bold text-white">{profile.nombre_completo}</h3>
                  <p className="muted break-words text-sm">{formatIdentifier(profile.rut ?? profile.identificador)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <StatusBadge label={profile.activo ? 'activo' : 'inactivo'} />
                  <span className="badge border border-white/10 bg-white/5 text-slate-200">{profile.rol}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
