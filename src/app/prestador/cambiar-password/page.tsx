'use client';

import { useState, useEffect } from 'react';
import { ShieldCheck, KeyRound, Eye, EyeOff, CheckCircle2 } from 'lucide-react';

const GREEN = '#4CAF50';
const GREEN_DARK = '#2E7D32';

export default function CambiarPasswordPage() {
  const [nombre, setNombre] = useState('');
  const [nit, setNit] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.json())
      .then(d => {
        if (!d?.user || d?.profile?.rol !== 'prestador') {
          window.location.href = '/login';
          return;
        }
        setNombre(d.profile.nombre);
        setNit(d.user.id);
        if (!d.profile.mustChangePassword) {
          window.location.href = '/prestador';
        }
      })
      .catch(() => { window.location.href = '/login'; });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) { setError('La contraseña debe tener al menos 8 caracteres.'); return; }
    if (newPassword !== confirmPassword) { setError('Las contraseñas no coinciden.'); return; }
    if (newPassword === nit) { setError('La contraseña no puede ser igual al NIT.'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/change-password-prestador', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.message || 'Error al cambiar contraseña.'); return; }
      setSuccess(true);
      setTimeout(() => { window.location.href = '/prestador'; }, 2000);
    } catch {
      setError('Error de conexión. Intente de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#f3f4f6' }}>
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-sm w-full text-center space-y-4">
          <CheckCircle2 className="h-12 w-12 mx-auto" style={{ color: GREEN }} />
          <p className="font-bold text-gray-800 text-lg">¡Contraseña actualizada!</p>
          <p className="text-sm text-gray-500">Redirigiendo al portal...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: '#f3f4f6' }}>
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden max-w-sm w-full">
        <div className="px-6 py-5 text-white" style={{ backgroundColor: GREEN_DARK }}>
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-6 w-6" />
            <div>
              <p className="font-bold text-sm">Dusakawi EPSI — Portal Prestador</p>
              <p className="text-xs text-green-200 mt-0.5">{nombre}</p>
            </div>
          </div>
        </div>

        <div className="px-6 py-6 space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
            <p className="text-xs font-semibold text-amber-700">Cambio de contraseña obligatorio</p>
            <p className="text-xs text-amber-600 mt-1">
              Por seguridad, debes establecer una contraseña personal diferente a tu NIT antes de continuar.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Nueva contraseña</label>
              <div className="relative">
                <input
                  type={showNew ? 'text' : 'password'}
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  required
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm pr-9 focus:outline-none focus:ring-2 focus:ring-green-300"
                />
                <button type="button" onClick={() => setShowNew(v => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Confirmar contraseña</label>
              <div className="relative">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Repite la contraseña"
                  required
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm pr-9 focus:outline-none focus:ring-2 focus:ring-green-300"
                />
                <button type="button" onClick={() => setShowConfirm(v => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-white font-semibold text-sm transition-opacity disabled:opacity-50"
              style={{ backgroundColor: GREEN_DARK }}>
              {loading
                ? <><div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Guardando...</>
                : <><KeyRound className="h-4 w-4" /> Establecer contraseña</>}
            </button>
          </form>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={async () => {
                await fetch('/api/auth/logout', { method: 'POST' });
                window.location.href = '/login';
              }}
              className="text-xs text-gray-400 hover:text-gray-600 underline underline-offset-2 bg-transparent border-0 cursor-pointer p-0">
              ← Volver al inicio de sesión
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
