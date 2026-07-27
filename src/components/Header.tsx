import React from 'react';
import { Language, UserRole, Patient } from '../types';
import { translations } from '../locales/i18n';
import { Activity, Languages, Shield, UserCheck, Stethoscope, Users, LogOut, KeyRound, BarChart3, Lock } from 'lucide-react';

interface HeaderProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  activeRole: UserRole | null;
  activeUser: Patient | any | null;
  onOpenPatientAuth: () => void;
  onOpenStaffAuth: () => void;
  onLogout: () => void;
  onOpenAuditLogs: () => void;
  onOpenAnalytics: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  language,
  onLanguageChange,
  activeRole,
  activeUser,
  onOpenPatientAuth,
  onOpenStaffAuth,
  onLogout,
  onOpenAuditLogs,
  onOpenAnalytics
}) => {
  const t = translations[language];

  return (
    <header className="bg-emerald-900 text-white shadow-md sticky top-0 z-40 border-b border-emerald-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
        
        {/* Brand Logo & Tagline */}
        <div className="flex items-center gap-3">
          <div className="bg-emerald-500 text-emerald-950 p-2.5 rounded-xl shadow-inner font-bold flex items-center justify-center">
            <Activity className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white">{t.appTitle}</h1>
              <span className="bg-emerald-800/80 text-emerald-200 text-xs px-2 py-0.5 rounded-full border border-emerald-700/50 font-medium">
                v2: ASHA Unique ID
              </span>
            </div>
            <p className="text-xs text-emerald-200 hidden sm:block font-medium">{t.appSubtitle}</p>
          </div>
        </div>

        {/* Action Controls & Profile info */}
        <div className="flex items-center flex-wrap gap-2 sm:gap-3">
          
          {/* Language Switcher Button */}
          <button
            onClick={() => onLanguageChange(language === 'kn' ? 'en' : 'kn')}
            className="flex items-center gap-1.5 bg-emerald-800/90 hover:bg-emerald-700 text-emerald-100 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition border border-emerald-700 shadow-sm"
            title="Toggle Language / ಭಾಷೆ ಬದಲಾಯಿಸಿ"
          >
            <Languages className="w-4 h-4 text-emerald-300" />
            <span>{language === 'kn' ? 'English' : 'ಕನ್ನಡ'}</span>
          </button>

          {/* Audit Logs button */}
          <button
            onClick={onOpenAuditLogs}
            className="flex items-center gap-1.5 bg-emerald-800/70 hover:bg-emerald-700 text-emerald-200 px-2.5 py-1.5 rounded-lg text-xs font-medium transition border border-emerald-700/60"
            title={t.auditLogTitle}
          >
            <Lock className="w-3.5 h-3.5 text-emerald-300" />
            <span className="hidden md:inline">{t.auditLogTitle}</span>
          </button>

          {/* Analytics button */}
          <button
            onClick={onOpenAnalytics}
            className="flex items-center gap-1.5 bg-emerald-800/70 hover:bg-emerald-700 text-emerald-200 px-2.5 py-1.5 rounded-lg text-xs font-medium transition border border-emerald-700/60"
            title={t.analyticsTitle}
          >
            <BarChart3 className="w-3.5 h-3.5 text-emerald-300" />
            <span className="hidden md:inline">{t.analyticsTitle}</span>
          </button>

          {/* User Status / Auth Buttons */}
          {activeRole && activeUser ? (
            <div className="flex items-center gap-2 bg-emerald-950/80 px-3 py-1.5 rounded-xl border border-emerald-800">
              <div className="text-right">
                <p className="text-xs font-bold text-white leading-tight">
                  {activeRole === 'PATIENT' ? activeUser.fullName : activeUser.name}
                </p>
                <p className="text-[10px] text-emerald-300 font-medium">
                  {activeRole === 'PATIENT' && `ID: ${activeUser.id}`}
                  {activeRole === 'ASHA' && t.roleAsha}
                  {activeRole === 'HOSPITAL' && t.roleHospital}
                </p>
              </div>
              <button
                onClick={onLogout}
                className="p-1.5 hover:bg-emerald-800 text-emerald-300 hover:text-white rounded-lg transition"
                title={t.logout}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={onOpenPatientAuth}
                className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition shadow"
              >
                <Users className="w-4 h-4" />
                <span>{t.rolePatient}</span>
              </button>
              <button
                onClick={onOpenStaffAuth}
                className="flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-700 text-emerald-100 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition border border-emerald-700"
              >
                <KeyRound className="w-4 h-4 text-emerald-300" />
                <span>Staff Login</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
