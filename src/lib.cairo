#[derive(Drop, Serde)]
pub struct RoundSummary {
    pub round_id: u64,
    pub status: u8,
    pub guesser: starknet::ContractAddress,
    pub answerer: starknet::ContractAddress,
    pub winner: starknet::ContractAddress,
    pub winner_set: bool,
    pub question_count: u8,
    pub guess_count: u8,
    pub verified_guess_count: u8,
    pub encrypted_submitted: bool,
}

#[derive(Drop, Serde)]
pub struct RoundLimits {
    pub max_questions: u8,
    pub max_guesses: u8,
}

#[derive(Drop, Serde)]
pub struct GuessInfo {
    pub guess_value: u16,
    pub verified: bool,
    pub is_match: bool,
}

#[starknet::interface]
pub trait IWhoAmIHotSeat<TState> {
    fn set_verifier(ref self: TState, verifier: starknet::ContractAddress);
    fn start_round(
        ref self: TState, guesser: starknet::ContractAddress, answerer: starknet::ContractAddress,
    );
    fn submit_encrypted_card(
        ref self: TState, payload: Span<felt252>, commitment: felt252,
    );
    fn record_question(ref self: TState, question_ref: felt252);
    fn record_answer(ref self: TState, question_index: u8, answer_ref: felt252);
    fn submit_guess(ref self: TState, guess_value: u16) -> u8;
    fn submit_guess_verification(
        ref self: TState,
        guess_index: u8,
        is_match: bool,
        proof: Span<felt252>,
        public_inputs: Span<felt252>,
    );
    fn end_round(ref self: TState);

    fn get_round_summary(self: @TState) -> RoundSummary;
    fn get_round_limits(self: @TState) -> RoundLimits;
    fn get_round_commitment(self: @TState, round_id: u64) -> felt252;
    fn get_payload_len(self: @TState, round_id: u64) -> u32;
    fn get_payload_chunk(self: @TState, round_id: u64, index: u32) -> felt252;
    fn get_question_ref(self: @TState, round_id: u64, question_index: u8) -> felt252;
    fn get_answer_ref(self: @TState, round_id: u64, question_index: u8) -> felt252;
    fn get_guess(self: @TState, round_id: u64, guess_index: u8) -> GuessInfo;
}

#[starknet::interface]
pub trait IGuessVerifier<TState> {
    fn verify(self: @TState, proof: Span<felt252>, public_inputs: Span<felt252>) -> bool;
}

#[starknet::contract]
mod WhoAmIHotSeat {
    use super::{
        GuessInfo, IGuessVerifier, IGuessVerifierDispatcher, IGuessVerifierDispatcherTrait,
        IWhoAmIHotSeat, RoundLimits, RoundSummary,
    };
    use core::traits::TryInto;
    use starknet::{ContractAddress, get_caller_address};
    use starknet::storage::{
        Map, StorageMapReadAccess, StorageMapWriteAccess, StoragePointerReadAccess,
        StoragePointerWriteAccess,
    };

    const STATUS_NOT_STARTED: u8 = 0;
    const STATUS_ACTIVE: u8 = 1;
    const STATUS_ENDED: u8 = 2;

    const MAX_QUESTIONS: u8 = 10;
    const MAX_GUESSES: u8 = 3;

    #[storage]
    struct Storage {
        admin: ContractAddress,
        verifier: ContractAddress,
        round_id: u64,
        status: u8,
        guesser: ContractAddress,
        answerer: ContractAddress,
        winner: ContractAddress,
        winner_set: bool,
        question_count: u8,
        guess_count: u8,
        verified_guess_count: u8,
        encrypted_submitted: bool,

        round_commitment: Map<u64, felt252>,
        round_payload_len: Map<u64, u32>,
        round_payload: Map<(u64, u32), felt252>,

        question_refs: Map<(u64, u8), felt252>,
        answer_refs: Map<(u64, u8), felt252>,
        answer_set: Map<(u64, u8), bool>,

        guess_values: Map<(u64, u8), u16>,
        guess_verified: Map<(u64, u8), bool>,
        guess_match: Map<(u64, u8), bool>,
    }

    fn zero_address() -> ContractAddress {
        0.try_into().unwrap()
    }

    #[constructor]
    fn constructor(ref self: ContractState, admin: ContractAddress) {
        let zero = zero_address();
        let final_admin = if admin == zero { get_caller_address() } else { admin };
        self.admin.write(final_admin);
        self.status.write(STATUS_NOT_STARTED);
    }

    #[abi(embed_v0)]
    impl WhoAmIHotSeatImpl of IWhoAmIHotSeat<ContractState> {
        fn set_verifier(ref self: ContractState, verifier: ContractAddress) {
            self.assert_admin();
            assert(verifier != zero_address(), 'ZERO_ADDR');
            self.verifier.write(verifier);
        }

        fn start_round(
            ref self: ContractState, guesser: ContractAddress, answerer: ContractAddress,
        ) {
            self.assert_admin();
            let zero = zero_address();
            assert(guesser != zero, 'ZERO_GUESSR');
            assert(answerer != zero, 'ZERO_ANSWR');
            assert(guesser != answerer, 'SAME_ROLE');

            let status = self.status.read();
            assert(status != STATUS_ACTIVE, 'ROUND_ON');

            let next_round_id = self.round_id.read() + 1;
            self.round_id.write(next_round_id);
            self.guesser.write(guesser);
            self.answerer.write(answerer);
            self.winner.write(zero);
            self.winner_set.write(false);
            self.question_count.write(0);
            self.guess_count.write(0);
            self.verified_guess_count.write(0);
            self.encrypted_submitted.write(false);
            self.status.write(STATUS_ACTIVE);
        }

        fn submit_encrypted_card(
            ref self: ContractState, payload: Span<felt252>, commitment: felt252,
        ) {
            self.assert_active_round();
            self.assert_answerer();
            assert(!self.encrypted_submitted.read(), 'ALREADY_SET');

            let round_id = self.round_id.read();
            let payload_len = payload.len();
            assert(payload_len > 0, 'EMPTY_PAYLD');

            let mut i: u32 = 0;
            loop {
                if i == payload_len {
                    break;
                }
                let chunk = *payload.at(i);
                self.round_payload.write((round_id, i), chunk);
                i += 1;
            };

            self.round_payload_len.write(round_id, payload_len);
            self.round_commitment.write(round_id, commitment);
            self.encrypted_submitted.write(true);
        }

        fn record_question(ref self: ContractState, question_ref: felt252) {
            self.assert_active_round();
            self.assert_guesser();
            assert(self.encrypted_submitted.read(), 'NO_CIPHER');

            let question_count = self.question_count.read();
            assert(question_count < MAX_QUESTIONS, 'Q_LIMIT');

            let round_id = self.round_id.read();
            self.question_refs.write((round_id, question_count), question_ref);
            self.question_count.write(question_count + 1);
        }

        fn record_answer(ref self: ContractState, question_index: u8, answer_ref: felt252) {
            self.assert_active_round();
            self.assert_answerer();

            let question_count = self.question_count.read();
            assert(question_index < question_count, 'Q_MISSING');

            let round_id = self.round_id.read();
            let answer_key = (round_id, question_index);
            assert(!self.answer_set.read(answer_key), 'A_EXISTS');

            self.answer_refs.write(answer_key, answer_ref);
            self.answer_set.write(answer_key, true);
        }

        fn submit_guess(ref self: ContractState, guess_value: u16) -> u8 {
            self.assert_active_round();
            self.assert_guesser();
            assert(self.encrypted_submitted.read(), 'NO_CIPHER');

            let guess_count = self.guess_count.read();
            assert(guess_count < MAX_GUESSES, 'G_LIMIT');

            let round_id = self.round_id.read();
            self.guess_values.write((round_id, guess_count), guess_value);
            self.guess_count.write(guess_count + 1);

            guess_count
        }

        fn submit_guess_verification(
            ref self: ContractState,
            guess_index: u8,
            is_match: bool,
            proof: Span<felt252>,
            public_inputs: Span<felt252>,
        ) {
            self.assert_active_round();
            self.assert_answerer();

            let guess_count = self.guess_count.read();
            assert(guess_index < guess_count, 'G_MISSING');

            let round_id = self.round_id.read();
            let key = (round_id, guess_index);
            assert(!self.guess_verified.read(key), 'G_VERIF');

            let verifier = self.verifier.read();
            assert(verifier != zero_address(), 'NO_VERIFY');

            // Bind proof inputs to round + guess + expected match and commitment.
            assert(public_inputs.len() == 4, 'PI_LEN');
            let expected_round: felt252 = round_id.into();
            let expected_guess: felt252 = self.guess_values.read(key).into();
            let expected_match: felt252 = if is_match { 1 } else { 0 };
            let expected_commitment = self.round_commitment.read(round_id);

            assert(*public_inputs.at(0) == expected_round, 'PI_ROUND');
            assert(*public_inputs.at(1) == expected_guess, 'PI_GUESS');
            assert(*public_inputs.at(2) == expected_match, 'PI_MATCH');
            assert(*public_inputs.at(3) == expected_commitment, 'PI_COMMIT');

            let is_valid =
                IGuessVerifierDispatcher { contract_address: verifier }.verify(proof, public_inputs);
            assert(is_valid, 'BAD_PROOF');

            self.guess_verified.write(key, true);
            self.guess_match.write(key, is_match);
            self.verified_guess_count.write(self.verified_guess_count.read() + 1);

            if is_match {
                let guesser = self.guesser.read();
                self.winner.write(guesser);
                self.winner_set.write(true);
                self.status.write(STATUS_ENDED);
                return;
            }

            // Auto-resolve for answerer only when all 3 guesses are submitted and verified.
            let verified = self.verified_guess_count.read();
            if guess_count == MAX_GUESSES && verified == MAX_GUESSES {
                let answerer = self.answerer.read();
                self.winner.write(answerer);
                self.winner_set.write(true);
                self.status.write(STATUS_ENDED);
            }
        }

        fn end_round(ref self: ContractState) {
            self.assert_active_round();
            self.assert_round_participant();

            let question_count = self.question_count.read();
            let guess_count = self.guess_count.read();
            let verified_count = self.verified_guess_count.read();

            assert(question_count == MAX_QUESTIONS || guess_count == MAX_GUESSES, 'NOT_READY');
            assert(verified_count == guess_count, 'UNVERIFD');

            let answerer = self.answerer.read();
            self.winner.write(answerer);
            self.winner_set.write(true);
            self.status.write(STATUS_ENDED);
        }

        fn get_round_summary(self: @ContractState) -> RoundSummary {
            RoundSummary {
                round_id: self.round_id.read(),
                status: self.status.read(),
                guesser: self.guesser.read(),
                answerer: self.answerer.read(),
                winner: self.winner.read(),
                winner_set: self.winner_set.read(),
                question_count: self.question_count.read(),
                guess_count: self.guess_count.read(),
                verified_guess_count: self.verified_guess_count.read(),
                encrypted_submitted: self.encrypted_submitted.read(),
            }
        }

        fn get_round_limits(self: @ContractState) -> RoundLimits {
            RoundLimits { max_questions: MAX_QUESTIONS, max_guesses: MAX_GUESSES }
        }

        fn get_round_commitment(self: @ContractState, round_id: u64) -> felt252 {
            self.round_commitment.read(round_id)
        }

        fn get_payload_len(self: @ContractState, round_id: u64) -> u32 {
            self.round_payload_len.read(round_id)
        }

        fn get_payload_chunk(self: @ContractState, round_id: u64, index: u32) -> felt252 {
            self.round_payload.read((round_id, index))
        }

        fn get_question_ref(self: @ContractState, round_id: u64, question_index: u8) -> felt252 {
            self.question_refs.read((round_id, question_index))
        }

        fn get_answer_ref(self: @ContractState, round_id: u64, question_index: u8) -> felt252 {
            self.answer_refs.read((round_id, question_index))
        }

        fn get_guess(self: @ContractState, round_id: u64, guess_index: u8) -> GuessInfo {
            GuessInfo {
                guess_value: self.guess_values.read((round_id, guess_index)),
                verified: self.guess_verified.read((round_id, guess_index)),
                is_match: self.guess_match.read((round_id, guess_index)),
            }
        }
    }

    // Local mock verifier path useful for cairo-test integration.
    // In production set `verifier` to a dedicated Garaga verifier contract.
    #[abi(embed_v0)]
    impl LocalVerifierImpl of IGuessVerifier<ContractState> {
        fn verify(self: @ContractState, proof: Span<felt252>, public_inputs: Span<felt252>) -> bool {
            if public_inputs.len() != 4 {
                return false;
            };
            if proof.len() == 0 {
                return false;
            };
            *proof.at(0) == 1
        }
    }

    #[generate_trait]
    impl InternalImpl of InternalTrait {
        fn assert_admin(self: @ContractState) {
            assert(get_caller_address() == self.admin.read(), 'ONLY_ADMIN');
        }

        fn assert_guesser(self: @ContractState) {
            assert(get_caller_address() == self.guesser.read(), 'ONLY_GUESS');
        }

        fn assert_answerer(self: @ContractState) {
            assert(get_caller_address() == self.answerer.read(), 'ONLY_ANS');
        }

        fn assert_round_participant(self: @ContractState) {
            let caller = get_caller_address();
            let is_guesser = caller == self.guesser.read();
            let is_answerer = caller == self.answerer.read();
            assert(is_guesser || is_answerer, 'ONLY_PART');
        }

        fn assert_active_round(self: @ContractState) {
            assert(self.status.read() == STATUS_ACTIVE, 'NOT_ACTIV');
        }
    }
}

#[starknet::contract]
mod MockGuessVerifier {
    use super::IGuessVerifier;

    #[storage]
    struct Storage {}

    #[constructor]
    fn constructor(ref self: ContractState) {}

    #[abi(embed_v0)]
    impl MockGuessVerifierImpl of IGuessVerifier<ContractState> {
        fn verify(self: @ContractState, proof: Span<felt252>, public_inputs: Span<felt252>) -> bool {
            if public_inputs.len() != 4 {
                return false;
            };
            if proof.len() == 0 {
                return false;
            };
            *proof.at(0) == 1
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{IGuessVerifier, IWhoAmIHotSeat, MockGuessVerifier, WhoAmIHotSeat};
    use core::traits::TryInto;
    use starknet::ContractAddress;
    use starknet::SyscallResultTrait;
    use starknet::syscalls::deploy_syscall;
    use starknet::testing::{set_caller_address, set_contract_address};

    #[test]
    fn can_create_testing_state() {
        let _state = WhoAmIHotSeat::contract_state_for_testing();
    }

    fn addr(v: felt252) -> ContractAddress {
        v.try_into().unwrap()
    }

    #[test]
    fn start_round_sets_roles_and_limits() {
        let mut state = WhoAmIHotSeat::contract_state_for_testing();
        let admin = addr(0);
        let guesser = addr(101);
        let answerer = addr(202);

        set_caller_address(admin);
        IWhoAmIHotSeat::start_round(ref state, guesser, answerer);

        let summary = IWhoAmIHotSeat::get_round_summary(@state);
        assert(summary.round_id == 1, 'BAD_ROUND_ID');
        assert(summary.status == 1, 'BAD_STATUS');
        assert(summary.guesser == guesser, 'BAD_GUESSER');
        assert(summary.answerer == answerer, 'BAD_ANSWERER');

        let limits = IWhoAmIHotSeat::get_round_limits(@state);
        assert(limits.max_questions == 10, 'BAD_MAX_Q');
        assert(limits.max_guesses == 3, 'BAD_MAX_G');
    }

    #[test]
    trait TestUtilsTrait {
        fn deploy_mock_verifier() -> ContractAddress;
    }

    impl TestUtilsImpl of TestUtilsTrait {
        fn deploy_mock_verifier() -> ContractAddress {
            // `MockGuessVerifier` class hash from test artifacts.
            // Kept local to tests as a deployment helper for cairo-test integration.
            let class_hash: starknet::ClassHash =
                0x3ce12ac10a50b5990b0e32f48c6cb816652c357b9ac9a66ab61bb1135da7880
                    .try_into()
                    .unwrap();
            let (address, _) = deploy_syscall(class_hash, 0, [].span(), false).unwrap_syscall();
            address
        }
    }

    #[test]
    #[should_panic]
    fn start_round_rejects_non_admin() {
        let mut game_state = WhoAmIHotSeat::contract_state_for_testing();
        let game_addr = addr(1000);
        let guesser = addr(101);
        let answerer = addr(202);

        set_contract_address(game_addr);
        set_caller_address(addr(7));
        IWhoAmIHotSeat::start_round(ref game_state, guesser, answerer);
    }

    #[test]
    #[should_panic]
    fn submit_ciphertext_rejects_non_answerer() {
        let mut game_state = WhoAmIHotSeat::contract_state_for_testing();
        let game_addr = addr(1000);
        let guesser = addr(101);
        let answerer = addr(202);
        set_contract_address(game_addr);
        set_caller_address(addr(0));
        IWhoAmIHotSeat::set_verifier(ref game_state, addr(4040));
        IWhoAmIHotSeat::start_round(ref game_state, guesser, answerer);
        set_caller_address(answerer);
        IWhoAmIHotSeat::submit_encrypted_card(ref game_state, [42].span(), 999);

        set_caller_address(guesser);
        IWhoAmIHotSeat::submit_encrypted_card(ref game_state, [12].span(), 55);
    }

    #[test]
    #[should_panic]
    fn question_limit_is_enforced() {
        let mut game_state = WhoAmIHotSeat::contract_state_for_testing();
        let game_addr = addr(1000);
        let guesser = addr(101);
        let answerer = addr(202);
        set_contract_address(game_addr);
        set_caller_address(addr(0));
        IWhoAmIHotSeat::set_verifier(ref game_state, addr(4040));
        IWhoAmIHotSeat::start_round(ref game_state, guesser, answerer);
        set_caller_address(answerer);
        IWhoAmIHotSeat::submit_encrypted_card(ref game_state, [42].span(), 999);

        set_caller_address(guesser);
        IWhoAmIHotSeat::record_question(ref game_state, 1);
        IWhoAmIHotSeat::record_question(ref game_state, 2);
        IWhoAmIHotSeat::record_question(ref game_state, 3);
        IWhoAmIHotSeat::record_question(ref game_state, 4);
        IWhoAmIHotSeat::record_question(ref game_state, 5);
        IWhoAmIHotSeat::record_question(ref game_state, 6);
        IWhoAmIHotSeat::record_question(ref game_state, 7);
        IWhoAmIHotSeat::record_question(ref game_state, 8);
        IWhoAmIHotSeat::record_question(ref game_state, 9);
        IWhoAmIHotSeat::record_question(ref game_state, 10);
        IWhoAmIHotSeat::record_question(ref game_state, 11);
    }

    #[test]
    #[should_panic]
    fn guess_limit_is_enforced() {
        let mut game_state = WhoAmIHotSeat::contract_state_for_testing();
        let game_addr = addr(1000);
        let guesser = addr(101);
        let answerer = addr(202);
        set_contract_address(game_addr);
        set_caller_address(addr(0));
        IWhoAmIHotSeat::set_verifier(ref game_state, addr(4040));
        IWhoAmIHotSeat::start_round(ref game_state, guesser, answerer);
        set_caller_address(answerer);
        IWhoAmIHotSeat::submit_encrypted_card(ref game_state, [42].span(), 999);

        set_caller_address(guesser);
        let _ = IWhoAmIHotSeat::submit_guess(ref game_state, 10);
        let _ = IWhoAmIHotSeat::submit_guess(ref game_state, 11);
        let _ = IWhoAmIHotSeat::submit_guess(ref game_state, 12);
        let _ = IWhoAmIHotSeat::submit_guess(ref game_state, 13);
    }

    #[test]
    fn winner_is_guesser_on_match() {
        let mut game_state = WhoAmIHotSeat::contract_state_for_testing();
        let game_addr = addr(1000);
        let guesser = addr(101);
        let answerer = addr(202);
        set_contract_address(game_addr);
        let verifier_addr = TestUtilsTrait::deploy_mock_verifier();
        set_caller_address(addr(0));
        IWhoAmIHotSeat::set_verifier(ref game_state, verifier_addr);
        IWhoAmIHotSeat::start_round(ref game_state, guesser, answerer);
        set_caller_address(answerer);
        IWhoAmIHotSeat::submit_encrypted_card(ref game_state, [42].span(), 999);

        set_caller_address(guesser);
        let _ = IWhoAmIHotSeat::submit_guess(ref game_state, 55);

        set_caller_address(answerer);
        IWhoAmIHotSeat::submit_guess_verification(
            ref game_state,
            0,
            true,
            [1].span(),
            [1, 55, 1, 999].span(),
        );

        let summary = IWhoAmIHotSeat::get_round_summary(@game_state);
        assert(summary.status == 2, 'ROUND_NOT_ENDED');
        assert(summary.winner_set, 'WINNER_NOT_SET');
        assert(summary.winner == guesser, 'WINNER_NOT_GUESSER');
    }

    #[test]
    fn winner_is_answerer_after_three_verified_misses() {
        let mut game_state = WhoAmIHotSeat::contract_state_for_testing();
        let game_addr = addr(1000);
        let guesser = addr(101);
        let answerer = addr(202);
        set_contract_address(game_addr);
        let verifier_addr = TestUtilsTrait::deploy_mock_verifier();
        set_caller_address(addr(0));
        IWhoAmIHotSeat::set_verifier(ref game_state, verifier_addr);
        IWhoAmIHotSeat::start_round(ref game_state, guesser, answerer);
        set_caller_address(answerer);
        IWhoAmIHotSeat::submit_encrypted_card(ref game_state, [42].span(), 999);

        set_caller_address(guesser);
        let _ = IWhoAmIHotSeat::submit_guess(ref game_state, 11);
        let _ = IWhoAmIHotSeat::submit_guess(ref game_state, 12);
        let _ = IWhoAmIHotSeat::submit_guess(ref game_state, 13);

        set_caller_address(answerer);
        IWhoAmIHotSeat::submit_guess_verification(ref game_state, 0, false, [1].span(), [1, 11, 0, 999].span());
        IWhoAmIHotSeat::submit_guess_verification(ref game_state, 1, false, [1].span(), [1, 12, 0, 999].span());
        IWhoAmIHotSeat::submit_guess_verification(ref game_state, 2, false, [1].span(), [1, 13, 0, 999].span());

        let summary = IWhoAmIHotSeat::get_round_summary(@game_state);
        assert(summary.status == 2, 'ROUND_NOT_ENDED');
        assert(summary.winner_set, 'WINNER_NOT_SET');
        assert(summary.winner == answerer, 'WINNER_NOT_ANSWERER');
    }

    #[test]
    #[should_panic]
    fn end_round_requires_verified_guesses() {
        let mut game_state = WhoAmIHotSeat::contract_state_for_testing();
        let game_addr = addr(1000);
        let guesser = addr(101);
        let answerer = addr(202);
        set_contract_address(game_addr);
        set_caller_address(addr(0));
        IWhoAmIHotSeat::set_verifier(ref game_state, addr(4040));
        IWhoAmIHotSeat::start_round(ref game_state, guesser, answerer);
        set_caller_address(answerer);
        IWhoAmIHotSeat::submit_encrypted_card(ref game_state, [42].span(), 999);

        set_caller_address(guesser);
        let _ = IWhoAmIHotSeat::submit_guess(ref game_state, 11);
        let _ = IWhoAmIHotSeat::submit_guess(ref game_state, 12);
        let _ = IWhoAmIHotSeat::submit_guess(ref game_state, 13);

        IWhoAmIHotSeat::end_round(ref game_state);
    }

    #[test]
    fn verifier_flow_with_local_mock_verifier_is_end_to_end() {
        let mut game_state = WhoAmIHotSeat::contract_state_for_testing();
        let game_addr = addr(1000);
        let guesser = addr(101);
        let answerer = addr(202);

        set_contract_address(game_addr);
        let verifier_addr = TestUtilsTrait::deploy_mock_verifier();
        set_caller_address(addr(0));
        IWhoAmIHotSeat::set_verifier(ref game_state, verifier_addr);
        IWhoAmIHotSeat::start_round(ref game_state, guesser, answerer);
        set_caller_address(answerer);
        IWhoAmIHotSeat::submit_encrypted_card(ref game_state, [42].span(), 999);

        set_caller_address(guesser);
        let guess_index = IWhoAmIHotSeat::submit_guess(ref game_state, 55);
        assert(guess_index == 0, 'BAD_GIDX');

        set_caller_address(answerer);
        IWhoAmIHotSeat::submit_guess_verification(
            ref game_state,
            0,
            false,
            [1].span(),
            [1, 55, 0, 999].span(),
        );

        let guess_info = IWhoAmIHotSeat::get_guess(@game_state, 1, 0);
        assert(guess_info.verified, 'NOT_VERIF');
    }

    #[test]
    fn mock_verifier_contract_accepts_valid_marker() {
        let mock_state = MockGuessVerifier::contract_state_for_testing();
        let ok = IGuessVerifier::verify(@mock_state, [1].span(), [9, 8, 7, 6].span());
        let bad = IGuessVerifier::verify(@mock_state, [0].span(), [9, 8, 7, 6].span());
        assert(ok, 'MOCK_SHOULD_PASS');
        assert(!bad, 'MOCK_SHOULD_FAIL');
    }
}
