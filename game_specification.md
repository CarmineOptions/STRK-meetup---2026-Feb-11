# Who Am I? - Hot Seat

## 1. Game Scope
- Game type: 2-player deduction game.
- Players: exactly 2.
- Roles:
  - `guesser`: asks questions and tries to guess the secret card value.
  - `answerer` (also the `dealer`): receives/deals the secret value and answers questions.
- There are no penalties in the game rules.

## 2. Round Rules
1. A round starts with one `guesser` and one `answerer/dealer`.
2. The guesser may ask up to 10 questions.
3. The answerer responds to each question.
4. The guesser may submit up to 3 guesses of the secret card value.
5. If one guess is correct, the guesser wins the round immediately.
6. If all 3 guesses are used without success, the answerer wins.
7. If the question limit (10) is reached before a correct guess, the round ends and the answerer wins unless a valid guess is made within the allowed 3 guesses.

## 3. Constraints
- Min players: 2.
- Max players: 2.
- Max questions per round: 10.
- Max guesses per round: 3.
- Penalties: none.

## 4. Privacy and Dealing Model
- Card dealing happens offchain.
- The `answerer/dealer` is the only account that can understand the real card value behind the private onchain representation.
- The real card value is encrypted offchain.
- The encrypted value is submitted onchain by the `answerer/dealer`.
- Other accounts can read the onchain encrypted payload but cannot derive the plaintext card value.

## 5. Technical Specification (Starknet + Garaga)

### 5.1 Stack
- Chain: Starknet.
- Proof system integration: Garaga.
- No backend requirement is assumed; interactions can be wallet-to-contract.

### 5.2 Contract Roles and Access
- `guesser_address`: account allowed to ask questions and submit guesses.
- `answerer_address`: account allowed to submit encrypted card data, answer questions, and submit proof artifacts.
- Enforce role-restricted entrypoints for all round actions.

### 5.3 Core Onchain State (suggested)
- `round_id: u64`
- `guesser: ContractAddress`
- `answerer: ContractAddress`
- `status: enum { NotStarted, Active, Ended }`
- `question_count: u8`
- `guess_count: u8`
- `max_questions: u8` (set to 10)
- `max_guesses: u8` (set to 3)
- `encrypted_card_commitment: felt252` (or hash)
- `encrypted_card_payload: Span<felt252>` (or equivalent serialized cipher payload)
- `winner: Option<ContractAddress>`

### 5.4 Required Onchain Actions
- `start_round(guesser, answerer)`
- `submit_encrypted_card(payload, commitment)` - callable only by `answerer`.
- `record_question(question_ref)` - callable only by `guesser`, increments question counter (up to 10).
- `record_answer(question_index, answer_ref)` - callable only by `answerer`.
- `submit_guess(guess_value)` - callable only by `guesser`, increments guess counter (up to 3).
- `submit_guess_verification(proof_data, public_inputs)` - callable only by `answerer`.
- `end_round()` - resolves winner by success/failure rules.

Note: `question_ref` / `answer_ref` can be hashes or compact encodings to reduce onchain storage.

### 5.5 Proof and Verification Flow
- For each guess, the answerer/dealer provides Garaga-compatible proof material showing whether the guess matches the hidden value (without disclosing plaintext unless reveal is desired by product policy).
- Public inputs should bind at minimum:
  - `round_id`
  - submitted encrypted commitment/payload reference
  - guess value
  - match result flag (if the circuit exposes it)
- Contract verifies proof before accepting the guess outcome.

### 5.6 Security Requirements
- Enforce strict caller checks for guesser/answerer-only functions.
- Bind encrypted data and proof inputs to `round_id` to avoid replay between rounds.
- Reject actions once round status is `Ended`.
- Reject guesses/questions above configured limits.
- Ensure the encrypted payload is submitted exactly once per round (or versioned with strict replacement rules).

### 5.7 Events (suggested)
- `RoundStarted(round_id, guesser, answerer)`
- `EncryptedCardSubmitted(round_id, commitment)`
- `QuestionRecorded(round_id, question_index, question_ref)`
- `AnswerRecorded(round_id, question_index, answer_ref)`
- `GuessSubmitted(round_id, guess_index, guess_value)`
- `GuessVerified(round_id, guess_index, is_match)`
- `RoundEnded(round_id, winner)`

## 6. Win Resolution Logic
- If `is_match == true` for any guess within 3 attempts: winner = guesser.
- If guess_count reaches 3 with no match: winner = answerer.
- If gameplay is stopped after 10 questions and no successful guess has been verified: winner = answerer.

## 7. Implementation Notes
- Keep question/answer text handling lightweight (hash or reference), since game interaction is primarily in-person.
- Preserve deterministic state transitions to simplify testing and integration.
- Add unit and integration tests for:
  - role enforcement,
  - question/guess caps,
  - proof verification gating,
  - round end and winner calculation.
