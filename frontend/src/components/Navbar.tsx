import React from 'react';
import { 
  Activity, 
  Video, 
  Camera, 
  History, 
  Settings, 
  ShieldCheck,
  GitCompare,
  Bot,
  Target,
  GraduationCap,
  Dumbbell,
  Trophy,
  FileText
} from 'lucide-react';

export type NavTab = 
  | 'dashboard' 
  | 'record' 
  | 'analysis' 
  | 'compare' 
  | 'coach' 
  | 'shotfix' 
  | 'academy' 
  | 'drills' 
  | 'pro-library' 
  | 'reports' 
  | 'history' 
  | 'settings';

interface NavbarProps {
  currentTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  hasActiveSession: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, onTabChange, hasActiveSession }) => {
  const navItems: Array<{ id: NavTab; label: string; icon: any; enabled: boolean; highlight?: boolean }> = [
    { id: 'dashboard', label: 'Dashboard', icon: Activity, enabled: true },
    { id: 'record', label: 'Record', icon: Camera, enabled: true },
    { id: 'analysis', label: 'Analysis', icon: Video, enabled: hasActiveSession },
    { id: 'compare', label: 'Compare', icon: GitCompare, enabled: hasActiveSession },
    { id: 'coach', label: 'AI Coach', icon: Bot, enabled: true, highlight: true },
    { id: 'shotfix', label: 'Shot Fix', icon: Target, enabled: true },
    { id: 'academy', label: 'Academy', icon: GraduationCap, enabled: true },
    { id: 'drills', label: 'Drills', icon: Dumbbell, enabled: true },
    { id: 'pro-library', label: 'Pro Library', icon: Trophy, enabled: true },
    { id: 'reports', label: 'Reports', icon: FileText, enabled: true },
    { id: 'history', label: 'Gallery', icon: History, enabled: true },
    { id: 'settings', label: 'Settings', icon: Settings, enabled: true },
  ];

  return (
    <header className="bg-slate-950/90 backdrop-blur border-b border-slate-800 sticky top-0 z-50 px-3 lg:px-6 py-2.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Brand */}
        <div 
          className="flex items-center space-x-2.5 cursor-pointer shrink-0"
          onClick={() => onTabChange('dashboard')}
        >
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="font-extrabold text-white tracking-wider text-sm">GOLF-AI</span>
              <span className="text-[9px] uppercase font-bold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                PRO
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-mono hidden sm:block">Mac + iPhone Wireless</p>
          </div>
        </div>

        {/* Navigation Tabs (Scrollable on small screens) */}
        <nav className="flex items-center space-x-1 overflow-x-auto py-1 scrollbar-none">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            const isDisabled = !item.enabled;

            return (
              <button
                key={item.id}
                onClick={() => !isDisabled && onTabChange(item.id as NavTab)}
                disabled={isDisabled}
                title={isDisabled ? 'Record or select a swing first' : item.label}
                className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  isDisabled
                    ? 'opacity-30 cursor-not-allowed text-slate-600'
                    : isActive
                    ? item.highlight
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                      : 'bg-slate-800 text-white border border-slate-700 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive && item.highlight ? 'text-emerald-400' : ''}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Live Engine Status Pill */}
        <div className="hidden xl:flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs shrink-0">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-slate-400">GolfFix Parity:</span>
          <span className="text-emerald-400 font-mono font-bold">Active</span>
        </div>
      </div>
    </header>
  );
};
