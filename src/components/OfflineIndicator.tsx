import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-5 left-4 z-50 obsidian-card flex items-center gap-2.5 rounded-full text-[#F2F3F5] px-4 py-2 text-xs font-medium shadow-2xl"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#D4AF5A] shrink-0" />
      <span>Offline mode — 28-day plan &amp; progress saved locally.</span>
    </div>
  );
};
