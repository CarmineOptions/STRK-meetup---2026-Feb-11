export type Role = 'Admin' | 'Guesser' | 'Answerer' | 'Viewer';

export type RoundSummary = {
  roundId: bigint;
  status: number;
  guesser: string;
  answerer: string;
  winner: string;
  winnerSet: boolean;
  questionCount: number;
  guessCount: number;
  verifiedGuessCount: number;
  encryptedSubmitted: boolean;
};

export type RoundLimits = {
  maxQuestions: number;
  maxGuesses: number;
};

export type GuessInfo = {
  guessValue: number;
  verified: boolean;
  isMatch: boolean;
};

export type WalletState = {
  connectorName: string;
  address: string;
  chainId: string;
  account: any;
  provider: any;
} | null;
