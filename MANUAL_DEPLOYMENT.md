# Manual Deployment Guide - sBTC Yield Farming

## 🚨 Clarinet Terminal UI Sorunu Çözümü

Clarinet'in terminal UI sorunu nedeniyle deployment otomatik olarak iptal ediliyor. Bu rehber manuel deployment yöntemlerini gösterir.

## 📋 Deployment Bilgileri

### Contract Names (v2)
- `sbtc-tokenv2`
- `rewards-distributorv2`
- `staking-poolv2`
- `vault-compounderv2`

### Deployer Address
```
ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5
```

### Total Cost
~0.515530 STX

## 🔧 Manuel Deployment Yöntemleri

### Yöntem 1: Hiro Platform (Önerilen)

1. **Hesap Oluştur**: [platform.hiro.so](https://platform.hiro.so/) adresinde hesap oluştur
2. **Wallet Bağla**: Hiro Wallet veya Xverse'i bağla
3. **Testnet'e Geç**: Network'ü testnet olarak ayarla
4. **Deploy Contracts**: Sırayla şu kontratları deploy et:

   **Sıralama Önemli** (dependencies nedeniyle):
   ```
   1. sbtc-token.clar → sbtc-tokenv2
   2. rewards-distributor.clar → rewards-distributorv2
   3. staking-pool.clar → staking-poolv2
   4. vault-compounder.clar → vault-compounderv2
   ```

### Yöntem 2: Stacks CLI

```bash
# Stacks CLI kurulumu
npm install -g @stacks/cli

# Deploy işlemi (her contract için)
stx deploy_contract \
  --network testnet \
  --privateKey "YOUR_PRIVATE_KEY" \
  contracts/sbtc-token.clar \
  sbtc-tokenv2
```

### Yöntem 3: Clarinet Batch Mode

```bash
# Environment variable olarak onay ver
export CLARINET_DEPLOY_CONFIRM=yes

# Deploy komutu
clarinet deployments apply --testnet --batch
```

### Yöntem 4: Non-Interactive Mode

```bash
# Otomatik onay için
yes | clarinet deployments apply --testnet
```

## 🔍 Deployment Verification

Deploy sonrası kontrol için:

```bash
# Contract'ların deploy edildiğini kontrol et
curl -s "https://api.testnet.hiro.so/v1/accounts/ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5" | jq '.balance'

# Her contract için
curl -s "https://api.testnet.hiro.so/v2/contracts/interface/ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5/sbtc-tokenv2"
```

## 📝 Post-Deployment Checklist

1. **✅ Contract Verification**
   - [ ] sbtc-tokenv2 deployed
   - [ ] rewards-distributorv2 deployed
   - [ ] staking-poolv2 deployed
   - [ ] vault-compounderv2 deployed

2. **✅ Frontend Update**
   ```bash
   # frontend/.env.local güncelle
   NEXT_PUBLIC_SBTC_TOKEN_CONTRACT=ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.sbtc-tokenv2
   NEXT_PUBLIC_STAKING_POOL_CONTRACT=ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.staking-poolv2
   NEXT_PUBLIC_VAULT_COMPOUNDER_CONTRACT=ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.vault-compounderv2
   NEXT_PUBLIC_REWARDS_DISTRIBUTOR_CONTRACT=ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.rewards-distributorv2
   ```

3. **✅ Initial Setup**
   ```bash
   # Pool'ları oluştur
   npm run setup:pools
   
   # Frontend'i test et
   npm run dev:frontend
   ```

## 🚀 Quick Deploy Script

Bu script'i kullanarak hızlı deployment yapabilirsiniz:

```bash
#!/bin/bash
# quick-deploy.sh

echo "🚀 Starting sBTC Yield Farming Deployment..."

# Check if STX balance is sufficient
echo "💰 Checking STX balance..."
curl -s "https://api.testnet.hiro.so/v1/accounts/ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5" | jq '.balance'

# Deploy using Hiro Platform or manual method
echo "📝 Please deploy contracts manually using Hiro Platform:"
echo "1. https://platform.hiro.so/"
echo "2. Deploy in this order:"
echo "   - sbtc-token.clar → sbtc-tokenv2"
echo "   - rewards-distributor.clar → rewards-distributorv2"
echo "   - staking-pool.clar → staking-poolv2"
echo "   - vault-compounder.clar → vault-compounderv2"

echo "✅ Deployment ready!"
```

## 🔧 Troubleshooting

### Clarinet UI Hatası
```bash
# Çözüm 1: Headless mode
export DISPLAY=""
clarinet deployments apply --testnet

# Çözüm 2: Docker kullan
docker run --rm -v $(pwd):/workspace hirosystems/clarinet deployments apply --testnet
```

### Network Bağlantı Sorunları
```bash
# Testnet bağlantısını test et
curl -s https://api.testnet.hiro.so/extended/v1/status

# Alternatif endpoint
curl -s https://stacks-node-api.testnet.stacks.co/extended/v1/status
```

## 📞 Yardım

Sorun yaşarsanız:
1. [Stacks Discord](https://discord.gg/stacks) - #clarinet kanalı
2. [GitHub Issues](https://github.com/hirosystems/clarinet/issues)
3. [Hiro Support](https://support.hiro.so/)

---

**🎯 Bu rehberi kullanarak contract'larınızı başarıyla deploy edebilirsiniz!**
