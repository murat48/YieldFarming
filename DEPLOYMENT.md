# sBTC Yield Farming - Deployment Guide

## 🎉 Kontratlar Başarıyla Hazırlandı!

Tüm smart contract'lar başarıyla derlenmiş ve testnet'e deploy edilmeye hazır durumda.

## 📋 Deployment Bilgileri

### Deployer Address
```
ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5
```

### Contract Addresses (Testnet)
Deploy edildikten sonra şu adresler kullanılacak:
- **sBTC Token**: `ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.sbtc-tokenv2`
- **Rewards Distributor**: `ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.rewards-distributorv2`
- **Staking Pool**: `ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.staking-poolv2`
- **Vault Compounder**: `ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.vault-compounderv2`

### Deployment Costs
- **sBTC Token**: 49,170 µSTX
- **Rewards Distributor**: 92,430 µSTX
- **Staking Pool**: 187,560 µSTX
- **Vault Compounder**: 186,370 µSTX
- **Total Cost**: ~0.515530 STX

## 🚀 Deployment Adımları

### 1. Testnet STX Token Alma
Deployment için testnet STX token'larına ihtiyacınız var:
- [Stacks Testnet Faucet](https://explorer.stacks.co/sandbox/faucet?chain=testnet) adresinden STX alın
- Minimum 1 STX gerekli (deployment cost + gas fees için)

### 2. Wallet Kurulumu
- [Hiro Wallet](https://wallet.hiro.so/) veya [Xverse Wallet](https://www.xverse.app/) kurun
- Testnet moduna geçin
- Seed phrase'inizi güvenli bir yerde saklayın

### 3. Manuel Deployment (Önerilen)
Terminal UI sorunu nedeniyle, kontratları manuel olarak deploy edebilirsiniz:

#### Option A: Hiro Platform
1. [Hiro Platform](https://platform.hiro.so/) hesabı oluşturun
2. "Deploy Contract" seçeneğini kullanın
3. Sırayla şu kontratları deploy edin:
   - `contracts/sbtc-token.clar`
   - `contracts/rewards-distributor.clar`
   - `contracts/staking-pool.clar`
   - `contracts/vault-compounder.clar`

#### Option B: Clarinet (Tekrar Deneme)
```bash
cd /home/muratkeskin/yieldfarm
clarinet deployments apply --testnet
# Y tuşuna basarak onaylayın
```

### 4. Frontend Configuration
Deploy edildikten sonra frontend'i güncelleyin:

```bash
# frontend/.env.local dosyasını güncelleyin
NEXT_PUBLIC_NETWORK=testnet
NEXT_PUBLIC_STACKS_API_URL=https://api.testnet.hiro.so
NEXT_PUBLIC_SBTC_TOKEN_CONTRACT=ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.sbtc-tokenv2
NEXT_PUBLIC_STAKING_POOL_CONTRACT=ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.staking-poolv2
NEXT_PUBLIC_VAULT_COMPOUNDER_CONTRACT=ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.vault-compounderv2
NEXT_PUBLIC_REWARDS_DISTRIBUTOR_CONTRACT=ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.rewards-distributorv2
```

### 5. Initial Setup (Post-Deployment)
Deploy edildikten sonra initial setup için:

```bash
# Setup pools script'ini çalıştırın
npm run setup:pools
```

## 🔗 Explorer Links (Deploy Sonrası)
- **sBTC Token**: https://explorer.stacks.co/address/ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.sbtc-tokenv2?chain=testnet
- **Staking Pool**: https://explorer.stacks.co/address/ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.staking-poolv2?chain=testnet
- **Vault Compounder**: https://explorer.stacks.co/address/ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.vault-compounderv2?chain=testnet
- **Rewards Distributor**: https://explorer.stacks.co/address/ST2422HP3GFF0X0EZ785C8QPGW5951ZF0QR39PEC5.rewards-distributorv2?chain=testnet

## ✅ Verification
Deploy edildikten sonra doğrulamak için:

1. **Contract Verification**: Explorer'da contract'ların görünür olduğunu kontrol edin
2. **Frontend Test**: `npm run dev:frontend` ile frontend'i test edin
3. **Contract Interaction**: Temel fonksiyonları test edin

## 🎯 Sonraki Adımlar

1. **Pool Creation**: Admin olarak staking pool'ları oluşturun
2. **Vault Setup**: Auto-compound vault'ları kurun
3. **Token Distribution**: Test token'larını dağıtın
4. **UI Testing**: Tüm frontend fonksiyonlarını test edin
5. **Documentation**: Kullanıcı rehberi hazırlayın

## 🔒 Security Notes

- **Admin Functions**: Sadece contract owner admin fonksiyonları çağırabilir
- **Emergency Controls**: Pause/resume fonksiyonları acil durumlar için hazır
- **Input Validation**: Tüm user input'lar validate edilir
- **Integer Overflow**: Güvenli matematik operasyonları kullanılır

## 📞 Support

Deployment sırasında sorun yaşarsanız:
1. [Stacks Discord](https://discord.gg/stacks) community'sine katılın
2. [Clarinet Documentation](https://docs.hiro.so/clarinet) inceleyin
3. [Hiro Support](https://support.hiro.so/) ile iletişime geçin

---

**🎉 Tebrikler! sBTC Yield Farming platformunuz deploy edilmeye hazır!**
