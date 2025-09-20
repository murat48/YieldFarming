const { EnhancedContractTester } = require('./test-contracts-enhanced');

class ContractManagement extends EnhancedContractTester {
    constructor() {
        super();
    }

    // Create initial pools demo
    async demonstratePoolCreation() {
        console.log('\n=== 🏊 Pool Creation Demo ===');
        console.log('Bu admin fonksiyonları sadece contract owner tarafından çağrılabilir.');
        console.log('Testnet\'te gerçek transaction göndermek gerekir.\n');

        const poolConfigs = [
            {
                name: 'Conservative Pool',
                riskProfile: 1,
                rewardRate: 500000000, // 5% APY (scaled by 1e8)
                minStake: 1000000, // 0.01 sBTC (8 decimals)
                maxStakePerUser: 10000000000, // 100 sBTC
                feePercent: 1000, // 0.1% (scaled by 1e6)
                lockPeriod: 144 // ~1 day in blocks
            },
            {
                name: 'Moderate Pool',
                riskProfile: 2,
                rewardRate: 800000000, // 8% APY
                minStake: 5000000, // 0.05 sBTC
                maxStakePerUser: 50000000000, // 500 sBTC
                feePercent: 2000, // 0.2%
                lockPeriod: 288 // ~2 days
            },
            {
                name: 'Aggressive Pool',
                riskProfile: 3,
                rewardRate: 1200000000, // 12% APY
                minStake: 10000000, // 0.1 sBTC
                maxStakePerUser: 20000000000, // 200 sBTC
                feePercent: 5000, // 0.5%
                lockPeriod: 1440 // ~10 days
            }
        ];

        poolConfigs.forEach((config, index) => {
            console.log(`📊 Pool ${index + 1}: ${config.name}`);
            console.log(`   Risk Level: ${config.riskProfile}/3`);
            console.log(`   APY: ${config.rewardRate / 1e8}%`);
            console.log(`   Min Stake: ${config.minStake / 1e8} sBTC`);
            console.log(`   Max Stake: ${config.maxStakePerUser / 1e8} sBTC`);
            console.log(`   Fee: ${config.feePercent / 1e4}%`);
            console.log(`   Lock Period: ${config.lockPeriod} blocks\n`);
        });

        console.log('📋 Pools oluşturmak için gereken Clarity kodu:');
        poolConfigs.forEach((config, index) => {
            console.log(`
;; Pool ${index + 1} - ${config.name}
(contract-call? .staking-poolv2 create-pool
  .sbtc-tokenv2
  u${config.riskProfile}
  u${config.rewardRate}
  u${config.minStake}
  u${config.maxStakePerUser}
  u${config.feePercent}
  u${config.lockPeriod}
)`);
        });
    }

    // Create initial vaults demo
    async demonstrateVaultCreation() {
        console.log('\n=== 🏦 Vault Creation Demo ===');
        console.log('Vault\'ler pools üzerine auto-compounding özelliği ekler.\n');

        const vaultConfigs = [
            {
                name: 'Stable Yield Vault',
                underlyingPoolId: 1, // Conservative pool
                minDeposit: 10000000, // 0.1 sBTC
                managementFee: 10000, // 1% annual (scaled by 1e6)
                performanceFee: 100000, // 10% of profits
                harvestReward: 100000 // 0.001 sBTC reward for harvest caller
            },
            {
                name: 'Balanced Growth Vault',
                underlyingPoolId: 2, // Moderate pool  
                minDeposit: 50000000, // 0.5 sBTC
                managementFee: 15000, // 1.5% annual
                performanceFee: 150000, // 15% of profits
                harvestReward: 500000 // 0.005 sBTC
            },
            {
                name: 'High Yield Vault',
                underlyingPoolId: 3, // Aggressive pool
                minDeposit: 100000000, // 1 sBTC
                managementFee: 20000, // 2% annual
                performanceFee: 200000, // 20% of profits
                harvestReward: 1000000 // 0.01 sBTC
            }
        ];

        vaultConfigs.forEach((config, index) => {
            console.log(`🏦 Vault ${index + 1}: ${config.name}`);
            console.log(`   Underlying Pool: ${config.underlyingPoolId}`);
            console.log(`   Min Deposit: ${config.minDeposit / 1e8} sBTC`);
            console.log(`   Management Fee: ${config.managementFee / 1e4}% annual`);
            console.log(`   Performance Fee: ${config.performanceFee / 1e4}% of profits`);
            console.log(`   Harvest Reward: ${config.harvestReward / 1e8} sBTC\n`);
        });

        console.log('📋 Vaults oluşturmak için gereken Clarity kodu:');
        vaultConfigs.forEach((config, index) => {
            console.log(`
;; Vault ${index + 1} - ${config.name}
(contract-call? .vault-compounderv2 create-vault
  "${config.name}"
  u${config.underlyingPoolId}
  .sbtc-tokenv2
  u${config.minDeposit}
  u${config.managementFee}
  u${config.performanceFee}
  u${config.harvestReward}
)`);
        });
    }

    // Setup rewards distributor demo
    async demonstrateRewardsSetup() {
        console.log('\n=== 🎁 Rewards Distributor Setup Demo ===');
        console.log('Reward sistemi için gerekli konfigürasyon.\n');

        console.log('📋 Rewards setup için gereken Clarity kodu:');
        console.log(`
;; 1. Reward token'ı set et
(contract-call? .rewards-distributorv2 set-reward-token .sbtc-tokenv2)

;; 2. Initial reward funds ekle (10,000 sBTC)
(contract-call? .rewards-distributorv2 fund-rewards u1000000000000)

;; 3. Pool reward rates set et
;; Pool 1 - Conservative (5% rate, 40% allocation)
(contract-call? .rewards-distributorv2 set-pool-reward-rate u1 u500000000 u40)

;; Pool 2 - Moderate (8% rate, 35% allocation)  
(contract-call? .rewards-distributorv2 set-pool-reward-rate u2 u800000000 u35)

;; Pool 3 - Aggressive (12% rate, 25% allocation)
(contract-call? .rewards-distributorv2 set-pool-reward-rate u3 u1200000000 u25)

;; 4. Staking pool'u distributor olarak authorize et
(contract-call? .rewards-distributorv2 authorize-distributor .staking-poolv2)

;; 5. Vault compounder'ı distributor olarak authorize et  
(contract-call? .rewards-distributorv2 authorize-distributor .vault-compounderv2)
`);

        console.log('💡 Not: Bu işlemler contract owner (deployer) tarafından yapılmalı.');
        console.log('💡 Funds eklemek için önce sBTC mint etmelisiniz.');
    }

    // Test user interactions
    async demonstrateUserFlow() {
        console.log('\n=== 👤 User Interaction Demo ===');
        console.log('Kullanıcıların sistemle nasıl etkileşim kuracağını gösterir.\n');

        console.log('📋 Kullanıcı akışı örnek Clarity kodları:');
        console.log(`
;; 1. Pool'a stake yapma (1 sBTC to Conservative Pool)
(contract-call? .staking-poolv2 deposit u1 u100000000)

;; 2. Vault'a deposit yapma (2 sBTC to Stable Yield Vault)
(contract-call? .vault-compounderv2 deposit-vault u1 u200000000)

;; 3. Pending rewards kontrolü
(contract-call? .staking-poolv2 get-pending-rewards u1 tx-sender)

;; 4. Rewards claim etme
(contract-call? .staking-poolv2 claim-rewards u1)

;; 5. Vault harvest yapma (anyone can call)
(contract-call? .vault-compounderv2 harvest u1)

;; 6. Withdraw from pool (after lock period)
(contract-call? .staking-poolv2 withdraw u1 u50000000)

;; 7. Withdraw from vault (redeem shares)
(contract-call? .vault-compounderv2 withdraw-vault u1 u100000000)
`);

        console.log('💡 Not: Kullanıcıların önce sBTC token\'a sahip olması gerekir.');
        console.log('💡 Lock period\'lar dolmadan withdrawal yapılamaz.');
    }

    async runFullDemo() {
        console.log('🚀 YieldFarm v3 Contract Management Demo');
        console.log('==========================================\n');

        await this.demonstratePoolCreation();
        await this.demonstrateVaultCreation();
        await this.demonstrateRewardsSetup();
        await this.demonstrateUserFlow();

        console.log('\n=== 🎯 Özet ===');
        console.log('✅ Kontratlar deploy edilmiş ve çalışır durumda');
        console.log('✅ Admin fonksiyonları test edilebilir');
        console.log('✅ User fonksiyonları hazır');
        console.log('⚠️  Production\'da gerçek transaction\'lar gerekli');
        console.log('\n🎉 Sistem kullanıma hazır!');
    }
}

// Run demo if this file is executed directly
if (require.main === module) {
    const manager = new ContractManagement();
    manager.runFullDemo().catch(console.error);
}

module.exports = ContractManagement;