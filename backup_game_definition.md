# Who Am I? – Hot Seat (2-Player, Onchain Private Identity)

## Overview
A 2-player deduction game where one player (**Guesser**) tries to identify a secret person within a limited number of **yes/no questions** and **ID guesses**. The other player (**Answerer**) knows the identity, but it is stored onchain **only as encrypted data** such that **only the Answerer can decrypt it**.

Correctness of guesses is enforced by **zero-knowledge proofs (ZKPs)**: the Answerer proves whether the Guesser’s guessed ID matches the encrypted identity, without revealing it. The true identity is revealed **only after the round ends**.

---

## Roles

- **Guesser (Hot Seat)**
  - Asks yes/no questions
  - Submits guesses for the hidden identity

- **Answerer**
  - Knows the identity offchain
  - Answers questions
  - Provides ZK proofs for guess correctness

Roles alternate after each round.

---

## Deck

- Admin initializes a deck of **exactly 100 unique person cards**.
- Each card has a unique `card_id`.
- Only **people** are allowed (no objects, fictional entities, or categories).
- The deck is fixed for the game instance and referenced via a `deck_hash` or `deck_root`.

---

## Round Setup

1. A new round starts with two players assigned roles (Guesser / Answerer).
2. A single `card_id` is selected from the deck using a fair randomness protocol.
3. The selected `card_id` is **encrypted to the Answerer’s public key** offchain.
4. Only the resulting **ciphertext** (and metadata) is stored onchain.
   - The Guesser cannot decrypt it.
   - The Answerer can decrypt it locally.

---

## Gameplay Rules

### Questions

- The Guesser may ask **up to 10 questions** per round.
- Each question must be answerable with **Yes / No**.
- The Answerer responds with **Yes** or **No**.
- Questions are not cryptographically verified for truthfulness (answers are socially constrained).
- Questions are not stored anywhere. It is assumed that the players check the number of questions socially.

### Guesses

- The Guesser may submit **up to 3 guesses** per round.
- Each guess consists of a `guessed_card_id`.
- For each guess, the Answerer must submit a **ZK proof** proving whether:
  - the encrypted identity **equals** the guessed ID, or
  - the encrypted identity **does not equal** the guessed ID.

The proof outputs a public boolean `is_match` without revealing the identity.

- If `is_match == true`, the round ends immediately and the Guesser wins.
- If false, the game continues until guesses or questions are exhausted.

---

## End of Round

The round ends when:

- The Guesser makes a **correct guess**, or
- The Guesser uses **3 guesses**, or
- The Guesser reaches **10 questions** and stops.

After the round ends, the hidden identity is **revealed onchain**.

---

## Winning Conditions

- **Guesser wins** if a correct guess is proven within 3 attempts.
- **Answerer wins** if the Guesser fails to guess correctly.

There are **no stakes or payouts**; the game is purely outcome-based.

---

## Technical Specification (Starknet)

### Onchain State (Suggested)

- `admin: ContractAddress`
- `guesser: ContractAddress`
- `answerer: ContractAddress`
- `round_id: u64`
- `deck_hash: felt252`
- `ciphertext: felt252[]`
- `cipher_meta: { scheme_id, pk_fingerprint, nonce, version }`
- `question_count: u8`
- `guess_count: u8`
- `round_status: ACTIVE | ENDED`
- `revealed_card_id: Option<u16>`

### Events

- `RoundStarted(round_id, guesser, answerer, ciphertext_hash)`
- `QuestionAsked(round_id, index, question_hash)`
- `Answered(round_id, index, answer_bool)`
- `GuessSubmitted(round_id, guess_index, guessed_card_id)`
- `GuessProven(round_id, guess_index, is_match)`
- `RoundEnded(round_id, winner)`
- `Revealed(round_id, card_id)`

---

## Cryptography & Privacy Model

### Encryption

- Identity is encrypted offchain under the **Answerer’s public key**.
- Only ciphertext is stored onchain.
- Encryption must bind:
  - `round_id`
  - `answerer_pubkey`
  - `card_id`
  - optional `deck_hash`

This prevents replay or cross-round attacks.

### ZK Guess Proof

For each guess, the Answerer provides a proof with:

**Public Inputs**
- `ciphertext`
- `guessed_card_id`
- `round_id`

**Witness**
- `card_id`
- encryption randomness `r`

**Constraints**
- `ciphertext == Enc(pk_answerer, card_id; r)`
- `is_match = (card_id == guessed_card_id)`

The contract verifies the proof and reads `is_match`.

---

## Randomness & Card Selection

Recommended 2-player fair protocol:

1. Both players commit to random seeds.
2. Both reveal seeds.
3. Seeds are combined to derive randomness.
4. Random value selects `card_id` from the 100-card deck.
5. Answerer encrypts `card_id` and submits ciphertext.

If a player fails to reveal, the round may be voided.

---

## Reveal Phase

After round end, the Answerer must reveal the identity.

Two acceptable methods:

1. **Plain Reveal**
   - Submit `(card_id, r)`
   - Contract verifies encryption consistency

2. **ZK Reveal Proof**
   - Public: `ciphertext, card_id, round_id`
   - Witness: `r`
   - Proves ciphertext decrypts to `card_id`

The contract stores `card_id` and emits a `Revealed` event.

---

## Enforced Limits

- Max questions: **10**
- Max guesses: **3**
- Only Guesser may ask questions / submit guesses
- Only Answerer may answer questions / submit proofs
- All proofs must bind to `round_id` and ciphertext

---

## Optional Extensions

- Attribute-based question verification via structured datasets + ZK
- Timeouts for unanswered questions or missing proofs
- Deck Merkle proofs for stronger deck integrity guarantees
- Bonds / slashing for anti-griefing (even without stakes)

---

## Summary

This design achieves:
- Asymmetric information with **onchain privacy**
- Fully **enforceable guess correctness**
- Minimal trust assumptions for a 2-player game
- Clean separation between social deduction (questions) and cryptographic enforcement (guesses)

