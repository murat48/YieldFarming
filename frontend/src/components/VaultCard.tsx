'use client';

import { useState, useEffect } from 'react';
import { Vault, TrendingUp, Clock, DollarSign, Zap } from 'lucide-react';
import { formatSBTC, formatFee, SCALING_FACTOR } from '@/lib/stacks/config';
import { stacksApi } from '@/lib/stacks/api';
import { getUserAddress } from '@/lib/stacks/wallet';

interface VaultData {
  name: string;
  'underlying-pool-id': number;
  'token-contract': string;
  'min-deposit': number;
  'management-fee': number;
  'performance-fee': number;
  'total-assets': number;
  'total-shares': number;
  'last-harvest': number;
  'harvest-reward': number;
  active: boolean;
  'created-at': number;
}

interface UserPositionData {
  shares: number;
  'last-deposit-block': number;
  'total-deposited': number;
  'total-withdrawn': number;
}

interface VaultPerformanceData {
  'total-harvests': number;
  'total-rewards-compounded': number;
  'highest-share-price': number;
  'total-fees-collected': number;
}

interface VaultCardProps {
  vaultId: number;
  onDeposit: (vaultId: number) => void;
  onWithdraw: (vaultId: number) => void;
  onHarvest: (vaultId: number) => void;
}

export default function VaultCard({ vaultId, onDeposit, onWithdraw, onHarvest }: VaultCardProps) {
  const [vaultData, setVaultData] = useState<VaultData | null>(null);
  const [userPosition, setUserPosition] = useState<UserPositionData | null>(null);
  const [userBalance, setUserBalance] = useState<number>(0);
  const [sharePrice, setSharePrice] = useState<number>(SCALING_FACTOR);
  const [performance, setPerformance] = useState<VaultPerformanceData | null>(null);
  const [harvestReady, setHarvestReady] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);

  const userAddress = getUserAddress();

  useEffect(() => {
    const fetchVaultData = async () => {
      try {
        setLoading(true);
        
        // Fetch vault info
        try {
          const vaultInfo = await stacksApi.getVaultInfo(vaultId);
          if (vaultInfo && vaultInfo !== null) {
            setVaultData(vaultInfo);
          } else {
            // Vault doesn't exist yet
            setVaultData(null);
          }
        } catch (error) {
          console.warn(`Vault ${vaultId} info not available (contract may not be deployed):`, error);
          setVaultData(null);
        }

        try {
          // Fetch share price
          const price = await stacksApi.getVaultSharePrice(vaultId);
          setSharePrice(Number(price));
        } catch (error) {
          console.warn(`Vault ${vaultId} share price not available:`, error);
        }

        try {
          // Fetch performance data
          const perfData = await stacksApi.getVaultPerformance(vaultId);
          if (perfData) {
            setPerformance(perfData);
          }
        } catch (error) {
          console.warn(`Vault ${vaultId} performance data not available:`, error);
        }

        try {
          // Check if harvest is ready
          const isReady = await stacksApi.isHarvestReady(vaultId);
          setHarvestReady(isReady);
        } catch (error) {
          console.warn(`Vault ${vaultId} harvest status not available:`, error);
        }

        // Fetch user position if wallet connected
        if (userAddress) {
          try {
            const position = await stacksApi.getUserVaultPosition(vaultId, userAddress);
            if (position && position !== null) {
              setUserPosition(position);
            }
          } catch (error) {
            console.warn(`User position for vault ${vaultId} not available:`, error);
            setUserPosition(null);
          }

          try {
            const balance = await stacksApi.getUserVaultBalance(vaultId, userAddress);
            setUserBalance(Number(balance) || 0);
          } catch (error) {
            console.warn(`User balance for vault ${vaultId} not available:`, error);
            setUserBalance(0);
          }
        }
      } catch (error) {
        console.error('Error fetching vault data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchVaultData();
  }, [vaultId, userAddress]);

  if (loading) {
    return (
      <div className="card p-8 animate-pulse">
        <div className="h-8 skeleton rounded-lg mb-6"></div>
        <div className="space-y-4">
          <div className="h-4 skeleton rounded"></div>
          <div className="h-4 skeleton rounded w-3/4"></div>
          <div className="h-4 skeleton rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  if (!vaultData) {
    return (
      <div className="card p-8">
        <div className="text-center text-gray-500">
          <p>Vault not found</p>
        </div>
      </div>
    );
  }

  const hasUserPosition = userPosition && userPosition.shares > 0;
  const currentSharePrice = sharePrice / SCALING_FACTOR;

  return (
    <div className="card p-8 group">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 group-hover:scale-110 transition-transform duration-300">
            <Vault className="text-purple-600" size={24} />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900 mb-1">
              {vaultData.name}
            </h3>
            <div className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 border border-purple-200">
              Vault #{vaultId} • Pool #{vaultData['underlying-pool-id']}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {harvestReady && (
            <div className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800 border border-green-200 animate-pulse">
              Harvest Ready
            </div>
          )}
          <div className={`px-4 py-2 rounded-full text-sm font-semibold ${
            vaultData.active 
              ? 'bg-green-100 text-green-800 border border-green-200' 
              : 'bg-red-100 text-red-800 border border-red-200'
          }`}>
            {vaultData.active ? 'Active' : 'Paused'}
          </div>
        </div>
      </div>

      {/* Vault Stats */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 border border-purple-200">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={18} className="text-purple-600" />
            <span className="text-sm font-semibold text-purple-700">Share Price</span>
          </div>
          <p className="text-2xl font-bold text-purple-900">
            {currentSharePrice.toFixed(4)} sBTC
          </p>
        </div>
        
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 border border-green-200">
          <div className="flex items-center gap-2 mb-2">
            <DollarSign size={18} className="text-green-600" />
            <span className="text-sm font-semibold text-green-700">Total Assets</span>
          </div>
          <p className="text-xl font-bold text-green-900">
            {formatSBTC(vaultData['total-assets'])} sBTC
          </p>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-4 border border-orange-200">
          <div className="flex items-center gap-2 mb-2">
            <Clock size={18} className="text-orange-600" />
            <span className="text-sm font-semibold text-orange-700">Management Fee</span>
          </div>
          <p className="text-lg font-bold text-orange-900">
            {formatFee(vaultData['management-fee'])} / year
          </p>
        </div>

        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200">
          <div className="flex items-center gap-2 mb-2">
            <Zap size={18} className="text-blue-600" />
            <span className="text-sm font-semibold text-blue-700">Performance Fee</span>
          </div>
          <p className="text-lg font-bold text-blue-900">
            {formatFee(vaultData['performance-fee'])}
          </p>
        </div>
      </div>

      {/* Performance Stats */}
      {performance && (
        <div className="border-t border-gray-200 pt-6 mb-6">
          <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
            Performance
          </h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg p-4">
              <p className="text-sm font-medium text-gray-600 mb-1">Total Harvests</p>
              <p className="text-xl font-bold text-gray-900">
                {performance['total-harvests']}
              </p>
            </div>
            <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-lg p-4">
              <p className="text-sm font-medium text-gray-600 mb-1">Rewards Compounded</p>
              <p className="text-xl font-bold text-green-600">
                {formatSBTC(performance['total-rewards-compounded'])} sBTC
              </p>
            </div>
          </div>
        </div>
      )}

      {/* User Position */}
      {userAddress && (
        <div className="border-t border-gray-200 pt-6 mb-6">
          <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
            Your Position
          </h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg p-4">
              <p className="text-sm font-medium text-gray-600 mb-1">Your Shares</p>
              <p className="text-xl font-bold text-gray-900">
                {hasUserPosition ? formatSBTC(userPosition!.shares) : '0.00'}
              </p>
            </div>
            <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-lg p-4">
              <p className="text-sm font-medium text-gray-600 mb-1">Current Value</p>
              <p className="text-xl font-bold text-green-600">
                {formatSBTC(userBalance)} sBTC
              </p>
            </div>
          </div>
          
          {hasUserPosition && userPosition && (
            <div className="mt-4 pt-4 border-t border-gray-200 grid grid-cols-2 gap-4">
              <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-4">
                <p className="text-sm font-medium text-gray-600 mb-1">Total Deposited</p>
                <p className="text-lg font-bold text-blue-900">
                  {formatSBTC(userPosition['total-deposited'])} sBTC
                </p>
              </div>
              <div className="bg-gradient-to-r from-orange-50 to-orange-100 rounded-lg p-4">
                <p className="text-sm font-medium text-gray-600 mb-1">Total Withdrawn</p>
                <p className="text-lg font-bold text-orange-900">
                  {formatSBTC(userPosition['total-withdrawn'])} sBTC
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Action Buttons */}
      {userAddress && vaultData.active && (
        <div className="flex gap-3">
          <button
            onClick={() => onDeposit(vaultId)}
            className="btn-secondary flex-1 py-3 px-6 text-base font-semibold"
          >
            Deposit
          </button>
          
          {hasUserPosition && (
            <button
              onClick={() => onWithdraw(vaultId)}
              className="flex-1 bg-gray-600 text-white py-3 px-6 rounded-xl hover:bg-gray-700 transition-all duration-300 font-semibold hover:scale-105"
            >
              Withdraw
            </button>
          )}
          
          {harvestReady && (
            <button
              onClick={() => onHarvest(vaultId)}
              className="btn-primary flex-1 py-3 px-6 text-base font-semibold flex items-center justify-center gap-2 animate-glow"
            >
              <Zap size={18} />
              Harvest
            </button>
          )}
        </div>
      )}

      {!userAddress && (
        <div className="text-center py-6">
          <div className="bg-gray-100 rounded-xl p-4">
            <p className="text-gray-600 font-medium">Connect your wallet to interact with this vault</p>
          </div>
        </div>
      )}

      {/* Min Deposit Info */}
      <div className="mt-6 text-center">
        <div className="bg-purple-50 rounded-lg p-3 border border-purple-200">
          <p className="text-sm text-purple-700 font-medium">
            Minimum deposit: {formatSBTC(vaultData['min-deposit'])} sBTC
          </p>
        </div>
      </div>
    </div>
  );
}
