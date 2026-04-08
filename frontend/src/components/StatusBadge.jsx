import React from 'react';
import { Clock, Play, CheckCircle, XCircle } from 'lucide-react';

const StatusBadge = ({ status, size = 'md' }) => {
  const sizeClasses = {
    sm: 'text-xs px-2 py-1',
    md: 'text-sm px-3 py-1.5'
  };

  const icons = {
    pending: Clock,
    running: Play,
    success: CheckCircle,
    failed: XCircle
  };

  const Icon = icons[status] || Clock;
  const className = `status-badge status-${status} ${sizeClasses[size] || sizeClasses.md}`;

  return (
    <span className={className}>
      <Icon size={12} />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
};

export default StatusBadge;

