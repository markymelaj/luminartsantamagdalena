"use client";

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function DeleteClientButton({ profileId }: { profileId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleDelete() {
    if (!window.confirm('Se desactivará el cliente y dejará de poder ingresar.')) return;

    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/admin/clientes/${profileId}`, { method: 'DELETE' });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'No se pudo eliminar el cliente.');
      router.push('/admin/clientes');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el cliente.');
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-2">
      <button className="btn btn-ghost w-full sm:w-fit" disabled={loading} onClick={handleDelete} type="button">
        {loading ? 'Eliminando...' : 'Eliminar cliente'}
      </button>
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
    </div>
  );
}
