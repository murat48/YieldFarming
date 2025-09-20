import { Clarinet, Tx, Chain, Account, types } from 'https://deno.land/x/clarinet@v1.0.0/index.ts';
import { assertEquals } from 'https://deno.land/std@0.90.0/testing/asserts.ts';

Clarinet.test({
    name: "Rewards Distributor: Can set reward token",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        
        // Set reward token contract
        let block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'set-reward-token', [
                types.principal(deployer.address + '.sbtc-token')
            ], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectBool(true);
        
        // Check reward token is set
        block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'get-reward-token', [], deployer.address)
        ]);
        block.receipts[0].result.expectSome().expectPrincipal(deployer.address + '.sbtc-token');
    },
});

Clarinet.test({
    name: "Rewards Distributor: Non-admin cannot set reward token",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        // User1 tries to set reward token
        let block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'set-reward-token', [
                types.principal(deployer.address + '.sbtc-token')
            ], user1.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(200); // ERR_OWNER_ONLY
    },
});

Clarinet.test({
    name: "Rewards Distributor: Can fund rewards",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        
        // Set reward token first
        let block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'set-reward-token', [
                types.principal(deployer.address + '.sbtc-token')
            ], deployer.address)
        ]);
        
        // Fund rewards
        block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'fund-rewards', [
                types.uint(10000000000) // 100 sBTC
            ], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectBool(true);
        
        // Check total reward funds
        block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'get-total-reward-funds', [], deployer.address)
        ]);
        block.receipts[0].result.expectUint(10000000000);
    },
});

Clarinet.test({
    name: "Rewards Distributor: Can configure pool rewards",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        
        // Configure pool reward rate
        let block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'set-pool-reward-rate', [
                types.uint(1), // pool-id
                types.uint(500000000), // 5% reward rate (scaled by 1e8)
                types.uint(50) // 50% allocation weight
            ], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectBool(true);
        
        // Check pool configuration
        block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'get-pool-reward-config', [
                types.uint(1)
            ], deployer.address)
        ]);
        
        const config = block.receipts[0].result.expectSome().expectTuple();
        assertEquals(config['reward-rate'], types.uint(500000000));
        assertEquals(config['allocation-weight'], types.uint(50));
        assertEquals(config['active'], types.bool(true));
    },
});

Clarinet.test({
    name: "Rewards Distributor: Can authorize distributors",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const stakingPool = accounts.get('wallet_1')!; // Simulating staking pool contract
        
        // Authorize distributor
        let block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'authorize-distributor', [
                types.principal(stakingPool.address)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectBool(true);
        
        // Check authorization
        block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'is-distributor-authorized', [
                types.principal(stakingPool.address)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectBool(true);
    },
});

Clarinet.test({
    name: "Rewards Distributor: Can calculate pool rewards",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        
        // Configure pool first
        let block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'set-pool-reward-rate', [
                types.uint(1),
                types.uint(1000000000), // 10% reward rate
                types.uint(100)
            ], deployer.address)
        ]);
        
        // Calculate pool rewards
        block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'calculate-pool-rewards', [
                types.uint(1), // pool-id
                types.uint(100000000000), // 1000 sBTC total staked
                types.uint(5256) // ~10% of year in blocks
            ], deployer.address)
        ]);
        
        // Should return approximately 10% * 1000 * (5256/52560) = ~100 sBTC
        const expectedRewards = 10000000000; // 100 sBTC
        block.receipts[0].result.expectOk().expectUint(expectedRewards);
    },
});

Clarinet.test({
    name: "Rewards Distributor: Can calculate user rewards",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        
        // Configure pool first
        let block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'set-pool-reward-rate', [
                types.uint(1),
                types.uint(500000000), // 5% reward rate
                types.uint(100)
            ], deployer.address)
        ]);
        
        // Calculate user rewards
        block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'calculate-user-rewards', [
                types.uint(1), // pool-id
                types.uint(10000000000), // 100 sBTC user stake
                types.uint(5256) // ~10% of year in blocks
            ], deployer.address)
        ]);
        
        // Should return approximately 5% * 100 * (5256/52560) = ~5 sBTC
        const expectedRewards = 500000000; // 5 sBTC
        block.receipts[0].result.expectOk().expectUint(expectedRewards);
    },
});

Clarinet.test({
    name: "Rewards Distributor: Can pause and resume pool rewards",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        
        // Configure pool first
        let block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'set-pool-reward-rate', [
                types.uint(1),
                types.uint(500000000),
                types.uint(50)
            ], deployer.address)
        ]);
        
        // Pause pool rewards
        block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'pause-pool-rewards', [
                types.uint(1)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectBool(true);
        
        // Check pool is paused
        block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'get-pool-reward-config', [
                types.uint(1)
            ], deployer.address)
        ]);
        const pausedConfig = block.receipts[0].result.expectSome().expectTuple();
        assertEquals(pausedConfig['active'], types.bool(false));
        
        // Resume pool rewards
        block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'resume-pool-rewards', [
                types.uint(1)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectBool(true);
        
        // Check pool is active again
        block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'get-pool-reward-config', [
                types.uint(1)
            ], deployer.address)
        ]);
        const resumedConfig = block.receipts[0].result.expectSome().expectTuple();
        assertEquals(resumedConfig['active'], types.bool(true));
    },
});

Clarinet.test({
    name: "Rewards Distributor: Cannot distribute without authorization",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        // Set reward token and fund
        let block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'set-reward-token', [
                types.principal(deployer.address + '.sbtc-token')
            ], deployer.address),
            Tx.contractCall('rewards-distributor', 'fund-rewards', [
                types.uint(10000000000)
            ], deployer.address),
            Tx.contractCall('rewards-distributor', 'set-pool-reward-rate', [
                types.uint(1),
                types.uint(500000000),
                types.uint(50)
            ], deployer.address)
        ]);
        
        // Try to distribute without authorization
        block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'distribute-reward', [
                types.uint(1),
                types.principal(user1.address),
                types.uint(1000000000)
            ], user1.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(200); // ERR_OWNER_ONLY (unauthorized)
    },
});

Clarinet.test({
    name: "Rewards Distributor: Cannot distribute more than available funds",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        // Set up with limited funds
        let block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'set-reward-token', [
                types.principal(deployer.address + '.sbtc-token')
            ], deployer.address),
            Tx.contractCall('rewards-distributor', 'fund-rewards', [
                types.uint(1000000000) // Only 10 sBTC
            ], deployer.address),
            Tx.contractCall('rewards-distributor', 'set-pool-reward-rate', [
                types.uint(1),
                types.uint(500000000),
                types.uint(50)
            ], deployer.address),
            Tx.contractCall('rewards-distributor', 'authorize-distributor', [
                types.principal(deployer.address)
            ], deployer.address)
        ]);
        
        // Try to distribute more than available
        block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'distribute-reward', [
                types.uint(1),
                types.principal(user1.address),
                types.uint(2000000000) // 20 sBTC (more than available)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(202); // ERR_INSUFFICIENT_FUNDS
    },
});

Clarinet.test({
    name: "Rewards Distributor: Invalid allocation weight fails",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        
        // Try to set allocation weight > 100
        let block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'set-pool-reward-rate', [
                types.uint(1),
                types.uint(500000000),
                types.uint(150) // > 100
            ], deployer.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(203); // ERR_INVALID_AMOUNT
        
        // Try to set allocation weight = 0
        block = chain.mineBlock([
            Tx.contractCall('rewards-distributor', 'set-pool-reward-rate', [
                types.uint(1),
                types.uint(500000000),
                types.uint(0) // = 0
            ], deployer.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(203); // ERR_INVALID_AMOUNT
    },
});
