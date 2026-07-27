import React, { useState, useEffect } from 'react';
import { Language } from '../types';
import { translations } from '../locales/i18n';
import { api } from '../services/api';
import { BarChart3, X, Building2, Activity, Users } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

interface AnalyticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
}

const COLORS = ['#059669', '#0284c7', '#d97706', '#dc2626', '#8b5cf6'];

export const AnalyticsModal: React.FC<AnalyticsModalProps> = ({
  isOpen,
  onClose,
  language
}) => {
  const t = translations[language];

  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsLoading(true);
      api
        .getAnalytics()
        .then((res) => setAnalyticsData(res))
        .catch((err) => console.error('Failed loading analytics:', err))
        .finally(() => setIsLoading(false));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const coverageChartData = analyticsData?.villageStats?.map((v: any) => ({
    name: v.villageName,
    Registered: v.registeredHouseholds,
    Target: v.estimatedHouseholds,
    Coverage: v.coveragePercentage
  })) || [];

  const conditionData = analyticsData?.prevalentConditions || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full h-[85vh] flex flex-col overflow-hidden border border-slate-100">
        
        {/* Header */}
        <div className="bg-emerald-950 text-white px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold">{t.analyticsTitle}</h2>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-emerald-900 rounded-lg text-emerald-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-6 bg-slate-50">
          
          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm text-center">
              <span className="text-xs text-slate-500 font-bold block mb-1">Total Registered Residents</span>
              <strong className="text-2xl font-black text-emerald-900">{analyticsData?.totalPatients || 4}</strong>
            </div>
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm text-center">
              <span className="text-xs text-slate-500 font-bold block mb-1">Village Clusters Active</span>
              <strong className="text-2xl font-black text-slate-900">{analyticsData?.villageStats?.length || 2}</strong>
            </div>
            <div className="p-4 bg-white rounded-2xl border border-rose-200 bg-rose-50/50 shadow-sm text-center">
              <span className="text-xs text-rose-700 font-bold block mb-1">Flagged Urgent Cases</span>
              <strong className="text-2xl font-black text-rose-700">{analyticsData?.urgentCasesCount || 1}</strong>
            </div>
          </div>

          {/* Chart 1: Village Coverage Progress Bar Chart */}
          <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-900 text-xs mb-4 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-emerald-600" />
              <span>{t.coverageChartTitle}</span>
            </h3>

            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={coverageChartData}>
                  <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="Registered" fill="#059669" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Target" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Prevalent Conditions Distribution */}
          <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-900 text-xs mb-4 flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-600" />
              <span>{t.topConditionsTitle}</span>
            </h3>

            <div className="h-56 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={conditionData}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  >
                    {conditionData.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
