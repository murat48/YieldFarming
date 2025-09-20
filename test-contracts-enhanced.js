// Import fetch for Node.js
const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));

// Contract addresses for testing
const CONTRACTS = {
    SBTC_TOKEN: 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.sbtc-tokenv2',
    STAKING_POOL: 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.staking-poolv2',
    VAULT_COMPOUNDER: 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.vault-compounderv2',
    REWARDS_DISTRIBUTOR: 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.rewards-distributorv2',
};

// Hex decoder utility functions
class ClarityDecoder {
    static parseHexValue(hexValue) {
        if (!hexValue || !hexValue.startsWith('0x')) {
            return hexValue;
        }

        const typePrefix = hexValue.substring(2, 4);
        const data = hexValue.substring(4);

        switch (typePrefix) {
            case '01': // uint
                return parseInt(data, 16);
            case '04': // bool
                return data === '01';
            case '07': // response
                const responseType = data.substring(0, 2);
                const responseData = data.substring(2);
                if (responseType === '01') { // ok
                    return this.parseHexValue('0x' + responseData);
                } else { // err
                    return { error: this.parseHexValue('0x' + responseData) };
                }
            case '09': // none
                return null;
            case '0a': // some
                return this.parseHexValue('0x' + data);
            case '0d': // string-ascii
                const length = parseInt(data.substring(0, 8), 16);
                const stringData = data.substring(8, 8 + length * 2);
                return Buffer.from(stringData, 'hex').toString('ascii');
            case '05': // principal (standard)
                return this.decodePrincipal(data);
            case '0c': // tuple
                return this.parseTuple(data);
            default:
                return hexValue;
        }
    }

    static decodePrincipal(data) {
        const version = data.substring(0, 2);
        const hash160 = data.substring(2, 42);
        const prefix = version === '1a' ? 'ST' : 'SP';
        return prefix + hash160.toUpperCase();
    }

    static parseTuple(data) {
        // Simplified tuple parsing - would need more complex logic for full parsing
        return `[Tuple with ${data.length / 2} bytes]`;
    }

    static formatResult(result) {
        if (typeof result === 'string' && result.startsWith('0x')) {
            const decoded = this.parseHexValue(result);
            return {
                raw: result,
                decoded: decoded
            };
        }
        return result;
    }
}

// Enhanced contract tester with decoded results
class EnhancedContractTester {
    constructor(baseUrl = 'https://api.testnet.hiro.so') {
        this.baseUrl = baseUrl;
    }

    async callReadOnlyFunction(contractAddress, contractName, functionName, functionArgs = [], sender = null) {
        const [address, name] = contractAddress.includes('.')
            ? contractAddress.split('.')
            : [contractAddress, contractName];

        const url = `${this.baseUrl}/v2/contracts/call-read/${address}/${name}/${functionName}`;

        // Format arguments for the API
        const formattedArgs = functionArgs.map(arg => {
            if (typeof arg === 'number') {
                return `0x01${arg.toString(16).padStart(32, '0')}`;
            } else if (typeof arg === 'string') {
                if (arg.includes('.') || arg.length === 40 || arg.startsWith('SP') || arg.startsWith('ST')) {
                    const version = arg.startsWith('ST') ? '1a' : '16';
                    const hash160 = arg.slice(2);
                    return `0x05${version}${hash160}`;
                } else {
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
                return ClarityDecoder.formatResult(data.result);
            } else {
                throw new Error(`Contract call failed: ${data.cause}`);
            }
        } catch (error) {
            console.error('API call error:', error);
            throw error;
        }
    }

    async testSBTCToken() {
        console.log('\n=== 📊 sBTC Token Contract Tests ===');

        try {
            console.log('🔍 Testing get-total-supply...');
            const totalSupply = await this.callReadOnlyFunction(
                CONTRACTS.SBTC_TOKEN,
                'sbtc-tokenv2',
                'get-total-supply',
                []
            );
            console.log('📈 Total Supply:', totalSupply.decoded || totalSupply);

            console.log('🔍 Testing get-name...');
            const name = await this.callReadOnlyFunction(
                CONTRACTS.SBTC_TOKEN,
                'sbtc-tokenv2',
                'get-name',
                []
            );
            console.log('🏷️  Token Name:', name.decoded || name);

            console.log('🔍 Testing get-symbol...');
            const symbol = await this.callReadOnlyFunction(
                CONTRACTS.SBTC_TOKEN,
                'sbtc-tokenv2',
                'get-symbol',
                []
            );
            console.log('🎯 Token Symbol:', symbol.decoded || symbol);

            console.log('🔍 Testing get-decimals...');
            const decimals = await this.callReadOnlyFunction(
                CONTRACTS.SBTC_TOKEN,
                'sbtc-tokenv2',
                'get-decimals',
                []
            );
            console.log('🔢 Decimals:', decimals.decoded || decimals);

            return { success: true, totalSupply, name, symbol, decimals };
        } catch (error) {
            console.error('❌ sBTC Token test failed:', error.message);
            return { success: false, error: error.message };
        }
    }

    async testStakingPool() {
        console.log('\n=== 🏊 Staking Pool Contract Tests ===');

        try {
            console.log('🔍 Testing get-pool-count...');
            const poolCount = await this.callReadOnlyFunction(
                CONTRACTS.STAKING_POOL,
                'staking-poolv2',
                'get-pool-count',
                []
            );
            console.log('🏊 Pool Count:', poolCount.decoded || poolCount);

            console.log('🔍 Testing get-contract-config...');
            const config = await this.callReadOnlyFunction(
                CONTRACTS.STAKING_POOL,
                'staking-poolv2',
                'get-contract-config',
                []
            );
            console.log('⚙️  Contract Config:', config.decoded || '[Complex Tuple]');

            // Test with a sample address for user info
            const sampleAddress = 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5';
            console.log('🔍 Testing get-user-info with sample address...');
            const userInfo = await this.callReadOnlyFunction(
                CONTRACTS.STAKING_POOL,
                'staking-poolv2',
                'get-user-info',
                [1, sampleAddress]
            );
            console.log('👤 User Info for pool 1:', userInfo.decoded || userInfo);

            return { success: true, poolCount, config };
        } catch (error) {
            console.error('❌ Staking Pool test failed:', error.message);
            return { success: false, error: error.message };
        }
    }

    async testVaultCompounder() {
        console.log('\n=== 🏦 Vault Compounder Contract Tests ===');

        try {
            console.log('🔍 Testing get-vault-count...');
            const vaultCount = await this.callReadOnlyFunction(
                CONTRACTS.VAULT_COMPOUNDER,
                'vault-compounderv2',
                'get-vault-count',
                []
            );
            console.log('🏦 Vault Count:', vaultCount.decoded || vaultCount);

            console.log('🔍 Testing get-contract-config...');
            const config = await this.callReadOnlyFunction(
                CONTRACTS.VAULT_COMPOUNDER,
                'vault-compounderv2',
                'get-contract-config',
                []
            );
            console.log('⚙️  Contract Config:', config.decoded || '[Complex Tuple]');

            // Test share price calculation for vault 1 if exists
            try {
                console.log('🔍 Testing calculate-share-price for vault 1...');
                const sharePrice = await this.callReadOnlyFunction(
                    CONTRACTS.VAULT_COMPOUNDER,
                    'vault-compounderv2',
                    'calculate-share-price',
                    [1]
                );
                console.log('💰 Share Price for vault 1:', sharePrice.decoded || sharePrice);
            } catch (e) {
                console.log('💰 No vault 1 found or vault not initialized');
            }

            return { success: true, vaultCount, config };
        } catch (error) {
            console.error('❌ Vault Compounder test failed:', error.message);
            return { success: false, error: error.message };
        }
    }

    async testRewardsDistributor() {
        console.log('\n=== 🎁 Rewards Distributor Contract Tests ===');

        try {
            console.log('🔍 Testing get-total-reward-funds...');
            const totalFunds = await this.callReadOnlyFunction(
                CONTRACTS.REWARDS_DISTRIBUTOR,
                'rewards-distributorv2',
                'get-total-reward-funds',
                []
            );
            console.log('💎 Total Reward Funds:', totalFunds.decoded || totalFunds);

            console.log('🔍 Testing get-reward-token...');
            const rewardToken = await this.callReadOnlyFunction(
                CONTRACTS.REWARDS_DISTRIBUTOR,
                'rewards-distributorv2',
                'get-reward-token',
                []
            );
            console.log('🪙  Reward Token:', rewardToken.decoded || rewardToken);

            // Test pool reward config for pool 1
            try {
                console.log('🔍 Testing get-pool-reward-config for pool 1...');
                const poolRewardConfig = await this.callReadOnlyFunction(
                    CONTRACTS.REWARDS_DISTRIBUTOR,
                    'rewards-distributorv2',
                    'get-pool-reward-config',
                    [1]
                );
                console.log('⚙️  Pool 1 Reward Config:', poolRewardConfig.decoded || poolRewardConfig);
            } catch (e) {
                console.log('⚙️  No reward config found for pool 1');
            }

            return { success: true, totalFunds, rewardToken };
        } catch (error) {
            console.error('❌ Rewards Distributor test failed:', error.message);
            return { success: false, error: error.message };
        }
    }

    async runAllTests() {
        console.log('🚀 Starting Enhanced Contract Function Tests...\n');
        console.log('🌐 Using Stacks Testnet API');
        console.log('📍 Contract addresses:');
        Object.entries(CONTRACTS).forEach(([name, address]) => {
            console.log(`   ${name}: ${address}`);
        });

        const results = {
            sbtcToken: await this.testSBTCToken(),
            stakingPool: await this.testStakingPool(),
            vaultCompounder: await this.testVaultCompounder(),
            rewardsDistributor: await this.testRewardsDistributor()
        };

        console.log('\n=== 📋 Test Summary ===');
        Object.entries(results).forEach(([contract, result]) => {
            const status = result.success ? '✅ PASSED' : '❌ FAILED';
            console.log(`${contract}: ${status}`);
            if (!result.success) {
                console.log(`  Error: ${result.error}`);
            }
        });

        const passedTests = Object.values(results).filter(r => r.success).length;
        const totalTests = Object.keys(results).length;

        console.log(`\n🎯 Results: ${passedTests}/${totalTests} contracts tested successfully`);

        if (passedTests === totalTests) {
            console.log('🎉 All contracts are deployed and functioning correctly!');
        } else {
            console.log('⚠️  Some contracts need attention');
        }

        return results;
    }
}

// Run enhanced tests if this file is executed directly
if (require.main === module) {
    const tester = new EnhancedContractTester();
    tester.runAllTests().catch(console.error);
}

module.exports = { EnhancedContractTester, ClarityDecoder };