import Link from 'next/link';

import { ApproveRejectControls } from '@/components/admin/approve-reject-controls';
import { CreateQuotaForm } from '@/components/admin/create-quota-form';
import { DeleteClientButton } from '@/components/admin/delete-client-button';
import { EditClientForm } from '@/components/admin/edit-client-form';
import { EditCuotaForm } from '@/components/admin/edit-cuota-form';
import { EditFichaForm } from '@/components/admin/edit-ficha-form';
import { EditSeguimientoForm } from '@/components/admin/edit-seguimiento-form';
import { EstadoValorEditor } from '@/components/admin/estado-valor-editor';
import { ManualApproveButton } from '@/components/admin/manual-approve-button';
import { ResetPasswordButton } from '@/components/admin/reset-password-button';
import { AddSolicitudMessageForm } from '@/components/dashboard/add-solicitud-message-form';
import { SolicitudStatusForm } from '@/components/admin/solicitud-status-form';
import { StatusBadge } from '@/components/status-badge';
import { requireRole } from '@/lib/auth';
import { formatCurrency, formatDate, formatIdentifier } from '@/lib/format';
import { getEntryPaymentDate, summarizePayments } from '@/lib/payments';

export default async function AdminClienteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireRole(['admin']);
  const { id } = await Promise.resolve(params);

  const [{ data: profileData }, { data: fichaData }, { data: seguimientoData }, { data: cuotasData }, { data: solicitudesData }, { data: estadoTiposData }] = await Promise.all([
    supabase.from('perfiles').select('*').eq('id', id).single(),
    supabase.from('fichas_cliente').select('*').eq('perfil_id', id).maybeSingle(),
    supabase.from('seguimiento_parcela').select('*').eq('perfil_id', id).maybeSingle(),
    supabase.from('cuotas').select('*').eq('perfil_id', id).order('fecha_vencimiento', { ascending: true }),
    supabase.from('solicitudes').select('*').eq('perfil_id', id).order('created_at', { ascending: false }),
    supabase.from('ficha_estado_tipos').select('*').eq('is_active', true).order('sort_order', { ascending: true })
  ]);

  const profile: any = profileData;
  const ficha: any = fichaData;
  const seguimiento: any = seguimientoData;
  const cuotas: any[] = cuotasData ?? [];
  const solicitudes: any[] = solicitudesData ?? [];
  const estadoTipos: any[] = estadoTiposData ?? [];

  const summary = summarizePayments(cuotas, Number(ficha?.valor_total_proyecto ?? 1_850_000));
  const estadoValues: any[] = ficha ? ((await supabase.from('ficha_estado_valores').select('*').eq('ficha_id', ficha.id)).data ?? []) : [];
  const comprobanteUrls = Object.fromEntries(
    await Promise.all(
      cuotas
        .filter((item) => item.comprobante_url)
        .map(async (item) => {
          const { data } = await supabase.storage.from('comprobantes').createSignedUrl(item.comprobante_url as string, 3600);
          return [item.id, data?.signedUrl ?? null];
        })
    )
  );

  const solicitudIds = solicitudes.map((item) => item.id);
  const mensajes: any[] = solicitudIds.length ? ((await supabase.from('solicitud_mensajes').select('*').in('solicitud_id', solicitudIds).order('created_at', { ascending: true })).data ?? []) : [];

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap gap-3"><Link className="btn btn-secondary" href="/admin/clientes">Volver</Link></div>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5"><p className="text-sm font-bold uppercase tracking-[0.22em] text-amber-300">Cliente</p><h2 className="mt-2 text-2xl font-bold text-white">{profile.nombre_completo}</h2><p className="muted mt-2 text-sm">{formatIdentifier(profile.rut ?? profile.identificador)}</p></div>
        <div className="card p-5"><p className="text-sm font-bold uppercase tracking-[0.22em] text-amber-300">Valor total</p><h2 className="mt-2 text-2xl font-bold text-white">{formatCurrency(ficha?.valor_total_proyecto ?? 1_850_000)}</h2><p className="muted mt-2 text-sm">Parcela: {ficha?.parcela || profile.parcela || '—'}</p></div>
        <div className="card p-5"><p className="text-sm font-bold uppercase tracking-[0.22em] text-amber-300">Pagado</p><h2 className="mt-2 text-2xl font-bold text-white">{formatCurrency(summary.totalPaid)}</h2><p className="muted mt-2 text-sm">Número de rol: {ficha?.numero_rol_parcela || '—'}</p></div>
        <div className="card p-5"><p className="text-sm font-bold uppercase tracking-[0.22em] text-amber-300">Saldo pendiente</p><h2 className="mt-2 text-2xl font-bold text-white">{formatCurrency(summary.pendingBalance)}</h2><p className="muted mt-2 text-sm">Próxima fecha de pago: {summary.nextScheduledEntry ? formatDate(getEntryPaymentDate(summary.nextScheduledEntry)) : '—'}</p></div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="grid gap-6">
          <EditClientForm profile={profile} />
          {profile.rol === 'cliente' ? <EditFichaForm ficha={ficha} profileId={profile.id} /> : null}
          {profile.rol === 'cliente' ? <EditSeguimientoForm avanceParticular={seguimiento?.avance_particular ?? ''} profileId={profile.id} /> : null}
        </div>
        <div className="grid gap-6">
          <ResetPasswordButton userId={profile.id} />
          {profile.rol === 'cliente' ? <DeleteClientButton profileId={profile.id} /> : null}
          {profile.rol === 'cliente' && ficha ? (
            <section className="card grid gap-4 p-5">
              <div><p className="text-sm font-bold uppercase tracking-[0.22em] text-amber-300">Estados parametrizados</p><h3 className="mt-2 text-xl font-bold text-white">Checklist editable</h3></div>
              <div className="grid gap-4">
                {estadoTipos.map((tipo) => <EstadoValorEditor key={tipo.id} estadoTipo={tipo} fichaId={ficha.id} profileId={profile.id} valor={estadoValues.find((item) => item.estado_tipo_id === tipo.id)} />)}
              </div>
            </section>
          ) : null}
        </div>
      </div>

      {profile.rol === 'cliente' ? <CreateQuotaForm profileId={profile.id} /> : null}

      {profile.rol === 'cliente' ? (
        <section className="card p-5">
          <p className="text-sm font-bold uppercase tracking-[0.22em] text-amber-300">Pagos y próximas cuotas</p>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {cuotas.map((cuota) => (
              <article className="rounded-2xl border border-white/8 bg-slate-900/45 p-4" key={cuota.id}>
                <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-lg font-bold text-white">{cuota.concepto}</h3><p className="muted text-sm">{cuota.tipo_registro === 'pago_registrado' ? 'Pago realizado' : 'Próxima cuota'} · Fecha de pago {formatDate(getEntryPaymentDate(cuota))}</p></div><StatusBadge label={cuota.estado} /></div>
                <p className="mt-3 text-xl font-bold text-white">{formatCurrency(cuota.monto_total)}</p>
                <div className="mt-3 grid gap-1 text-sm text-slate-200">
                  <p>Medio de pago: {cuota.medio_pago || '—'}</p>
                  <p>Nota: {cuota.nota_pago || '—'}</p>
                </div>
                {cuota.motivo_rechazo ? <p className="mt-3 rounded-2xl border border-rose-300/20 bg-rose-400/10 p-3 text-sm text-rose-200">Motivo: {cuota.motivo_rechazo}</p> : null}
                {comprobanteUrls[cuota.id] ? <a className="mt-3 inline-flex text-sm font-semibold text-sky-300 underline" href={comprobanteUrls[cuota.id]!} rel="noreferrer" target="_blank">Abrir comprobante</a> : null}
                {cuota.estado !== 'pagado' ? <div className="mt-4 grid gap-4"><ApproveRejectControls quotaId={cuota.id} /><ManualApproveButton quotaId={cuota.id} /></div> : null}
                <EditCuotaForm cuota={cuota} />
              </article>
            ))}
            {cuotas.length === 0 ? <p className="muted text-sm">No hay registros cargados.</p> : null}
          </div>
        </section>
      ) : null}

      {profile.rol === 'cliente' ? (
        <section className="card p-5">
          <p className="text-sm font-bold uppercase tracking-[0.22em] text-amber-300">Solicitudes del cliente</p>
          <div className="mt-4 grid gap-4">
            {solicitudes.map((solicitud) => {
              const thread = mensajes.filter((item) => item.solicitud_id === solicitud.id);
              return (
                <article className="rounded-2xl border border-white/8 bg-slate-900/45 p-4" key={solicitud.id}>
                  <div className="flex flex-col gap-3 xl:flex-row xl:justify-between">
                    <div><h3 className="text-lg font-bold text-white">{solicitud.asunto}</h3><p className="muted text-sm">{solicitud.tipo} · {formatDate(solicitud.created_at)}</p></div>
                    <StatusBadge label={solicitud.estado} />
                  </div>
                  <p className="mt-3 whitespace-pre-wrap break-words text-sm text-slate-200">{solicitud.detalle_inicial}</p>
                  <div className="mt-4 grid gap-3">
                    {thread.map((mensaje) => <div className={`rounded-2xl border p-3 text-sm ${mensaje.es_interno ? 'border-amber-300/20 bg-amber-400/10 text-amber-100' : 'border-white/8 bg-slate-950/50 text-slate-200'}`} key={mensaje.id}><p className="muted text-xs">{formatDate(mensaje.created_at)} {mensaje.es_interno ? '· interno' : ''}</p><p className="mt-2 whitespace-pre-wrap break-words">{mensaje.mensaje}</p></div>)}
                  </div>
                  <div className="mt-4 grid gap-4 xl:grid-cols-2"><AddSolicitudMessageForm internal solicitudId={solicitud.id} /><SolicitudStatusForm currentStatus={solicitud.estado} solicitudId={solicitud.id} /></div>
                </article>
              );
            })}
            {solicitudes.length === 0 ? <p className="muted text-sm">No hay solicitudes para este cliente.</p> : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
