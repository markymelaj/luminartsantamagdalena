"use client";

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function EditCuotaForm({ cuota }: { cuota: any }) {
  const router = useRouter();
  const [concepto, setConcepto] = useState(cuota.concepto ?? '');
  const [monto, setMonto] = useState(String(cuota.monto_total ?? ''));
  const [tipoRegistro, setTipoRegistro] = useState<'cuota_pendiente' | 'pago_registrado'>(cuota.tipo_registro === 'pago_registrado' ? 'pago_registrado' : 'cuota_pendiente');
  const [fecha, setFecha] = useState((cuota.fecha_pago ?? cuota.fecha_vencimiento ?? '').slice(0, 10));
  const [medioPago, setMedioPago] = useState(cuota.medio_pago ?? '');
  const [notaPago, setNotaPago] = useState(cuota.nota_pago ?? '');
  const [estado, setEstado] = useState(cuota.estado ?? 'pendiente');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');
    try {
      const response = await fetch(`/api/admin/cuotas/${cuota.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          concepto,
          monto_total: Number(monto),
          tipo_registro: tipoRegistro,
          fecha_referencia: fecha,
          medio_pago: medioPago,
          nota_pago: notaPago,
          estado
        })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'No se pudo actualizar el registro.');
      setMessage('Registro actualizado.');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el registro.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="mt-4 grid gap-3 border-t border-white/8 pt-4" onSubmit={onSubmit}>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2"><label className="label">Concepto</label><input className="input" value={concepto} onChange={(e) => setConcepto(e.target.value)} /></div>
        <div className="space-y-2"><label className="label">Tipo</label><select className="select" value={tipoRegistro} onChange={(e) => setTipoRegistro(e.target.value as 'cuota_pendiente' | 'pago_registrado')}><option value="cuota_pendiente">Próxima cuota</option><option value="pago_registrado">Pago realizado</option></select></div>
        <div className="space-y-2"><label className="label">Estado</label><select className="select" value={estado} onChange={(e) => setEstado(e.target.value)}><option value="pendiente">Pendiente</option><option value="en_revision">En revisión</option><option value="pagado">Pagado</option><option value="rechazado">Rechazado</option></select></div>
        <div className="space-y-2"><label className="label">Monto</label><input className="input" inputMode="numeric" value={monto} onChange={(e) => setMonto(e.target.value)} /></div>
        <div className="space-y-2"><label className="label">Fecha de pago</label><input className="input" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /></div>
        <div className="space-y-2"><label className="label">Medio de pago</label><input className="input" value={medioPago} onChange={(e) => setMedioPago(e.target.value)} placeholder="Transferencia, tarjeta, efectivo..." /></div>
        <div className="space-y-2"><label className="label">Nota</label><input className="input" value={notaPago} onChange={(e) => setNotaPago(e.target.value)} placeholder="Opcional" /></div>
      </div>
      {message ? <p className="text-sm text-emerald-300">{message}</p> : null}
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
      <button className="btn btn-secondary w-full sm:w-fit" disabled={loading} type="submit">{loading ? 'Guardando...' : 'Guardar registro'}</button>
    </form>
  );
}
