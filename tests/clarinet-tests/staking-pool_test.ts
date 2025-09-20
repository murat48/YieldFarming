import { Clarinet, Tx, Chain, Account, types } from 'https://deno.land/x/clarinet@v1.0.0/index.ts';
import { assertEquals } from 'https://deno.land/std@0.90.0/testing/asserts.ts';

Clarinet.test({
    name: "Staking Pool: Can create pool",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        
        // Create a pool
        let block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'create-pool', [
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1), // Conservative risk
                types.uint(500000000), // 5% reward rate
                types.uint(1000000), // 0.01 sBTC min stake
                types.uint(100000000000), // 1000 sBTC max stake
                types.uint(100000), // 1% fee
                types.uint(1008) // 7 days lock period
            ], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectUint(1); // First pool ID
        
        // Check pool info
        block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'get-pool-info', [
                types.uint(1)
            ], deployer.address)
        ]);
        
        const poolInfo = block.receipts[0].result.expectSome().expectTuple();
        assertEquals(poolInfo['risk-profile'], types.uint(1));
        assertEquals(poolInfo['reward-rate'], types.uint(500000000));
        assertEquals(poolInfo['active'], types.bool(true));
    },
});

Clarinet.test({
    name: "Staking Pool: Non-admin cannot create pool",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        // User tries to create pool
        let block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'create-pool', [
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1),
                types.uint(500000000),
                types.uint(1000000),
                types.uint(100000000000),
                types.uint(100000),
                types.uint(1008)
            ], user1.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(300); // ERR_OWNER_ONLY
    },
});

Clarinet.test({
    name: "Staking Pool: Can deposit to pool",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        // Setup: Create pool and transfer tokens to user
        let block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'set-sbtc-token-contract', [
                types.principal(deployer.address + '.sbtc-token')
            ], deployer.address),
            Tx.contractCall('staking-pool', 'create-pool', [
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1),
                types.uint(500000000),
                types.uint(1000000), // 0.01 sBTC min
                types.uint(100000000000),
                types.uint(100000),
                types.uint(1008)
            ], deployer.address),
            Tx.contractCall('sbtc-token', 'transfer', [
                types.uint(10000000000), // 100 sBTC to user1
                types.principal(deployer.address),
                types.principal(user1.address),
                types.none()
            ], deployer.address)
        ]);
        
        // User deposits to pool
        block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'deposit', [
                types.uint(1), // pool-id
                types.uint(5000000000) // 50 sBTC
            ], user1.address)
        ]);
        block.receipts[0].result.expectOk().expectBool(true);
        
        // Check user stake info
        block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'get-user-info', [
                types.uint(1),
                types.principal(user1.address)
            ], deployer.address)
        ]);
        
        const userInfo = block.receipts[0].result.expectSome().expectTuple();
        assertEquals(userInfo['amount'], types.uint(5000000000));
        
        // Check pool total staked
        block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'get-pool-info', [
                types.uint(1)
            ], deployer.address)
        ]);
        
        const poolInfo = block.receipts[0].result.expectSome().expectTuple();
        assertEquals(poolInfo['total-staked'], types.uint(5000000000));
    },
});

Clarinet.test({
    name: "Staking Pool: Cannot deposit below minimum stake",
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
                types.uint(1000000), // 0.01 sBTC min
                types.uint(100000000000),
                types.uint(100000),
                types.uint(1008)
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
            Tx.contractCall('staking-pool', 'deposit', [
                types.uint(1),
                types.uint(500000) // 0.005 sBTC (below 0.01 min)
            ], user1.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(305); // ERR_MINIMUM_STAKE_NOT_MET
    },
});

Clarinet.test({
    name: "Staking Pool: Cannot deposit above maximum stake",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        // Setup with low max stake
        let block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'set-sbtc-token-contract', [
                types.principal(deployer.address + '.sbtc-token')
            ], deployer.address),
            Tx.contractCall('staking-pool', 'create-pool', [
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1),
                types.uint(500000000),
                types.uint(1000000),
                types.uint(5000000000), // 50 sBTC max
                types.uint(100000),
                types.uint(1008)
            ], deployer.address),
            Tx.contractCall('sbtc-token', 'transfer', [
                types.uint(10000000000),
                types.principal(deployer.address),
                types.principal(user1.address),
                types.none()
            ], deployer.address)
        ]);
        
        // Try to deposit above maximum
        block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'deposit', [
                types.uint(1),
                types.uint(6000000000) // 60 sBTC (above 50 max)
            ], user1.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(306); // ERR_MAXIMUM_STAKE_EXCEEDED
    },
});

Clarinet.test({
    name: "Staking Pool: Cannot withdraw during lock period",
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
                types.uint(1008) // 7 days lock
            ], deployer.address),
            Tx.contractCall('sbtc-token', 'transfer', [
                types.uint(10000000000),
                types.principal(deployer.address),
                types.principal(user1.address),
                types.none()
            ], deployer.address),
            Tx.contractCall('staking-pool', 'deposit', [
                types.uint(1),
                types.uint(5000000000)
            ], user1.address)
        ]);
        
        // Try to withdraw immediately (within lock period)
        block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'withdraw', [
                types.uint(1),
                types.uint(1000000000) // 10 sBTC
            ], user1.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(307); // ERR_EARLY_WITHDRAWAL
    },
});

Clarinet.test({
    name: "Staking Pool: Can withdraw early with penalty",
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
                types.uint(100000), // 1% fee
                types.uint(1008)
            ], deployer.address),
            Tx.contractCall('sbtc-token', 'transfer', [
                types.uint(10000000000),
                types.principal(deployer.address),
                types.principal(user1.address),
                types.none()
            ], deployer.address),
            Tx.contractCall('staking-pool', 'deposit', [
                types.uint(1),
                types.uint(5000000000)
            ], user1.address)
        ]);
        
        // Get initial user balance
        block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'get-balance', [
                types.principal(user1.address)
            ], deployer.address)
        ]);
        const initialBalance = block.receipts[0].result.expectOk().expectUint(5000000000);
        
        // Early withdrawal with penalty
        block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'withdraw-early', [
                types.uint(1),
                types.uint(1000000000) // 10 sBTC
            ], user1.address)
        ]);
        block.receipts[0].result.expectOk().expectBool(true);
        
        // Check user received less than withdrawn amount (penalty applied)
        block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'get-balance', [
                types.principal(user1.address)
            ], deployer.address)
        ]);
        const finalBalance = block.receipts[0].result.expectOk();
        // Should receive 10 sBTC - 1% penalty = 9.9 sBTC
        const expectedBalance = initialBalance + 990000000;
        assertEquals(finalBalance, types.uint(expectedBalance));
    },
});

Clarinet.test({
    name: "Staking Pool: Can pause and resume pool",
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
            Tx.contractCall('sbtc-token', 'transfer', [
                types.uint(10000000000),
                types.principal(deployer.address),
                types.principal(user1.address),
                types.none()
            ], deployer.address)
        ]);
        
        // Pause pool
        block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'pause-pool', [
                types.uint(1)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectBool(true);
        
        // Try to deposit to paused pool
        block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'deposit', [
                types.uint(1),
                types.uint(5000000000)
            ], user1.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(304); // ERR_POOL_PAUSED
        
        // Resume pool
        block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'resume-pool', [
                types.uint(1)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectBool(true);
        
        // Now deposit should work
        block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'deposit', [
                types.uint(1),
                types.uint(5000000000)
            ], user1.address)
        ]);
        block.receipts[0].result.expectOk().expectBool(true);
    },
});

Clarinet.test({
    name: "Staking Pool: Invalid risk profile fails",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        
        // Try to create pool with invalid risk profile
        let block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'create-pool', [
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(4), // Invalid risk profile (should be 1-3)
                types.uint(500000000),
                types.uint(1000000),
                types.uint(100000000000),
                types.uint(100000),
                types.uint(1008)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(309); // ERR_INVALID_RISK_PROFILE
        
        // Try with 0 risk profile
        block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'create-pool', [
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(0),
                types.uint(500000000),
                types.uint(1000000),
                types.uint(100000000000),
                types.uint(100000),
                types.uint(1008)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(309); // ERR_INVALID_RISK_PROFILE
    },
});

Clarinet.test({
    name: "Staking Pool: Cannot create pool with excessive fee",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        
        // Try to create pool with >10% fee
        let block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'create-pool', [
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1),
                types.uint(500000000),
                types.uint(1000000),
                types.uint(100000000000),
                types.uint(11000000), // 11% fee (> 10% max)
                types.uint(1008)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(303); // ERR_INVALID_AMOUNT
    },
});

Clarinet.test({
    name: "Staking Pool: Can get pool count",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        
        // Check initial pool count
        let block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'get-pool-count', [], deployer.address)
        ]);
        block.receipts[0].result.expectUint(0);
        
        // Create two pools
        block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'create-pool', [
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(1),
                types.uint(500000000),
                types.uint(1000000),
                types.uint(100000000000),
                types.uint(100000),
                types.uint(1008)
            ], deployer.address),
            Tx.contractCall('staking-pool', 'create-pool', [
                types.principal(deployer.address + '.sbtc-token'),
                types.uint(2),
                types.uint(1000000000),
                types.uint(5000000),
                types.uint(50000000000),
                types.uint(200000),
                types.uint(2016)
            ], deployer.address)
        ]);
        
        // Check pool count
        block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'get-pool-count', [], deployer.address)
        ]);
        block.receipts[0].result.expectUint(2);
    },
});

Clarinet.test({
    name: "Staking Pool: Cannot withdraw more than staked",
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
                types.uint(1) // Short lock period for testing
            ], deployer.address),
            Tx.contractCall('sbtc-token', 'transfer', [
                types.uint(10000000000),
                types.principal(deployer.address),
                types.principal(user1.address),
                types.none()
            ], deployer.address),
            Tx.contractCall('staking-pool', 'deposit', [
                types.uint(1),
                types.uint(5000000000) // 50 sBTC
            ], user1.address)
        ]);
        
        // Mine blocks to pass lock period
        chain.mineEmptyBlockUntil(chain.blockHeight + 2);
        
        // Try to withdraw more than staked
        block = chain.mineBlock([
            Tx.contractCall('staking-pool', 'withdraw', [
                types.uint(1),
                types.uint(6000000000) // 60 sBTC (more than 50 staked)
            ], user1.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(302); // ERR_INSUFFICIENT_BALANCE
    },
});
