import React from 'react';

export { Button, buttonVariants } from './button';
export { Card, CardHeader, CardTitle, CardDescription, CardContent } from './card';
export { Badge } from './badge';
export { Input } from './input';
export { Sheet } from './sheet';

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#3E3E3E] bg-[#242424] py-10 px-5 text-center">
      <div className="mb-3 rounded-full bg-[#2A2A2A] p-3 text-[#C0C0C0]">{icon}</div>
      <h3 className="text-sm font-semibold text-[#E5E5E5]">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-[#8E8E8E]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
