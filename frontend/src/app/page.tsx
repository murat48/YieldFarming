'use client';

import { useState, useEffect } from 'react';
import { TrendingUp, Shield, Vault, DollarSign, BarChart3, Zap } from 'lucide-react';
import WalletConnect from '@/components/WalletConnect';
import PoolCard from '@/components/PoolCard';
import VaultCard from '@/components/VaultCard';
import TransactionModal from '@/components/TransactionModal';
import AdminPanel from '@/components/AdminPanel';
import { formatSBTC, parseSBTC } from '@/lib/stacks/config';
import { stacksApi } from '@/lib/stacks/api';
import {
  depositToPool,
  withdrawFromPool,
  withdrawEarlyFromPool,
  claimRewards,
  depositToVault,
  withdrawFromVault,
  harvestVault,
  getUserAddress
} from '@/lib/stacks/wallet';

interface DepositModalProps {
  isOpen: boolean;
  onClose: () => void;
  poolId: number | null;
  type: 'pool' | 'vault';
  onSubmit: (amount: string) => void;
}

function DepositModal({ isOpen, onClose, poolId, type, onSubmit }: DepositModalProps) {
  const [amount, setAmount] = useState('');
  const [balance, setBalance] = useState('0');

  const userAddress = getUserAddress();

  useEffect(() => {
    const fetchBalance = async () => {
      if (userAddress) {
        try {
          const bal = await stacksApi.getSBTCBalance(userAddress);
          setBalance(formatSBTC(Number(bal)));
        } catch (error) {
          console.error('Error fetching balance:', error);
        }
      }
    };

    if (isOpen && userAddress) {
      fetchBalance();
    }
  }, [isOpen, userAddress]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount && parseFloat(amount) > 0) {
      onSubmit(amount);
      setAmount('');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="card max-w-md w-full p-8 animate-fade-in">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-blue-100 rounded-lg">
            <DollarSign className="text-blue-600" size={20} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">
            Deposit to {type === 'pool' ? 'Pool' : 'Vault'} #{poolId}
          </h2>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Amount (sBTC)
            </label>
            <input
              type="number"
              step="0.00000001"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="input w-full"
              placeholder="0.00000000"
              required
            />
            <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-700 font-medium">
                Available balance: {balance} sBTC
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 transition-all duration-300 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary flex-1 py-3 px-6 text-base font-semibold"
            >
              Deposit
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface WithdrawModalProps {
  isOpen: boolean;
  onClose: () => void;
  poolId: number | null;
  type: 'pool' | 'vault';
  maxAmount: string;
  onSubmit: (amount: string, isEarly?: boolean) => void;
}

function WithdrawModal({ isOpen, onClose, poolId, type, maxAmount, onSubmit }: WithdrawModalProps) {
  const [amount, setAmount] = useState('');
  const [isEarlyWithdraw, setIsEarlyWithdraw] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount && parseFloat(amount) > 0) {
      onSubmit(amount, isEarlyWithdraw);
      setAmount('');
      setIsEarlyWithdraw(false);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="card max-w-md w-full p-8 animate-fade-in">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-red-100 rounded-lg">
            <DollarSign className="text-red-600" size={20} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">
            Withdraw from {type === 'pool' ? 'Pool' : 'Vault'} #{poolId}
          </h2>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Amount ({type === 'vault' ? 'Shares' : 'sBTC'})
            </label>
            <input
              type="number"
              step="0.00000001"
              min="0"
              max={maxAmount}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="input w-full"
              placeholder="0.00000000"
              required
            />
            <div className="mt-3 p-3 bg-orange-50 rounded-lg border border-orange-200">
              <p className="text-sm text-orange-700 font-medium">
                Maximum: {maxAmount} {type === 'vault' ? 'shares' : 'sBTC'}
              </p>
            </div>
          </div>

          {type === 'pool' && (
            <div className="mb-6">
              <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isEarlyWithdraw}
                    onChange={(e) => setIsEarlyWithdraw(e.target.checked)}
                    className="w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
                  />
                  <span className="ml-3 text-sm font-medium text-yellow-800">
                    Early withdrawal (penalty applies)
                  </span>
                </label>
              </div>
            </div>
          )}

          <div className="flex gap-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 transition-all duration-300 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-all duration-300 font-semibold hover:scale-105"
            >
              Withdraw
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<'pools' | 'vaults'>('pools');
  const [poolCount, setPoolCount] = useState(0);
  const [vaultCount, setVaultCount] = useState(0);
  const [totalSupply, setTotalSupply] = useState('0');
  const [isClient, setIsClient] = useState(false);

  // Modal states
  const [depositModal, setDepositModal] = useState({ isOpen: false, poolId: null as number | null, type: 'pool' as 'pool' | 'vault' });
  const [withdrawModal, setWithdrawModal] = useState({ isOpen: false, poolId: null as number | null, type: 'pool' as 'pool' | 'vault', maxAmount: '0' });
  const [transactionModal, setTransactionModal] = useState({ isOpen: false, txId: '', title: '', description: '' });

  const userAddress = getUserAddress();

  // Admin check - contract deployer address
  const CONTRACT_DEPLOYER = 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5';
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (isClient && userAddress) {
      setIsAdmin(userAddress === CONTRACT_DEPLOYER);
    } else {
      setIsAdmin(false);
    }
  }, [isClient, userAddress]);

  useEffect(() => {
    if (!isClient) return;

    const fetchData = async () => {
      try {
        // Fetch pool and vault counts (with fallback)
        try {
          debugger;
          const pools = await stacksApi.getPoolCount();
          setPoolCount(Number(pools));
        } catch (error) {
          console.warn('Pool count not available (contracts may not be deployed):', error);
          setPoolCount(0);
        }

        try {
          const vaults = await stacksApi.getVaultCount();
          setVaultCount(Number(vaults));
        } catch (error) {
          console.warn('Vault count not available (contracts may not be deployed):', error);
          setVaultCount(0);
        }

        // Fetch total supply (with fallback)
        try {
          const supply = await stacksApi.getSBTCTotalSupply();
          setTotalSupply(formatSBTC(Number(supply)));
        } catch (error) {
          console.warn('Total supply not available (contracts may not be deployed):', error);
          setTotalSupply('0.00');
        }

      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };

    fetchData();
  }, [userAddress, isClient]);

  const handlePoolDeposit = (poolId: number) => {
    setDepositModal({ isOpen: true, poolId, type: 'pool' });
  };

  const handlePoolWithdraw = async (poolId: number) => {
    if (!userAddress) return;

    try {
      const userInfo = await stacksApi.getUserStakeInfo(poolId, userAddress);
      if (userInfo && userInfo.amount) {
        setWithdrawModal({
          isOpen: true,
          poolId,
          type: 'pool',
          maxAmount: formatSBTC(Number(userInfo.amount))
        });
      }
    } catch (error) {
      console.error('Error fetching user stake:', error);
    }
  };

  const handlePoolClaim = async (poolId: number) => {
    await claimRewards(
      process.env.NEXT_PUBLIC_STAKING_POOL_CONTRACT!,
      poolId,
      (data) => {
        setTransactionModal({
          isOpen: true,
          txId: data.txId,
          title: 'Claim Rewards',
          description: 'Your reward claim transaction has been submitted.'
        });
      }
    );
  };

  const handleVaultDeposit = (vaultId: number) => {
    setDepositModal({ isOpen: true, poolId: vaultId, type: 'vault' });
  };

  const handleVaultWithdraw = async (vaultId: number) => {
    if (!userAddress) return;

    try {
      const position = await stacksApi.getUserVaultPosition(vaultId, userAddress);
      if (position && position.shares) {
        setWithdrawModal({
          isOpen: true,
          poolId: vaultId,
          type: 'vault',
          maxAmount: formatSBTC(Number(position.shares))
        });
      }
    } catch (error) {
      console.error('Error fetching vault position:', error);
    }
  };

  const handleVaultHarvest = async (vaultId: number) => {
    await harvestVault(
      process.env.NEXT_PUBLIC_VAULT_COMPOUNDER_CONTRACT!,
      vaultId,
      (data) => {
        setTransactionModal({
          isOpen: true,
          txId: data.txId,
          title: 'Harvest Vault',
          description: 'Your harvest transaction has been submitted.'
        });
      }
    );
  };

  const handleDepositSubmit = async (amount: string) => {
    const amountBigInt = parseSBTC(amount);

    if (depositModal.type === 'pool') {
      await depositToPool(
        process.env.NEXT_PUBLIC_STAKING_POOL_CONTRACT!,
        depositModal.poolId!,
        amountBigInt,
        (data) => {
          setTransactionModal({
            isOpen: true,
            txId: data.txId,
            title: 'Pool Deposit',
            description: `Your deposit of ${amount} sBTC has been submitted.`
          });
        }
      );
    } else {
      await depositToVault(
        process.env.NEXT_PUBLIC_VAULT_COMPOUNDER_CONTRACT!,
        depositModal.poolId!,
        amountBigInt,
        (data) => {
          setTransactionModal({
            isOpen: true,
            txId: data.txId,
            title: 'Vault Deposit',
            description: `Your deposit of ${amount} sBTC has been submitted.`
          });
        }
      );
    }
  };

  const handleWithdrawSubmit = async (amount: string, isEarly?: boolean) => {
    const amountBigInt = parseSBTC(amount);

    if (withdrawModal.type === 'pool') {
      const withdrawFn = isEarly ? withdrawEarlyFromPool : withdrawFromPool;
      await withdrawFn(
        process.env.NEXT_PUBLIC_STAKING_POOL_CONTRACT!,
        withdrawModal.poolId!,
        amountBigInt,
        (data) => {
          setTransactionModal({
            isOpen: true,
            txId: data.txId,
            title: isEarly ? 'Early Withdrawal' : 'Pool Withdrawal',
            description: `Your withdrawal of ${amount} sBTC has been submitted.`
          });
        }
      );
    } else {
      await withdrawFromVault(
        process.env.NEXT_PUBLIC_VAULT_COMPOUNDER_CONTRACT!,
        withdrawModal.poolId!,
        amountBigInt,
        (data) => {
          setTransactionModal({
            isOpen: true,
            txId: data.txId,
            title: 'Vault Withdrawal',
            description: `Your withdrawal of ${amount} shares has been submitted.`
          });
        }
      );
    }
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="glass border-b border-white/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center gap-4">
              <div className="relative">
                <TrendingUp className="text-white animate-float" size={32} />
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
              </div>
              <div>
                <h1 className="text-2xl font-bold gradient-text">sBTC Yield Farming</h1>
                <p className="text-sm text-white/80">Maximize Your DeFi Returns</p>
              </div>
            </div>
            <WalletConnect />
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative py-24 overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-800"></div>
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="absolute top-0 left-0 w-full h-full">
          <div className="absolute top-20 left-10 w-72 h-72 bg-blue-400/20 rounded-full blur-3xl animate-float"></div>
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-400/20 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }}></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-indigo-400/20 rounded-full blur-3xl animate-float" style={{ animationDelay: '4s' }}></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="animate-fade-in">
            <h2 className="text-5xl md:text-6xl font-bold mb-6 text-white">
              Maximize Your{' '}
              <span className="gradient-text-primary">sBTC Yields</span>
            </h2>
            <p className="text-xl md:text-2xl text-white/90 mb-12 max-w-3xl mx-auto leading-relaxed">
              Stake your sBTC across multiple risk-adjusted pools and auto-compounding vaults for maximum returns
            </p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto animate-slide-in">
            <div className="glass rounded-2xl p-6 hover:scale-105 transition-transform duration-300">
              <div className="flex items-center justify-center mb-3">
                <div className="p-3 bg-blue-500/20 rounded-full">
                  <Shield size={28} className="text-blue-300" />
                </div>
              </div>
              <div className="text-3xl font-bold text-white mb-1">{poolCount}</div>
              <div className="text-sm text-white/80 font-medium">Active Pools</div>
            </div>

            <div className="glass rounded-2xl p-6 hover:scale-105 transition-transform duration-300">
              <div className="flex items-center justify-center mb-3">
                <div className="p-3 bg-purple-500/20 rounded-full">
                  <Vault size={28} className="text-purple-300" />
                </div>
              </div>
              <div className="text-3xl font-bold text-white mb-1">{vaultCount}</div>
              <div className="text-sm text-white/80 font-medium">Auto-Compound Vaults</div>
            </div>

            <div className="glass rounded-2xl p-6 hover:scale-105 transition-transform duration-300">
              <div className="flex items-center justify-center mb-3">
                <div className="p-3 bg-green-500/20 rounded-full">
                  <DollarSign size={28} className="text-green-300" />
                </div>
              </div>
              <div className="text-3xl font-bold text-white mb-1">{totalSupply}</div>
              <div className="text-sm text-white/80 font-medium">Total sBTC Supply</div>
            </div>

          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Tab Navigation */}
        <div className="flex space-x-2 glass p-2 rounded-2xl mb-12 max-w-lg mx-auto">
          <button
            onClick={() => setActiveTab('pools')}
            className={`flex-1 py-3 px-6 rounded-xl text-sm font-semibold transition-all duration-300 flex items-center justify-center gap-2 ${activeTab === 'pools'
                ? 'bg-white text-gray-900 shadow-lg transform scale-105'
                : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
          >
            <Shield size={18} />
            Staking Pools
          </button>
          <button
            onClick={() => setActiveTab('vaults')}
            className={`flex-1 py-3 px-6 rounded-xl text-sm font-semibold transition-all duration-300 flex items-center justify-center gap-2 ${activeTab === 'vaults'
                ? 'bg-white text-gray-900 shadow-lg transform scale-105'
                : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
          >
            <Vault size={18} />
            Auto-Compound Vaults
          </button>
        </div>

        {/* Admin Panel */}
        {isClient && isAdmin && (
          <div className="mb-12">
            <AdminPanel isAdmin={isAdmin} />
          </div>
        )}

        {/* Content */}
        {activeTab === 'pools' && (
          <div className="animate-fade-in">
            <div className="mb-8 text-center">
              <h2 className="text-4xl font-bold text-white mb-4">Staking Pools</h2>
              <p className="text-xl text-white/80 max-w-2xl mx-auto">
                Choose from different risk profiles to match your investment strategy and maximize your sBTC returns
              </p>
              {poolCount === 0 && (
                <div className="mt-8 glass rounded-2xl p-8 max-w-4xl mx-auto">
                  <div className="text-center">
                    <div className="w-16 h-16 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                      <TrendingUp className="text-white" size={32} />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-4">No Pools Created Yet</h3>
                    <p className="text-white/80 mb-6 max-w-2xl mx-auto">
                      The smart contracts are deployed but no staking pools have been created yet.
                      You need to create initial pools to start yield farming.
                    </p>

                    <div className="bg-white/10 rounded-xl p-6 mb-6">
                      <h4 className="text-lg font-semibold text-white mb-4">Quick Setup Options:</h4>
                      <div className="grid md:grid-cols-2 gap-4 text-left">
                        <div className="bg-white/5 rounded-lg p-4">
                          <h5 className="font-semibold text-white mb-2">🚀 Automated Setup (Recommended)</h5>
                          <p className="text-white/70 text-sm mb-3">Run the setup script to create pools automatically:</p>
                          <code className="bg-black/20 text-green-300 px-2 py-1 rounded text-xs block">
                            node create-initial-pools.js
                          </code>
                        </div>
                        <div className="bg-white/5 rounded-lg p-4">
                          <h5 className="font-semibold text-white mb-2">🔧 Manual Setup</h5>
                          <p className="text-white/70 text-sm mb-3">Use Hiro Platform to create pools manually:</p>
                          <a
                            href="https://platform.hiro.so/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-300 hover:text-blue-200 text-sm underline"
                          >
                            Open Hiro Platform →
                          </a>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gradient-to-r from-green-500/20 to-blue-500/20 rounded-xl p-6 border border-green-500/30">
                      <h4 className="text-lg font-semibold text-white mb-3">📋 What Will Be Created:</h4>
                      <div className="grid md:grid-cols-3 gap-4 text-sm">
                        <div className="text-center">
                          <div className="w-8 h-8 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-2">
                            <Shield className="text-green-300" size={16} />
                          </div>
                          <div className="font-semibold text-white">Conservative</div>
                          <div className="text-white/70">5% APR • 7 days</div>
                        </div>
                        <div className="text-center">
                          <div className="w-8 h-8 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto mb-2">
                            <TrendingUp className="text-yellow-300" size={16} />
                          </div>
                          <div className="font-semibold text-white">Moderate</div>
                          <div className="text-white/70">8% APR • 14 days</div>
                        </div>
                        <div className="text-center">
                          <div className="w-8 h-8 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-2">
                            <Zap className="text-red-300" size={16} />
                          </div>
                          <div className="font-semibold text-white">Aggressive</div>
                          <div className="text-white/70">15% APR • 30 days</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {Array.from({ length: Math.max(poolCount, 3) }, (_, i) => (
                <div key={i + 1} className="animate-slide-in" style={{ animationDelay: `${i * 0.1}s` }}>
                  <PoolCard
                    poolId={i + 1}
                    onDeposit={handlePoolDeposit}
                    onWithdraw={handlePoolWithdraw}
                    onClaim={handlePoolClaim}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'vaults' && (
          <div className="animate-fade-in">
            <div className="mb-8 text-center">
              <h2 className="text-4xl font-bold text-white mb-4">Auto-Compound Vaults</h2>
              <p className="text-xl text-white/80 max-w-2xl mx-auto">
                Set and forget - your rewards are automatically reinvested for maximum yields
              </p>
              {vaultCount === 0 && (
                <div className="mt-8 glass rounded-2xl p-8 max-w-4xl mx-auto">
                  <div className="text-center">
                    <div className="w-16 h-16 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Vault className="text-white" size={32} />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-4">No Vaults Created Yet</h3>
                    <p className="text-white/80 mb-6 max-w-2xl mx-auto">
                      Auto-compound vaults haven't been created yet. These vaults automatically reinvest your rewards for maximum yields.
                    </p>

                    <div className="bg-white/10 rounded-xl p-6 mb-6">
                      <h4 className="text-lg font-semibold text-white mb-4">Vault Creation:</h4>
                      <div className="text-left">
                        <p className="text-white/70 mb-4">
                          Vaults are created after pools are set up. Each vault is linked to a specific staking pool and automatically compounds rewards.
                        </p>
                        <div className="bg-purple-500/20 rounded-lg p-4 border border-purple-500/30">
                          <h5 className="font-semibold text-white mb-2">🔗 Vault Features:</h5>
                          <ul className="text-white/70 text-sm space-y-1">
                            <li>• Automatic reward reinvestment</li>
                            <li>• Professional management</li>
                            <li>• Higher potential returns</li>
                            <li>• Set-and-forget strategy</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {Array.from({ length: Math.max(vaultCount, 3) }, (_, i) => (
                <div key={i + 1} className="animate-slide-in" style={{ animationDelay: `${i * 0.1}s` }}>
                  <VaultCard
                    vaultId={i + 1}
                    onDeposit={handleVaultDeposit}
                    onWithdraw={handleVaultWithdraw}
                    onHarvest={handleVaultHarvest}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Modals */}
      <DepositModal
        isOpen={depositModal.isOpen}
        onClose={() => setDepositModal({ ...depositModal, isOpen: false })}
        poolId={depositModal.poolId}
        type={depositModal.type}
        onSubmit={handleDepositSubmit}
      />

      <WithdrawModal
        isOpen={withdrawModal.isOpen}
        onClose={() => setWithdrawModal({ ...withdrawModal, isOpen: false })}
        poolId={withdrawModal.poolId}
        type={withdrawModal.type}
        maxAmount={withdrawModal.maxAmount}
        onSubmit={handleWithdrawSubmit}
      />

      <TransactionModal
        isOpen={transactionModal.isOpen}
        onClose={() => setTransactionModal({ ...transactionModal, isOpen: false })}
        txId={transactionModal.txId}
        title={transactionModal.title}
        description={transactionModal.description}
      />

      {/* Footer */}
      <footer className="glass border-t border-white/20 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center">
            <div className="mb-6">
              <div className="flex items-center justify-center gap-3 mb-4">
                <TrendingUp className="text-white" size={24} />
                <h3 className="text-xl font-bold text-white">sBTC Yield Farming</h3>
              </div>
              <p className="text-white/80 max-w-2xl mx-auto">
                A production-ready decentralized yield farming platform built on the Stacks blockchain
              </p>
            </div>

            <div className="border-t border-white/20 pt-6">
              <p className="text-white/70 mb-2">
                ⚠️ This software is experimental and not yet audited. Use at your own risk.
              </p>
              <p className="text-sm text-white/60">
                Built on Stacks blockchain with sBTC • Powered by DeFi innovation
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}