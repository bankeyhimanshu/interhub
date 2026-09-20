import React from 'react';
import { Card, Button, Badge } from './Primitives';
import { ShieldCheck, Award, GraduationCap, Building2, CheckCircle, ArrowRight } from 'lucide-react';

interface PublicHomeProps {
  onSignIn: () => void;
  onRegister: () => void;
}

export function PublicHome({ onSignIn, onRegister }: PublicHomeProps) {
  return (
    <div className="min-h-screen bg-[#F7F3EA] flex flex-col justify-between">
      {/* Public Top Nav */}
      <header className="border-b border-[#E4DCCB] bg-[#FFFDF8] px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="font-heading text-xl font-bold text-[#1F1A17] tracking-tight">InternHub</span>
          <span className="hidden sm:inline-block font-mono text-[11px] uppercase tracking-wider text-[#6B6259] px-2 py-0.5 bg-[#F7F3EA] rounded border border-[#E4DCCB]">
            SIH26044
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onSignIn}>
            Sign In
          </Button>
          <Button variant="primary" size="sm" onClick={onRegister}>
            Register
          </Button>
        </div>
      </header>

      {/* Honest, Simple Foundation Placeholder (as specified in Part 1 brief: "The proper landing page is Part 9") */}
      <main className="max-w-4xl mx-auto px-4 py-16 sm:py-24 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#FFFDF8] border border-[#E4DCCB] rounded-[6px] text-xs font-mono text-[#6B6259] mb-6">
          <span className="w-2 h-2 rounded-full bg-[#2F6B4F]" />
          PART 1 FOUNDATION ACTIVE
        </div>

        <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#1F1A17] tracking-tight mb-5 leading-[1.15]">
          A verified, skill-based internship platform for Indian colleges, students and companies.
        </h1>

        <p className="text-lg sm:text-xl text-[#6B6259] max-w-2xl mx-auto mb-10 leading-relaxed">
          Resumes tell a company very little and listings tell a student even less. InternHub connects verified academics with objective skill assessment cards.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
          <Button variant="primary" size="lg" onClick={onRegister} className="w-full sm:w-auto">
            Create an Account
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
          <Button variant="secondary" size="lg" onClick={onSignIn} className="w-full sm:w-auto">
            Sign In with Demo Account
          </Button>
        </div>

        {/* 4 Loop Pillars preview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-left">
          <div className="p-4 bg-[#FFFDF8] border border-[#E4DCCB] rounded-[6px]">
            <div className="font-mono text-xs text-[#B4532A] mb-1">01. VERIFY</div>
            <div className="font-medium text-[15px] text-[#1F1A17]">Academic Proof</div>
            <div className="text-[13px] text-[#6B6259] mt-1">Confirmed directly by assigned college faculty guardians.</div>
          </div>

          <div className="p-4 bg-[#FFFDF8] border border-[#E4DCCB] rounded-[6px]">
            <div className="font-mono text-xs text-[#B4532A] mb-1">02. ASSESS</div>
            <div className="font-medium text-[15px] text-[#1F1A17]">Objective Scores</div>
            <div className="text-[13px] text-[#6B6259] mt-1">Component-level scoring with rubrics and transparent arithmetic.</div>
          </div>

          <div className="p-4 bg-[#FFFDF8] border border-[#E4DCCB] rounded-[6px]">
            <div className="font-mono text-xs text-[#B4532A] mb-1">03. MATCH</div>
            <div className="font-medium text-[15px] text-[#1F1A17]">Intern Card</div>
            <div className="text-[13px] text-[#6B6259] mt-1">A reliable credential companies can review instead of PDFs.</div>
          </div>

          <div className="p-4 bg-[#FFFDF8] border border-[#E4DCCB] rounded-[6px]">
            <div className="font-mono text-xs text-[#B4532A] mb-1">04. FEEDBACK</div>
            <div className="font-medium text-[15px] text-[#1F1A17]">Closed Loop</div>
            <div className="text-[13px] text-[#6B6259] mt-1">Post-internship company reviews update the student card.</div>
          </div>
        </div>
      </main>

      {/* Honest footer */}
      <footer className="border-t border-[#E4DCCB] py-6 text-center text-[13px] text-[#6B6259] bg-[#FFFDF8]">
        <p>InternHub • Smart India Hackathon 2026 • Problem Statement SIH26044</p>
      </footer>
    </div>
  );
}
