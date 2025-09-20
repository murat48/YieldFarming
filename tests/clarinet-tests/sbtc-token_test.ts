import { Clarinet, Tx, Chain, Account, types } from 'https://deno.land/x/clarinet@v1.0.0/index.ts';
import { assertEquals } from 'https://deno.land/std@0.90.0/testing/asserts.ts';

Clarinet.test({
    name: "sBTC Token: Can get token info",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        
        let block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'get-name', [], deployer.address),
            Tx.contractCall('sbtc-token', 'get-symbol', [], deployer.address),
            Tx.contractCall('sbtc-token', 'get-decimals', [], deployer.address),
            Tx.contractCall('sbtc-token', 'get-total-supply', [], deployer.address)
        ]);
        
        block.receipts[0].result.expectOk().expectAscii("Stacked Bitcoin");
        block.receipts[1].result.expectOk().expectAscii("sBTC");
        block.receipts[2].result.expectOk().expectUint(8);
        block.receipts[3].result.expectOk().expectUint(100000000000); // Initial mint
    },
});

Clarinet.test({
    name: "sBTC Token: Can transfer tokens",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        const user2 = accounts.get('wallet_2')!;
        
        // Check initial balance
        let block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'get-balance', [types.principal(deployer.address)], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectUint(100000000000);
        
        // Transfer tokens from deployer to user1
        block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'transfer', [
                types.uint(1000000000), // 10 sBTC
                types.principal(deployer.address),
                types.principal(user1.address),
                types.none()
            ], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectBool(true);
        
        // Check balances after transfer
        block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'get-balance', [types.principal(deployer.address)], deployer.address),
            Tx.contractCall('sbtc-token', 'get-balance', [types.principal(user1.address)], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectUint(99000000000);
        block.receipts[1].result.expectOk().expectUint(1000000000);
        
        // User1 transfers to user2
        block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'transfer', [
                types.uint(500000000), // 5 sBTC
                types.principal(user1.address),
                types.principal(user2.address),
                types.none()
            ], user1.address)
        ]);
        block.receipts[0].result.expectOk().expectBool(true);
        
        // Check final balances
        block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'get-balance', [types.principal(user1.address)], deployer.address),
            Tx.contractCall('sbtc-token', 'get-balance', [types.principal(user2.address)], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectUint(500000000);
        block.receipts[1].result.expectOk().expectUint(500000000);
    },
});

Clarinet.test({
    name: "sBTC Token: Transfer fails with insufficient balance",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        // Try to transfer more than balance
        let block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'transfer', [
                types.uint(200000000000), // More than total supply
                types.principal(deployer.address),
                types.principal(user1.address),
                types.none()
            ], deployer.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(102); // ERR_INSUFFICIENT_BALANCE
    },
});

Clarinet.test({
    name: "sBTC Token: Transfer fails when not token owner",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        const user2 = accounts.get('wallet_2')!;
        
        // User1 tries to transfer deployer's tokens
        let block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'transfer', [
                types.uint(1000000000),
                types.principal(deployer.address),
                types.principal(user2.address),
                types.none()
            ], user1.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(101); // ERR_NOT_TOKEN_OWNER
    },
});

Clarinet.test({
    name: "sBTC Token: Admin can mint tokens",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        // Check initial supply
        let block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'get-total-supply', [], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectUint(100000000000);
        
        // Mint tokens to user1
        block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'mint', [
                types.uint(5000000000), // 50 sBTC
                types.principal(user1.address)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectBool(true);
        
        // Check new supply and user balance
        block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'get-total-supply', [], deployer.address),
            Tx.contractCall('sbtc-token', 'get-balance', [types.principal(user1.address)], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectUint(105000000000);
        block.receipts[1].result.expectOk().expectUint(5000000000);
    },
});

Clarinet.test({
    name: "sBTC Token: Non-admin cannot mint tokens",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const user1 = accounts.get('wallet_1')!;
        const user2 = accounts.get('wallet_2')!;
        
        // User1 tries to mint tokens
        let block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'mint', [
                types.uint(1000000000),
                types.principal(user2.address)
            ], user1.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(100); // ERR_OWNER_ONLY
    },
});

Clarinet.test({
    name: "sBTC Token: Admin can burn tokens",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        
        // Check initial balance and supply
        let block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'get-balance', [types.principal(deployer.address)], deployer.address),
            Tx.contractCall('sbtc-token', 'get-total-supply', [], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectUint(100000000000);
        block.receipts[1].result.expectOk().expectUint(100000000000);
        
        // Burn tokens
        block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'burn', [
                types.uint(10000000000), // 100 sBTC
                types.principal(deployer.address)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectBool(true);
        
        // Check new balance and supply
        block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'get-balance', [types.principal(deployer.address)], deployer.address),
            Tx.contractCall('sbtc-token', 'get-total-supply', [], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectUint(90000000000);
        block.receipts[1].result.expectOk().expectUint(90000000000);
    },
});

Clarinet.test({
    name: "sBTC Token: Cannot burn more than balance",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        // Try to burn from user with no balance
        let block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'burn', [
                types.uint(1000000000),
                types.principal(user1.address)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(102); // ERR_INSUFFICIENT_BALANCE
    },
});

Clarinet.test({
    name: "sBTC Token: Can set token URI",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        // Check initial URI (should be none)
        let block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'get-token-uri', [], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectNone();
        
        // Set token URI
        block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'set-token-uri', [
                types.ascii("https://example.com/sbtc-metadata.json")
            ], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectBool(true);
        
        // Check new URI
        block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'get-token-uri', [], deployer.address)
        ]);
        block.receipts[0].result.expectOk().expectSome().expectAscii("https://example.com/sbtc-metadata.json");
        
        // Non-admin cannot set URI
        block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'set-token-uri', [
                types.ascii("https://malicious.com/fake-metadata.json")
            ], user1.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(100); // ERR_OWNER_ONLY
    },
});

Clarinet.test({
    name: "sBTC Token: Cannot mint beyond max supply",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        // Try to mint beyond max supply (21M sBTC = 2100000000000000)
        let block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'mint', [
                types.uint(2100000000000000), // Max supply
                types.principal(user1.address)
            ], deployer.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(103); // ERR_INVALID_AMOUNT (exceeds max supply)
    },
});

Clarinet.test({
    name: "sBTC Token: Cannot transfer zero amount",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get('deployer')!;
        const user1 = accounts.get('wallet_1')!;
        
        // Try to transfer zero amount
        let block = chain.mineBlock([
            Tx.contractCall('sbtc-token', 'transfer', [
                types.uint(0),
                types.principal(deployer.address),
                types.principal(user1.address),
                types.none()
            ], deployer.address)
        ]);
        block.receipts[0].result.expectErr().expectUint(103); // ERR_INVALID_AMOUNT
    },
});
