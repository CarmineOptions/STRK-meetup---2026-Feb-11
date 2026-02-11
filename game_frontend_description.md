# Who Am I? Hot Seat - Frontend Description

## 1. Goal
Build a simple no-backend web app for a 2-player Starknet game.

Primary goals:
- Let users connect with Ready or Braavos wallets.
- Keep flow minimal and clear.
- Show only role-allowed actions (Admin, Guesser, Answerer).
- Use onchain contract state as the single source of truth.

Out of scope:
- Backend services
- Matchmaking
- Chat
- Offchain game server

---

## 2. Product + Technical Design

### Stack
- Frontend: React + TypeScript (or Next.js)
- Wallet + chain: `starknet` (starknet.js)
- Optional UI state/query tools: React Query/Zustand

### Wallet Connection
Use standard Starknet wallet connection flow:
- Detect injected wallets from browser.
- Support Ready and Braavos as available injected providers.
- On connect, store:
  - `address`
  - `chainId`
  - `account`

### Contract Integration
Write calls map to:
- `set_verifier`
- `start_round`
- `submit_encrypted_card`
- `record_question`
- `record_answer`
- `submit_guess`
- `submit_guess_verification`
- `end_round`

Read calls map to:
- `get_round_summary`
- `get_round_limits`
- `get_round_commitment`
- `get_payload_len`
- `get_payload_chunk`
- `get_question_ref`
- `get_answer_ref`
- `get_guess`

### Role Resolution
Role is derived client-side from chain state:
- `Admin` if connected address == configured admin address
- `Guesser` if address == `round_summary.guesser`
- `Answerer` if address == `round_summary.answerer`
- `Viewer` otherwise

### Core Validation Rules
- Disable write actions if wallet is disconnected.
- Disable role-forbidden actions.
- Question count must not exceed 10.
- Guess count must not exceed 3.
- Proof submit requires `guess_index` that exists.
- End round allowed only when contract conditions are met.

---

## 3. UI/UX
Keep pages to minimum: **3 pages total**.

## Page 1: Connect
Purpose: enter app and connect wallet.

Sections:
- Game title + short explanation
- Connect buttons:
  - Connect Ready
  - Connect Braavos
- Connected wallet badge:
  - address
  - chain id
  - disconnect button

Actions:
- Connect/disconnect wallet
- Continue to Game page

---

## Page 2: Game (Single Unified Gameplay Screen)
Purpose: one screen for all game actions with role-based panels.

Shared (all users):
- Round header:
  - `round_id`, `status`, `winner_set`, `winner`
- Counters:
  - `question_count`, `guess_count`, `verified_guess_count`
- Encryption status:
  - `encrypted_submitted`
  - commitment preview (`get_round_commitment`)
- Role badge: Admin / Guesser / Answerer / Viewer

### Admin panel (visible only to Admin)
- Inputs:
  - `verifier_address`
  - `guesser_address`
  - `answerer_address`
- Actions:
  - `Set Verifier` -> `set_verifier`
  - `Start Round` -> `start_round`

### Guesser panel (visible only to Guesser)
- Question input:
  - `question_ref` (felt/hash)
  - `Record Question` -> `record_question`
- Guess input:
  - `guess_value` (u16)
  - `Submit Guess` -> `submit_guess`
- Round control:
  - `End Round` -> `end_round`

### Answerer panel (visible only to Answerer)
- Cipher submit:
  - `payload` (felt array)
  - `commitment` (felt)
  - `Submit Encrypted Card` -> `submit_encrypted_card`
- Answer submit:
  - `question_index`
  - `answer_ref` (felt/hash)
  - `Record Answer` -> `record_answer`
- Guess verification submit:
  - `guess_index`
  - `is_match` (bool)
  - `proof` (felt array)
  - `public_inputs` (felt array)
  - `Submit Guess Verification` -> `submit_guess_verification`

### Viewer panel
- Read-only state only
- No write actions

UX behavior:
- All tx buttons show states: idle / signing / pending / success / failed.
- Refetch round summary after every successful tx.
- Show human-readable error messages for common reverts (e.g., role mismatch, limits reached).

---

## Page 3: Round Data (Debug/Inspect)
Purpose: compact inspector for onchain references, useful for users and developers.

Sections:
- Payload inspector:
  - input `round_id`
  - show `payload_len`
  - fetch `payload_chunk(index)`
- Q/A inspector:
  - input `question_index`
  - read `get_question_ref`, `get_answer_ref`
- Guess inspector:
  - input `guess_index`
  - read `get_guess`

This page is optional in production UI but recommended during early release.

---

## 4. User Journey by Role

### Admin
1. Connect wallet.
2. Open Game page.
3. Set verifier address.
4. Start round with guesser + answerer addresses.
5. Monitor state.

### Guesser
1. Connect wallet.
2. Wait until assigned as guesser.
3. Ask up to 10 questions.
4. Submit up to 3 guesses.
5. Optionally end round when conditions allow.

### Answerer (Dealer)
1. Connect wallet.
2. Wait until assigned as answerer.
3. Submit encrypted card payload + commitment.
4. Record answers for asked questions.
5. Submit proof verification for each guess.

---

## 5. Frontend File Structure (Suggested)
- `src/lib/wallet.ts` - connect/disconnect/account state via starknet.js
- `src/lib/contract.ts` - contract instance + ABI wiring
- `src/lib/gameReads.ts` - all read calls
- `src/lib/gameWrites.ts` - all write calls
- `src/lib/role.ts` - role derivation logic
- `src/pages/connect.tsx`
- `src/pages/game.tsx`
- `src/pages/round-data.tsx`

---

## 6. MVP Acceptance Criteria
- User can connect Ready or Braavos wallet.
- App shows correct role from onchain state.
- Only allowed actions are enabled per role.
- Admin can configure verifier and start round.
- Guesser can record questions and submit guesses.
- Answerer can submit ciphertext, answers, and guess verifications.
- Round/winner state updates correctly after transactions.
- No backend dependency.
