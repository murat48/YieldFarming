// Import fetch for Node.js
const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));

// Contract addresses for testing
const CONTRACTS = {
    SBTC_TOKEN: 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.sbtc-tokenv2',
    STAKING_POOL: 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.staking-poolv2',
    VAULT_COMPOUNDER: 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.vault-compounderv2',
    REWARDS_DISTRIBUTOR: 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.rewards-distributorv2',
};

// API client for testing contract functions
class ContractTester {
    constructor(baseUrl = 'https://api.testnet.hiro.so') {
        this.baseUrl = baseUrl;
    }

    // Generic function to call read-only contract functions
    async callReadOnlyFunction(contractAddress, contractName, functionName, functionArgs = [], sender = null) {
        const [address, name] = contractAddress.includes('.')
            ? contractAddress.split('.')
            : [contractAddress, contractName];

        const url = `${this.baseUrl}/v2/contracts/call-read/${address}/${name}/${functionName}`;

        // Format arguments for the API
        const formattedArgs = functionArgs.map(arg => {
            if (typeof arg === 'number') {
                // Convert numbers to uint format
                return `0x01${arg.toString(16).padStart(32, '0')}`;
            } else if (typeof arg === 'string') {
                // Handle principals (addresses)
                if (arg.includes('.') || arg.length === 40 || arg.startsWith('SP') || arg.startsWith('ST')) {
                    // Principal address
                    const version = arg.startsWith('ST') ? '1a' : '16'; // testnet vs mainnet
                    const hash160 = arg.slice(2); // Remove ST/SP prefix
                    return `0x05${version}${hash160}`;
                } else {
                    // String literal
                    return `0x0d${Buffer.from(arg, 'utf8').toString('hex')}`;
                }
            }
            return arg;
        });

        const body = {
            sender: sender || address,
            arguments: formattedArgs,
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
                return data.result;
            } else {
                throw new Error(`Contract call failed: ${data.cause}`);
            }
        } catch (error) {
            console.error('API call error:', error);
            throw error;
        }
    }

    // Test sBTC Token functions
    async testSBTCToken() {
        console.log('\n=== Testing sBTC Token Contract ===');

        try {
            // Test get-total-supply
            console.log('Testing get-total-supply...');
            const totalSupply = await this.callReadOnlyFunction(
                CONTRACTS.SBTC_TOKEN,
                'sbtc-tokenv2',
                'get-total-supply',
                []
            );
            console.log('Total Supply:', totalSupply);

            // Test get-name
            console.log('Testing get-name...');
            const name = await this.callReadOnlyFunction(
                CONTRACTS.SBTC_TOKEN,
                'sbtc-tokenv2',
                'get-name',
                []
            );
            console.log('Token Name:', name);

            // Test get-symbol
            console.log('Testing get-symbol...');
            const symbol = await this.callReadOnlyFunction(
                CONTRACTS.SBTC_TOKEN,
                'sbtc-tokenv2',
                'get-symbol',
                []
            );
            console.log('Token Symbol:', symbol);

            return { success: true, totalSupply, name, symbol };
        } catch (error) {
            console.error('sBTC Token test failed:', error.message);
            return { success: false, error: error.message };
        }
    }

    // Test Staking Pool functions
    async testStakingPool() {
        console.log('\n=== Testing Staking Pool Contract ===');

        try {
            // Test get-pool-count
            console.log('Testing get-pool-count...');
            const poolCount = await this.callReadOnlyFunction(
                CONTRACTS.STAKING_POOL,
                'staking-poolv2',
                'get-pool-count',
                []
            );
            console.log('Pool Count:', poolCount);

            // Test get-contract-config
            console.log('Testing get-contract-config...');
            const config = await this.callReadOnlyFunction(
                CONTRACTS.STAKING_POOL,
                'staking-poolv2',
                'get-contract-config',
                []
            );
            console.log('Contract Config:', config);

            // If pools exist, test get-pool-info for first pool
            if (poolCount && parseInt(poolCount.replace('0x', ''), 16) > 0) {
                console.log('Testing get-pool-info for pool 1...');
                const poolInfo = await this.callReadOnlyFunction(
                    CONTRACTS.STAKING_POOL,
                    'staking-poolv2',
                    'get-pool-info',
                    [1]
                );
                console.log('Pool 1 Info:', poolInfo);
            }

            return { success: true, poolCount, config };
        } catch (error) {
            console.error('Staking Pool test failed:', error.message);
            return { success: false, error: error.message };
        }
    }

    // Test Vault Compounder functions
    async testVaultCompounder() {
        console.log('\n=== Testing Vault Compounder Contract ===');

        try {
            // Test get-vault-count
            console.log('Testing get-vault-count...');
            const vaultCount = await this.callReadOnlyFunction(
                CONTRACTS.VAULT_COMPOUNDER,
                'vault-compounderv2',
                'get-vault-count',
                []
            );
            console.log('Vault Count:', vaultCount);

            // Test get-contract-config
            console.log('Testing get-contract-config...');
            const config = await this.callReadOnlyFunction(
                CONTRACTS.VAULT_COMPOUNDER,
                'vault-compounderv2',
                'get-contract-config',
                []
            );
            console.log('Contract Config:', config);

            // If vaults exist, test get-vault-info for first vault
            if (vaultCount && parseInt(vaultCount.replace('0x', ''), 16) > 0) {
                console.log('Testing get-vault-info for vault 1...');
                const vaultInfo = await this.callReadOnlyFunction(
                    CONTRACTS.VAULT_COMPOUNDER,
                    'vault-compounderv2',
                    'get-vault-info',
                    [1]
                );
                console.log('Vault 1 Info:', vaultInfo);
            }

            return { success: true, vaultCount, config };
        } catch (error) {
            console.error('Vault Compounder test failed:', error.message);
            return { success: false, error: error.message };
        }
    }

    // Test Rewards Distributor functions
    async testRewardsDistributor() {
        console.log('\n=== Testing Rewards Distributor Contract ===');

        try {
            // Test get-total-reward-funds
            console.log('Testing get-total-reward-funds...');
            const totalFunds = await this.callReadOnlyFunction(
                CONTRACTS.REWARDS_DISTRIBUTOR,
                'rewards-distributorv2',
                'get-total-reward-funds',
                []
            );
            console.log('Total Reward Funds:', totalFunds);

            // Test get-reward-token
            console.log('Testing get-reward-token...');
            const rewardToken = await this.callReadOnlyFunction(
                CONTRACTS.REWARDS_DISTRIBUTOR,
                'rewards-distributorv2',
                'get-reward-token',
                []
            );
            console.log('Reward Token:', rewardToken);

            return { success: true, totalFunds, rewardToken };
        } catch (error) {
            console.error('Rewards Distributor test failed:', error.message);
            return { success: false, error: error.message };
        }
    }

    // Run all tests
    async runAllTests() {
        console.log('🚀 Starting Contract Function Tests...\n');

        const results = {
            sbtcToken: await this.testSBTCToken(),
            stakingPool: await this.testStakingPool(),
            vaultCompounder: await this.testVaultCompounder(),
            rewardsDistributor: await this.testRewardsDistributor()
        };

        console.log('\n=== Test Summary ===');
        Object.entries(results).forEach(([contract, result]) => {
            const status = result.success ? '✅ PASSED' : '❌ FAILED';
            console.log(`${contract}: ${status}`);
            if (!result.success) {
                console.log(`  Error: ${result.error}`);
            }
        });

        return results;
    }
}

// Run tests if this file is executed directly
if (require.main === module) {
    const tester = new ContractTester();
    tester.runAllTests().catch(console.error);
}

module.exports = ContractTester;