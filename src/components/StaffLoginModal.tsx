import React, { useState } from 'react';
import { Language, UserRole } from '../types';
import { translations } from '../locales/i18n';
import { api } from '../services/api';
import { Stethoscope, UserCheck, KeyRound, X, AlertCircle } from 'lucide-react';

interface StaffLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  onSuccess: (role: UserRole, user: any) => void;
}

export const StaffLoginModal: React.FC<StaffLoginModalProps> = ({
  isOpen,
  onClose,
  language,
  onSuccess
}) => {
  const t = translations[language];

  const [selectedRole, setSelectedRole] = useState<'ASHA' | 'HOSPITAL'>('ASHA');
  const [email, setEmail] = useState('asha@gramincare.in');
  const [password, setPassword] = useState('password123');
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');

    try {
      const res = await api.staffLogin(email, selectedRole);
      if (res.success && res.user) {
        onSuccess(selectedRole, res.user);
        onClose();
      } else {
        setErrorMsg('Invalid staff credentials');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Staff login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-slate-100">
        
        {/* Header */}
        <div className="bg-emerald-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold">{t.staffLoginTitle}</h2>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-emerald-800 rounded-lg transition text-emerald-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          
          {/* Role selector tabs */}
          <div className="flex rounded-xl bg-slate-100 p-1 mb-5">
            <button
              type="button"
              onClick={() => {
                setSelectedRole('ASHA');
                setEmail('asha@gramincare.in');
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 ${
                selectedRole === 'ASHA' ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>{t.roleAsha}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedRole('HOSPITAL');
                setEmail('hospital@gramincare.in');
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 ${
                selectedRole === 'HOSPITAL' ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Stethoscope className="w-4 h-4" />
              <span>{t.roleHospital}</span>
            </button>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{t.emailOrPhone}</label>
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                placeholder="e.g. asha@gramincare.in"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{t.password}</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                placeholder="••••••••"
                required
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-xl text-sm transition shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>
                  {isLoading
                    ? t.loading
                    : selectedRole === 'ASHA'
                    ? t.loginAsAsha
                    : t.loginAsHospital}
                </span>
              </button>
            </div>
          </form>

        </div>
      </div>
    </div>
  );
};
