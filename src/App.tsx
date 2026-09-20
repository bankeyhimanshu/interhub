import React, { useState, useEffect } from 'react';
import { User, UserRole } from './types';
import { apiClient } from './lib/api';
import { AppShell } from './components/AppShell';
import { AuthViews } from './components/AuthViews';
import { PublicHome } from './components/PublicHome';
import { RoleDashboard } from './components/RoleDashboard';
import { RbacMatrixTest } from './components/RbacMatrixTest';
import { AuditLogsView } from './components/AuditLogsView';
import { StudentWorkspace } from './components/StudentWorkspace';
import { GuardianQueue } from './components/GuardianQueue';
import { CollegeAdminPortal } from './components/CollegeAdminPortal';
import { CompanyPortal } from './components/CompanyPortal';
import { SuperAdminPortal } from './components/SuperAdminPortal';
import { Card, Button, Badge } from './components/Primitives';
import { canAccessRoute } from './lib/rbac';
import { ShieldAlert } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [currentPath, setCurrentPath] = useState<string>('/');
  const [authViewMode, setAuthViewMode] = useState<'login' | 'register'>('login');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Initialize session
  useEffect(() => {
    apiClient.me().then((res) => {
      if (res.user) {
        setUser(res.user);
        setCurrentPath(`/${res.user.role}`);
      }
    });
  }, []);

  const handleLoginSuccess = () => {
    apiClient.me().then((res) => {
      if (res.user) {
        setUser(res.user);
        setIsAuthModalOpen(false);
        switch (res.user.role) {
          case 'student':
            setCurrentPath('/student');
            break;
          case 'guardian':
            setCurrentPath('/guardian');
            break;
          case 'college_admin':
            setCurrentPath('/college');
            break;
          case 'company':
            setCurrentPath('/company');
            break;
          case 'super_admin':
            setCurrentPath('/admin');
            break;
        }
      }
    });
  };

  const handleLogout = async () => {
    await apiClient.logout();
    setUser(null);
    setCurrentPath('/');
    setIsAuthModalOpen(false);
  };

  const handleSwitchRole = (role: UserRole) => {
    const session = apiClient.switchRole(role);
    setUser(session.user);
    switch (role) {
      case 'student':
        setCurrentPath('/student');
        break;
      case 'guardian':
        setCurrentPath('/guardian');
        break;
      case 'college_admin':
        setCurrentPath('/college');
        break;
      case 'company':
        setCurrentPath('/company');
        break;
      case 'super_admin':
        setCurrentPath('/admin');
        break;
    }
  };

  // If user is not authenticated and viewing auth or public home
  if (!user) {
    if (isAuthModalOpen) {
      return (
        <div className="min-h-screen bg-[#F7F3EA] flex flex-col justify-center py-10">
          <div className="max-w-md mx-auto w-full px-4 mb-3">
            <button
              onClick={() => setIsAuthModalOpen(false)}
              className="text-xs font-mono text-[#6B6259] hover:text-[#1F1A17] flex items-center gap-1 cursor-pointer"
            >
              ← Return to public home
            </button>
          </div>
          <AuthViews
            initialMode={authViewMode}
            onLoginSuccess={handleLoginSuccess}
            onSwitchToLogin={() => setAuthViewMode('login')}
            onSwitchToRegister={() => setAuthViewMode('register')}
          />
        </div>
      );
    }

    return (
      <PublicHome
        onSignIn={() => {
          setAuthViewMode('login');
          setIsAuthModalOpen(true);
        }}
        onRegister={() => {
          setAuthViewMode('register');
          setIsAuthModalOpen(true);
        }}
      />
    );
  }

  // Check RBAC permissions for the active path
  const authCheck = canAccessRoute(user, currentPath);

  const renderActiveRoute = () => {
    if (!authCheck.allowed) {
      return (
        <Card className="max-w-xl mx-auto my-12 text-center py-10">
          <div className="w-12 h-12 rounded-full bg-[#A63D2F]/10 border border-[#A63D2F]/30 flex items-center justify-center mx-auto mb-4 text-[#A63D2F]">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <Badge variant="brick" className="mb-2">403 FORBIDDEN</Badge>
          <h3 className="font-heading text-xl text-[#1F1A17] mb-2">Access Restricted</h3>
          <p className="text-[14px] text-[#6B6259] max-w-md mx-auto mb-6">
            {authCheck.reason || 'You do not have permission to view this section.'}
          </p>
          <Button variant="primary" onClick={() => setCurrentPath(`/${user.role}`)}>
            Return to Authorized Dashboard
          </Button>
        </Card>
      );
    }

    // Role-specific screens
    if (user.role === 'student' && currentPath.startsWith('/student')) {
      return <StudentWorkspace user={user} />;
    }

    if (user.role === 'guardian' && currentPath.startsWith('/guardian')) {
      return <GuardianQueue user={user} />;
    }

    if (user.role === 'college_admin' && currentPath.startsWith('/college')) {
      return <CollegeAdminPortal user={user} />;
    }

    if (user.role === 'company' && currentPath.startsWith('/company')) {
      return <CompanyPortal currentUser={user} />;
    }

    if (user.role === 'super_admin') {
      if (currentPath === '/admin/rbac-test') return <RbacMatrixTest />;
      if (currentPath === '/admin/audit') return <AuditLogsView />;
      if (currentPath === '/admin/approvals') return <SuperAdminPortal />;
      return <SuperAdminPortal />;
    }

    return <RoleDashboard user={user} onNavigate={(path) => setCurrentPath(path)} />;
  };

  return (
    <AppShell
      user={user}
      currentPath={currentPath}
      onNavigate={(path) => setCurrentPath(path)}
      onLogout={handleLogout}
      onSwitchRole={handleSwitchRole}
    >
      {renderActiveRoute()}
    </AppShell>
  );
}
