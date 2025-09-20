;; sBTC Token Contract
;; Mock SIP-010 compatible sBTC token for testing purposes
;; This contract implements the SIP-010 fungible token standard

;; Constants
(define-constant CONTRACT_OWNER tx-sender)
(define-constant TOKEN_NAME "Stacked Bitcoin")
(define-constant TOKEN_SYMBOL "sBTC")
(define-constant TOKEN_DECIMALS u8)
(define-constant TOKEN_MAX_SUPPLY u2100000000000000) ;; 21M sBTC with 8 decimals

;; Error codes
(define-constant ERR_OWNER_ONLY (err u100))
(define-constant ERR_NOT_TOKEN_OWNER (err u101))
(define-constant ERR_INSUFFICIENT_BALANCE (err u102))
(define-constant ERR_INVALID_AMOUNT (err u103))

;; Data variables
(define-data-var token-uri (optional (string-utf8 256)) none)
(define-data-var total-supply uint u0)

;; Data maps
(define-map token-balances principal uint)
(define-map token-supplies-approved { owner: principal, spender: principal } uint)

;; Private functions

;; Get balance of a principal
(define-private (get-balance-uint (account principal))
  (default-to u0 (map-get? token-balances account))
)

;; Set balance for a principal
(define-private (set-balance (account principal) (amount uint))
  (map-set token-balances account amount)
)

;; Public functions

;; SIP-010 Standard Functions

;; Transfer tokens from sender to recipient
;; @param amount: amount of tokens to transfer (in satoshis)
;; @param sender: principal sending tokens
;; @param recipient: principal receiving tokens  
;; @param memo: optional memo for the transfer
(define-public (transfer (amount uint) (sender principal) (recipient principal) (memo (optional (buff 34))))
  (let
    (
      (sender-balance (get-balance-uint sender))
    )
    (asserts! (is-eq tx-sender sender) ERR_NOT_TOKEN_OWNER)
    (asserts! (> amount u0) ERR_INVALID_AMOUNT)
    (asserts! (>= sender-balance amount) ERR_INSUFFICIENT_BALANCE)
    
    ;; Update balances
    (set-balance sender (- sender-balance amount))
    (set-balance recipient (+ (get-balance-uint recipient) amount))
    
    ;; Print transfer event
    (print {
      type: "sip010_transfer_event",
      token-contract: (as-contract tx-sender),
      amount: amount,
      sender: sender,
      recipient: recipient,
      memo: memo
    })
    
    (ok true)
  )
)

;; Get name of token
(define-read-only (get-name)
  (ok TOKEN_NAME)
)

;; Get symbol of token
(define-read-only (get-symbol)
  (ok TOKEN_SYMBOL)
)

;; Get number of decimals
(define-read-only (get-decimals)
  (ok TOKEN_DECIMALS)
)

;; Get balance of account
;; @param who: principal to check balance for
(define-read-only (get-balance (who principal))
  (ok (get-balance-uint who))
)

;; Get total supply
(define-read-only (get-total-supply)
  (ok (var-get total-supply))
)

;; Get token URI
(define-read-only (get-token-uri)
  (ok (var-get token-uri))
)

;; Admin functions

;; Mint tokens to recipient (admin only)
;; @param amount: amount of tokens to mint
;; @param recipient: principal to receive minted tokens
(define-public (mint (amount uint) (recipient principal))
  (let
    (
      (current-total-supply (var-get total-supply))
      (recipient-balance (get-balance-uint recipient))
    )
    (asserts! (is-eq tx-sender CONTRACT_OWNER) ERR_OWNER_ONLY)
    (asserts! (> amount u0) ERR_INVALID_AMOUNT)
    (asserts! (<= (+ current-total-supply amount) TOKEN_MAX_SUPPLY) ERR_INVALID_AMOUNT)
    
    ;; Update balances and supply
    (set-balance recipient (+ recipient-balance amount))
    (var-set total-supply (+ current-total-supply amount))
    
    ;; Print mint event
    (print {
      type: "sip010_mint_event",
      token-contract: (as-contract tx-sender),
      amount: amount,
      recipient: recipient
    })
    
    (ok true)
  )
)

;; Burn tokens from owner (admin only)
;; @param amount: amount of tokens to burn
;; @param owner: principal whose tokens to burn
(define-public (burn (amount uint) (owner principal))
  (let
    (
      (current-total-supply (var-get total-supply))
      (owner-balance (get-balance-uint owner))
    )
    (asserts! (is-eq tx-sender CONTRACT_OWNER) ERR_OWNER_ONLY)
    (asserts! (> amount u0) ERR_INVALID_AMOUNT)
    (asserts! (>= owner-balance amount) ERR_INSUFFICIENT_BALANCE)
    
    ;; Update balances and supply
    (set-balance owner (- owner-balance amount))
    (var-set total-supply (- current-total-supply amount))
    
    ;; Print burn event
    (print {
      type: "sip010_burn_event",
      token-contract: (as-contract tx-sender),
      amount: amount,
      owner: owner
    })
    
    (ok true)
  )
)

;; Set token URI (admin only)
;; @param uri: new token URI
(define-public (set-token-uri (uri (string-utf8 256)))
  (begin
    (asserts! (is-eq tx-sender CONTRACT_OWNER) ERR_OWNER_ONLY)
    (ok (var-set token-uri (some uri)))
  )
)

;; Initialize contract with initial mint to deployer for testing
(begin
  ;; Mint 1000 sBTC to contract owner for testing
  (unwrap-panic (mint u100000000000 CONTRACT_OWNER))
)
