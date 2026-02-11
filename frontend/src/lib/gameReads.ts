import { call, toAddress, toBool } from './contract';
import type { GuessInfo, RoundLimits, RoundSummary } from './types';

function at(result: any, index: number): string {
  if (Array.isArray(result)) {
    return String(result[index] ?? '0x0');
  }
  if (result?.result && Array.isArray(result.result)) {
    return String(result.result[index] ?? '0x0');
  }
  return '0x0';
}

export async function getRoundSummary(provider: any): Promise<RoundSummary> {
  const result = await call(provider, 'get_round_summary');
  return {
    roundId: BigInt(at(result, 0)),
    status: Number(BigInt(at(result, 1))),
    guesser: toAddress(at(result, 2)),
    answerer: toAddress(at(result, 3)),
    winner: toAddress(at(result, 4)),
    winnerSet: toBool(at(result, 5)),
    questionCount: Number(BigInt(at(result, 6))),
    guessCount: Number(BigInt(at(result, 7))),
    verifiedGuessCount: Number(BigInt(at(result, 8))),
    encryptedSubmitted: toBool(at(result, 9))
  };
}

export async function getRoundLimits(provider: any): Promise<RoundLimits> {
  const result = await call(provider, 'get_round_limits');
  return {
    maxQuestions: Number(BigInt(at(result, 0))),
    maxGuesses: Number(BigInt(at(result, 1)))
  };
}

export async function getRoundCommitment(provider: any, roundId: bigint) {
  const result = await call(provider, 'get_round_commitment', [roundId.toString()]);
  return at(result, 0);
}

export async function getPayloadLen(provider: any, roundId: bigint) {
  const result = await call(provider, 'get_payload_len', [roundId.toString()]);
  return Number(BigInt(at(result, 0)));
}

export async function getPayloadChunk(provider: any, roundId: bigint, index: number) {
  const result = await call(provider, 'get_payload_chunk', [roundId.toString(), index]);
  return at(result, 0);
}

export async function getQuestionRef(provider: any, roundId: bigint, index: number) {
  const result = await call(provider, 'get_question_ref', [roundId.toString(), index]);
  return at(result, 0);
}

export async function getAnswerRef(provider: any, roundId: bigint, index: number) {
  const result = await call(provider, 'get_answer_ref', [roundId.toString(), index]);
  return at(result, 0);
}

export async function getGuess(provider: any, roundId: bigint, index: number): Promise<GuessInfo> {
  const result = await call(provider, 'get_guess', [roundId.toString(), index]);
  return {
    guessValue: Number(BigInt(at(result, 0))),
    verified: toBool(at(result, 1)),
    isMatch: toBool(at(result, 2))
  };
}
