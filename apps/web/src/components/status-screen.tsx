import type { ReactNode } from 'react';

/** A whole screen with one message, such as loading or an error. */
export function StatusScreen({
  message,
  children,
}: {
  message: string;
  children?: ReactNode;
}) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <p role="status">{message}</p>
      {children}
    </main>
  );
}
