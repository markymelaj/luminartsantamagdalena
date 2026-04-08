export type PaymentLike = {
  monto_total: number | string | null;
  estado?: string | null;
  tipo_registro?: string | null;
  fecha_vencimiento?: string | null;
  fecha_pago?: string | null;
};

export function isPaidEntry(entry: PaymentLike) {
  return entry.tipo_registro === 'pago_registrado' || entry.estado === 'pagado';
}

export function getEntryPaymentDate(entry: PaymentLike) {
  return entry.fecha_pago || entry.fecha_vencimiento || null;
}

export function summarizePayments(entries: PaymentLike[], projectTotal: number) {
  const paidEntries = entries.filter(isPaidEntry);
  const scheduledEntries = entries.filter((entry) => !isPaidEntry(entry));
  const totalPaid = paidEntries.reduce((sum, entry) => sum + Number(entry.monto_total ?? 0), 0);
  const pendingBalance = Math.max(projectTotal - totalPaid, 0);

  return {
    paidEntries,
    scheduledEntries,
    totalPaid,
    pendingBalance,
    nextScheduledEntry: [...scheduledEntries].sort((a, b) => {
      const aDate = getEntryPaymentDate(a) ?? '';
      const bDate = getEntryPaymentDate(b) ?? '';
      return aDate.localeCompare(bDate);
    })[0] ?? null
  };
}
