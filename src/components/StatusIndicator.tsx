import React from 'react';
import { AlertCircle, CheckCircle2, Clock } from 'lucide-react';

interface StatusIndicatorProps {
  variant: 'ready' | 'pending' | 'error';
  label: string;
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({ variant, label }) => {
  if (variant === 'ready') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }

  if (variant === 'error') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 whitespace-nowrap">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-700 whitespace-nowrap">
      <Clock className="h-3.5 w-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
};
