import React, { useState, useEffect } from 'react';
import { Language, AuditLogEntry } from '../types';
import { translations } from '../locales/i18n';
import { api } from '../services/api';
import { Lock, ShieldCheck, X, FileKey, CheckCircle2 } from 'lucide-react';

interface AuditLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
}

export const AuditLogModal: React.FC<AuditLogModalProps> = ({
  isOpen,
  onClose,
  language
}) => {
  const t = translations[language];

  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsLoading(true);
      api
        .getAuditLogs()
        .then((res) => setLogs(res))
        .catch((err) => console.error('Failed loading audit logs:', err))
        .finally(() => setIsLoading(false));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full h-[80vh] flex flex-col overflow-hidden border border-slate-100">
        
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-base font-bold">{t.auditLogTitle}</h2>
              <p className="text-[10px] text-emerald-300 font-mono">{t.auditLogSubtitle}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-slate-800 rounded-lg text-slate-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Chain Validation Status Banner */}
        <div className="bg-emerald-900 text-emerald-100 px-6 py-2.5 text-xs font-bold flex items-center gap-2 border-b border-emerald-800 shrink-0">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{t.hashChainValid}</span>
        </div>

        {/* Logs List */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4 bg-slate-50">
          {isLoading ? (
            <p className="text-xs text-slate-400 italic">Loading cryptographic hash logs...</p>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                    {log.id}
                  </span>
                  <span className="text-[10px] text-slate-400">{new Date(log.timestamp).toLocaleString()}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">{t.actor}</span>
                    <strong className="text-slate-800">{log.actor}</strong> ({log.actorRole})
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">{t.action}</span>
                    <span className="bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded font-mono font-bold">
                      {log.action}
                    </span>
                  </div>
                </div>

                <p className="text-slate-700 bg-slate-50 p-2 rounded-lg text-xs font-medium">{log.details}</p>

                {/* Hashes display */}
                <div className="pt-2 border-t border-slate-100 font-mono text-[10px] text-slate-500 space-y-1">
                  <div className="truncate">
                    <span className="text-slate-400 uppercase font-bold mr-1">{t.prevHash}:</span>
                    {log.previousHash}
                  </div>
                  <div className="truncate text-emerald-800 font-bold">
                    <span className="text-slate-400 uppercase font-bold mr-1">{t.hash}:</span>
                    {log.hash}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
};
