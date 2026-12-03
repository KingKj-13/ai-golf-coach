import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Award, 
  Printer, 
  ShieldAlert
} from 'lucide-react';
import { getDailyReport, getMonthlyReport } from '../services/api';
import type { DailyReport, MonthlyReport } from '../types/golf';

export const PerformanceReportsView: React.FC = () => {
  const [tab, setTab] = useState<'daily' | 'monthly'>('daily');
  const [clubFilter, setClubFilter] = useState<string>('all');
  const [dailyData, setDailyData] = useState<DailyReport | null>(null);
  const [monthlyData, setMonthlyData] = useState<MonthlyReport | null>(null);
  const [, setLoading] = useState(false);

  useEffect(() => {
    loadReports();
  }, [tab, clubFilter]);

  const loadReports = async () => {
    setLoading(true);
    try {
      if (tab === 'daily') {
        const d = await getDailyReport(undefined, clubFilter);
        setDailyData(d);
      } else {
        const m = await getMonthlyReport(undefined, clubFilter);
        setMonthlyData(m);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 print:p-0 print:m-0">
      {/* Non-print Header & Controls */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-purple-500/10 border border-purple-500/30 rounded-xl">
            <FileText className="w-8 h-8 text-purple-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              Performance Reports & Analytics
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 font-medium">
                PGA Standard
              </span>
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Comprehensive daily session audits and monthly longitudinal mechanical progress reports.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
          {/* Tab Selector */}
          <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setTab('daily')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                tab === 'daily' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              Daily Report
            </button>
            <button
              onClick={() => setTab('monthly')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                tab === 'monthly' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              Monthly Audit
            </button>
          </div>

          {/* Club Filter */}
          <select
            value={clubFilter}
            onChange={(e) => setClubFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-xs text-white rounded-xl px-3 py-2"
          >
            <option value="all">All Clubs</option>
            <option value="driver">Driver</option>
            <option value="iron">Irons</option>
          </select>

          {/* Print PDF Button */}
          <button
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center gap-2 transition-all shadow-sm"
          >
            <Printer className="w-4 h-4 text-purple-400" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* Report Canvas (Formatted for Screen & Print) */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 sm:p-10 space-y-8 print:bg-white print:text-black print:border-none print:shadow-none">
        {/* Printable Report Header */}
        <div className="border-b border-slate-800 pb-6 flex justify-between items-start">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-purple-400 print:text-purple-700">
              AI GOLF PERFORMANCE SYSTEM • OFFICIAL REPORT
            </span>
            <h2 className="text-3xl font-extrabold text-white print:text-black mt-1">
              {tab === 'daily' ? 'Daily Practice Performance Audit' : 'Monthly Mechanical Progress Review'}
            </h2>
            <p className="text-xs text-slate-400 print:text-slate-600 mt-1">
              Filter: <strong className="capitalize">{clubFilter}</strong> • Generated on {new Date().toLocaleDateString()}
            </p>
          </div>

          <div className="text-right">
            <span className="text-xs px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold print:border-emerald-700 print:text-emerald-800">
              Verified 100% Local CV Data
            </span>
          </div>
        </div>

        {tab === 'daily' && dailyData && (
          <div className="space-y-8">
            {dailyData.has_data ? (
              <>
                {/* Daily Hero Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl text-center print:bg-slate-50 print:border-slate-200">
                    <p className="text-xs text-slate-400 uppercase font-bold">Total Swings</p>
                    <p className="text-2xl font-black text-white print:text-black mt-1">{dailyData.total_swings}</p>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl text-center print:bg-slate-50 print:border-slate-200">
                    <p className="text-xs text-slate-400 uppercase font-bold">Average Score</p>
                    <p className="text-2xl font-black text-emerald-400 print:text-emerald-700 mt-1">{dailyData.average_score} / 100</p>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl text-center print:bg-slate-50 print:border-slate-200">
                    <p className="text-xs text-slate-400 uppercase font-bold">Average Tempo</p>
                    <p className="text-2xl font-black text-amber-400 print:text-amber-700 mt-1">{dailyData.average_tempo_ratio}:1</p>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl text-center print:bg-slate-50 print:border-slate-200">
                    <p className="text-xs text-slate-400 uppercase font-bold">Practice Duration</p>
                    <p className="text-2xl font-black text-purple-400 print:text-purple-700 mt-1">~{dailyData.practice_duration_minutes} min</p>
                  </div>
                </div>

                {/* Most Frequent Issue & Score Extremes */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-slate-950/60 border border-slate-800 p-5 rounded-2xl space-y-2 print:bg-slate-50 print:border-slate-200">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase text-red-400 print:text-red-700">
                      <ShieldAlert className="w-4 h-4" />
                      Primary Recurring Fault Today
                    </div>
                    <p className="text-lg font-bold text-white print:text-black">{dailyData.most_frequent_fault}</p>
                    <p className="text-xs text-slate-400 print:text-slate-600">
                      Appeared in {dailyData.fault_count} swings today. Work on maintaining posture and transition lag.
                    </p>
                  </div>

                  <div className="bg-slate-950/60 border border-slate-800 p-5 rounded-2xl space-y-2 print:bg-slate-50 print:border-slate-200">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase text-emerald-400 print:text-emerald-700">
                      <Award className="w-4 h-4" />
                      Session Scoring Range
                    </div>
                    <p className="text-lg font-bold text-white print:text-black">
                      High: <span className="text-emerald-400 print:text-emerald-700">{dailyData.highest_score}</span> • Low: <span className="text-slate-400 print:text-slate-600">{dailyData.lowest_score}</span>
                    </p>
                    <p className="text-xs text-slate-400 print:text-slate-600">
                      Consistency delta of {Math.round((dailyData.highest_score || 0) - (dailyData.lowest_score || 0))} points across swings.
                    </p>
                  </div>
                </div>

                {/* Swings List */}
                {dailyData.swings && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 print:text-slate-700">
                      Individual Swings Audited Today
                    </h3>
                    <div className="divide-y divide-slate-800 print:divide-slate-200">
                      {dailyData.swings.map((sw, idx) => (
                        <div key={sw.id} className="py-2.5 flex justify-between items-center text-xs">
                          <span className="font-semibold text-white print:text-black">
                            Swing #{idx + 1} ({sw.club})
                          </span>
                          <span className="font-bold text-emerald-400 print:text-emerald-700">
                            Score: {sw.score} / 100
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12 text-slate-400 print:text-slate-600">
                {dailyData.message || 'No swings recorded today.'}
              </div>
            )}
          </div>
        )}

        {tab === 'monthly' && monthlyData && (
          <div className="space-y-8">
            {monthlyData.has_data ? (
              <>
                {/* Monthly Hero Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl text-center print:bg-slate-50 print:border-slate-200">
                    <p className="text-xs text-slate-400 uppercase font-bold">Month's Swings</p>
                    <p className="text-2xl font-black text-white print:text-black mt-1">{monthlyData.total_swings}</p>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl text-center print:bg-slate-50 print:border-slate-200">
                    <p className="text-xs text-slate-400 uppercase font-bold">Active Days</p>
                    <p className="text-2xl font-black text-sky-400 print:text-sky-700 mt-1">{monthlyData.active_practice_days} Days</p>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl text-center print:bg-slate-50 print:border-slate-200">
                    <p className="text-xs text-slate-400 uppercase font-bold">Practice Streak</p>
                    <p className="text-2xl font-black text-amber-400 print:text-amber-700 mt-1">{monthlyData.practice_streak_days} Days</p>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl text-center print:bg-slate-50 print:border-slate-200">
                    <p className="text-xs text-slate-400 uppercase font-bold">Monthly Avg Score</p>
                    <p className="text-2xl font-black text-emerald-400 print:text-emerald-700 mt-1">{monthlyData.average_score} / 100</p>
                  </div>
                </div>

                {/* Top Recurring Faults */}
                {monthlyData.top_recurring_faults && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 print:text-slate-700">
                      Top Recurring Swing Faults This Month
                    </h3>
                    <div className="space-y-2">
                      {monthlyData.top_recurring_faults.map((f, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center text-xs print:bg-slate-50 print:border-slate-200"
                        >
                          <span className="font-semibold text-white print:text-black">
                            #{idx + 1} {f.name}
                          </span>
                          <span className="font-bold text-red-400 print:text-red-700">
                            {f.count} occurrences
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Club Breakdown Table */}
                {monthlyData.club_performance && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 print:text-slate-700">
                      Club-by-Club Consistency Comparison
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {monthlyData.club_performance.map((cp, idx) => (
                        <div
                          key={idx}
                          className="bg-slate-950 border border-slate-800 p-4 rounded-xl text-center print:bg-slate-50 print:border-slate-200"
                        >
                          <p className="text-xs text-slate-400 font-bold uppercase">{cp.club}</p>
                          <p className="text-xl font-bold text-white print:text-black mt-1">{cp.avg_score} pts</p>
                          <p className="text-[10px] text-slate-500 mt-1">{cp.swings} swings analyzed</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12 text-slate-400 print:text-slate-600">
                {monthlyData.message || 'No swings recorded this month.'}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
