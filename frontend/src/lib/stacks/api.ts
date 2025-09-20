import { STACKS_API_URL, CONTRACTS } from './config';
import {
  cvToJSON,
  hexToCV
} from '@stacks/transactions';

// API client for reading contract data
class StacksApi {
  private baseUrl: string;

  constructor(baseUrl: string = STACKS_API_URL) {
    this.baseUrl = baseUrl;
  }

  // Generic function to call read-only contract functions
  async callReadOnlyFunction(
    contractAddress: string,
    contractName: string,
    functionName: string,
    functionArgs: string[] = [],
    sender?: string
  ) {
    const [address, name] = contractAddress.includes('.')
      ? contractAddress.split('.')
      : [contractAddress, contractName];

    const url = `${this.baseUrl}/v2/contracts/call-read/${address}/${name}/${functionName}`;

    const body = {
      sender: sender || address,
      arguments: functionArgs,
    };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API call failed: ${response.status} ${response.statusText}. Response: ${errorText}`);
      }

      const data = await response.json();

      if (data.okay) {
        console.log('Raw hex result:', data.result);
        const cv = hexToCV(data.result);
        console.log('Decoded CV:', cv);
        
        // Manual parsing for better control
        let result;
        if (cv.type === 'some' && cv.value && cv.value.type === 'tuple') {
          console.log('Tuple data detected, manual parsing...');
          const tupleData = cv.value.value;
          const parsedData: any = {};
          
          // Parse each field manually
          for (const [key, value] of Object.entries(tupleData)) {
            const valueAny = value as any;
            if (valueAny.type === 'true') {
              parsedData[key] = true;
            } else if (valueAny.type === 'false') {
              parsedData[key] = false;
            } else if (valueAny.type === 'uint') {
              parsedData[key] = Number(valueAny.value);
            } else if (valueAny.type === 'int') {
              parsedData[key] = Number(valueAny.value);
            } else if (valueAny.type === 'address') {
              parsedData[key] = valueAny.value;
            } else if (valueAny.type === 'principal' || valueAny.type === 'contract') {
              parsedData[key] = valueAny.value;
            } else {
              // For other types, try to get value safely
              parsedData[key] = valueAny.value || value;
            }
          }
          
          result = { value: parsedData };
          console.log('Manually parsed result:', result);
        } else {
          result = cvToJSON(cv);
          console.log('cvToJSON result:', result);
        }
        
        return result;
      } else {
        throw new Error(`Contract call failed: ${data.cause}`);
      }
    } catch (error) {
      console.error('API call error:', error);
      // Return a fallback response instead of throwing to prevent crashes
      return { value: null };
    }
  }

  // sBTC Token functions
  async getSBTCBalance(address: string) {
    console.log(`Fetching sBTC balance for address: ${address}`);
    
    // Use Clarity literal format instead of hex
    const result = await this.callReadOnlyFunction(
      CONTRACTS.SBTC_TOKEN,
      'sbtc-tokenv2',
      'get-balance',
      [`'${address}`]
    );
    
    console.log(`sBTC balance result:`, result);
    console.log(`sBTC balance result.value:`, result?.value);
    console.log(`sBTC balance result.value type:`, typeof result?.value);
    
    // Handle different result formats
    if (result?.value) {
      if (typeof result.value === 'number') {
        console.log(`sBTC balance (number): ${result.value}`);
        return result.value;
      } else if (result.value.value !== undefined) {
        console.log(`sBTC balance (nested): ${result.value.value}`);
        return result.value.value;
      } else {
        console.log(`sBTC balance (direct): ${result.value}`);
        return result.value;
      }
    }
    
    console.log(`sBTC balance fallback: 0`);
    return 0;
  }

  async getSBTCTotalSupply() {
    const result = await this.callReadOnlyFunction(
      CONTRACTS.SBTC_TOKEN,
      'sbtc-tokenv2',
      'get-total-supply'
    );
    return result.value.value;
  }

  // Staking Pool functions
  async getPoolInfo(poolId: number) {
    console.log(`Fetching pool info for pool ${poolId}`);
    const result = await this.callReadOnlyFunction(
      CONTRACTS.STAKING_POOL,
      'staking-poolv2',
      'get-pool-info',
      [`0x01${poolId.toString(16).padStart(32, '0')}`]
    );
    console.log(`Pool ${poolId} API result:`, result);
    console.log(`Pool ${poolId} result.value:`, result?.value);
    console.log(`Pool ${poolId} result.value type:`, typeof result?.value);
    return result?.value || null;
  }

  async getUserStakeInfo(poolId: number, userAddress: string) {
    // Convert address to proper principal format
    let principalHex;
    if (userAddress.startsWith('ST') || userAddress.startsWith('SP')) {
      const version = userAddress.startsWith('ST') ? '1a' : '16';
      const hash160 = userAddress.slice(2);
      principalHex = `0x05${version}${hash160}`;
    } else {
      // Contract principal format
      principalHex = `0x06${Buffer.from(userAddress.split('.')[0]).toString('hex')}${Buffer.from(userAddress.split('.')[1]).toString('hex')}`;
    }

    const result = await this.callReadOnlyFunction(
      CONTRACTS.STAKING_POOL,
      'staking-poolv2',
      'get-user-info',
      [
        `0x01${poolId.toString(16).padStart(32, '0')}`,
        principalHex
      ]
    );
    return result?.value || null;
  }

  async getPendingRewards(poolId: number, userAddress: string) {
    // Convert address to proper principal format
    let principalHex;
    if (userAddress.startsWith('ST') || userAddress.startsWith('SP')) {
      const version = userAddress.startsWith('ST') ? '1a' : '16';
      const hash160 = userAddress.slice(2);
      principalHex = `0x05${version}${hash160}`;
    } else {
      // Contract principal format
      principalHex = `0x06${Buffer.from(userAddress.split('.')[0]).toString('hex')}${Buffer.from(userAddress.split('.')[1]).toString('hex')}`;
    }

    const result = await this.callReadOnlyFunction(
      CONTRACTS.STAKING_POOL,
      'staking-poolv2',
      'get-pending-rewards',
      [
        `0x01${poolId.toString(16).padStart(32, '0')}`,
        principalHex
      ]
    );
    return result?.value?.value || 0;
  }

  async getPoolCount() {
    const result = await this.callReadOnlyFunction(
      CONTRACTS.STAKING_POOL,
      'staking-poolv2',
      'get-pool-count'
    );
    return result?.value || 0;
  }

  // Vault Compounder functions
  async getVaultInfo(vaultId: number) {
    console.log(`Fetching vault info for vault ${vaultId}`);
    const result = await this.callReadOnlyFunction(
      CONTRACTS.VAULT_COMPOUNDER,
      'vault-compounderv2',
      'get-vault-info',
      [`u${vaultId}`]
    );
    console.log(`Vault ${vaultId} API result:`, result);
    return result?.value || null;
  }

  async getUserVaultPosition(vaultId: number, userAddress: string) {
    const result = await this.callReadOnlyFunction(
      CONTRACTS.VAULT_COMPOUNDER,
      'vault-compounderv2',
      'get-user-position',
      [`u${vaultId}`, `'${userAddress}`]
    );
    return result.value;
  }

  async getVaultSharePrice(vaultId: number) {
    const result = await this.callReadOnlyFunction(
      CONTRACTS.VAULT_COMPOUNDER,
      'vault-compounderv2',
      'calculate-share-price',
      [`u${vaultId}`]
    );
    return result.value.value;
  }

  async getUserVaultBalance(vaultId: number, userAddress: string) {
    const result = await this.callReadOnlyFunction(
      CONTRACTS.VAULT_COMPOUNDER,
      'vault-compounderv2',
      'get-user-balance',
      [`u${vaultId}`, `'${userAddress}`]
    );
    return result.value.value;
  }

  async getVaultCount() {
    const result = await this.callReadOnlyFunction(
      CONTRACTS.VAULT_COMPOUNDER,
      'vault-compounderv2',
      'get-vault-count'
    );
    return result?.value || 0;
  }

  async isHarvestReady(vaultId: number) {
    const result = await this.callReadOnlyFunction(
      CONTRACTS.VAULT_COMPOUNDER,
      'vault-compounderv2',
      'is-harvest-ready',
      [`u${vaultId}`]
    );
    return result.value;
  }

  async getVaultPerformance(vaultId: number) {
    const result = await this.callReadOnlyFunction(
      CONTRACTS.VAULT_COMPOUNDER,
      'vault-compounderv2',
      'get-vault-performance',
      [`u${vaultId}`]
    );
    return result.value;
  }

  // Rewards Distributor functions
  async getTotalRewardFunds() {
    const result = await this.callReadOnlyFunction(
      CONTRACTS.REWARDS_DISTRIBUTOR,
      'rewards-distributorv2',
      'get-total-reward-funds'
    );
    return result.value;
  }

  async getPoolRewardConfig(poolId: number) {
    const result = await this.callReadOnlyFunction(
      CONTRACTS.REWARDS_DISTRIBUTOR,
      'rewards-distributorv2',
      'get-pool-reward-config',
      [`u${poolId}`]
    );
    return result.value;
  }

  async calculateUserRewards(poolId: number, userStake: bigint, blocks: number) {
    const result = await this.callReadOnlyFunction(
      CONTRACTS.REWARDS_DISTRIBUTOR,
      'rewards-distributorv2',
      'calculate-user-rewards',
      [`u${poolId}`, `u${userStake.toString()}`, `u${blocks}`]
    );
    return result.value.value;
  }

  // Transaction status
  async getTransactionStatus(txId: string) {
    const url = `${this.baseUrl}/extended/v1/tx/${txId}`;

    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Transaction status check failed: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Transaction status error:', error);
      throw error;
    }
  }

  // Account info
  async getAccountInfo(address: string) {
    const url = `${this.baseUrl}/v2/accounts/${address}`;

    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Account info fetch failed: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Account info error:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const stacksApi = new StacksApi();
export default stacksApi;
