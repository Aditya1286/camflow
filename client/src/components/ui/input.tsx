import * as React from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, ...props }, ref) => (
    <div className="space-y-1.5">
      {label && <label className="block text-xs font-medium text-[#C0C0C0]">{label}</label>}
      <input
        ref={ref}
        className={cn(
          'flex h-9 w-full rounded-lg border border-[#3E3E3E] bg-[#1E1E1E] px-3.5 py-2 text-sm text-[#E5E5E5] placeholder:text-[#757575] focus:border-[#E63946] focus:outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
        {...props}
      />
      {error && <p className="text-xs text-[#FF6B76]">{error}</p>}
    </div>
  ),
);
Input.displayName = 'Input';
