import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { errorMessage } from '@/lib/error-message';

/** Shows loaded data, or that it is loading or could not be loaded. */
export function QueryContent<T>({
  query,
  children,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
}) {
  if (query.data !== undefined) {
    return children(query.data);
  }
  if (query.isPending) {
    return (
      <p role="status" className="py-6 text-muted-foreground">
        Memuat…
      </p>
    );
  }
  return (
    <div className="flex flex-col items-start gap-3 py-6">
      <ErrorText error={query.error} />
      <Button className="h-11" onClick={() => void query.refetch()}>
        Coba lagi
      </Button>
    </div>
  );
}

export function ErrorText({ error }: { error: unknown }) {
  return error ? (
    <p role="alert" className="text-destructive">
      {typeof error === 'string' ? error : errorMessage(error)}
    </p>
  ) : null;
}
