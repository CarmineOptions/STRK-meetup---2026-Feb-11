# Who Am I? Hot Seat - Unified Frontend Specification

## Goal
Build a simple frontend for the Starknet game with no backend. Users connect using Ready or Braavos wallets and interact directly with the deployed contracts.

## Constraints
- No backend.
- Wallet-only auth (connected address defines role).
- Chain is source of truth.
- Keep UI minimal and role-based.

## App Structure

### Page 1: Connect
Purpose: connect wallet and enter app.

User sees:
- App title and one-line description.
- Connect options: Ready, Braavos.
- Connected address + network after success.

Actions:
- Connect wallet.
- Disconnect wallet.

### Page 2: Lobby (Round Overview)
Purpose: show current game state and route user to relevant actions.

User sees:
- Round summary: `round_id`, `status`, `guesser`, `answerer`, `winner`.
- Counters: `question_count`, `answer_count`, `guess_count`.
- Role badge for connected user: `Admin` / `Guesser` / `Answerer` / `Viewer`.

Actions:
- Navigate to setup/gameplay/reveal sections.

### Page 3: Setup
Purpose: round initialization and pre-game steps.

Sections:
- Admin section:
  - Inputs: guesser address, answerer address.
  - Buttons: `Start Round`, `Set Verifier`.
- Player seed section (Guesser and Answerer):
  - Seed input.
  - Buttons: `Commit Seed`, `Reveal Seed`.
- Answerer ciphertext section:
  - Inputs: ciphertext array, scheme id, pk fingerprint, nonce, version.
  - Button: `Submit Ciphertext`.

### Page 4: Gameplay
Purpose: main guessing loop.

Sections:
- Guesser section:
  - Ask question (question hash/input).
  - Submit guess (`card_id` in `0..99`).
  - End round (`End Round`).
- Answerer section:
  - Answer question (`question_index`, yes/no).
  - Submit guess proof (`guess_index`, `is_match`, proof array).

### Page 5: Reveal
Purpose: complete round and show result.

Sections:
- Round result summary: status, winner.
- Answerer reveal form:
  - Inputs: `card_id`, `nonce`, proof array.
  - Button: `Reveal Card`.
- Final display:
  - Revealed card id.

## Role Matrix

### Admin
Sees:
- Full round status.
- Admin controls in Setup.

Can do:
- `start_round`
- `set_verifier`

### Guesser
Sees:
- Round status, counters, guess/question forms.

Can do:
- `commit_seed`, `reveal_seed`
- `ask_question`
- `submit_guess`
- `end_round_by_guesser`

### Answerer
Sees:
- Seed, ciphertext, answer/proof, reveal forms.

Can do:
- `commit_seed`, `reveal_seed`
- `submit_ciphertext`
- `answer_question`
- `submit_guess_proof`
- `reveal_card`

### Viewer
Sees:
- Read-only state.

Can do:
- Nothing (no write buttons).

## Contract Mapping

### Read Methods (poll or refetch after tx)
- `get_config`
- `get_round`
- `get_round_counters`
- `get_ciphertext_hash`
- `get_ciphertext_window`
- `get_reveal`
- `get_seed_commit_status`

### Write Methods
- Admin: `start_round`, `set_verifier`
- Players: `commit_seed`, `reveal_seed`
- Answerer: `submit_ciphertext`, `answer_question`, `submit_guess_proof`, `reveal_card`
- Guesser: `ask_question`, `submit_guess`, `end_round_by_guesser`

## Frontend Technical Notes
- Stack: React + TypeScript (or Next.js) with `starknet.js`.
- Wallets: use standard Starknet wallet connector flow for Ready/Braavos.
- Suggested modules:
  - `lib/wallet.ts`
  - `lib/contracts.ts`
  - `lib/gameQueries.ts`
  - `lib/gameActions.ts`
  - `lib/role.ts`

## UX Rules
- Show only role-allowed actions.
- Disable actions while tx is pending.
- Validate inputs before sending tx:
  - `card_id` range `0..99`
  - required fields for proofs/ciphertext
- Always refetch chain state after tx confirmation.
- Display clear status: idle, pending, success, error.

## MVP Scope
Include:
- Wallet connection (Ready/Braavos).
- The 5 pages above.
- Role-based action visibility.
- Transaction feedback + state refresh.

Exclude:
- Backend services.
- Matchmaking.
- Chat/social features.
- Advanced analytics.
