import { NextResponse } from 'next/server';

import { getSessionProfile } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { profile } = await getSessionProfile();
    if (!profile || profile.rol !== 'admin') return NextResponse.json({ error: 'No autorizado.' }, { status: 403 });
    const { id } = await Promise.resolve(params);
    const body = await request.json();
    const supabase: any = await createClient();

    const tipoRegistro = body.tipo_registro === 'cuota_pendiente' ? 'cuota_pendiente' : 'pago_registrado';
    const fechaReferencia = String(body.fecha_referencia || '').trim();
    const payload = {
      concepto: String(body.concepto || '').trim(),
      monto_total: Number(body.monto_total || 0),
      fecha_vencimiento: fechaReferencia,
      fecha_pago: tipoRegistro === 'pago_registrado' ? fechaReferencia : null,
      tipo_registro: tipoRegistro,
      medio_pago: String(body.medio_pago || '').trim() || null,
      nota_pago: String(body.nota_pago || '').trim() || null,
      estado: String(body.estado || '').trim() || (tipoRegistro === 'pago_registrado' ? 'pagado' : 'pendiente')
    };

    const { error } = await supabase.from('cuotas').update(payload).eq('id', id);
    if (error) throw error;

    await supabase.from('audit_log').insert({ actor_id: profile.id, entidad: 'cuotas', entidad_id: id, accion: 'update_registro_pago', detalle: payload });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'No se pudo actualizar el registro.' }, { status: 500 });
  }
}
