import Link from 'next/link';

import { requireRole } from '@/lib/auth';
import { formatCurrency, formatDate, formatIdentifier } from '@/lib/format';
import { getEntryPaymentDate, summarizePayments } from '@/lib/payments';

export default async function AuditorClienteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireRole(['auditor']);
  const { id } = await Promise.resolve(params);
  const [{ data: profileData }, { data: fichaData }, { data: seguimientoData }, { data: estadoTiposData }, { data: cuotasData }] = await Promise.all([
    supabase.from('perfiles').select('*').eq('id', id).single(),
    supabase.from('fichas_cliente').select('*').eq('perfil_id', id).maybeSingle(),
    supabase.from('seguimiento_parcela').select('*').eq('perfil_id', id).maybeSingle(),
    supabase.from('ficha_estado_tipos').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
    supabase.from('cuotas').select('*').eq('perfil_id', id).order('fecha_vencimiento', { ascending: true })
  ]);
  const profile: any = profileData;
  const ficha: any = fichaData;
  const seguimiento: any = seguimientoData;
  const estadoTipos: any[] = estadoTiposData ?? [];
  const cuotas: any[] = cuotasData ?? [];
  const summary = summarizePayments(cuotas, Number(ficha?.valor_total_proyecto ?? 1_850_000));
  const values: any[] = ficha ? ((await supabase.from('ficha_estado_valores').select('*').eq('ficha_id', ficha.id)).data ?? []) : [];

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap gap-3"><Link className="btn btn-secondary" href="/auditor/clientes">Volver</Link></div>
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5"><p className="text-sm font-bold uppercase tracking-[0.22em] text-sky-300">Cliente</p><h2 className="mt-2 text-2xl font-bold text-white">{profile.nombre_completo}</h2><p className="muted mt-2 text-sm">{formatIdentifier(profile.rut ?? profile.identificador)}</p></div>
        <div className="card p-5"><p className="text-sm font-bold uppercase tracking-[0.22em] text-sky-300">Parcela</p><h2 className="mt-2 text-2xl font-bold text-white">{ficha?.parcela || profile.parcela || '—'}</h2><p className="muted mt-2 text-sm">Número de rol: {ficha?.numero_rol_parcela || '—'}</p></div>
        <div className="card p-5"><p className="text-sm font-bold uppercase tracking-[0.22em] text-sky-300">Pagado</p><h2 className="mt-2 text-2xl font-bold text-white">{formatCurrency(summary.totalPaid)}</h2><p className="muted mt-2 text-sm">Valor total: {formatCurrency(ficha?.valor_total_proyecto ?? 1_850_000)}</p></div>
        <div className="card p-5"><p className="text-sm font-bold uppercase tracking-[0.22em] text-sky-300">Saldo pendiente</p><h2 className="mt-2 text-2xl font-bold text-white">{formatCurrency(summary.pendingBalance)}</h2><p className="muted mt-2 text-sm">Próxima fecha de pago: {summary.nextScheduledEntry ? formatDate(getEntryPaymentDate(summary.nextScheduledEntry)) : '—'}</p></div>
      </section>
      <section className="card p-5">
        <h2 className="text-2xl font-bold text-white">Ficha del cliente</h2>
        <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div><p className="muted">RUT</p><p>{formatIdentifier(profile.rut ?? profile.identificador)}</p></div>
          <div><p className="muted">Parcela</p><p>{ficha?.parcela || profile.parcela || '—'}</p></div>
          <div><p className="muted">Número de rol</p><p>{ficha?.numero_rol_parcela || '—'}</p></div>
          <div><p className="muted">Teléfono</p><p>{ficha?.telefono || '—'}</p></div>
          <div><p className="muted">Email contacto</p><p>{ficha?.email_contacto || profile.email || '—'}</p></div>
          <div><p className="muted">Seguimiento</p><p className="whitespace-pre-wrap break-words">{seguimiento?.avance_particular || '—'}</p></div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {estadoTipos.map((tipo) => {
            const value = values.find((item) => item.estado_tipo_id === tipo.id);
            const display = tipo.tipo_input === 'boolean' ? (value?.valor_bool ? 'Sí' : 'No') : tipo.tipo_input === 'date' ? formatDate(value?.valor_fecha) : value?.valor_texto || '—';
            return <div className="rounded-2xl border border-white/8 bg-slate-900/45 p-4" key={tipo.id}><p className="text-sm font-bold text-white">{tipo.etiqueta}</p><p className="mt-2 text-sm text-slate-200">{display}</p></div>;
          })}
        </div>
      </section>
      <section className="card p-5">
        <p className="text-sm font-bold uppercase tracking-[0.22em] text-sky-300">Pagos y próximas cuotas</p>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {cuotas.map((cuota) => (
            <article className="rounded-2xl border border-white/8 bg-slate-900/45 p-4" key={cuota.id}>
              <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-lg font-bold text-white">{cuota.concepto}</h3><p className="muted text-sm">{cuota.tipo_registro === 'pago_registrado' ? 'Pago realizado' : 'Próxima cuota'} · Fecha de pago {formatDate(getEntryPaymentDate(cuota))}</p></div><span className="badge border border-white/10 bg-white/5 text-slate-200">{cuota.estado}</span></div>
              <p className="mt-3 text-xl font-bold text-white">{formatCurrency(cuota.monto_total)}</p>
              <div className="mt-3 grid gap-1 text-sm text-slate-200">
                <p>Medio de pago: {cuota.medio_pago || '—'}</p>
                <p>Nota: {cuota.nota_pago || '—'}</p>
              </div>
            </article>
          ))}
          {cuotas.length === 0 ? <p className="muted text-sm">No hay registros cargados.</p> : null}
        </div>
      </section>
    </div>
  );
}
