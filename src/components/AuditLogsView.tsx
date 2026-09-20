import React, { useState } from 'react';
import { Card, Button, Badge, Table, TableHead, TableRow, TableCell } from './Primitives';
import { memoryStore } from '../lib/store';
import { AuditLog } from '../types';
import { Clock, ShieldAlert, FileText } from 'lucide-react';

export function AuditLogsView() {
  const [logs, setLogs] = useState<AuditLog[]>(memoryStore.getAudits());

  const refresh = () => {
    setLogs([...memoryStore.getAudits()]);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-heading text-2xl font-bold text-[#1F1A17]">Platform Audit Trail</h2>
          <p className="text-[14px] text-[#6B6259]">
            Every authentication attempt, role transition, and state change is recorded here as specified in SKILL.md Section 8.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={refresh}>
          Refresh Trail
        </Button>
      </div>

      <Card>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell isHeader>Timestamp (UTC)</TableCell>
              <TableCell isHeader>Action</TableCell>
              <TableCell isHeader>Actor / User</TableCell>
              <TableCell isHeader>Entity</TableCell>
              <TableCell isHeader>Details</TableCell>
            </TableRow>
          </TableHead>
          <tbody>
            {logs.length === 0 ? (
              <TableRow>
                <TableCell className="text-center py-6 text-[#6B6259]">
                  No audit records logged yet.
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="font-mono text-xs text-[#6B6259]">
                    {new Date(log.createdAt).toLocaleTimeString()}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        log.action.includes('FAILED') || log.action.includes('LIMITED')
                          ? 'brick'
                          : log.action.includes('LOGIN') || log.action.includes('REGISTER')
                          ? 'leaf'
                          : 'chai'
                      }
                    >
                      {log.action}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-[13px]">
                    <div className="font-medium text-[#1F1A17]">{log.userEmail || 'System / Anonymous'}</div>
                    <div className="text-[11px] font-mono text-[#6B6259]">{log.ipAddress}</div>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-[#6B6259]">
                    {log.entityType} {log.entityId ? `(${log.entityId.slice(0, 8)})` : ''}
                  </TableCell>
                  <TableCell className="text-xs font-mono text-[#1F1A17] max-w-xs truncate">
                    {log.details ? JSON.stringify(log.details) : '—'}
                  </TableCell>
                </TableRow>
              ))
            )}
          </tbody>
        </Table>
      </Card>
    </div>
  );
}
