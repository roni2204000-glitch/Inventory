import React, { useRef, useState } from 'react';
import { X } from 'lucide-react';
import { OperatorRole, OperatorSession } from '../types/pos';

interface RoleSwitchModalProps {
  isOpen: boolean;
  session: OperatorSession;
  storeName: string;
  onSave: (next: OperatorSession) => void;
  onClose: () => void;
  onNotify: (message: string, type?: 'info' | 'error') => void;
}

export const RoleSwitchModal: React.FC<RoleSwitchModalProps> = ({
  isOpen,
  session,
  storeName,
  onSave,
  onClose,
  onNotify,
}) => {
  const [role, setRole] = useState<OperatorRole>(session.role);
  const [name, setName] = useState<string>(session.name);
  const [pin, setPin] = useState<string[]>(['0', '0', '0', '0']);
  const [showPinHint, setShowPinHint] = useState(false);
  const pinRefs = useRef<(HTMLInputElement | null)[]>([]);

  if (!isOpen) return null;

  const handlePinChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...pin];
    next[index] = digit;
    setPin(next);
    if (digit && index < 3) {
      pinRefs.current[index + 1]?.focus();
    }
  };

  const handlePinKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !pin[index] && index > 0) {
      pinRefs.current[index - 1]?.focus();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const joinedPin = pin.join('');
    if (joinedPin.length < 4) {
      onNotify('Masukkan 4 digit passcode terlebih dahulu.', 'error');
      return;
    }
    if (joinedPin !== '0000') {
      onNotify('Passcode salah. Gunakan PIN default 0000.', 'error');
      return;
    }
    const cleanName =
      name.trim() || (role === 'owner' ? 'Pemilik Toko' : 'Kasir Shift');
    onSave({ role, name: cleanName });
    onNotify(
      `Operator aktif diganti ke ${cleanName} (${role === 'owner' ? 'Owner' : 'Manager'}).`
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-[#F6F8F7] border border-slate-200 rounded-3xl w-full max-w-sm overflow-hidden shadow-xl">
        {/* Top Close & Brand Header */}
        <div className="px-6 pt-5 pb-4 relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 p-2 text-slate-400 hover:text-slate-700 rounded-xl transition-colors"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-start justify-between pr-8">
            <div>
              <h2 className="font-display font-extrabold text-xl tracking-[0.16em] text-[#048A51] uppercase leading-tight">
                {storeName.split(' ').slice(0, 2).join(' ')}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Akses Kasir &amp; Manajemen Toko
              </p>
            </div>
          </div>
        </div>

        {/* Role Selector Tabs (Owner vs Manager) */}
        <div className="grid grid-cols-2 px-4">
          <button
            type="button"
            onClick={() => {
              setRole('owner');
              if (name === 'Kasir Shift' || !name.trim()) setName('Pemilik Toko');
            }}
            className={`pt-4 pb-3 px-3 rounded-t-2xl flex flex-col items-center gap-2 transition-colors ${
              role === 'owner'
                ? 'bg-white text-[#048A51]'
                : 'bg-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            {/* Clean Owner Illustration SVG */}
            <svg viewBox="0 0 48 56" className="w-10 h-12" aria-hidden="true">
              <circle cx="24" cy="11" r="6" fill={role === 'owner' ? '#048A51' : '#94A3B8'} />
              <path
                d="M15 24c0-4 4-6 9-6s9 2 9 6v14h-4v14h-4V38h-2v14h-4V38h-4V24z"
                fill={role === 'owner' ? '#334155' : '#94A3B8'}
              />
              <rect x="25" y="25" width="9" height="7" rx="1.5" fill="#F59E0B" />
            </svg>
            <span className="font-display font-bold text-xs tracking-wider uppercase">
              Owner
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRole('manager');
              if (name === 'Pemilik Toko' || !name.trim()) setName('Kasir Shift');
            }}
            className={`pt-4 pb-3 px-3 rounded-t-2xl flex flex-col items-center gap-2 transition-colors ${
              role === 'manager'
                ? 'bg-white text-[#048A51]'
                : 'bg-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            {/* Clean Manager Illustration SVG */}
            <svg viewBox="0 0 48 56" className="w-10 h-12" aria-hidden="true">
              <circle cx="24" cy="11" r="6" fill={role === 'manager' ? '#9F1239' : '#94A3B8'} />
              <path
                d="M15 24c0-4 4-6 9-6s9 2 9 6v14h-4v14h-4V38h-2v14h-4V38h-4V24z"
                fill={role === 'manager' ? '#9F1239' : '#94A3B8'}
              />
              <rect x="19" y="25" width="10" height="8" rx="1.5" fill="#E2E8F0" />
            </svg>
            <span className="font-display font-bold text-xs tracking-wider uppercase">
              Manager
            </span>
          </button>
        </div>

        {/* Form Card */}
        <form
          onSubmit={handleSubmit}
          className="bg-white mx-4 mb-5 p-5 rounded-b-2xl rounded-tr-2xl border border-slate-100 space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-slate-600 text-center mb-1.5">
              Nama Pengguna
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Pemilik Toko"
              className="w-full px-3.5 py-2.5 text-sm font-medium text-center text-[#048A51] bg-slate-100 border border-transparent rounded-xl focus:bg-white focus:border-[#048A51] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 text-center mb-2">
              Passcode
            </label>
            <div className="grid grid-cols-4 gap-2.5 max-w-[220px] mx-auto">
              {pin.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    pinRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handlePinChange(idx, e.target.value)}
                  onKeyDown={(e) => handlePinKeyDown(idx, e)}
                  className="h-11 text-center font-mono font-bold text-base tabular-nums text-[#048A51] bg-slate-100 rounded-xl border border-transparent focus:bg-white focus:border-[#048A51] focus:outline-none"
                  aria-label={`Digit passcode ${idx + 1}`}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] py-2.5 px-4 bg-[#048A51] hover:bg-[#037343] text-white font-display font-semibold text-sm rounded-xl transition-colors"
          >
            Verifikasi
          </button>

          <div className="text-center">
            <button
              type="button"
              onClick={() => setShowPinHint((prev) => !prev)}
              className="text-xs font-medium text-slate-500 hover:text-[#048A51] transition-colors"
            >
              Lupa Passcode?
            </button>
            {showPinHint && (
              <p className="text-[11px] text-slate-500 mt-1.5">
                Passcode bawaan adalah <span className="font-mono font-semibold text-[#048A51]">0000</span>.
              </p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
