"use client";

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function CreateQuotaForm({ profileId }: { profileId: string }) {
  const router = useRouter();
  const [tipoRegistro, setTipoRegistro] = useState<'cuota_pendiente' | 'pago_registrado'>('pago_registrado');
  const [concepto, setConcepto] = useState('');
  const [monto, setMonto] = useState('');
  const [fecha, setFecha] = useState('');
  const [medioPago, setMedioPago] = useState('');
  const [notaPago, setNotaPago] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/admin/clientes/${profileId}/cuotas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo_registro: tipoRegistro,
          concepto,
          monto_total: Number(monto),
          fecha_referencia: fecha,
          medio_pago: medioPago,
          nota_pago: notaPago
        })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'No se pudo crear el registro.');
      setConcepto('');
      setMonto('');
      setFecha('');
      setMedioPago('');
      setNotaPago('');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el registro.');
    } finally {
      setLoading(false);
    }
  }

  const isPayment = tipoRegistro === 'pago_registrado';

  return (
    <form className="card grid gap-4 p-5" onSubmit={onSubmit}>
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.22em] text-amber-300">Pagos y cuotas</p>
        <h3 className="mt-2 text-xl font-bold text-white">Registrar pago realizado o próxima cuota</h3>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <label className="label">Tipo de registro</label>
          <select className="select" value={tipoRegistro} onChange={(e) => setTipoRegistro(e.target.value as 'cuota_pendiente' | 'pago_registrado')}>
            <option value="pago_registrado">Pago ya realizado</option>
            <option value="cuota_pendiente">Próxima cuota</option>
          </select>
        </div>
        <div className="space-y-2">
          <label className="label">Fecha de pago</label>
          <input className="input" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </div>
        <div className="space-y-2 md:col-span-2"><label className="label">Concepto</label><input className="input" value={concepto} onChange={(e) => setConcepto(e.target.value)} placeholder={isPayment ? 'Ejemplo: pie pagado' : 'Ejemplo: cuota 2'} /></div>
        <div className="space-y-2"><label className="label">Monto</label><input className="input" inputMode="numeric" value={monto} onChange={(e) => setMonto(e.target.value)} /></div>
        <div className="space-y-2"><label className="label">Medio de pago</label><input className="input" value={medioPago} onChange={(e) => setMedioPago(e.target.value)} placeholder={isPayment ? 'Transferencia, tarjeta...' : 'Opcional'} /></div>
        <div className="space-y-2 md:col-span-2"><label className="label">Nota</label><input className="input" value={notaPago} onChange={(e) => setNotaPago(e.target.value)} placeholder="Opcional" /></div>
      </div>
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
      <button className="btn btn-primary w-full sm:w-fit" disabled={loading} type="submit">{loading ? 'Guardando...' : 'Guardar registro'}</button>
    </form>
  );
}
