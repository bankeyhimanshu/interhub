import React from 'react';

// Button
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = '', variant = 'primary', size = 'md', isLoading = false, children, disabled, ...props }, ref) => {
    const baseStyles = 'inline-flex items-center justify-center font-medium transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed rounded-[6px] select-none text-[15px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B4532A] cursor-pointer';

    const variants = {
      primary: 'bg-[#B4532A] text-[#FFFDF8] hover:bg-[#9c4521] border border-[#B4532A]',
      secondary: 'bg-[#FFFDF8] text-[#1F1A17] hover:bg-[#F7F3EA] border border-[#E4DCCB]',
      outline: 'bg-transparent text-[#1F1A17] hover:bg-[#F7F3EA] border border-[#E4DCCB]',
      ghost: 'bg-transparent text-[#1F1A17] hover:bg-[#F7F3EA] border border-transparent',
      destructive: 'bg-[#A63D2F] text-[#FFFDF8] hover:bg-[#8e3226] border border-[#A63D2F]',
    };

    // Craft rule: button horizontal padding must be exactly 2x vertical padding
    const sizes = {
      sm: 'py-1.5 px-3 text-xs',
      md: 'py-2 px-4 text-[14px]',
      lg: 'py-2.5 px-5 text-[15px]',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
        {...props}
      >
        {isLoading && (
          <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        )}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';

// Input
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', error, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={`w-full rounded-[6px] border bg-[#FFFDF8] px-3 py-2 text-[15px] text-[#1F1A17] placeholder:text-[#6B6259]/60 transition-colors focus:border-[#B4532A] focus:outline-none focus:ring-1 focus:ring-[#B4532A] disabled:opacity-50 disabled:bg-[#F7F3EA] ${
          error ? 'border-[#A63D2F]' : 'border-[#E4DCCB]'
        } ${className}`}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

// Textarea
export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className = '', error, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={`w-full rounded-[6px] border bg-[#FFFDF8] px-3 py-2 text-[15px] text-[#1F1A17] placeholder:text-[#6B6259]/60 transition-colors focus:border-[#B4532A] focus:outline-none focus:ring-1 focus:ring-[#B4532A] disabled:opacity-50 disabled:bg-[#F7F3EA] ${
          error ? 'border-[#A63D2F]' : 'border-[#E4DCCB]'
        } ${className}`}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';

// Select
export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className = '', error, children, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={`w-full rounded-[6px] border bg-[#FFFDF8] px-3 py-2 text-[15px] text-[#1F1A17] transition-colors focus:border-[#B4532A] focus:outline-none focus:ring-1 focus:ring-[#B4532A] disabled:opacity-50 disabled:bg-[#F7F3EA] ${
          error ? 'border-[#A63D2F]' : 'border-[#E4DCCB]'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
    );
  }
);
Select.displayName = 'Select';

// Checkbox
export interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className = '', label, id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
    return (
      <label htmlFor={inputId} className="inline-flex items-center gap-2 cursor-pointer select-none">
        <input
          id={inputId}
          type="checkbox"
          ref={ref}
          className={`h-4 w-4 rounded-[4px] border-[#E4DCCB] text-[#B4532A] focus:ring-[#B4532A] focus:ring-offset-0 cursor-pointer ${className}`}
          {...props}
        />
        {label && <span className="text-[14px] text-[#1F1A17]">{label}</span>}
      </label>
    );
  }
);
Checkbox.displayName = 'Checkbox';

// Field wrapper with label and error
export interface FieldProps {
  id?: string;
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function Field({ id, label, error, hint, required, children, className = '' }: FieldProps) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label htmlFor={id} className="block text-[13px] font-medium text-[#1F1A17]">
          {label} {required && <span className="text-[#A63D2F]">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="text-[12px] text-[#6B6259]">{hint}</p>}
      {error && <p className="text-[12px] text-[#A63D2F]">{error}</p>}
    </div>
  );
}

// Card
export function Card({ children, className = '', id }: { children: React.ReactNode; className?: string; id?: string }) {
  return (
    <div id={id} className={`bg-[#FFFDF8] border border-[#E4DCCB] rounded-[8px] p-5 sm:p-6 ${className}`}>
      {children}
    </div>
  );
}

// Badge
export type BadgeVariant = 'leaf' | 'turmeric' | 'brick' | 'chai' | 'neutral';

export function Badge({ children, variant = 'neutral', className = '' }: { children: React.ReactNode; variant?: BadgeVariant; className?: string }) {
  const variants = {
    leaf: 'bg-[#2F6B4F]/10 text-[#2F6B4F] border-[#2F6B4F]/25',
    turmeric: 'bg-[#A8741A]/10 text-[#A8741A] border-[#A8741A]/25',
    brick: 'bg-[#A63D2F]/10 text-[#A63D2F] border-[#A63D2F]/25',
    chai: 'bg-[#B4532A]/10 text-[#B4532A] border-[#B4532A]/25',
    neutral: 'bg-[#6B6259]/10 text-[#1F1A17] border-[#E4DCCB]',
  };

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-[4px] text-[12px] font-mono border whitespace-nowrap ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
}

// Table
export function Table({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className="w-full overflow-x-auto border border-[#E4DCCB] rounded-[6px]">
      <table className={`w-full text-left text-[14px] border-collapse ${className}`}>
        {children}
      </table>
    </div>
  );
}

export function TableHead({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <thead className={`bg-[#F7F3EA] border-b border-[#E4DCCB] text-[#6B6259] text-[13px] font-medium ${className}`}>{children}</thead>;
}

export function TableRow({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <tr className={`border-b border-[#E4DCCB] last:border-b-0 hover:bg-[#F7F3EA]/50 transition-colors ${className}`}>{children}</tr>;
}

export function TableCell({ children, className = '', isHeader = false }: { children: React.ReactNode; className?: string; isHeader?: boolean }) {
  const Component = isHeader ? 'th' : 'td';
  return <Component className={`py-2.5 px-3.5 ${className}`}>{children}</Component>;
}

// Empty State
export function EmptyState({
  title,
  description,
  action,
  className = '',
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`text-center py-10 px-4 border border-dashed border-[#E4DCCB] rounded-[8px] bg-[#FFFDF8] ${className}`}>
      <h3 className="font-heading text-lg text-[#1F1A17] mb-1">{title}</h3>
      <p className="text-[14px] text-[#6B6259] max-w-sm mx-auto mb-4">{description}</p>
      {action && <div className="flex justify-center">{action}</div>}
    </div>
  );
}

// Skeleton
export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse bg-[#E4DCCB]/60 rounded-[4px] ${className}`} />;
}
