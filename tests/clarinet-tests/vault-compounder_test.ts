import { Clarinet, Tx, Chain, Account, types } from 'https://deno.land/x/clarinet@v1.0.0/index.ts';
import { assertEquals } from 'https://deno.land/std@0.90.0/testing/asserts.ts';

Clarinet.test({
    name: "Vault Compounder: Can create vault",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        
        // Setup staking pool first
        let block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'set-sbtc-token-contract', [
                types.principal(deployer.address + '.sbtc-token')
            ], deployer.address),
            Tx.contractCall('staking-pool', 'create-pool', [
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1),
                types.uint(500000000),
                types.uint(1000000),
                types.uint(100000000000),
                types.uint(100000),
                types.uint(1008)
            ], deployer.address)
        ]);
        
        // Set contracts in vault compounder
        block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'set-staking-pool-contract', [
                types.principal(deployer.address + '.staking-pool')
            ], deployer.address)
        ]);
        
        // Create vault
        block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'create-vault', [
                types.ascii("Conservative Vault"),
                types.uint(1), // underlying pool ID
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1000000), // 0.01 sBTC min deposit
                types.uint(200000), // 2% management fee
                types.uint(10000000), // 10% performance fee
                types.uint(100000000) // 1 sBTC harvest reward
            ], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectUint(1); // First vault ID
        
        // Check vault info
        block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'get-vault-info', [
                types.uint(1)
            ], deployer.address)
        ]);
        
        const vaultInfo = block.receipts[0].result.expectSome().expectTuple();
        assertEquals(vaultInfo['name'], types.ascii("Conservative Vault"));
        assertEquals(vaultInfo['underlying-pool-id'], types.uint(1));
        assertEquals(vaultInfo['active'], types.bool(true));
    },
});

Clarinet.test({
    name: "Vault Compounder: Non-admin cannot create vault",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        // User tries to create vault
        let block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'create-vault', [
                types.ascii("User Vault"),
                types.uint(1),
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1000000),
                types.uint(200000),
                types.uint(10000000),
                types.uint(100000000)
            ], user1.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(400); // ERR_OWNER_ONLY
    },
});

Clarinet.test({
    name: "Vault Compounder: Can deposit to vault",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        // Setup: Create pool and vault
        let block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'set-sbtc-token-contract', [
                types.principal(deployer.address + '.sbtc-token')
            ], deployer.address),
            Tx.contractCall('staking-pool', 'create-pool', [
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1),
                types.uint(500000000),
                types.uint(1000000),
                types.uint(100000000000),
                types.uint(100000),
                types.uint(1008)
            ], deployer.address),
            Tx.contractCall('vault-compounder', 'set-staking-pool-contract', [
                types.principal(deployer.address + '.staking-pool')
            ], deployer.address),
            Tx.contractCall('vault-compounder', 'create-vault', [
                types.ascii("Test Vault"),
                types.uint(1),
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1000000),
                types.uint(200000),
                types.uint(10000000),
                types.uint(100000000)
            ], deployer.address),
            Tx.contractCall('sbtc-token', 'transfer', [
                types.uint(10000000000), // 100 sBTC to user1
                types.principal(deployer.address),
                types.principal(user1.address),
                types.none()
            ], deployer.address)
        ]);
        
        // User deposits to vault
        block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'deposit-vault', [
                types.uint(1), // vault-id
                types.uint(5000000000) // 50 sBTC
            ], user1.address)
        ]);
        block.receipts[0].result.expectOk().expectUint(5000000000); // Shares minted (1:1 for first deposit)
        
        // Check user position
        block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'get-user-position', [
                types.uint(1),
                types.principal(user1.address)
            ], deployer.address)
        ]);
        
        const position = block.receipts[0].result.expectSome().expectTuple();
        assertEquals(position['shares'], types.uint(5000000000));
        assertEquals(position['total-deposited'], types.uint(5000000000));
        
        // Check vault total assets
        block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'get-vault-info', [
                types.uint(1)
            ], deployer.address)
        ]);
        
        const vaultInfo = block.receipts[0].result.expectSome().expectTuple();
        assertEquals(vaultInfo['total-assets'], types.uint(5000000000));
        assertEquals(vaultInfo['total-shares'], types.uint(5000000000));
    },
});

Clarinet.test({
    name: "Vault Compounder: Cannot deposit below minimum",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        // Setup
        let block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'set-sbtc-token-contract', [
                types.principal(deployer.address + '.sbtc-token')
            ], deployer.address),
            Tx.contractCall('staking-pool', 'create-pool', [
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1),
                types.uint(500000000),
                types.uint(1000000),
                types.uint(100000000000),
                types.uint(100000),
                types.uint(1008)
            ], deployer.address),
            Tx.contractCall('vault-compounder', 'set-staking-pool-contract', [
                types.principal(deployer.address + '.staking-pool')
            ], deployer.address),
            Tx.contractCall('vault-compounder', 'create-vault', [
                types.ascii("Test Vault"),
                types.uint(1),
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1000000), // 0.01 sBTC min
                types.uint(200000),
                types.uint(10000000),
                types.uint(100000000)
            ], deployer.address),
            Tx.contractCall('sbtc-token', 'transfer', [
                types.uint(10000000000),
                types.principal(deployer.address),
                types.principal(user1.address),
                types.none()
            ], deployer.address)
        ]);
        
        // Try to deposit below minimum
        block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'deposit-vault', [
                types.uint(1),
                types.uint(500000) // 0.005 sBTC (below 0.01 min)
            ], user1.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(405); // ERR_MINIMUM_DEPOSIT_NOT_MET
    },
});

Clarinet.test({
    name: "Vault Compounder: Can withdraw from vault",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        // Setup and deposit
        let block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'set-sbtc-token-contract', [
                types.principal(deployer.address + '.sbtc-token')
            ], deployer.address),
            Tx.contractCall('staking-pool', 'create-pool', [
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1),
                types.uint(500000000),
                types.uint(1000000),
                types.uint(100000000000),
                types.uint(100000),
                types.uint(1) // Short lock for testing
            ], deployer.address),
            Tx.contractCall('vault-compounder', 'set-staking-pool-contract', [
                types.principal(deployer.address + '.staking-pool')
            ], deployer.address),
            Tx.contractCall('vault-compounder', 'create-vault', [
                types.ascii("Test Vault"),
                types.uint(1),
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1000000),
                types.uint(200000),
                types.uint(10000000),
                types.uint(100000000)
            ], deployer.address),
            Tx.contractCall('sbtc-token', 'transfer', [
                types.uint(10000000000),
                types.principal(deployer.address),
                types.principal(user1.address),
                types.none()
            ], deployer.address),
            Tx.contractCall('vault-compounder', 'deposit-vault', [
                types.uint(1),
                types.uint(5000000000) // 50 sBTC
            ], user1.address)
        ]);
        
        // Mine blocks to pass any lock period
        chain.mineEmptyBlockUntil(chain.blockHeight + 2);
        
        // Get user's initial balance
        block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'get-balance', [
                types.principal(user1.address)
            ], deployer.address)
        ]);
        const initialBalance = block.receipts[0].result.expectOk().expectUint(5000000000); // 50 sBTC remaining
        
        // Withdraw half shares
        block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'withdraw-vault', [
                types.uint(1),
                types.uint(2500000000) // Half the shares
            ], user1.address)
        ]);
        block.receipts[0].result.expectOk().expectUint(2500000000); // Amount received
        
        // Check user balance increased
        block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'get-balance', [
                types.principal(user1.address)
            ], deployer.address)
        ]);
        const finalBalance = block.receipts[0].result.expectOk().expectUint(7500000000); // 75 sBTC total
        
        // Check remaining position
        block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'get-user-position', [
                types.uint(1),
                types.principal(user1.address)
            ], deployer.address)
        ]);
        
        const position = block.receipts[0].result.expectSome().expectTuple();
        assertEquals(position['shares'], types.uint(2500000000)); // Half shares remaining
    },
});

Clarinet.test({
    name: "Vault Compounder: Cannot withdraw more shares than owned",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        // Setup and deposit
        let block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'set-sbtc-token-contract', [
                types.principal(deployer.address + '.sbtc-token')
            ], deployer.address),
            Tx.contractCall('staking-pool', 'create-pool', [
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1),
                types.uint(500000000),
                types.uint(1000000),
                types.uint(100000000000),
                types.uint(100000),
                types.uint(1)
            ], deployer.address),
            Tx.contractCall('vault-compounder', 'set-staking-pool-contract', [
                types.principal(deployer.address + '.staking-pool')
            ], deployer.address),
            Tx.contractCall('vault-compounder', 'create-vault', [
                types.ascii("Test Vault"),
                types.uint(1),
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1000000),
                types.uint(200000),
                types.uint(10000000),
                types.uint(100000000)
            ], deployer.address),
            Tx.contractCall('sbtc-token', 'transfer', [
                types.uint(10000000000),
                types.principal(deployer.address),
                types.principal(user1.address),
                types.none()
            ], deployer.address),
            Tx.contractCall('vault-compounder', 'deposit-vault', [
                types.uint(1),
                types.uint(5000000000) // 50 sBTC, gets 50 sBTC shares
            ], user1.address)
        ]);
        
        // Try to withdraw more shares than owned
        block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'withdraw-vault', [
                types.uint(1),
                types.uint(6000000000) // 60 sBTC shares (more than 50 owned)
            ], user1.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(407); // ERR_INSUFFICIENT_SHARES
    },
});

Clarinet.test({
    name: "Vault Compounder: Can calculate share price",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        // Setup and deposit
        let block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'set-sbtc-token-contract', [
                types.principal(deployer.address + '.sbtc-token')
            ], deployer.address),
            Tx.contractCall('staking-pool', 'create-pool', [
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1),
                types.uint(500000000),
                types.uint(1000000),
                types.uint(100000000000),
                types.uint(100000),
                types.uint(1008)
            ], deployer.address),
            Tx.contractCall('vault-compounder', 'set-staking-pool-contract', [
                types.principal(deployer.address + '.staking-pool')
            ], deployer.address),
            Tx.contractCall('vault-compounder', 'create-vault', [
                types.ascii("Test Vault"),
                types.uint(1),
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1000000),
                types.uint(200000),
                types.uint(10000000),
                types.uint(100000000)
            ], deployer.address)
        ]);
        
        // Check initial share price (should be 1.0 = 100000000)
        block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'calculate-share-price', [
                types.uint(1)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectUint(100000000); // 1.0 with 8 decimals
        
        // Deposit to vault
        block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'transfer', [
                types.uint(10000000000),
                types.principal(deployer.address),
                types.principal(user1.address),
                types.none()
            ], deployer.address),
            Tx.contractCall('vault-compounder', 'deposit-vault', [
                types.uint(1),
                types.uint(5000000000) // 50 sBTC
            ], user1.address)
        ]);
        
        // Share price should still be 1.0 after first deposit
        block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'calculate-share-price', [
                types.uint(1)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectUint(100000000); // Still 1.0
    },
});

Clarinet.test({
    name: "Vault Compounder: Can check if harvest is ready",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        
        // Setup vault
        let block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'set-sbtc-token-contract', [
                types.principal(deployer.address + '.sbtc-token')
            ], deployer.address),
            Tx.contractCall('staking-pool', 'create-pool', [
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1),
                types.uint(500000000),
                types.uint(1000000),
                types.uint(100000000000),
                types.uint(100000),
                types.uint(1008)
            ], deployer.address),
            Tx.contractCall('vault-compounder', 'set-staking-pool-contract', [
                types.principal(deployer.address + '.staking-pool')
            ], deployer.address),
            Tx.contractCall('vault-compounder', 'create-vault', [
                types.ascii("Test Vault"),
                types.uint(1),
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1000000),
                types.uint(200000),
                types.uint(10000000),
                types.uint(100000000)
            ], deployer.address)
        ]);
        
        // Check harvest is not ready initially (just created)
        block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'is-harvest-ready', [
                types.uint(1)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectBool(false);
        
        // Mine blocks to pass harvest interval (144 blocks)
        chain.mineEmptyBlockUntil(chain.blockHeight + 145);
        
        // Now harvest should be ready
        block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'is-harvest-ready', [
                types.uint(1)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectBool(true);
    },
});

Clarinet.test({
    name: "Vault Compounder: Cannot harvest too early",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        // Setup vault with deposit
        let block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'set-sbtc-token-contract', [
                types.principal(deployer.address + '.sbtc-token')
            ], deployer.address),
            Tx.contractCall('staking-pool', 'create-pool', [
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1),
                types.uint(500000000),
                types.uint(1000000),
                types.uint(100000000000),
                types.uint(100000),
                types.uint(1008)
            ], deployer.address),
            Tx.contractCall('vault-compounder', 'set-staking-pool-contract', [
                types.principal(deployer.address + '.staking-pool')
            ], deployer.address),
            Tx.contractCall('vault-compounder', 'create-vault', [
                types.ascii("Test Vault"),
                types.uint(1),
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1000000),
                types.uint(200000),
                types.uint(10000000),
                types.uint(100000000)
            ], deployer.address),
            Tx.contractCall('sbtc-token', 'transfer', [
                types.uint(10000000000),
                types.principal(deployer.address),
                types.principal(user1.address),
                types.none()
            ], deployer.address),
            Tx.contractCall('vault-compounder', 'deposit-vault', [
                types.uint(1),
                types.uint(5000000000)
            ], user1.address)
        ]);
        
        // Try to harvest immediately
        block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'harvest', [
                types.uint(1)
            ], user1.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(406); // ERR_HARVEST_NOT_READY
    },
});

Clarinet.test({
    name: "Vault Compounder: Can pause and resume vault",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        // Setup
        let block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'set-sbtc-token-contract', [
                types.principal(deployer.address + '.sbtc-token')
            ], deployer.address),
            Tx.contractCall('staking-pool', 'create-pool', [
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1),
                types.uint(500000000),
                types.uint(1000000),
                types.uint(100000000000),
                types.uint(100000),
                types.uint(1008)
            ], deployer.address),
            Tx.contractCall('vault-compounder', 'set-staking-pool-contract', [
                types.principal(deployer.address + '.staking-pool')
            ], deployer.address),
            Tx.contractCall('vault-compounder', 'create-vault', [
                types.ascii("Test Vault"),
                types.uint(1),
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1000000),
                types.uint(200000),
                types.uint(10000000),
                types.uint(100000000)
            ], deployer.address),
            Tx.contractCall('sbtc-token', 'transfer', [
                types.uint(10000000000),
                types.principal(deployer.address),
                types.principal(user1.address),
                types.none()
            ], deployer.address)
        ]);
        
        // Pause vault
        block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'pause-vault', [
                types.uint(1)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectBool(true);
        
        // Try to deposit to paused vault
        block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'deposit-vault', [
                types.uint(1),
                types.uint(5000000000)
            ], user1.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(404); // ERR_VAULT_PAUSED
        
        // Resume vault
        block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'resume-vault', [
                types.uint(1)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectBool(true);
        
        // Now deposit should work
        block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'deposit-vault', [
                types.uint(1),
                types.uint(5000000000)
            ], user1.address)
        ]);
        block.receipts[0].result.expectOk().expectUint(5000000000);
    },
});

Clarinet.test({
    name: "Vault Compounder: Cannot create vault with excessive fees",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        
        // Try to create vault with >5% management fee
        let block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'create-vault', [
                types.ascii("High Fee Vault"),
                types.uint(1),
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1000000),
                types.uint(6000000), // 6% management fee (> 5% max)
                types.uint(10000000),
                types.uint(100000000)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(403); // ERR_INVALID_AMOUNT
        
        // Try to create vault with >20% performance fee
        block = chain.mineBlock([
            Tx.contractCall('vault-compounder', 'create-vault', [
                types.ascii("High Performance Fee Vault"),
                types.uint(1),
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1000000),
                types.uint(200000),
                types.uint(21000000), // 21% performance fee (> 20% max)
                types.uint(100000000)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(403); // ERR_INVALID_AMOUNT
    },
});
