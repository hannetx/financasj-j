import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Skeleton } from './ui/skeleton';

export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading, householdId, householdLoading } = useAuth();

  if (loading) {
    return <FullScreenLoading />;
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (householdLoading && !householdId) {
    return <FullScreenLoading label="Preparando sua casa financeira…" />;
  }

  return <>{children}</>;
}

function FullScreenLoading({ label }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6">
      <Skeleton className="h-12 w-12 rounded-full" />
      {label && <p className="text-sm text-muted-foreground">{label}</p>}
    </div>
  );
}
