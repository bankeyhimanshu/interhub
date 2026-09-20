import React, { useState, useEffect } from 'react';
import { apiClient } from '../lib/api';
import { College, Company } from '../types';
import { CheckCircle2, XCircle, AlertTriangle, Building2, ExternalLink, ShieldCheck } from 'lucide-react';

export function SuperAdminPortal() {
  const [colleges, setColleges] = useState<College[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [activeTab, setActiveTab] = useState<'colleges' | 'companies'>('colleges');
  const [rejectionModalId, setRejectionModalId] = useState<string | null>(null);
  const [rejectionType, setRejectionType] = useState<'college' | 'company'>('college');
  const [rejectionNote, setRejectionNote] = useState<string>('');

  const loadData = async () => {
    const [colList, compList] = await Promise.all([
      apiClient.getColleges(),
      apiClient.getCompanies(),
    ]);
    setColleges(colList);
    setCompanies(compList);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleApproveCollege = async (collegeId: string) => {
    await apiClient.updateCollegeStatus(collegeId, 'ACTIVE');
    await loadData();
  };

  const handleSuspendCollege = async (collegeId: string) => {
    await apiClient.updateCollegeStatus(collegeId, 'SUSPENDED');
    await loadData();
  };

  const handleApproveCompany = async (companyId: string) => {
    await apiClient.decideCompanyVerification(companyId, 'VERIFIED');
    await loadData();
  };

  const handleSuspendCompany = async (companyId: string) => {
    await apiClient.decideCompanyVerification(companyId, 'SUSPENDED');
    await loadData();
  };

  const handleOpenReject = (id: string, type: 'college' | 'company') => {
    setRejectionModalId(id);
    setRejectionType(type);
    setRejectionNote('');
  };

  const handleConfirmReject = async () => {
    if (!rejectionModalId) return;
    if (rejectionType === 'company') {
      await apiClient.decideCompanyVerification(rejectionModalId, 'REJECTED', rejectionNote);
    } else {
      await apiClient.updateCollegeStatus(rejectionModalId, 'SUSPENDED', rejectionNote);
    }
    setRejectionModalId(null);
    await loadData();
  };

  return (
    <div id="super-admin-portal" className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[var(--color-line)] pb-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-brick)]">Platform Authority</span>
          <h2 className="text-2xl font-serif font-medium text-[var(--color-ink)]">Institution & Enterprise Moderation</h2>
          <p className="text-xs text-[var(--color-ink-muted)] mt-1">
            Review accredited university domains, autonomous institutes, and corporate employer filings.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('colleges')}
            className={`px-3 py-1.5 text-xs font-medium border rounded-xs cursor-pointer ${
              activeTab === 'colleges'
                ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-surface)]'
                : 'border-[var(--color-line)] text-[var(--color-ink)] hover:bg-[var(--color-paper)]'
            }`}
          >
            Colleges ({colleges.length})
          </button>
          <button
            onClick={() => setActiveTab('companies')}
            className={`px-3 py-1.5 text-xs font-medium border rounded-xs cursor-pointer ${
              activeTab === 'companies'
                ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-surface)]'
                : 'border-[var(--color-line)] text-[var(--color-ink)] hover:bg-[var(--color-paper)]'
            }`}
          >
            Companies ({companies.length})
          </button>
        </div>
      </div>

      {/* Colleges Tab */}
      {activeTab === 'colleges' && (
        <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--color-line)] bg-[var(--color-paper)]/50 font-mono text-[var(--color-ink-muted)]">
                <th className="p-3">College Name</th>
                <th className="p-3">Official Domain</th>
                <th className="p-3">Location</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Moderation Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-line)]">
              {colleges.map((col) => (
                <tr key={col.id} className="hover:bg-[var(--color-paper)]/40 transition-colors">
                  <td className="p-3">
                    <span className="font-medium text-[var(--color-ink)] block">{col.name}</span>
                    <span className="text-[10px] text-[var(--color-ink-muted)] font-mono">Admin: {col.adminEmail || 'Registered'}</span>
                  </td>
                  <td className="p-3 font-mono">{col.officialDomain}</td>
                  <td className="p-3">{col.city}, {col.state}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 text-[10px] font-mono rounded-xs ${
                      col.status === 'ACTIVE'
                        ? 'bg-[var(--color-leaf)]/10 text-[var(--color-leaf)]'
                        : col.status === 'PENDING'
                        ? 'bg-[var(--color-turmeric)]/10 text-[var(--color-turmeric)]'
                        : 'bg-[var(--color-brick)]/10 text-[var(--color-brick)]'
                    }`}>
                      {col.status}
                    </span>
                  </td>
                  <td className="p-3 text-right space-x-2">
                    {col.status !== 'ACTIVE' && (
                      <button
                        onClick={() => handleApproveCollege(col.id)}
                        className="text-xs text-[var(--color-leaf)] font-mono hover:underline cursor-pointer"
                      >
                        Approve
                      </button>
                    )}
                    {col.status === 'ACTIVE' && (
                      <button
                        onClick={() => handleSuspendCollege(col.id)}
                        className="text-xs text-[var(--color-brick)] font-mono hover:underline cursor-pointer"
                      >
                        Suspend
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Companies Tab */}
      {activeTab === 'companies' && (
        <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--color-line)] bg-[var(--color-paper)]/50 font-mono text-[var(--color-ink-muted)]">
                <th className="p-3">Company Name</th>
                <th className="p-3">Industry & Size</th>
                <th className="p-3">Corporate Identifiers</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Moderation Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-line)]">
              {companies.map((comp) => (
                <tr key={comp.id} className="hover:bg-[var(--color-paper)]/40 transition-colors">
                  <td className="p-3">
                    <span className="font-medium text-[var(--color-ink)] block">{comp.name}</span>
                    <span className="text-[10px] text-[var(--color-ink-muted)] font-mono">Domain: {comp.workEmailDomain}</span>
                  </td>
                  <td className="p-3">
                    <span className="block text-[var(--color-ink)]">{comp.industry}</span>
                    <span className="text-[10px] text-[var(--color-ink-muted)] font-mono">{comp.sizeBand} employees</span>
                  </td>
                  <td className="p-3 font-mono text-[10px] text-[var(--color-ink-muted)]">
                    CIN/GST: {comp.cinOrGst || 'Not provided'}
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 text-[10px] font-mono rounded-xs ${
                      comp.verificationStatus === 'VERIFIED'
                        ? 'bg-[var(--color-leaf)]/10 text-[var(--color-leaf)]'
                        : comp.verificationStatus === 'PENDING'
                        ? 'bg-[var(--color-turmeric)]/10 text-[var(--color-turmeric)]'
                        : 'bg-[var(--color-brick)]/10 text-[var(--color-brick)]'
                    }`}>
                      {comp.verificationStatus}
                    </span>
                  </td>
                  <td className="p-3 text-right space-x-2">
                    {comp.verificationStatus !== 'VERIFIED' && (
                      <button
                        onClick={() => handleApproveCompany(comp.id)}
                        className="text-xs text-[var(--color-leaf)] font-mono hover:underline cursor-pointer"
                      >
                        Verify Enterprise
                      </button>
                    )}
                    {comp.verificationStatus === 'VERIFIED' && (
                      <button
                        onClick={() => handleSuspendCompany(comp.id)}
                        className="text-xs text-[var(--color-brick)] font-mono hover:underline cursor-pointer"
                      >
                        Suspend
                      </button>
                    )}
                    {comp.verificationStatus === 'PENDING' && (
                      <button
                        onClick={() => handleOpenReject(comp.id, 'company')}
                        className="text-xs text-[var(--color-brick)] font-mono hover:underline cursor-pointer"
                      >
                        Reject
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Reject Modal */}
      {rejectionModalId && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-[var(--color-surface)] border border-[var(--color-line)] max-w-md w-full p-6 rounded-md shadow-lg space-y-4">
            <h3 className="text-lg font-serif font-medium text-[var(--color-ink)]">
              Reject Registration
            </h3>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Specify the exact reason for rejecting this institution or employer (e.g. non-corporate email domain, missing registrar filing).
            </p>
            <textarea
              rows={3}
              value={rejectionNote}
              onChange={(e) => setRejectionNote(e.target.value)}
              placeholder="Enter rejection reason..."
              className="w-full p-2.5 border border-[var(--color-line)] text-xs text-[var(--color-ink)] bg-[var(--color-surface)]"
            />
            <div className="flex justify-end gap-3 pt-3 border-t border-[var(--color-line)]">
              <button
                onClick={() => setRejectionModalId(null)}
                className="px-3 py-1.5 border border-[var(--color-line)] text-xs text-[var(--color-ink)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReject}
                className="px-4 py-1.5 bg-[var(--color-brick)] text-[var(--color-surface)] text-xs font-medium cursor-pointer"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
