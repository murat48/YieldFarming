import { AppConfig, UserSession, openContractCall, FinishedTxData } from '@stacks/connect';
import { getNetwork } from './config';
import { 
  AnchorMode,
  PostConditionMode,
  standardPrincipalCV,
  uintCV,
  noneCV,
  ClarityValue
} from '@stacks/transactions';

// App configuration for Stacks Connect
const appConfig = new AppConfig(['store_write', 'publish_data']);
export const userSession = new UserSession({ appConfig });

// Wallet connection
export const connectWallet = () => {
  // Simple approach: use window-based detection
  if (typeof window === 'undefined') {
    console.error('Cannot connect wallet on server side');
    return;
  }
  
  // Check if wallet is available
  if (!(window as any).StacksProvider && !(window as any).HiroWalletProvider) {
    alert('No Stacks wallet detected. Please install Hiro Wallet or Xverse.');
    return;
  }
  
  // Use the authenticate method which is more stable
  import('@stacks/connect').then((stacksConnect) => {
    if (stacksConnect.authenticate) {
      stacksConnect.authenticate({
        appDetails: {
          name: 'sBTC Yield Farming',
          icon: window.location.origin + '/favicon.ico',
        },
        redirectTo: '/',
        onFinish: () => {
          console.log('Wallet connected successfully');
          window.location.reload();
        },
        userSession,
      });
    } else if (stacksConnect.showConnect) {
      stacksConnect.showConnect({
        appDetails: {
          name: 'sBTC Yield Farming',
          icon: window.location.origin + '/favicon.ico',
        },
        redirectTo: '/',
        onFinish: () => {
          console.log('Wallet connected successfully');
          window.location.reload();
        },
        onCancel: () => {
          console.log('Wallet connection cancelled');
        },
        userSession,
      });
    } else {
      console.error('Neither authenticate nor showConnect available');
      alert('Wallet connection method not available. Please check your wallet extension.');
    }
  }).catch((error) => {
    console.error('Error importing @stacks/connect:', error);
    alert('Error loading wallet connection. Please refresh the page and try again.');
  });
};

// Wallet utilities
export const isWalletConnected = () => {
  return userSession.isUserSignedIn();
};

export const getUserAddress = () => {
  if (!isWalletConnected()) return null;
  return userSession.loadUserData().profile.stxAddress.testnet;
};

export const disconnectWallet = () => {
  userSession.signUserOut('/');
};

// Contract interaction helpers
interface ContractCallOptions {
  contractAddress: string;
  contractName: string;
  functionName: string;
  functionArgs: ClarityValue[];
  onFinish?: (data: FinishedTxData) => void;
  onCancel?: () => void;
}

export const callContract = async ({
  contractAddress,
  contractName,
  functionName,
  functionArgs,
  onFinish,
  onCancel
}: ContractCallOptions) => {
  if (!isWalletConnected()) {
    throw new Error('Wallet not connected');
  }

  const [address, name] = contractAddress.includes('.') 
    ? contractAddress.split('.')
    : [contractAddress, contractName];

  const network = await getNetwork();

  openContractCall({
    network,
    anchorMode: AnchorMode.Any,
    contractAddress: address,
    contractName: name,
    functionName,
    functionArgs,
    postConditionMode: PostConditionMode.Allow,
    onFinish: (data) => {
      console.log('Transaction submitted:', data);
      onFinish?.(data);
    },
    onCancel: () => {
      console.log('Transaction cancelled');
      onCancel?.();
    },
  });
};

// Specific contract call functions
export const depositToPool = async (
  contractAddress: string,
  poolId: number,
  amount: bigint,
  onFinish?: (data: FinishedTxData) => void,
  onCancel?: () => void
) => {
  await callContract({
    contractAddress,
    contractName: 'staking-pool',
    functionName: 'deposit',
    functionArgs: [uintCV(poolId), uintCV(amount)],
    onFinish,
    onCancel,
  });
};

export const withdrawFromPool = async (
  contractAddress: string,
  poolId: number,
  amount: bigint,
  onFinish?: (data: FinishedTxData) => void,
  onCancel?: () => void
) => {
  await callContract({
    contractAddress,
    contractName: 'staking-pool',
    functionName: 'withdraw',
    functionArgs: [uintCV(poolId), uintCV(amount)],
    onFinish,
    onCancel,
  });
};

export const withdrawEarlyFromPool = async (
  contractAddress: string,
  poolId: number,
  amount: bigint,
  onFinish?: (data: FinishedTxData) => void,
  onCancel?: () => void
) => {
  await callContract({
    contractAddress,
    contractName: 'staking-pool',
    functionName: 'withdraw-early',
    functionArgs: [uintCV(poolId), uintCV(amount)],
    onFinish,
    onCancel,
  });
};

export const claimRewards = async (
  contractAddress: string,
  poolId: number,
  onFinish?: (data: FinishedTxData) => void,
  onCancel?: () => void
) => {
  await callContract({
    contractAddress,
    contractName: 'staking-pool',
    functionName: 'claim-rewards',
    functionArgs: [uintCV(poolId)],
    onFinish,
    onCancel,
  });
};

export const depositToVault = async (
  contractAddress: string,
  vaultId: number,
  amount: bigint,
  onFinish?: (data: FinishedTxData) => void,
  onCancel?: () => void
) => {
  await callContract({
    contractAddress,
    contractName: 'vault-compounder',
    functionName: 'deposit-vault',
    functionArgs: [uintCV(vaultId), uintCV(amount)],
    onFinish,
    onCancel,
  });
};

export const withdrawFromVault = async (
  contractAddress: string,
  vaultId: number,
  shares: bigint,
  onFinish?: (data: FinishedTxData) => void,
  onCancel?: () => void
) => {
  await callContract({
    contractAddress,
    contractName: 'vault-compounder',
    functionName: 'withdraw-vault',
    functionArgs: [uintCV(vaultId), uintCV(shares)],
    onFinish,
    onCancel,
  });
};

export const harvestVault = async (
  contractAddress: string,
  vaultId: number,
  onFinish?: (data: FinishedTxData) => void,
  onCancel?: () => void
) => {
  await callContract({
    contractAddress,
    contractName: 'vault-compounder',
    functionName: 'harvest',
    functionArgs: [uintCV(vaultId)],
    onFinish,
    onCancel,
  });
};

export const transferSBTC = async (
  contractAddress: string,
  amount: bigint,
  recipient: string,
  onFinish?: (data: FinishedTxData) => void,
  onCancel?: () => void
) => {
  const senderAddress = getUserAddress();
  if (!senderAddress) throw new Error('Wallet not connected');

  await callContract({
    contractAddress,
    contractName: 'sbtc-token',
    functionName: 'transfer',
    functionArgs: [
      uintCV(amount),
      standardPrincipalCV(senderAddress),
      standardPrincipalCV(recipient),
      noneCV()
    ],
    onFinish,
    onCancel,
  });
};

// ============ ADMIN FUNCTIONS ============

// Admin: Create Staking Pool
export const createStakingPool = async (
  tokenContract: string,
  riskProfile: number,
  rewardRate: bigint,
  minStake: bigint,
  maxStakePerUser: bigint,
  feePercent: bigint,
  depositLockPeriod: bigint,
  onFinish?: (data: FinishedTxData) => void,
  onCancel?: () => void
) => {
  const contractAddress = process.env.NEXT_PUBLIC_STAKING_POOL_CONTRACT || 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.staking-poolv2';
  
  // Extract address from contract identifier if it includes contract name
  const tokenAddress = tokenContract.includes('.') ? tokenContract.split('.')[0] : tokenContract;
  
  await callContract({
    contractAddress,
    contractName: 'staking-poolv2',
    functionName: 'create-pool',
    functionArgs: [
      standardPrincipalCV(tokenAddress),
      uintCV(riskProfile),
      uintCV(rewardRate),
      uintCV(minStake),
      uintCV(maxStakePerUser),
      uintCV(feePercent),
      uintCV(depositLockPeriod)
    ],
    onFinish,
    onCancel,
  });
};

// Admin: Create Vault
export const createVault = async (
  name: string,
  underlyingPoolId: number,
  tokenContract: string,
  minDeposit: bigint,
  managementFee: bigint,
  performanceFee: bigint,
  harvestReward: bigint,
  onFinish?: (data: FinishedTxData) => void,
  onCancel?: () => void
) => {
  const contractAddress = process.env.NEXT_PUBLIC_VAULT_COMPOUNDER_CONTRACT || 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.vault-compounderv2';
  
  // Extract address from contract identifier if it includes contract name
  const tokenAddress = tokenContract.includes('.') ? tokenContract.split('.')[0] : tokenContract;
  
  await callContract({
    contractAddress,
    contractName: 'vault-compounderv2',
    functionName: 'create-vault',
    functionArgs: [
      {
        type: 'ascii',
        value: name
      } as ClarityValue,
      uintCV(underlyingPoolId),
      standardPrincipalCV(tokenAddress),
      uintCV(minDeposit),
      uintCV(managementFee),
      uintCV(performanceFee),
      uintCV(harvestReward)
    ],
    onFinish,
    onCancel,
  });
};

// Admin: Set Reward Token
export const setRewardToken = async (
  tokenContract: string,
  onFinish?: (data: FinishedTxData) => void,
  onCancel?: () => void
) => {
  const contractAddress = process.env.NEXT_PUBLIC_REWARDS_DISTRIBUTOR_CONTRACT || 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.rewards-distributorv2';
  
  // Extract address from contract identifier if it includes contract name
  const tokenAddress = tokenContract.includes('.') ? tokenContract.split('.')[0] : tokenContract;
  
  await callContract({
    contractAddress,
    contractName: 'rewards-distributorv2',
    functionName: 'set-reward-token',
    functionArgs: [
      standardPrincipalCV(tokenAddress)
    ],
    onFinish,
    onCancel,
  });
};

// Admin: Fund Rewards
export const fundRewards = async (
  amount: bigint,
  onFinish?: (data: FinishedTxData) => void,
  onCancel?: () => void
) => {
  const contractAddress = process.env.NEXT_PUBLIC_REWARDS_DISTRIBUTOR_CONTRACT || 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.rewards-distributorv2';
  
  await callContract({
    contractAddress,
    contractName: 'rewards-distributorv2',
    functionName: 'fund-rewards',
    functionArgs: [
      uintCV(amount)
    ],
    onFinish,
    onCancel,
  });
};

// Admin: Set Pool Reward Rate
export const setPoolRewardRate = async (
  poolId: number,
  rewardRate: bigint,
  allocationWeight: number,
  onFinish?: (data: FinishedTxData) => void,
  onCancel?: () => void
) => {
  const contractAddress = process.env.NEXT_PUBLIC_REWARDS_DISTRIBUTOR_CONTRACT || 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.rewards-distributorv2';
  
  await callContract({
    contractAddress,
    contractName: 'rewards-distributorv2',
    functionName: 'set-pool-reward-rate',
    functionArgs: [
      uintCV(poolId),
      uintCV(rewardRate),
      uintCV(allocationWeight)
    ],
    onFinish,
    onCancel,
  });
};

// Admin: Authorize Distributor
export const authorizeDistributor = async (
  distributorContract: string,
  onFinish?: (data: FinishedTxData) => void,
  onCancel?: () => void
) => {
  const contractAddress = process.env.NEXT_PUBLIC_REWARDS_DISTRIBUTOR_CONTRACT || 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.rewards-distributorv2';
  
  // Extract address from contract identifier if it includes contract name
  const distributorAddress = distributorContract.includes('.') ? distributorContract.split('.')[0] : distributorContract;
  
  await callContract({
    contractAddress,
    contractName: 'rewards-distributorv2',
    functionName: 'authorize-distributor',
    functionArgs: [
      standardPrincipalCV(distributorAddress)
    ],
    onFinish,
    onCancel,
  });
};

// Admin: Mint sBTC (for testing)
export const mintSBTC = async (
  amount: bigint,
  recipient: string,
  onFinish?: (data: FinishedTxData) => void,
  onCancel?: () => void
) => {
  const contractAddress = process.env.NEXT_PUBLIC_SBTC_TOKEN_CONTRACT || 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.sbtc-tokenv2';
  
  await callContract({
    contractAddress,
    contractName: 'sbtc-tokenv2',
    functionName: 'mint',
    functionArgs: [
      uintCV(amount),
      standardPrincipalCV(recipient)
    ],
    onFinish,
    onCancel,
  });
};
