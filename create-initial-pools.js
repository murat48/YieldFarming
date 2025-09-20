#!/usr/bin/env node

const { makeContractCall, broadcastTransaction, AnchorMode, standardPrincipalCV, contractPrincipalCV, uintCV, stringUtf8CV } = require('@stacks/transactions');
const { StacksNetwork } = require('@stacks/network');

// Configuration
const NETWORK = new StacksNetwork({
  url: 'https://api.testnet.hiro.so',
  chainId: 2147483648
});
const PRIVATE_KEY = '36a74d0be551eba39c98b3a5efe17b876b2174bed67ae093aa091cc53845462601';
const DEPLOYER_ADDRESS = 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5';

// Contract addresses
const STAKING_POOL_CONTRACT = 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.staking-poolv2';
const SBTC_TOKEN_CONTRACT = 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.sbtc-tokenv2';

// Pool configurations
const POOLS = [
  {
    name: 'Conservative Pool',
    tokenContract: SBTC_TOKEN_CONTRACT,
    riskProfile: 1,
    rewardRate: 500000000, // 5% APR
    minStake: 1000000, // 0.01 sBTC
    maxStakePerUser: 100000000000, // 1000 sBTC
    feeRate: 10000, // 1%
    depositLockPeriod: 1008 // 7 days (144 blocks per day)
  },
  {
    name: 'Moderate Pool',
    tokenContract: SBTC_TOKEN_CONTRACT,
    riskProfile: 2,
    rewardRate: 800000000, // 8% APR
    minStake: 5000000, // 0.05 sBTC
    maxStakePerUser: 50000000000, // 500 sBTC
    feeRate: 20000, // 2%
    depositLockPeriod: 2016 // 14 days
  },
  {
    name: 'Aggressive Pool',
    tokenContract: SBTC_TOKEN_CONTRACT,
    riskProfile: 3,
    rewardRate: 1500000000, // 15% APR
    minStake: 10000000, // 0.1 sBTC
    maxStakePerUser: 10000000000, // 100 sBTC
    feeRate: 50000, // 5%
    depositLockPeriod: 4320 // 30 days
  }
];

async function createPool(poolConfig, poolIndex) {
  try {
    console.log(`\n🏊 Creating ${poolConfig.name}...`);
    
    const [contractAddress, contractName] = STAKING_POOL_CONTRACT.split('.');
    const [tokenAddress, tokenName] = poolConfig.tokenContract.split('.');
    
    const txOptions = {
      contractAddress,
      contractName,
      functionName: 'create-pool',
      functionArgs: [
        contractPrincipalCV(tokenAddress, tokenName),
        uintCV(poolConfig.riskProfile),
        uintCV(poolConfig.rewardRate),
        uintCV(poolConfig.minStake),
        uintCV(poolConfig.maxStakePerUser),
        uintCV(poolConfig.feeRate),
        uintCV(poolConfig.depositLockPeriod)
      ],
      senderKey: PRIVATE_KEY,
      validateWithAbi: false,
      network: NETWORK,
      anchorMode: AnchorMode.Any,
    };

    const transaction = await makeContractCall(txOptions);
    const broadcastResponse = await broadcastTransaction(transaction, NETWORK);
    
    if (broadcastResponse.error) {
      throw new Error(`Transaction failed: ${broadcastResponse.error}`);
    }
    
    console.log(`✅ ${poolConfig.name} created successfully!`);
    console.log(`   Transaction ID: ${broadcastResponse.txid}`);
    console.log(`   Explorer: https://explorer.stacks.co/txid/${broadcastResponse.txid}?chain=testnet`);
    
    return broadcastResponse.txid;
  } catch (error) {
    console.error(`❌ Failed to create ${poolConfig.name}:`, error.message);
    throw error;
  }
}

async function mintTestTokens() {
  try {
    console.log('\n🪙 Minting test sBTC tokens...');
    
    const [contractAddress, contractName] = SBTC_TOKEN_CONTRACT.split('.');
    
    const txOptions = {
      contractAddress,
      contractName,
      functionName: 'mint',
      functionArgs: [
        uintCV(10000000000), // 100 sBTC
        standardPrincipalCV(DEPLOYER_ADDRESS)
      ],
      senderKey: PRIVATE_KEY,
      validateWithAbi: false,
      network: NETWORK,
      anchorMode: AnchorMode.Any,
    };

    const transaction = await makeContractCall(txOptions);
    const broadcastResponse = await broadcastTransaction(transaction, NETWORK);
    
    if (broadcastResponse.error) {
      throw new Error(`Mint transaction failed: ${broadcastResponse.error}`);
    }
    
    console.log(`✅ Test tokens minted successfully!`);
    console.log(`   Transaction ID: ${broadcastResponse.txid}`);
    console.log(`   Explorer: https://explorer.stacks.co/txid/${broadcastResponse.txid}?chain=testnet`);
    
    return broadcastResponse.txid;
  } catch (error) {
    console.error(`❌ Failed to mint tokens:`, error.message);
    throw error;
  }
}

async function main() {
  console.log('🚀 Starting sBTC Yield Farming Setup...');
  console.log(`📍 Network: Testnet`);
  console.log(`👤 Deployer: ${DEPLOYER_ADDRESS}`);
  
  try {
    // First, mint some test tokens
    await mintTestTokens();
    
    // Wait a bit for the mint transaction to be processed
    console.log('\n⏳ Waiting for mint transaction to be processed...');
    await new Promise(resolve => setTimeout(resolve, 10000));
    
    // Create all pools
    const txIds = [];
    for (let i = 0; i < POOLS.length; i++) {
      const txId = await createPool(POOLS[i], i + 1);
      txIds.push(txId);
      
      // Wait between pool creations
      if (i < POOLS.length - 1) {
        console.log('⏳ Waiting before creating next pool...');
        await new Promise(resolve => setTimeout(resolve, 5000));
      }
    }
    
    console.log('\n🎉 Setup Complete!');
    console.log('\n📊 Created Pools:');
    POOLS.forEach((pool, index) => {
      console.log(`   ${index + 1}. ${pool.name} - ${pool.rewardRate / 100000000}% APR`);
    });
    
    console.log('\n🔗 Transaction IDs:');
    txIds.forEach((txId, index) => {
      console.log(`   Pool ${index + 1}: ${txId}`);
    });
    
    console.log('\n🌐 Next Steps:');
    console.log('   1. Wait 2-3 minutes for transactions to be confirmed');
    console.log('   2. Refresh your frontend at http://localhost:3000');
    console.log('   3. Connect your wallet and start testing!');
    
  } catch (error) {
    console.error('\n💥 Setup failed:', error.message);
    process.exit(1);
  }
}

// Run the setup
main().catch(console.error);
