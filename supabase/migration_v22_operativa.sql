alter table public.fichas_cliente
  add column if not exists valor_total_proyecto numeric(12,2) not null default 1850000;

alter table public.cuotas
  add column if not exists fecha_pago date,
  add column if not exists tipo_registro text not null default 'cuota_pendiente',
  add column if not exists medio_pago text,
  add column if not exists nota_pago text;

update public.cuotas
set tipo_registro = 'cuota_pendiente'
where tipo_registro is null;

alter table public.cuotas
  drop constraint if exists cuotas_tipo_registro_check;

alter table public.cuotas
  add constraint cuotas_tipo_registro_check
  check (tipo_registro in ('cuota_pendiente', 'pago_registrado'));
