#!/usr/bin/env node

const https = require('https');

const DEPLOYER = 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5';
const PRIVATE_KEY = '36a74d0be551eba39c98b3a5efe17b876b2174bed67ae093aa091cc53845462601';

console.log('🚀 Creating pools using direct API calls...');
console.log('Deployer:', DEPLOYER);
console.log('Network: Testnet\n');

// Bu script pool'ları manuel olarak oluşturmak için talimatlar verir
// Çünkü contract çağrıları transaction imzalama gerektirir

console.log('📋 Pool Creation Instructions:');
console.log('==================================\n');

console.log('🔧 Use Hiro Platform (https://platform.hiro.so/) to create pools:');
console.log('1. Connect your wallet with this address:', DEPLOYER);
console.log('2. Navigate to Contract Call');
console.log('3. Use contract:', DEPLOYER + '.staking-poolv2');
console.log('4. Function: create-pool\n');

console.log('📊 Pool 1 - Conservative:');
console.log('Parameters:');
console.log('- token-contract:', `'${DEPLOYER}.sbtc-tokenv2`);
console.log('- risk-profile: u1');
console.log('- reward-rate: u500000000');
console.log('- min-stake: u1000000');
console.log('- max-stake-per-user: u100000000000');
console.log('- fee-rate: u10000');
console.log('- deposit-lock-period: u1008\n');

console.log('📊 Pool 2 - Moderate:');
console.log('Parameters:');
console.log('- token-contract:', `'${DEPLOYER}.sbtc-tokenv2`);
console.log('- risk-profile: u2');
console.log('- reward-rate: u800000000');
console.log('- min-stake: u5000000');
console.log('- max-stake-per-user: u50000000000');
console.log('- fee-rate: u20000');
console.log('- deposit-lock-period: u2016\n');

console.log('📊 Pool 3 - Aggressive:');
console.log('Parameters:');
console.log('- token-contract:', `'${DEPLOYER}.sbtc-tokenv2`);
console.log('- risk-profile: u3');
console.log('- reward-rate: u1500000000');
console.log('- min-stake: u10000000');
console.log('- max-stake-per-user: u10000000000');
console.log('- fee-rate: u50000');
console.log('- deposit-lock-period: u4320\n');

console.log('🎯 Alternative: Use Clarinet Console');
console.log('==================================');
console.log('Run these commands in Clarinet console:\n');

const pools = [
  {
    name: 'Conservative',
    params: `'${DEPLOYER}.sbtc-tokenv2 u1 u500000000 u1000000 u100000000000 u10000 u1008`
  },
  {
    name: 'Moderate', 
    params: `'${DEPLOYER}.sbtc-tokenv2 u2 u800000000 u5000000 u50000000000 u20000 u2016`
  },
  {
    name: 'Aggressive',
    params: `'${DEPLOYER}.sbtc-tokenv2 u3 u1500000000 u10000000 u10000000000 u50000 u4320`
  }
];

pools.forEach((pool, i) => {
  console.log(`Pool ${i + 1} (${pool.name}):`);
  console.log(`(contract-call? '${DEPLOYER}.staking-poolv2' create-pool ${pool.params})`);
  console.log('');
});

console.log('💡 After creating pools, test with:');
console.log('node test-api.js');
console.log('');
console.log('🌐 Then check frontend: http://localhost:3000');

// Test current pool count
async function testPoolCount() {
  console.log('\n🧪 Testing current pool count...');
  
  const data = JSON.stringify({
    sender: DEPLOYER,
    arguments: []
  });

  const options = {
    hostname: 'api.testnet.hiro.so',
    port: 443,
    path: `/v2/contracts/call-read/${DEPLOYER}/staking-poolv2/get-pool-count`,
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
          const result = JSON.parse(responseData);
          console.log('Current pool count:', result.result);
          resolve(result);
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

testPoolCount().catch(console.error);
