# 🏊 Pool Creation Guide

## 🎯 Quick Setup

Private Key'iniz hazır: `36a74d0be551eba39c98b3a5efe17b876b2174bed67ae093aa091cc53845462601`
Deployer Address: `ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5`

## 🔧 Method 1: Hiro Platform (Recommended)

### Step 1: Access Hiro Platform
1. Go to: https://platform.hiro.so/
2. Connect wallet (use Hiro Wallet or import private key)
3. Switch to **Testnet**

### Step 2: Create Pool 1 (Conservative)
1. Navigate to **Contract Call**
2. Contract Address: `ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5`
3. Contract Name: `staking-poolv2`
4. Function: `create-pool`
5. Parameters:
   ```
   token-contract: 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.sbtc-tokenv2
   risk-profile: u1
   reward-rate: u500000000
   min-stake: u1000000
   max-stake-per-user: u100000000000
   fee-rate: u10000
   deposit-lock-period: u1008
   ```

### Step 3: Create Pool 2 (Moderate)
Same steps, different parameters:
```
token-contract: 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.sbtc-tokenv2
risk-profile: u2
reward-rate: u800000000
min-stake: u5000000
max-stake-per-user: u50000000000
fee-rate: u20000
deposit-lock-period: u2016
```

### Step 4: Create Pool 3 (Aggressive)
Same steps, different parameters:
```
token-contract: 'ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.sbtc-tokenv2
risk-profile: u3
reward-rate: u1500000000
min-stake: u10000000
max-stake-per-user: u10000000000
fee-rate: u50000
deposit-lock-period: u4320
```

## 🔧 Method 2: Leather Wallet Direct

Since you saw contracts in Leather wallet:

1. Open Leather wallet
2. Go to **Contract Call**
3. Use the same parameters as above

## 🔧 Method 3: Manual Transaction (Advanced)

If you want to send raw transactions:

```bash
# Pool 1 Transaction Data
Contract: ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.staking-poolv2
Function: create-pool
Args: ['ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.sbtc-tokenv2, u1, u500000000, u1000000, u100000000000, u10000, u1008]
```

## 📊 Pool Specifications

| Pool | Type | APR | Lock Period | Min Stake | Max Stake | Fee |
|------|------|-----|-------------|-----------|-----------|-----|
| 1 | Conservative | 5% | 7 days | 0.01 sBTC | 1000 sBTC | 1% |
| 2 | Moderate | 8% | 14 days | 0.05 sBTC | 500 sBTC | 2% |
| 3 | Aggressive | 15% | 30 days | 0.1 sBTC | 100 sBTC | 5% |

## ✅ Verification

After creating pools, verify with:

```bash
node test-api.js
```

You should see pool count > 0.

## 🌐 Frontend Testing

Once pools are created:

1. Go to: http://localhost:3000
2. Connect your wallet
3. You should see the pools listed
4. Try a small deposit to test

## 🚀 Next Steps

After pools are created:

1. **Mint some test tokens**:
   - Contract: `ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.sbtc-tokenv2`
   - Function: `mint`
   - Amount: `u1000000000` (10 sBTC)
   - Recipient: Your address

2. **Test deposits**:
   - Start with small amounts
   - Verify transactions in explorer

3. **Create vaults** (optional):
   - Use same method for vault-compounderv2 contract
   - Function: `create-vault`

## 🔍 Explorer Links

After transactions:
- Pool Contract: https://explorer.stacks.co/address/ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.staking-poolv2?chain=testnet
- Token Contract: https://explorer.stacks.co/address/ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.sbtc-tokenv2?chain=testnet

---

**🎯 Choose Method 1 (Hiro Platform) for the easiest experience!**
