import React, { useState, useEffect } from 'react';
import { User, UserRole, InAppNotification } from '../types';
import { apiClient } from '../lib/api';
import { Button, Badge } from './Primitives';
import {
  GraduationCap,
  Building2,
  ShieldCheck,
  Briefcase,
  Sliders,
  LogOut,
  UserCheck,
  Menu,
  X,
  Clock,
  ChevronRight,
  Sparkles,
  Bell,
  CheckCheck,
  Inbox,
  AlertCircle,
} from 'lucide-react';

interface AppShellProps {
  user: User;
  currentPath: string;
  onNavigate: (path: string) => void;
  onLogout: () => void;
  onSwitchRole: (role: UserRole) => void;
  children: React.ReactNode;
}

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
}

export function AppShell({
  user,
  currentPath,
  onNavigate,
  onLogout,
  onSwitchRole,
  children,
}: AppShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [showRoleSwitcher, setShowRoleSwitcher] = useState(false);
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  const [showNotificationDrawer, setShowNotificationDrawer] = useState(false);

  const fetchNotifications = async () => {
    const list = await apiClient.getNotifications(user.id);
    setNotifications(list);
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 5000);
    return () => clearInterval(interval);
  }, [user.id]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkRead = async (notificationId: string) => {
    await apiClient.markNotificationRead(notificationId);
    fetchNotifications();
  };

  const handleMarkAllRead = async () => {
    await apiClient.markAllNotificationsRead(user.id);
    fetchNotifications();
  };

  // Per-role navigation items
  const getNavItems = (): NavItem[] => {
    switch (user.role) {
      case 'student':
        return [
          { label: 'Overview', path: '/student', icon: <GraduationCap className="w-4 h-4" /> },
          { label: 'Academics & Verification', path: '/student/academics', icon: <UserCheck className="w-4 h-4" /> },
          { label: 'Intern Card', path: '/student/card', icon: <ShieldCheck className="w-4 h-4" /> },
          { label: 'Opportunities', path: '/student/opportunities', icon: <Briefcase className="w-4 h-4" /> },
        ];
      case 'guardian':
        return [
          { label: 'Verification Queue', path: '/guardian', icon: <UserCheck className="w-4 h-4" /> },
          { label: 'Batch Internships', path: '/guardian/progress', icon: <Briefcase className="w-4 h-4" /> },
        ];
      case 'college_admin':
        return [
          { label: 'College Overview', path: '/college', icon: <Building2 className="w-4 h-4" /> },
          { label: 'Guardian Roster', path: '/college/guardians', icon: <UserCheck className="w-4 h-4" /> },
          { label: 'Student Mapping', path: '/college/mapping', icon: <GraduationCap className="w-4 h-4" /> },
        ];
      case 'company':
        return [
          { label: 'Internship Postings', path: '/company', icon: <Briefcase className="w-4 h-4" /> },
          { label: 'Applicant Pipeline', path: '/company/applicants', icon: <ShieldCheck className="w-4 h-4" /> },
          { label: 'Post New Opportunity', path: '/company/new', icon: <Sliders className="w-4 h-4" /> },
        ];
      case 'super_admin':
        return [
          { label: 'Platform Metrics', path: '/admin', icon: <Sliders className="w-4 h-4" /> },
          { label: 'College & Company Approvals', path: '/admin/approvals', icon: <Building2 className="w-4 h-4" /> },
          { label: 'Audit Logs', path: '/admin/audit', icon: <Clock className="w-4 h-4" /> },
          { label: 'RBAC Matrix Test', path: '/admin/rbac-test', icon: <ShieldCheck className="w-4 h-4" /> },
        ];
      default:
        return [];
    }
  };

  const navItems = getNavItems();

  const getRoleLabel = (role: UserRole) => {
    switch (role) {
      case 'student':
        return 'Student';
      case 'guardian':
        return 'College Guardian';
      case 'college_admin':
        return 'College Admin';
      case 'company':
        return 'Company Rep';
      case 'super_admin':
        return 'Super Admin';
    }
  };

  const demoRoles: { role: UserRole; title: string; email: string }[] = [
    { role: 'student', title: 'Student', email: 'student@demo.internhub.test' },
    { role: 'guardian', title: 'Guardian', email: 'guardian@demo.internhub.test' },
    { role: 'college_admin', title: 'College Admin', email: 'college@demo.internhub.test' },
    { role: 'company', title: 'Company Rep', email: 'company@demo.internhub.test' },
    { role: 'super_admin', title: 'Super Admin', email: 'admin@demo.internhub.test' },
  ];

  return (
    <div className="min-h-screen bg-[#F7F3EA] flex flex-col font-sans">
      {/* Top Bar on Mobile (<1024px) */}
      <div className="lg:hidden flex items-center justify-between px-4 py-3 bg-[#FFFDF8] border-b border-[#E4DCCB]">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            className="p-1 text-[#1F1A17] hover:bg-[#F7F3EA] rounded-[4px]"
            aria-label="Toggle navigation menu"
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <span className="font-serif text-lg font-semibold text-[#1F1A17] tracking-tight">InternHub</span>
        </div>
        <div className="flex items-center gap-2">
          {/* Notifications button mobile */}
          <button
            onClick={() => setShowNotificationDrawer(!showNotificationDrawer)}
            className="relative p-1.5 text-[#1F1A17] hover:bg-[#F7F3EA] rounded-[4px]"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-0 right-0 w-2 h-2 bg-[#B4532A] rounded-full" />
            )}
          </button>

          <Badge variant="chai">{getRoleLabel(user.role)}</Badge>
          <Button variant="ghost" size="sm" onClick={onLogout} title="Log out">
            <LogOut className="w-4 h-4 text-[#A63D2F]" />
          </Button>
        </div>
      </div>

      {/* Main Container */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#FFFDF8] border-r border-[#E4DCCB] transform transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 flex flex-col justify-between ${
            mobileNavOpen ? 'translate-x-0' : '-translate-x-0 max-lg:-translate-x-full'
          }`}
        >
          <div className="p-5">
            {/* Brand */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <span className="font-serif text-xl font-bold text-[#1F1A17] tracking-tight">InternHub</span>
                <span className="block text-[10px] text-[#6B6259] uppercase tracking-wider font-mono">
                  Verified Academic Credentials
                </span>
              </div>
              <button
                onClick={() => setMobileNavOpen(false)}
                className="lg:hidden p-1 text-[#6B6259] hover:text-[#1F1A17]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Current Identity Box */}
            <div className="p-3 bg-[#F7F3EA] rounded-[6px] border border-[#E4DCCB] mb-6">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-mono text-[#6B6259]">ACTIVE ROLE</span>
                <Badge variant={user.role === 'student' ? 'leaf' : user.role === 'super_admin' ? 'brick' : 'chai'}>
                  {getRoleLabel(user.role)}
                </Badge>
              </div>
              <p className="font-medium text-[13px] text-[#1F1A17] truncate">{user.fullName}</p>
              <p className="text-[11px] font-mono text-[#6B6259] truncate">{user.email}</p>
              {user.collegeName && (
                <p className="text-[11px] text-[#6B6259] mt-1 line-clamp-1">{user.collegeName}</p>
              )}
              {user.companyName && (
                <p className="text-[11px] text-[#6B6259] mt-1 line-clamp-1">{user.companyName}</p>
              )}
            </div>

            {/* Nav Items */}
            <nav className="space-y-1">
              {navItems.map((item) => {
                const isActive = currentPath === item.path;
                return (
                  <button
                    key={item.path}
                    onClick={() => {
                      onNavigate(item.path);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-[13px] rounded-[4px] transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#B4532A] text-[#FFFDF8] font-medium'
                        : 'text-[#1F1A17] hover:bg-[#F7F3EA] text-left'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {item.icon}
                      <span>{item.label}</span>
                    </div>
                    {isActive && <ChevronRight className="w-3.5 h-3.5 opacity-80" />}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Footer Controls */}
          <div className="p-4 border-t border-[#E4DCCB] space-y-3 bg-[#FFFDF8]">
            {/* Demo Role Switcher Dropdown */}
            <div>
              <button
                type="button"
                id="btn-switch-demo-persona"
                onClick={() => setShowRoleSwitcher(!showRoleSwitcher)}
                className="w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-mono rounded-[4px] border border-[#E4DCCB] bg-[#F7F3EA] text-[#1F1A17] hover:bg-[#ebd9c5] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#B4532A]" />
                  Switch Demo Persona
                </span>
                <span className="text-[10px]">▼</span>
              </button>

              {showRoleSwitcher && (
                <div className="mt-2 p-2 bg-[#FFFDF8] border border-[#E4DCCB] rounded-[4px] shadow-sm space-y-1">
                  <div className="text-[10px] uppercase font-mono text-[#6B6259] px-2 py-0.5">
                    Demo Personas (Seed)
                  </div>
                  {demoRoles.map((r) => (
                    <button
                      key={r.role}
                      id={`switch-to-${r.role}`}
                      onClick={() => {
                        onSwitchRole(r.role);
                        setShowRoleSwitcher(false);
                      }}
                      className={`w-full text-left px-2 py-1.5 rounded-[4px] text-[12px] flex items-center justify-between cursor-pointer ${
                        user.role === r.role
                          ? 'bg-[#F7F3EA] text-[#B4532A] font-medium'
                          : 'text-[#1F1A17] hover:bg-[#F7F3EA]'
                      }`}
                    >
                      <span>{r.title}</span>
                      <span className="text-[10px] font-mono text-[#6B6259]">{r.email.split('@')[0]}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Button
              variant="outline"
              size="sm"
              className="w-full justify-start text-[#A63D2F] hover:bg-[#A63D2F]/10 hover:border-[#A63D2F]/30"
              onClick={onLogout}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </aside>

        {/* Overlay backdrop on mobile */}
        {mobileNavOpen && (
          <div
            className="fixed inset-0 bg-black/30 z-30 lg:hidden"
            onClick={() => setMobileNavOpen(false)}
          />
        )}

        {/* Right Content Area + Desktop Topbar */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Top Bar for Desktop */}
          <header className="hidden lg:flex items-center justify-between px-8 py-3 bg-[#FFFDF8] border-b border-[#E4DCCB]">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-[#6B6259]">Portal:</span>
              <span className="text-xs font-mono font-medium text-[#1F1A17] uppercase">
                {getRoleLabel(user.role)}
              </span>
            </div>

            <div className="flex items-center gap-4">
              {/* Notification Bell */}
              <div className="relative">
                <button
                  id="btn-desktop-notifications"
                  onClick={() => setShowNotificationDrawer(!showNotificationDrawer)}
                  className="relative p-1.5 text-[#1F1A17] hover:bg-[#F7F3EA] rounded-[4px] transition-colors cursor-pointer flex items-center gap-1.5"
                  title="In-App Notifications"
                >
                  <Bell className="w-4 h-4 text-[#1F1A17]" />
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.2 bg-[#B4532A] text-[#FFFDF8] text-[10px] font-mono font-bold rounded-full">
                      {unreadCount}
                    </span>
                  )}
                </button>
              </div>

              <div className="text-xs font-mono text-[#6B6259]">
                {user.fullName}
              </div>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            <div className="max-w-6xl mx-auto">{children}</div>
          </main>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* NOTIFICATIONS DRAWER / POPOVER */}
      {/* ========================================================================= */}
      {showNotificationDrawer && (
        <div className="fixed inset-0 z-50 bg-black/20 flex justify-end backdrop-blur-xs">
          <div className="bg-[#FFFDF8] border-l border-[#E4DCCB] w-full max-w-md h-full flex flex-col shadow-2xl">
            {/* Header */}
            <div className="p-4 border-b border-[#E4DCCB] flex justify-between items-center bg-[#F7F3EA]">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#B4532A]" />
                <h3 className="font-serif font-medium text-sm text-[#1F1A17]">Notifications</h3>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.2 bg-[#B4532A] text-[#FFFDF8] text-[10px] font-mono rounded-full">
                    {unreadCount} new
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-[11px] font-mono text-[#B4532A] hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
                <button
                  onClick={() => setShowNotificationDrawer(false)}
                  className="text-[#6B6259] hover:text-[#1F1A17] p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Notification List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {notifications.length === 0 ? (
                <div className="p-12 text-center text-xs text-[#6B6259] space-y-2">
                  <Inbox className="w-8 h-8 mx-auto text-[#6B6259]/50" />
                  <p>No notifications yet.</p>
                </div>
              ) : (
                notifications.map((notif) => (
                  <div
                    key={notif.id}
                    onClick={() => handleMarkRead(notif.id)}
                    className={`p-3 border rounded-[4px] text-xs transition-colors cursor-pointer ${
                      notif.read
                        ? 'bg-[#FFFDF8] border-[#E4DCCB] opacity-75'
                        : 'bg-[#F7F3EA] border-[#B4532A]/30 shadow-2xs'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <span className="font-medium text-[#1F1A17]">{notif.title}</span>
                      <span className="text-[10px] font-mono text-[#6B6259] whitespace-nowrap">
                        {new Date(notif.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6B6259] mt-1 leading-relaxed">{notif.message}</p>
                    <div className="flex justify-between items-center mt-2 pt-1 border-t border-[#E4DCCB]/50 text-[10px] font-mono text-[#6B6259]">
                      <span className="uppercase">{notif.type.replace(/_/g, ' ')}</span>
                      {!notif.read && (
                        <span className="text-[#B4532A] font-semibold">● Unread</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
