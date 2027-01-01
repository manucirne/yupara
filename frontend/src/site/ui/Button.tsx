import type { ReactNode } from 'react';

export function Button({
  href,
  children,
  variant = 'light',
}: {
  href: string;
  children: ReactNode;
  variant?: 'light' | 'dark' | 'orange';
}) {
  return (
    <a className={`button button-${variant}`} href={href}>
      {children} <span aria-hidden="true">↗</span>
    </a>
  );
}
