import React from 'react';

interface AppLockProps {
  children: React.ReactNode;
}

export default function AppLock({ children }: AppLockProps) {
  return <>{children}</>;
}
