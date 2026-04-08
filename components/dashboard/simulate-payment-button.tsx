"use client";

export function SimulatePaymentButton() {
  return (
    <div className="space-y-2">
      <button className="btn btn-ghost w-full sm:w-fit" disabled type="button">
        Pagar online · Próximamente
      </button>
      <p className="text-xs text-slate-400">Para débito o crédito consulta por WhatsApp.</p>
    </div>
  );
}
