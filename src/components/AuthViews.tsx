import React, { useState } from 'react';
import { Button, Input, Field, Card, Badge } from './Primitives';
import { apiClient } from '../lib/api';
import { UserRole } from '../types';
import { ShieldCheck, Mail, Phone, Lock, Building, GraduationCap, ArrowLeft, RefreshCw, CheckCircle } from 'lucide-react';

interface AuthViewsProps {
  onLoginSuccess: () => void;
  onSwitchToLogin: () => void;
  onSwitchToRegister: () => void;
  initialMode?: 'login' | 'register' | 'otp';
}

export function AuthViews({
  onLoginSuccess,
  onSwitchToLogin,
  onSwitchToRegister,
  initialMode = 'login',
}: AuthViewsProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'otp'>(initialMode);
  const [roleChoice, setRoleChoice] = useState<'student' | 'company'>('student');

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('Demo@1234');
  const [loginError, setLoginError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Register form state
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regCollege, setRegCollege] = useState('');
  const [regCompany, setRegCompany] = useState('');
  const [regError, setRegError] = useState('');

  // OTP form state
  const [otpContact, setOtpContact] = useState('');
  const [otpType, setOtpType] = useState<'email' | 'phone'>('email');
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState('');
  const [otpNotice, setOtpNotice] = useState('');
  const [lastDispatchedCode, setLastDispatchedCode] = useState<string | null>(null);

  // Quick fill seed accounts
  const fillSeedAccount = (role: UserRole) => {
    switch (role) {
      case 'student':
        setLoginEmail('student@demo.internhub.test');
        break;
      case 'guardian':
        setLoginEmail('guardian@demo.internhub.test');
        break;
      case 'college_admin':
        setLoginEmail('college@demo.internhub.test');
        break;
      case 'company':
        setLoginEmail('company@demo.internhub.test');
        break;
      case 'super_admin':
        setLoginEmail('admin@demo.internhub.test');
        break;
    }
    setLoginPassword('Demo@1234');
    setLoginError('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setIsLoading(true);

    try {
      const res = await apiClient.login(loginEmail, loginPassword);
      if (res.error) {
        setLoginError(res.error);
      } else {
        onLoginSuccess();
      }
    } catch {
      setLoginError('Could not sign in. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    setIsLoading(true);

    if (!regEmail || !regPassword || !regFullName) {
      setRegError('Please complete all required fields.');
      setIsLoading(false);
      return;
    }

    try {
      const res = await apiClient.register({
        email: regEmail,
        fullName: regFullName,
        password: regPassword,
        role: roleChoice,
        phone: regPhone,
        collegeName: regCollege,
        companyName: regCompany,
      });

      if (!res.success) {
        setRegError(res.error || 'Failed to register.');
      } else {
        // Send OTP and transfer to verification screen
        setOtpContact(regEmail);
        setOtpType('email');
        const otpRes = await apiClient.sendOtp(regEmail, 'email');
        if (otpRes.code) {
          setLastDispatchedCode(otpRes.code);
        }
        setOtpNotice(otpRes.message);
        setMode('otp');
      }
    } catch {
      setRegError('Registration encountered an error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError('');
    setIsLoading(true);

    try {
      const res = await apiClient.verifyOtp(otpContact, otpCode);
      if (!res.success) {
        setOtpError(res.message);
      } else {
        // Log in as user
        const userRes = await apiClient.login(otpContact, regPassword || 'Demo@1234');
        if (userRes.session) {
          onLoginSuccess();
        } else {
          setMode('login');
          setLoginEmail(otpContact);
          setLoginNotice('Contact verified. You may now sign in.');
        }
      }
    } catch {
      setOtpError('Verification failed. Check the code and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const [loginNotice, setLoginNotice] = useState('');

  const handleResendOtp = async () => {
    setOtpError('');
    const res = await apiClient.sendOtp(otpContact, otpType);
    if (!res.success) {
      setOtpError(res.message);
    } else {
      if (res.code) setLastDispatchedCode(res.code);
      setOtpNotice(`New verification code generated and sent.`);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto my-8 px-4">
      {/* Brand mark */}
      <div className="text-center mb-6">
        <h1 className="font-heading text-3xl font-bold text-[#1F1A17] tracking-tight">InternHub</h1>
        <p className="text-[14px] text-[#6B6259] mt-1">
          Skill-based internship platform with verified credentials.
        </p>
      </div>

      {mode === 'login' && (
        <Card className="shadow-none">
          <div className="mb-5">
            <h2 className="font-heading text-xl font-semibold text-[#1F1A17]">Sign in to your account</h2>
            <p className="text-[13px] text-[#6B6259]">
              Enter your registered email address and password.
            </p>
          </div>

          {loginNotice && (
            <div className="mb-4 p-3 bg-[#2F6B4F]/10 border border-[#2F6B4F]/30 rounded-[6px] text-[13px] text-[#2F6B4F] flex items-center gap-2">
              <CheckCircle className="w-4 h-4 shrink-0" />
              <span>{loginNotice}</span>
            </div>
          )}

          {loginError && (
            <div className="mb-4 p-3 bg-[#A63D2F]/10 border border-[#A63D2F]/30 rounded-[6px] text-[13px] text-[#A63D2F]">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <Field label="Email Address" required id="login-email">
              <Input
                id="login-email"
                type="email"
                required
                placeholder="name@college.edu or name@company.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
              />
            </Field>

            <Field label="Password" required id="login-password">
              <Input
                id="login-password"
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
              />
            </Field>

            <Button type="submit" variant="primary" className="w-full" isLoading={isLoading}>
              Sign In
            </Button>
          </form>

          {/* Quick Demo Fill Buttons (Crucial for SIH hackathon reviewers) */}
          <div className="mt-6 pt-5 border-t border-[#E4DCCB]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-mono text-[#6B6259] uppercase tracking-wider">
                Demo Accounts (Click to Fill)
              </span>
              <span className="text-[11px] font-mono text-[#6B6259]">PW: Demo@1234</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-xs font-mono">
              <button
                type="button"
                onClick={() => fillSeedAccount('student')}
                className="px-2 py-1.5 text-left border border-[#E4DCCB] rounded-[4px] bg-[#F7F3EA] hover:bg-[#ebd9c5] text-[#1F1A17] transition-colors"
              >
                Student
              </button>
              <button
                type="button"
                onClick={() => fillSeedAccount('guardian')}
                className="px-2 py-1.5 text-left border border-[#E4DCCB] rounded-[4px] bg-[#F7F3EA] hover:bg-[#ebd9c5] text-[#1F1A17] transition-colors"
              >
                Guardian
              </button>
              <button
                type="button"
                onClick={() => fillSeedAccount('college_admin')}
                className="px-2 py-1.5 text-left border border-[#E4DCCB] rounded-[4px] bg-[#F7F3EA] hover:bg-[#ebd9c5] text-[#1F1A17] transition-colors"
              >
                College Admin
              </button>
              <button
                type="button"
                onClick={() => fillSeedAccount('company')}
                className="px-2 py-1.5 text-left border border-[#E4DCCB] rounded-[4px] bg-[#F7F3EA] hover:bg-[#ebd9c5] text-[#1F1A17] transition-colors"
              >
                Company Rep
              </button>
              <button
                type="button"
                onClick={() => fillSeedAccount('super_admin')}
                className="col-span-2 px-2 py-1.5 text-left border border-[#E4DCCB] rounded-[4px] bg-[#F7F3EA] hover:bg-[#ebd9c5] text-[#1F1A17] transition-colors"
              >
                Super Admin (Platform Overseer)
              </button>
            </div>
          </div>

          <div className="mt-5 text-center text-[13px] text-[#6B6259]">
            Don't have an account yet?{' '}
            <button
              type="button"
              onClick={() => {
                setMode('register');
                onSwitchToRegister();
              }}
              className="text-[#B4532A] font-medium hover:underline cursor-pointer"
            >
              Register here
            </button>
          </div>
        </Card>
      )}

      {mode === 'register' && (
        <Card className="shadow-none">
          <div className="mb-5">
            <h2 className="font-heading text-xl font-semibold text-[#1F1A17]">Create an account</h2>
            <p className="text-[13px] text-[#6B6259]">
              Registration is open for students and company representatives.
            </p>
          </div>

          {/* Role Choice Selector */}
          <div className="grid grid-cols-2 gap-2 mb-5">
            <button
              type="button"
              onClick={() => setRoleChoice('student')}
              className={`p-3 rounded-[6px] border text-left transition-colors cursor-pointer ${
                roleChoice === 'student'
                  ? 'border-[#B4532A] bg-[#F7F3EA] text-[#1F1A17]'
                  : 'border-[#E4DCCB] bg-[#FFFDF8] text-[#6B6259] hover:bg-[#F7F3EA]/50'
              }`}
            >
              <GraduationCap className="w-5 h-5 text-[#B4532A] mb-1" />
              <div className="font-medium text-[14px]">Student</div>
              <div className="text-[12px] text-[#6B6259]">Assess skills & apply</div>
            </button>

            <button
              type="button"
              onClick={() => setRoleChoice('company')}
              className={`p-3 rounded-[6px] border text-left transition-colors cursor-pointer ${
                roleChoice === 'company'
                  ? 'border-[#B4532A] bg-[#F7F3EA] text-[#1F1A17]'
                  : 'border-[#E4DCCB] bg-[#FFFDF8] text-[#6B6259] hover:bg-[#F7F3EA]/50'
              }`}
            >
              <Building className="w-5 h-5 text-[#B4532A] mb-1" />
              <div className="font-medium text-[14px]">Company</div>
              <div className="text-[12px] text-[#6B6259]">Post & hire verified talent</div>
            </button>
          </div>

          {regError && (
            <div className="mb-4 p-3 bg-[#A63D2F]/10 border border-[#A63D2F]/30 rounded-[6px] text-[13px] text-[#A63D2F]">
              {regError}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-3.5">
            <Field label="Full Name" required id="reg-name">
              <Input
                id="reg-name"
                required
                placeholder={roleChoice === 'student' ? 'e.g. Aarav Sharma' : 'e.g. Vikramaditya Sengupta'}
                value={regFullName}
                onChange={(e) => setRegFullName(e.target.value)}
              />
            </Field>

            <Field label="Email Address" required id="reg-email" hint="A 6-digit OTP will be dispatched to this address.">
              <Input
                id="reg-email"
                type="email"
                required
                placeholder="name@domain.com"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
              />
            </Field>

            {roleChoice === 'student' ? (
              <Field label="College / Institute Name" id="reg-college">
                <Input
                  id="reg-college"
                  placeholder="e.g. Pune Institute of Computer Technology"
                  value={regCollege}
                  onChange={(e) => setRegCollege(e.target.value)}
                />
              </Field>
            ) : (
              <Field label="Company Legal Name" id="reg-company">
                <Input
                  id="reg-company"
                  placeholder="e.g. Sahyadri Cloud Systems Pvt Ltd"
                  value={regCompany}
                  onChange={(e) => setRegCompany(e.target.value)}
                />
              </Field>
            )}

            <Field label="Mobile Number (Optional)" id="reg-phone">
              <Input
                id="reg-phone"
                type="tel"
                placeholder="+919876543210"
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
              />
            </Field>

            <Field label="Password" required id="reg-password" hint="Minimum 8 characters">
              <Input
                id="reg-password"
                type="password"
                required
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
              />
            </Field>

            <Button type="submit" variant="primary" className="w-full mt-2" isLoading={isLoading}>
              Continue to Verification
            </Button>
          </form>

          <div className="mt-5 text-center text-[13px] text-[#6B6259]">
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => {
                setMode('login');
                onSwitchToLogin();
              }}
              className="text-[#B4532A] font-medium hover:underline cursor-pointer"
            >
              Sign in
            </button>
          </div>
        </Card>
      )}

      {mode === 'otp' && (
        <Card className="shadow-none">
          <button
            onClick={() => setMode('register')}
            className="inline-flex items-center text-[13px] text-[#6B6259] hover:text-[#1F1A17] mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to registration
          </button>

          <div className="mb-4">
            <h2 className="font-heading text-xl font-semibold text-[#1F1A17]">Verify your contact</h2>
            <p className="text-[13px] text-[#6B6259] mt-0.5">
              We sent a 6-digit one-time password to <span className="font-mono text-[#1F1A17]">{otpContact}</span>.
            </p>
          </div>

          {/* Dev Notice & Mailpit Simulator Banner */}
          {lastDispatchedCode && (
            <div className="mb-4 p-3 bg-[#F7F3EA] border border-[#E4DCCB] rounded-[6px]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase text-[#6B6259]">
                  Mailpit / SMS Dev Output
                </span>
                <Badge variant="chai">DEV SIMULATOR</Badge>
              </div>
              <div className="mt-1 text-[14px]">
                OTP code: <span className="font-mono font-bold tracking-wider text-[#B4532A]">{lastDispatchedCode}</span>
              </div>
            </div>
          )}

          {otpNotice && !lastDispatchedCode && (
            <div className="mb-4 p-2.5 bg-[#2F6B4F]/10 border border-[#2F6B4F]/30 rounded-[6px] text-[12px] text-[#2F6B4F]">
              {otpNotice}
            </div>
          )}

          {otpError && (
            <div className="mb-4 p-3 bg-[#A63D2F]/10 border border-[#A63D2F]/30 rounded-[6px] text-[13px] text-[#A63D2F]">
              {otpError}
            </div>
          )}

          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <Field label="6-Digit Verification Code" required id="otp-code">
              <Input
                id="otp-code"
                type="text"
                maxLength={6}
                required
                className="font-mono text-center tracking-widest text-lg font-bold"
                placeholder="123456"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
              />
            </Field>

            <Button type="submit" variant="primary" className="w-full" isLoading={isLoading}>
              Confirm Code
            </Button>
          </form>

          <div className="mt-4 flex items-center justify-between text-[13px]">
            <span className="text-[#6B6259]">Didn't get the code?</span>
            <button
              type="button"
              onClick={handleResendOtp}
              className="text-[#B4532A] hover:underline flex items-center gap-1 font-medium"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Resend OTP
            </button>
          </div>
        </Card>
      )}
    </div>
  );
}
