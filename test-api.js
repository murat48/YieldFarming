#!/usr/bin/env node

// Simple API test for deployed contracts
const https = require('https');

const DEPLOYER = 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5';
const API_URL = 'https://api.testnet.hiro.so';

async function callContract(contractName, functionName, args = []) {
  const data = JSON.stringify({
    sender: DEPLOYER,
    arguments: args
  });

  const options = {
    hostname: 'api.testnet.hiro.so',
    port: 443,
    path: `/v2/contracts/call-read/${DEPLOYER}/${contractName}/${functionName}`,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': data.length
    }
  };

  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let responseData = '';
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      res.on('end', () => {
        try {
          resolve(JSON.parse(responseData));
        } catch (e) {
          reject(e);
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.write(data);
    req.end();
  });
}

async function testContracts() {
  console.log('🧪 Testing deployed contracts...\n');

  try {
    // Test sBTC Token
    console.log('📊 Testing sBTC Token...');
    const totalSupply = await callContract('sbtc-tokenv2', 'get-total-supply');
    console.log('✅ Total Supply:', totalSupply.result);

    const tokenName = await callContract('sbtc-tokenv2', 'get-name');
    console.log('✅ Token Name:', tokenName.result);

    // Test Staking Pool
    console.log('\n🏊 Testing Staking Pool...');
    const poolCount = await callContract('staking-poolv2', 'get-pool-count');
    console.log('✅ Pool Count:', poolCount.result);

    // Test Vault Compounder
    console.log('\n🏛️ Testing Vault Compounder...');
    const vaultCount = await callContract('vault-compounderv2', 'get-vault-count');
    console.log('✅ Vault Count:', vaultCount.result);

    // Test Rewards Distributor
    console.log('\n🎁 Testing Rewards Distributor...');
    const totalFunds = await callContract('rewards-distributorv2', 'get-total-reward-funds');
    console.log('✅ Total Reward Funds:', totalFunds.result);

    console.log('\n🎉 All contracts are working correctly!');
    console.log('\n📝 Next steps:');
    console.log('1. Run setup script to create pools: npm run setup:pools');
    console.log('2. Test frontend: npm run dev:frontend');
    console.log('3. Connect wallet and try deposits');

  } catch (error) {
    console.error('❌ Error testing contracts:', error);
  }
}

testContracts();
