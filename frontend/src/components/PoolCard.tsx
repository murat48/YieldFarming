'use client';

import { useState, useEffect } from 'react';
import { TrendingUp, Shield, Zap, Clock, DollarSign } from 'lucide-react';
import { formatSBTC, formatPercentage, formatFee, RISK_PROFILE_NAMES, RISK_PROFILES } from '@/lib/stacks/config';
import { stacksApi } from '@/lib/stacks/api';
import { getUserAddress } from '@/lib/stacks/wallet';

interface PoolData {
  'token-contract': string;
  'risk-profile': number;
  'reward-rate': number;
  'min-stake': number;
  'max-stake-per-user': number;
  'fee-percent': number;
  'deposit-lock-period': number;
  'total-staked': number;
  'total-rewards-distributed': number;
  active: boolean;
  'created-at': number;
}

interface UserStakeData {
  amount: number;
  'deposit-block': number;
  'last-reward-block': number;
  'reward-debt': number;
}

interface PoolCardProps {
  poolId: number;
  onDeposit: (poolId: number) => void;
  onWithdraw: (poolId: number) => void;
  onClaim: (poolId: number) => void;
}

export default function PoolCard({ poolId, onDeposit, onWithdraw, onClaim }: PoolCardProps) {
  const [poolData, setPoolData] = useState<PoolData | null>(null);
  const [userStake, setUserStake] = useState<UserStakeData | null>(null);
  const [pendingRewards, setPendingRewards] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  const userAddress = getUserAddress();

  useEffect(() => {
    const fetchPoolData = async () => {
      try {
        setLoading(true);
        
        // Fetch pool info
        try {
          const poolInfo = await stacksApi.getPoolInfo(poolId);
          console.log(`Pool ${poolId} received data:`, poolInfo);
          console.log(`Pool ${poolId} active field:`, poolInfo?.active);
          console.log(`Pool ${poolId} type of active:`, typeof poolInfo?.active);
          if (poolInfo && poolInfo !== null) {
            setPoolData(poolInfo);
          } else {
            // Pool doesn't exist yet
            setPoolData(null);
          }
        } catch (error) {
          console.warn(`Pool ${poolId} info not available (contract may not be deployed):`, error);
          setPoolData(null);
        }

        // Fetch user stake info if wallet connected
        if (userAddress) {
          try {
            const userInfo = await stacksApi.getUserStakeInfo(poolId, userAddress);
            if (userInfo && userInfo !== null) {
              setUserStake(userInfo);
            }
          } catch (error) {
            console.warn(`User stake info for pool ${poolId} not available:`, error);
            // Set default values when user info is not available
            setUserStake(null);
          }

          try {
            // Fetch pending rewards
            const rewards = await stacksApi.getPendingRewards(poolId, userAddress);
            setPendingRewards(Number(rewards) || 0);
          } catch (error) {
            console.warn(`Pending rewards for pool ${poolId} not available:`, error);
            setPendingRewards(0);
          }
        }
      } catch (error) {
        console.error('Error fetching pool data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPoolData();
  }, [poolId, userAddress]);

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

  if (!poolData) {
    return (
      <div className="card p-8">
        <div className="text-center text-gray-500">
          <p>Pool not found</p>
        </div>
      </div>
    );
  }

  const getRiskIcon = (riskProfile: number) => {
    switch (riskProfile) {
      case RISK_PROFILES.CONSERVATIVE:
        return <Shield className="text-green-600" size={20} />;
      case RISK_PROFILES.MODERATE:
        return <TrendingUp className="text-yellow-600" size={20} />;
      case RISK_PROFILES.AGGRESSIVE:
        return <Zap className="text-red-600" size={20} />;
      default:
        return <Shield className="text-gray-600" size={20} />;
    }
  };

  const getRiskColor = (riskProfile: number) => {
    switch (riskProfile) {
      case RISK_PROFILES.CONSERVATIVE:
        return 'text-green-600 bg-green-50';
      case RISK_PROFILES.MODERATE:
        return 'text-yellow-600 bg-yellow-50';
      case RISK_PROFILES.AGGRESSIVE:
        return 'text-red-600 bg-red-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  const hasUserStake = userStake && userStake.amount > 0;
  const hasPendingRewards = pendingRewards > 0;

  return (
    <div className="card p-8 group">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-full bg-gradient-to-br from-blue-500/20 to-purple-500/20 group-hover:scale-110 transition-transform duration-300">
            {getRiskIcon(poolData['risk-profile'])}
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900 mb-1">
              {RISK_PROFILE_NAMES[poolData['risk-profile'] as keyof typeof RISK_PROFILE_NAMES]} Pool
            </h3>
            <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${getRiskColor(poolData['risk-profile'])}`}>
              Pool #{poolId}
            </div>
          </div>
        </div>
        <div className={`px-4 py-2 rounded-full text-sm font-semibold ${
          (poolData.active as any) === true || (poolData.active as any) === '#t' || (poolData.active as any) === 1
            ? 'bg-green-100 text-green-800 border border-green-200'
            : 'bg-red-100 text-red-800 border border-red-200'
        }`}>
          {((poolData.active as any) === true || (poolData.active as any) === '#t' || (poolData.active as any) === 1) ? 'Active' : 'Paused'} (Debug: {JSON.stringify(poolData.active)})
        </div>
      </div>

      {/* Pool Stats */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={18} className="text-blue-600" />
            <span className="text-sm font-semibold text-blue-700">APR</span>
          </div>
          <p className="text-2xl font-bold text-blue-900">
            {formatPercentage(poolData['reward-rate'])}
          </p>
        </div>
        
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 border border-green-200">
          <div className="flex items-center gap-2 mb-2">
            <DollarSign size={18} className="text-green-600" />
            <span className="text-sm font-semibold text-green-700">Total Staked</span>
          </div>
          <p className="text-xl font-bold text-green-900">
            {formatSBTC(poolData['total-staked'])} sBTC
          </p>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-4 border border-orange-200">
          <div className="flex items-center gap-2 mb-2">
            <Clock size={18} className="text-orange-600" />
            <span className="text-sm font-semibold text-orange-700">Lock Period</span>
          </div>
          <p className="text-lg font-bold text-orange-900">
            {Math.floor(poolData['deposit-lock-period'] / 144)} days
          </p>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 border border-purple-200">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-semibold text-purple-700">Fee</span>
          </div>
          <p className="text-lg font-bold text-purple-900">
            {formatFee(poolData['fee-percent'])}
          </p>
        </div>
      </div>

      {/* User Position */}
      {userAddress && (
        <div className="border-t border-gray-200 pt-6 mb-6">
          <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
            Your Position
          </h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg p-4">
              <p className="text-sm font-medium text-gray-600 mb-1">Staked Amount</p>
              <p className="text-xl font-bold text-gray-900">
                {hasUserStake ? formatSBTC(userStake!.amount) : '0.00'} sBTC
              </p>
            </div>
            <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-lg p-4">
              <p className="text-sm font-medium text-gray-600 mb-1">Pending Rewards</p>
              <p className="text-xl font-bold text-green-600">
                {formatSBTC(pendingRewards)} sBTC
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      {userAddress && ((poolData.active as any) === true || (poolData.active as any) === '#t' || (poolData.active as any) === 1) && (
        <div className="flex gap-3">
          <button
            onClick={() => onDeposit(poolId)}
            className="btn-primary flex-1 py-3 px-6 text-base font-semibold"
          >
            Deposit
          </button>
          
          {hasUserStake && (
            <>
              <button
                onClick={() => onWithdraw(poolId)}
                className="flex-1 bg-gray-600 text-white py-3 px-6 rounded-xl hover:bg-gray-700 transition-all duration-300 font-semibold hover:scale-105"
              >
                Withdraw
              </button>
              
              {hasPendingRewards && (
                <button
                  onClick={() => onClaim(poolId)}
                  className="btn-secondary flex-1 py-3 px-6 text-base font-semibold"
                >
                  Claim
                </button>
              )}
            </>
          )}
        </div>
      )}

      {!userAddress && (
        <div className="text-center py-6">
          <div className="bg-gray-100 rounded-xl p-4">
            <p className="text-gray-600 font-medium">Connect your wallet to interact with this pool</p>
          </div>
        </div>
      )}
    </div>
  );
}
