import Link from 'next/link';

import { requireRole } from '@/lib/auth';
import { formatCurrency } from '@/lib/format';
import { summarizePayments } from '@/lib/payments';

export default async function AdminDashboardPage() {
  const { supabase } = await requireRole(['admin']);

  const [{ data: cuotasData }, { data: fichasData }, { count: clientesActivos = 0 }, { count: solicitudesActivas = 0 }] = await Promise.all([
    supabase.from('cuotas').select('monto_total, estado, tipo_registro'),
    supabase.from('fichas_cliente').select('valor_total_proyecto'),
    supabase.from('perfiles').select('*', { count: 'exact', head: true }).eq('rol', 'cliente').eq('activo', true),
    supabase.from('solicitudes').select('*', { count: 'exact', head: true }).in('estado', ['abierta', 'en_revision'])
  ]);

  const cuotas: any[] = cuotasData ?? [];
  const fichas: any[] = fichasData ?? [];
  const totalProject = fichas.reduce((sum, item) => sum + Number(item.valor_total_proyecto ?? 0), 0);
  const summary = summarizePayments(cuotas, totalProject);
  const review = cuotas.filter((item) => item.estado === 'en_revision').length;

  return (
    <div className="grid gap-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <div className="card p-5"><p className="text-sm font-bold uppercase tracking-[0.22em] text-amber-300">Valor total</p><h2 className="mt-2 text-2xl font-bold text-white">{formatCurrency(totalProject)}</h2></div>
        <div className="card p-5"><p className="text-sm font-bold uppercase tracking-[0.22em] text-amber-300">Pagado</p><h2 className="mt-2 text-2xl font-bold text-white">{formatCurrency(summary.totalPaid)}</h2></div>
        <div className="card p-5"><p className="text-sm font-bold uppercase tracking-[0.22em] text-amber-300">Saldo pendiente</p><h2 className="mt-2 text-2xl font-bold text-white">{formatCurrency(summary.pendingBalance)}</h2></div>
        <div className="card p-5"><p className="text-sm font-bold uppercase tracking-[0.22em] text-amber-300">En revisión</p><h2 className="mt-2 text-2xl font-bold text-white">{review}</h2></div>
        <div className="card p-5"><p className="text-sm font-bold uppercase tracking-[0.22em] text-amber-300">Clientes activos</p><h2 className="mt-2 text-2xl font-bold text-white">{clientesActivos}</h2><p className="muted mt-2 text-sm">Solicitudes activas: {solicitudesActivas}</p></div>
      </section>
      <section className="card grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
        <Link className="rounded-2xl border border-white/8 bg-slate-900/45 p-4" href="/admin/clientes"><p className="text-lg font-bold text-white">Gestión de clientes</p><p className="muted mt-2 text-sm">Buscar por nombre, RUT, parcela o número de rol.</p></Link>
        <Link className="rounded-2xl border border-white/8 bg-slate-900/45 p-4" href="/admin/pagos"><p className="text-lg font-bold text-white">Validación de pagos</p><p className="muted mt-2 text-sm">Aprobar, rechazar y registrar auditoría.</p></Link>
        <Link className="rounded-2xl border border-white/8 bg-slate-900/45 p-4" href="/admin/solicitudes"><p className="text-lg font-bold text-white">Solicitudes y consultas</p><p className="muted mt-2 text-sm">Responder, aprobar, rechazar o cerrar casos.</p></Link>
      </section>
    </div>
  );
}
