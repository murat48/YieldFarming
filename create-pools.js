#!/usr/bin/env node

const { StacksTestnet } = require('@stacks/network');
const { makeContractCall, broadcastTransaction, AnchorMode } = require('@stacks/transactions');
const { createStacksPrivateKey, getAddressFromPrivateKey, TransactionVersion } = require('@stacks/transactions');

const PRIVATE_KEY = '36a74d0be551eba39c98b3a5efe17b876b2174bed67ae093aa091cc53845462601';
const DEPLOYER = 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5';

const network = new StacksTestnet();
const privateKey = createStacksPrivateKey(PRIVATE_KEY);
const senderAddress = getAddressFromPrivateKey(PRIVATE_KEY, TransactionVersion.Testnet);

console.log('🚀 Creating pools and vaults...');
console.log('Sender:', senderAddress);
console.log('Network: Testnet\n');

async function createPool(poolId, name, riskProfile, rewardRate, minStake, maxStake, fee, lockPeriod) {
  console.log(`📊 Creating ${name} Pool...`);
  
  try {
    const txOptions = {
      contractAddress: DEPLOYER,
      contractName: 'staking-poolv2',
      functionName: 'create-pool',
      functionArgs: [
        `'${DEPLOYER}.sbtc-tokenv2`,
        `u${riskProfile}`,
        `u${rewardRate}`,
        `u${minStake}`,
        `u${maxStake}`,
        `u${fee}`,
        `u${lockPeriod}`
      ],
      senderKey: privateKey,
      validateWithAbi: false,
      network,
      anchorMode: AnchorMode.Any,
    };

    const transaction = await makeContractCall(txOptions);
    const broadcastResponse = await broadcastTransaction(transaction, network);
    
    if (broadcastResponse.error) {
      console.log(`❌ Error creating ${name} pool:`, broadcastResponse.error);
    } else {
      console.log(`✅ ${name} Pool created! TX: ${broadcastResponse.txid}`);
    }
    
    return broadcastResponse;
  } catch (error) {
    console.log(`❌ Error creating ${name} pool:`, error.message);
    return null;
  }
}

async function setupPools() {
  try {
    // 1. Conservative Pool - 5% APR, 7 days lock, 0.01-1000 sBTC, 1% fee
    await createPool(
      1, 
      'Conservative', 
      1, 
      500000000,    // 5% * 1e8
      1000000,      // 0.01 * 1e8
      100000000000, // 1000 * 1e8
      10000,        // 1% * 1e4
      1008          // 7 * 144 blocks
    );
    
    // Wait a bit between transactions
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // 2. Moderate Pool - 8% APR, 14 days lock, 0.05-500 sBTC, 2% fee
    await createPool(
      2, 
      'Moderate', 
      2, 
      800000000,    // 8% * 1e8
      5000000,      // 0.05 * 1e8
      50000000000,  // 500 * 1e8
      20000,        // 2% * 1e4
      2016          // 14 * 144 blocks
    );
    
    // Wait a bit between transactions
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // 3. Aggressive Pool - 15% APR, 30 days lock, 0.1-100 sBTC, 5% fee
    await createPool(
      3, 
      'Aggressive', 
      3, 
      1500000000,   // 15% * 1e8
      10000000,     // 0.1 * 1e8
      10000000000,  // 100 * 1e8
      50000,        // 5% * 1e4
      4320          // 30 * 144 blocks
    );
    
    console.log('\n🎉 Pool creation completed!');
    console.log('\n📝 Next steps:');
    console.log('1. Check pools in frontend: http://localhost:3000');
    console.log('2. Connect your wallet and try deposits');
    console.log('3. Monitor pool performance');
    
  } catch (error) {
    console.error('❌ Error in setup:', error);
  }
}

setupPools();
