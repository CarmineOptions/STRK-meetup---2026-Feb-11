import { useEffect, useMemo, useState } from 'react';
import { ADMIN_ADDRESS } from './lib/contract';
import { connectWallet, disconnectWallet, getAvailableConnectors } from './lib/wallet';
import {
  getAnswerRef,
  getGuess,
  getPayloadChunk,
  getPayloadLen,
  getQuestionRef,
  getRoundCommitment,
  getRoundLimits,
  getRoundSummary
} from './lib/gameReads';
import {
  endRound,
  recordAnswer,
  recordQuestion,
  setVerifier,
  startRound,
  submitEncryptedCard,
  submitGuess,
  submitGuessVerification
} from './lib/gameWrites';
import type { GuessInfo, Role, RoundLimits, RoundSummary, WalletState } from './lib/types';

const EMPTY_SUMMARY: RoundSummary = {
  roundId: 0n,
  status: 0,
  guesser: '0x0',
  answerer: '0x0',
  winner: '0x0',
  winnerSet: false,
  questionCount: 0,
  guessCount: 0,
  verifiedGuessCount: 0,
  encryptedSubmitted: false
};

const EMPTY_LIMITS: RoundLimits = { maxQuestions: 10, maxGuesses: 3 };

type Page = 'connect' | 'game' | 'data';

type UiMsg = { type: 'ok' | 'err'; text: string } | null;

function parseList(value: string): string[] {
  return value
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
}

function normalize(address: string) {
  return address.toLowerCase();
}

function roleFromState(address: string | undefined, summary: RoundSummary): Role {
  if (!address) return 'Viewer';
  const addr = normalize(address);
  if (ADMIN_ADDRESS && normalize(ADMIN_ADDRESS) === addr) return 'Admin';
  if (normalize(summary.guesser) === addr) return 'Guesser';
  if (normalize(summary.answerer) === addr) return 'Answerer';
  return 'Viewer';
}

export function App() {
  const [page, setPage] = useState<Page>('connect');
  const [wallet, setWallet] = useState<WalletState>(null);
  const [summary, setSummary] = useState<RoundSummary>(EMPTY_SUMMARY);
  const [limits, setLimits] = useState<RoundLimits>(EMPTY_LIMITS);
  const [commitment, setCommitment] = useState('0x0');
  const [message, setMessage] = useState<UiMsg>(null);
  const [busy, setBusy] = useState(false);

  const role = useMemo(() => roleFromState(wallet?.address, summary), [wallet?.address, summary]);

  const [verifierAddress, setVerifierAddress] = useState('');
  const [guesserAddress, setGuesserAddress] = useState('');
  const [answererAddress, setAnswererAddress] = useState('');

  const [cipherPayload, setCipherPayload] = useState('42');
  const [cipherCommitment, setCipherCommitment] = useState('999');

  const [questionRef, setQuestionRef] = useState('0');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answerRef, setAnswerRef] = useState('0');

  const [guessValue, setGuessValue] = useState(0);
  const [guessIndex, setGuessIndex] = useState(0);
  const [isMatch, setIsMatch] = useState(false);
  const [proofRaw, setProofRaw] = useState('1');
  const [publicInputsRaw, setPublicInputsRaw] = useState('1,55,0,999');

  const [inspectRoundId, setInspectRoundId] = useState('1');
  const [inspectIndex, setInspectIndex] = useState('0');
  const [payloadLen, setPayloadLen] = useState<number | null>(null);
  const [payloadChunk, setPayloadChunk] = useState('');
  const [qRefValue, setQRefValue] = useState('');
  const [aRefValue, setARefValue] = useState('');
  const [guessInfo, setGuessInfo] = useState<GuessInfo | null>(null);

  const provider = wallet?.provider;

  async function refreshState() {
    if (!provider) return;
    try {
      const [nextSummary, nextLimits] = await Promise.all([
        getRoundSummary(provider),
        getRoundLimits(provider)
      ]);
      setSummary(nextSummary);
      setLimits(nextLimits);
      if (nextSummary.roundId > 0n) {
        setCommitment(await getRoundCommitment(provider, nextSummary.roundId));
      }
    } catch (err: any) {
      setMessage({ type: 'err', text: err.message || 'Failed to read contract state' });
    }
  }

  useEffect(() => {
    if (!provider) return;
    refreshState();
  }, [provider]);

  async function withTx(action: () => Promise<any>, okText: string) {
    try {
      setBusy(true);
      setMessage(null);
      const tx = await action();
      setMessage({ type: 'ok', text: `${okText} tx: ${tx?.transaction_hash || 'submitted'}` });
      await refreshState();
    } catch (err: any) {
      setMessage({ type: 'err', text: err.message || 'Transaction failed' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app stack">
      <div className="card stack">
        <div className="title">Who Am I - Hot Seat</div>
        <div className="subtitle">Live Starknet app + separate mock screens. Neobrutalist UI.</div>
        <div className="row tabs">
          <button className={page === 'connect' ? 'active' : ''} onClick={() => setPage('connect')}>Connect</button>
          <button className={page === 'game' ? 'active' : ''} onClick={() => setPage('game')}>Game</button>
          <button className={page === 'data' ? 'active' : ''} onClick={() => setPage('data')}>Round Data</button>
          <a href="/mock.html"><button className="ghost">Open Mock Version</button></a>
        </div>
      </div>

      {message && <div className={`message ${message.type}`}>{message.text}</div>}

      {page === 'connect' && (
        <div className="card stack">
          <h3 className="panel-title">Wallet Connection</h3>
          <div className="row">
            {getAvailableConnectors().map((c) => (
              <button key={c.key} disabled={!c.available || busy} onClick={async () => {
                try {
                  setBusy(true);
                  const connected = await connectWallet(c.key);
                  setWallet(connected);
                  setMessage({ type: 'ok', text: `${c.label} connected` });
                } catch (err: any) {
                  setMessage({ type: 'err', text: err.message || 'Connection failed' });
                } finally {
                  setBusy(false);
                }
              }}>
                Connect {c.label} {c.available ? '' : '(Not detected)'}
              </button>
            ))}
            <button className="secondary" disabled={!wallet || busy} onClick={async () => {
              await disconnectWallet(wallet);
              setWallet(null);
              setMessage({ type: 'ok', text: 'Disconnected' });
            }}>Disconnect</button>
          </div>

          <div className="kv small">
            <div>Connector</div><div>{wallet?.connectorName || '-'}</div>
            <div>Address</div><div className="mono">{wallet?.address || '-'}</div>
            <div>Chain</div><div className="mono">{wallet?.chainId || '-'}</div>
            <div>Role</div><div><span className={`badge role-${role.toLowerCase()}`}>{role}</span></div>
            <div>Admin (env)</div><div className="mono">{ADMIN_ADDRESS || 'not set'}</div>
          </div>
        </div>
      )}

      {page === 'game' && (
        <div className="stack">
          <div className="card stack">
            <h3 className="panel-title">Round Overview</h3>
            <div className="row"><button className="secondary" disabled={!provider || busy} onClick={refreshState}>Refresh</button></div>
            <div className="grid">
              <div className="span-6 kv small">
                <div>round_id</div><div>{summary.roundId.toString()}</div>
                <div>status</div><div>{summary.status} (0:not started, 1:active, 2:ended)</div>
                <div>winner_set</div><div>{String(summary.winnerSet)}</div>
                <div>winner</div><div className="mono">{summary.winner}</div>
                <div>guesser</div><div className="mono">{summary.guesser}</div>
                <div>answerer</div><div className="mono">{summary.answerer}</div>
              </div>
              <div className="span-6 kv small">
                <div>question_count</div><div>{summary.questionCount} / {limits.maxQuestions}</div>
                <div>guess_count</div><div>{summary.guessCount} / {limits.maxGuesses}</div>
                <div>verified_guess_count</div><div>{summary.verifiedGuessCount}</div>
                <div>encrypted_submitted</div><div>{String(summary.encryptedSubmitted)}</div>
                <div>commitment</div><div className="mono">{commitment}</div>
                <div>Your Role</div><div><span className={`badge role-${role.toLowerCase()}`}>{role}</span></div>
              </div>
            </div>
          </div>

          <div className="grid">
            <div className="card span-4 stack">
              <h3 className="panel-title">Admin Panel</h3>
              <input placeholder="verifier address" value={verifierAddress} onChange={(e) => setVerifierAddress(e.target.value)} />
              <button disabled={busy || role !== 'Admin' || !wallet?.account} onClick={() => withTx(() => setVerifier(wallet!.account, verifierAddress), 'Verifier set')}>Set Verifier</button>
              <input placeholder="guesser address" value={guesserAddress} onChange={(e) => setGuesserAddress(e.target.value)} />
              <input placeholder="answerer address" value={answererAddress} onChange={(e) => setAnswererAddress(e.target.value)} />
              <button disabled={busy || role !== 'Admin' || !wallet?.account} onClick={() => withTx(() => startRound(wallet!.account, guesserAddress, answererAddress), 'Round started')}>Start Round</button>
            </div>

            <div className="card span-4 stack">
              <h3 className="panel-title">Guesser Panel</h3>
              <input placeholder="question_ref (felt/hash)" value={questionRef} onChange={(e) => setQuestionRef(e.target.value)} />
              <button disabled={busy || role !== 'Guesser' || !wallet?.account} onClick={() => withTx(() => recordQuestion(wallet!.account, questionRef), 'Question recorded')}>Record Question</button>

              <input type="number" placeholder="guess_value" value={guessValue} onChange={(e) => setGuessValue(Number(e.target.value || 0))} />
              <button disabled={busy || role !== 'Guesser' || !wallet?.account} onClick={() => withTx(() => submitGuess(wallet!.account, guessValue), 'Guess submitted')}>Submit Guess</button>

              <button className="warn" disabled={busy || role !== 'Guesser' || !wallet?.account} onClick={() => withTx(() => endRound(wallet!.account), 'Round ended')}>End Round</button>
            </div>

            <div className="card span-4 stack">
              <h3 className="panel-title">Answerer Panel</h3>
              <textarea placeholder="payload comma-separated" value={cipherPayload} onChange={(e) => setCipherPayload(e.target.value)} />
              <input placeholder="commitment" value={cipherCommitment} onChange={(e) => setCipherCommitment(e.target.value)} />
              <button disabled={busy || role !== 'Answerer' || !wallet?.account} onClick={() => withTx(() => submitEncryptedCard(wallet!.account, parseList(cipherPayload), cipherCommitment), 'Encrypted card submitted')}>Submit Encrypted Card</button>

              <div className="row">
                <input type="number" placeholder="question_index" value={questionIndex} onChange={(e) => setQuestionIndex(Number(e.target.value || 0))} />
                <input placeholder="answer_ref" value={answerRef} onChange={(e) => setAnswerRef(e.target.value)} />
              </div>
              <button disabled={busy || role !== 'Answerer' || !wallet?.account} onClick={() => withTx(() => recordAnswer(wallet!.account, questionIndex, answerRef), 'Answer recorded')}>Record Answer</button>

              <div className="row">
                <input type="number" placeholder="guess_index" value={guessIndex} onChange={(e) => setGuessIndex(Number(e.target.value || 0))} />
                <select value={String(isMatch)} onChange={(e) => setIsMatch(e.target.value === 'true')}>
                  <option value="false">is_match = false</option>
                  <option value="true">is_match = true</option>
                </select>
              </div>
              <textarea placeholder="proof comma-separated" value={proofRaw} onChange={(e) => setProofRaw(e.target.value)} />
              <textarea placeholder="public_inputs comma-separated" value={publicInputsRaw} onChange={(e) => setPublicInputsRaw(e.target.value)} />
              <button disabled={busy || role !== 'Answerer' || !wallet?.account} onClick={() => withTx(
                () => submitGuessVerification(wallet!.account, guessIndex, isMatch, parseList(proofRaw), parseList(publicInputsRaw)),
                'Guess verification submitted'
              )}>Submit Guess Verification</button>
            </div>
          </div>
        </div>
      )}

      {page === 'data' && (
        <div className="card stack">
          <h3 className="panel-title">Round Data Inspector</h3>
          <div className="row">
            <input type="number" value={inspectRoundId} onChange={(e) => setInspectRoundId(e.target.value)} placeholder="round_id" />
            <input type="number" value={inspectIndex} onChange={(e) => setInspectIndex(e.target.value)} placeholder="index" />
          </div>
          <div className="row">
            <button disabled={!provider || busy} onClick={async () => {
              if (!provider) return;
              const rid = BigInt(inspectRoundId || '0');
              const i = Number(inspectIndex || '0');
              try {
                setPayloadLen(await getPayloadLen(provider, rid));
                setPayloadChunk(await getPayloadChunk(provider, rid, i));
                setQRefValue(await getQuestionRef(provider, rid, i));
                setARefValue(await getAnswerRef(provider, rid, i));
                setGuessInfo(await getGuess(provider, rid, i));
                setMessage({ type: 'ok', text: 'Inspector updated' });
              } catch (err: any) {
                setMessage({ type: 'err', text: err.message || 'Inspector query failed' });
              }
            }}>Load Data</button>
          </div>

          <div className="kv small">
            <div>payload_len</div><div>{payloadLen ?? '-'}</div>
            <div>payload_chunk</div><div className="mono">{payloadChunk || '-'}</div>
            <div>question_ref</div><div className="mono">{qRefValue || '-'}</div>
            <div>answer_ref</div><div className="mono">{aRefValue || '-'}</div>
            <div>guess_info</div><div>{guessInfo ? `value=${guessInfo.guessValue}, verified=${guessInfo.verified}, is_match=${guessInfo.isMatch}` : '-'}</div>
          </div>
        </div>
      )}
    </div>
  );
}
