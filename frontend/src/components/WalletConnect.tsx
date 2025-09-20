'use client';

import { useEffect, useState } from 'react';
import { Wallet, LogOut } from 'lucide-react';
import { connectWallet, disconnectWallet, isWalletConnected, getUserAddress } from '@/lib/stacks/wallet';

export default function WalletConnect() {
  const [connected, setConnected] = useState(false);
  const [address, setAddress] = useState<string | null>(null);

  useEffect(() => {
    const checkConnection = () => {
      const isConnected = isWalletConnected();
      setConnected(isConnected);
      if (isConnected) {
        setAddress(getUserAddress());
      }
    };

    checkConnection();
    
    // Check connection status on focus
    window.addEventListener('focus', checkConnection);
    return () => window.removeEventListener('focus', checkConnection);
  }, []);

  const handleConnect = () => {
    connectWallet();
  };

  const handleDisconnect = () => {
    disconnectWallet();
    setConnected(false);
    setAddress(null);
  };

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  if (connected && address) {
    return (
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-3 px-4 py-3 bg-green-100 text-green-800 rounded-xl border border-green-200 shadow-lg">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <Wallet size={18} />
          <span className="text-sm font-semibold">{formatAddress(address)}</span>
        </div>
        <button
          onClick={handleDisconnect}
          className="p-3 text-gray-600 hover:text-red-600 transition-all duration-300 hover:bg-red-50 rounded-xl"
          title="Disconnect Wallet"
        >
          <LogOut size={18} />
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={handleConnect}
      className="btn-primary flex items-center gap-3 px-6 py-3 text-base font-semibold"
    >
      <Wallet size={18} />
      <span>Connect Wallet</span>
    </button>
  );
}
