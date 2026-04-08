import { NextResponse } from 'next/server';

import { PROJECT_TOTAL_DEFAULT } from '@/lib/constants';
import { getSessionProfile } from '@/lib/auth';
import { generateTemporaryPassword } from '@/lib/passwords';
import { cleanRut, makeTechnicalEmail, normalizeIdentifier } from '@/lib/rut';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: Request) {
  try {
    const { profile } = await getSessionProfile();
    if (!profile || profile.rol !== 'admin') {
      return NextResponse.json({ error: 'No autorizado.' }, { status: 403 });
    }

    const body = await request.json();
    const identificador = normalizeIdentifier(body.identificador || body.rut || '');
    const rol = body.rol === 'auditor' ? 'auditor' : 'cliente';
    const parcela = String(body.parcela || '').trim() || null;
    const numeroRolParcela = String(body.numero_rol_parcela || '').trim() || null;
    const email = String(body.email || '').trim() || null;
    const nombre = String(body.nombre_completo || '').trim() || (rol === 'cliente' ? `Cliente parcela ${parcela || identificador}` : `Auditor ${identificador}`);

    if (!identificador) {
      return NextResponse.json({ error: 'El RUT es obligatorio.' }, { status: 400 });
    }

    if (rol === 'cliente' && !parcela) {
      return NextResponse.json({ error: 'La parcela es obligatoria para clientes.' }, { status: 400 });
    }

    const passwordTemporal = generateTemporaryPassword();
    const emailTecnico = makeTechnicalEmail(identificador);
    const admin: any = createAdminClient();

    const { data, error } = await admin.auth.admin.createUser({
      email: emailTecnico,
      password: passwordTemporal,
      email_confirm: true,
      user_metadata: {
        identificador,
        rut: rol === 'cliente' ? cleanRut(identificador) : null,
        nombre_completo: nombre,
        parcela,
        email,
        rol,
        requiere_cambio_pass: true,
        activo: true
      }
    });

    if (error) throw error;

    if (rol === 'cliente' && data.user?.id) {
      await admin
        .from('fichas_cliente')
        .update({
          numero_rol_parcela: numeroRolParcela,
          parcela,
          valor_total_proyecto: PROJECT_TOTAL_DEFAULT
        })
        .eq('perfil_id', data.user.id);
    }

    await admin.from('audit_log').insert({
      actor_id: profile.id,
      entidad: 'perfiles',
      entidad_id: data.user?.id ?? null,
      accion: 'crear_usuario',
      detalle: { identificador, rol, parcela, numeroRolParcela }
    });

    return NextResponse.json({
      ok: true,
      credentials: {
        identificador,
        passwordTemporal,
        emailTecnico
      }
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'No se pudo crear el usuario.' }, { status: 500 });
  }
}
