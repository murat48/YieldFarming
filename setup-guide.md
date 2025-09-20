# 🚀 sBTC Yield Farming Setup Guide

## ✅ Contracts Status
- **sBTC Token**: ✅ Deployed
- **Staking Pool**: ✅ Deployed  
- **Vault Compounder**: ✅ Deployed
- **Rewards Distributor**: ✅ Deployed

## 🏊 Create Initial Pools

The contracts are deployed but no pools exist yet. You need to create 3 initial pools:

### Method 1: Hiro Platform (Recommended)

1. **Go to**: https://platform.hiro.so/
2. **Connect Wallet**: Use your private key or wallet
3. **Switch to Testnet**
4. **Create Contract Call** for each pool:

#### Pool 1: Conservative (5% APR)
- **Contract**: `ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.staking-poolv2`
- **Function**: `create-pool`
- **Parameters**:
  ```
  token-contract: ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.sbtc-tokenv2
  risk-profile: u1
  reward-rate: u500000000
  min-stake: u1000000
  max-stake-per-user: u100000000000
  fee-rate: u10000
  deposit-lock-period: u1008
  ```

#### Pool 2: Moderate (8% APR)
- **Contract**: `ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.staking-poolv2`
- **Function**: `create-pool`
- **Parameters**:
  ```
  token-contract: ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.sbtc-tokenv2
  risk-profile: u2
  reward-rate: u800000000
  min-stake: u5000000
  max-stake-per-user: u50000000000
  fee-rate: u20000
  deposit-lock-period: u2016
  ```

#### Pool 3: Aggressive (15% APR)
- **Contract**: `ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.staking-poolv2`
- **Function**: `create-pool`
- **Parameters**:
  ```
  token-contract: ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.sbtc-tokenv2
  risk-profile: u3
  reward-rate: u1500000000
  min-stake: u10000000
  max-stake-per-user: u10000000000
  fee-rate: u50000
  deposit-lock-period: u4320
  ```

## 🪙 Mint Test Tokens

After creating pools, mint some test sBTC tokens:

1. **Contract**: `ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.sbtc-tokenv2`
2. **Function**: `mint`
3. **Parameters**:
   ```
   amount: u10000000000
   recipient: ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5
   ```

## 🎯 Quick Test

After creating pools and minting tokens:

1. **Refresh** your frontend at http://localhost:3000
2. **Connect** your wallet
3. **You should see** the 3 pools with different risk profiles
4. **Try a small deposit** to test the functionality

## 📊 Pool Specifications

| Pool | Type | APR | Lock Period | Min Stake | Max Stake | Fee |
|------|------|-----|-------------|-----------|-----------|-----|
| 1 | Conservative | 5% | 7 days | 0.01 sBTC | 1000 sBTC | 1% |
| 2 | Moderate | 8% | 14 days | 0.05 sBTC | 500 sBTC | 2% |
| 3 | Aggressive | 15% | 30 days | 0.1 sBTC | 100 sBTC | 5% |

## 🔗 Explorer Links

- **Staking Pool**: https://explorer.stacks.co/address/ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.staking-poolv2?chain=testnet
- **sBTC Token**: https://explorer.stacks.co/address/ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.sbtc-tokenv2?chain=testnet
- **Vault Compounder**: https://explorer.stacks.co/address/ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.vault-compounderv2?chain=testnet

## 🎉 Success!

Once you complete these steps, your sBTC Yield Farming platform will be fully functional with:
- ✅ 3 Staking Pools with different risk profiles
- ✅ Test sBTC tokens for testing
- ✅ Beautiful frontend interface
- ✅ Wallet connection
- ✅ Deposit/withdraw functionality

**Happy Yield Farming! 🚀**
