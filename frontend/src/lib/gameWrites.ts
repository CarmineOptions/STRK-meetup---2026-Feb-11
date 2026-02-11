import { execute } from './contract';

export async function setVerifier(account: any, verifierAddress: string) {
  return execute(account, 'set_verifier', [verifierAddress]);
}

export async function startRound(account: any, guesser: string, answerer: string) {
  return execute(account, 'start_round', [guesser, answerer]);
}

export async function submitEncryptedCard(account: any, payload: string[], commitment: string) {
  return execute(account, 'submit_encrypted_card', [payload, commitment]);
}

export async function recordQuestion(account: any, questionRef: string) {
  return execute(account, 'record_question', [questionRef]);
}

export async function recordAnswer(account: any, questionIndex: number, answerRef: string) {
  return execute(account, 'record_answer', [questionIndex, answerRef]);
}

export async function submitGuess(account: any, guessValue: number) {
  return execute(account, 'submit_guess', [guessValue]);
}

export async function submitGuessVerification(
  account: any,
  guessIndex: number,
  isMatch: boolean,
  proof: string[],
  publicInputs: string[]
) {
  return execute(account, 'submit_guess_verification', [guessIndex, isMatch, proof, publicInputs]);
}

export async function endRound(account: any) {
  return execute(account, 'end_round', []);
}
