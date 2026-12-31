import React from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  GraduationCap,
  Home,
  LogIn,
  LogOut,
  MessageSquare,
  Moon,
  Pencil,
  ShieldCheck,
  Sun,
  Wrench,
  X,
} from 'lucide-react';
import { NavSection, UserProfile } from '../types/campus';

interface CampusSidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  profile: UserProfile;
  isCloudActive: boolean;
  isSigningIn: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  certificatesCount: number;
  isAdmin: boolean;
  trainerStatus: 'none' | 'pending' | 'approved' | 'rejected';
  pendingApplicationsCount: number;
  onOpenOrgPortal?: () => void;
  onEditProfile?: () => void;
}

const BASE_NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'programs', label: 'Programs', icon: BookOpen },
  { id: 'events', label: 'Live Events', icon: Calendar },
  { id: 'community', label: 'Community', icon: MessageSquare },
  { id: 'toolkit', label: 'Toolkit', icon: Wrench },
  { id: 'certificates', label: 'Certificates', icon: Award },
  { id: 'trainer', label: 'Trainer Studio', icon: GraduationCap },
  { id: 'team', label: 'Team Analytics', icon: BarChart3 },
];

export const CampusSidebar: React.FC<CampusSidebarProps> = ({
  activeSection,
  onSelect,
  profile,
  isCloudActive,
  isSigningIn,
  onSignIn,
  onSignOut,
  theme,
  onToggleTheme,
  mobileOpen,
  onCloseMobile,
  certificatesCount,
  isAdmin,
  trainerStatus,
  pendingApplicationsCount,
  onOpenOrgPortal,
  onEditProfile,
}) => {
  const navItems = isAdmin
    ? [
        ...BASE_NAV_ITEMS,
        { id: 'admin' as NavSection, label: 'Admin Panel', icon: ShieldCheck },
      ]
    : BASE_NAV_ITEMS;
  const initials = profile.displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] || '')
    .join('')
    .toUpperCase();

  const content = (
    <div className="flex flex-col h-full bg-white dark:bg-[#11131D] border-r border-slate-200 dark:border-[#222536] w-[248px] shrink-0 select-none">
      {/* Brand Wordmark */}
      <div className="flex items-center justify-between h-16 px-6 border-b border-slate-200 dark:border-[#222536]">
        <button
          onClick={() => {
            onSelect('home');
            onCloseMobile();
          }}
          className="font-display text-xl font-bold tracking-tight text-[#0F111A] dark:text-white whitespace-nowrap shrink-0 flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5045C8] rounded"
        >
          <img
            src="/assets/aistudio/Forge_icon_2b797827.png"
            alt="Forge icon"
            className="w-7 h-7 object-contain shrink-0"
          />
          <span>Forge</span>
        </button>
        <button
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary Nav Links */}
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Campus sections">
        {navItems.map(({ id, label, icon: Icon }) => {
          const isActive = activeSection === id;
          return (
            <button
              key={id}
              onClick={() => {
                onSelect(id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5045C8] ${
                isActive
                  ? 'bg-[#5045C8]/12 dark:bg-[#5045C8]/20 text-[#4338CA] dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#191C2B] hover:text-[#0F111A] dark:hover:text-slate-200'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive
                      ? 'text-[#5045C8] dark:text-[#BDC845]'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span>{label}</span>
              </span>
              {id === 'certificates' && certificatesCount > 0 && (
                <span className="text-xs font-mono tabular-nums text-[#4338CA] dark:text-[#BDC845]">
                  {certificatesCount}
                </span>
              )}
              {id === 'trainer' && trainerStatus === 'approved' && (
                <span className="text-[11px] font-medium text-[#5C6400] dark:text-[#BDC845]">
                  Verified
                </span>
              )}
              {id === 'trainer' && trainerStatus === 'pending' && (
                <span className="text-[11px] text-amber-600 dark:text-amber-400">
                  Pending
                </span>
              )}
              {id === 'admin' && pendingApplicationsCount > 0 && (
                <span className="text-xs font-mono tabular-nums text-amber-600 dark:text-[#BDC845]">
                  {pendingApplicationsCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Controls: Org Portal, Theme & Profile */}
      <div className="p-4 border-t border-slate-200 dark:border-[#222536] space-y-2.5">
        {onOpenOrgPortal && (
          <button
            onClick={() => {
              onOpenOrgPortal();
              onCloseMobile();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#4338CA] dark:text-[#BDC845] hover:bg-[#5045C8]/10 transition-colors whitespace-nowrap"
          >
            <Building2 className="w-4 h-4 shrink-0" />
            <span>Company / Educational Institute</span>
          </button>
        )}

        <button
          onClick={onToggleTheme}
          className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#191C2B] transition-colors whitespace-nowrap"
        >
          <span className="flex items-center gap-2.5">
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#BDC845]" />
            ) : (
              <Moon className="w-4 h-4 text-[#5045C8]" />
            )}
            <span>{theme === 'dark' ? 'Switch to light' : 'Switch to dark'}</span>
          </span>
        </button>

        {isCloudActive ? (
          <div className="pt-2 border-t border-slate-200/80 dark:border-[#222536]">
            <button
              type="button"
              onClick={() => {
                onEditProfile?.();
                onCloseMobile();
              }}
              aria-label="Edit profile"
              className="group w-full flex items-center gap-3 p-1.5 -mx-1 rounded-lg hover:bg-slate-100 dark:hover:bg-[#191C2B] transition-colors text-left"
            >
              <div className="w-9 h-9 rounded-full bg-[#5045C8] text-white flex items-center justify-center text-xs font-semibold shrink-0">
                {initials || 'FR'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[#0F111A] dark:text-white truncate">
                  {profile.displayName}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {profile.email}
                </p>
              </div>
              <Pencil className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#5045C8] dark:group-hover:text-[#BDC845] transition-colors shrink-0 mr-1" />
            </button>
            <button
              onClick={onSignOut}
              className="mt-3 w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#2A2E42] hover:bg-slate-100 dark:hover:bg-[#191C2B] transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        ) : (
          <div className="pt-2 border-t border-slate-200/80 dark:border-[#222536] space-y-2.5">
            <button
              type="button"
              onClick={() => {
                onEditProfile?.();
                onCloseMobile();
              }}
              aria-label="Edit guest profile"
              className="group w-full flex items-center gap-3 p-1.5 -mx-1 rounded-lg hover:bg-slate-100 dark:hover:bg-[#191C2B] transition-colors text-left"
            >
              <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-[#222536] text-[#0F111A] dark:text-white flex items-center justify-center text-xs font-semibold shrink-0">
                {initials || 'CL'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#0F111A] dark:text-white truncate">
                  {profile.displayName}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  Click to edit profile
                </p>
              </div>
              <Pencil className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#5045C8] dark:group-hover:text-[#BDC845] transition-colors shrink-0 mr-1" />
            </button>
            <button
              onClick={onSignIn}
              disabled={isSigningIn}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-60 text-white transition-colors whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{isSigningIn ? 'Signing in...' : 'Sign in'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Rail */}
      <aside className="hidden lg:flex h-screen sticky top-0 shrink-0">{content}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full">{content}</aside>
        </div>
      )}
    </>
  );
};
