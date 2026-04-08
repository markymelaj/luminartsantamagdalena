"use client";

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { PROJECT_TOTAL_DEFAULT } from '@/lib/constants';
import type { Database } from '@/lib/types';

type Ficha = Database['public']['Tables']['fichas_cliente']['Row'];

export function EditFichaForm({ profileId, ficha }: { profileId: string; ficha: Ficha | null }) {
  const router = useRouter();
  const [form, setForm] = useState({
    numero_rol_parcela: ficha?.numero_rol_parcela ?? '',
    parcela: ficha?.parcela ?? '',
    telefono: ficha?.telefono ?? '',
    email_contacto: ficha?.email_contacto ?? '',
    direccion_referencia: ficha?.direccion_referencia ?? '',
    observaciones: ficha?.observaciones ?? '',
    valor_total_proyecto: String(ficha?.valor_total_proyecto ?? PROJECT_TOTAL_DEFAULT)
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');
    try {
      const response = await fetch(`/api/admin/clientes/${profileId}/ficha`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          valor_total_proyecto: Number(form.valor_total_proyecto || 0)
        })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'No se pudo actualizar la ficha.');
      setMessage('Ficha actualizada.');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la ficha.');
    } finally {
      setLoading(false);
    }
  }

  function patch(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  return (
    <form className="card grid gap-4 p-5" onSubmit={onSubmit}>
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.22em] text-amber-300">Ficha de cliente</p>
        <h3 className="mt-2 text-xl font-bold text-white">Datos operativos y financieros</h3>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2"><label className="label">Parcela</label><input className="input" value={form.parcela} onChange={(e) => patch('parcela', e.target.value)} /></div>
        <div className="space-y-2"><label className="label">Número de rol</label><input className="input" value={form.numero_rol_parcela} onChange={(e) => patch('numero_rol_parcela', e.target.value)} /></div>
        <div className="space-y-2"><label className="label">Teléfono</label><input className="input" value={form.telefono} onChange={(e) => patch('telefono', e.target.value)} /></div>
        <div className="space-y-2"><label className="label">Email contacto</label><input className="input" value={form.email_contacto} onChange={(e) => patch('email_contacto', e.target.value)} /></div>
        <div className="space-y-2"><label className="label">Dirección / referencia</label><input className="input" value={form.direccion_referencia} onChange={(e) => patch('direccion_referencia', e.target.value)} /></div>
        <div className="space-y-2"><label className="label">Valor total del proyecto</label><input className="input" inputMode="numeric" value={form.valor_total_proyecto} onChange={(e) => patch('valor_total_proyecto', e.target.value)} /></div>
        <div className="space-y-2 md:col-span-2"><label className="label">Observaciones internas</label><textarea className="textarea" value={form.observaciones} onChange={(e) => patch('observaciones', e.target.value)} /></div>
      </div>
      {message ? <p className="text-sm text-emerald-300">{message}</p> : null}
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
      <button className="btn btn-primary w-full sm:w-fit" disabled={loading} type="submit">{loading ? 'Guardando...' : 'Guardar ficha'}</button>
    </form>
  );
}
