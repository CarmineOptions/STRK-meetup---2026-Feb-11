import { useState } from 'react';

const mockSummary = {
  roundId: 12,
  status: 1,
  winnerSet: false,
  winner: '0x0',
  guesser: '0x01a1...bb4',
  answerer: '0x0551...89f',
  questionCount: 6,
  guessCount: 1,
  verifiedGuessCount: 1,
  encryptedSubmitted: true,
  commitment: '0x07a9...112'
};

export function MockApp() {
  const [page, setPage] = useState<'connect' | 'game' | 'data'>('connect');
  const [wallet] = useState({ connectorName: 'Braavos', address: '0x0777...cafe', chainId: 'SN_SEPOLIA' });

  return (
    <div className="app stack">
      <div className="card stack">
        <div className="title">Who Am I - Mock Screens</div>
        <div className="subtitle">Standalone preview mode. No wallet, no contract, no backend.</div>
        <div className="row tabs">
          <button className={page === 'connect' ? 'active' : ''} onClick={() => setPage('connect')}>Connect</button>
          <button className={page === 'game' ? 'active' : ''} onClick={() => setPage('game')}>Game</button>
          <button className={page === 'data' ? 'active' : ''} onClick={() => setPage('data')}>Round Data</button>
          <a href="/"><button className="ghost">Open Live Version</button></a>
        </div>
      </div>

      {page === 'connect' && (
        <div className="card stack">
          <h3 className="panel-title">Wallet Connection (Mock)</h3>
          <div className="row">
            <button>Connect Ready</button>
            <button>Connect Braavos</button>
            <button className="secondary">Disconnect</button>
          </div>
          <div className="kv small">
            <div>Connector</div><div>{wallet.connectorName}</div>
            <div>Address</div><div className="mono">{wallet.address}</div>
            <div>Chain</div><div>{wallet.chainId}</div>
            <div>Role</div><div><span className="badge role-guesser">Guesser</span></div>
          </div>
        </div>
      )}

      {page === 'game' && (
        <div className="stack">
          <div className="card stack">
            <h3 className="panel-title">Round Overview (Mock)</h3>
            <div className="grid">
              <div className="span-6 kv small">
                <div>round_id</div><div>{mockSummary.roundId}</div>
                <div>status</div><div>{mockSummary.status} (active)</div>
                <div>winner_set</div><div>{String(mockSummary.winnerSet)}</div>
                <div>winner</div><div className="mono">{mockSummary.winner}</div>
                <div>guesser</div><div className="mono">{mockSummary.guesser}</div>
                <div>answerer</div><div className="mono">{mockSummary.answerer}</div>
              </div>
              <div className="span-6 kv small">
                <div>question_count</div><div>{mockSummary.questionCount} / 10</div>
                <div>guess_count</div><div>{mockSummary.guessCount} / 3</div>
                <div>verified_guess_count</div><div>{mockSummary.verifiedGuessCount}</div>
                <div>encrypted_submitted</div><div>{String(mockSummary.encryptedSubmitted)}</div>
                <div>commitment</div><div className="mono">{mockSummary.commitment}</div>
                <div>Your Role</div><div><span className="badge role-guesser">Guesser</span></div>
              </div>
            </div>
          </div>

          <div className="grid">
            <div className="card span-4 stack">
              <h3 className="panel-title">Admin Panel (Mock)</h3>
              <input value="0xverifier" readOnly />
              <button>Set Verifier</button>
              <input value="0xguesser" readOnly />
              <input value="0xanswerer" readOnly />
              <button>Start Round</button>
            </div>
            <div className="card span-4 stack">
              <h3 className="panel-title">Guesser Panel (Mock)</h3>
              <input value="0xquestion_hash" readOnly />
              <button>Record Question</button>
              <input value="55" readOnly />
              <button>Submit Guess</button>
              <button className="warn">End Round</button>
            </div>
            <div className="card span-4 stack">
              <h3 className="panel-title">Answerer Panel (Mock)</h3>
              <textarea value="42,1337,987" readOnly />
              <input value="0xcommitment" readOnly />
              <button>Submit Encrypted Card</button>
              <input value="0" readOnly />
              <input value="0xanswer_hash" readOnly />
              <button>Record Answer</button>
              <textarea value="1" readOnly />
              <textarea value="12,55,0,999" readOnly />
              <button>Submit Guess Verification</button>
            </div>
          </div>
        </div>
      )}

      {page === 'data' && (
        <div className="card stack">
          <h3 className="panel-title">Round Data Inspector (Mock)</h3>
          <div className="row">
            <input value="12" readOnly />
            <input value="0" readOnly />
            <button>Load Data</button>
          </div>
          <div className="kv small">
            <div>payload_len</div><div>3</div>
            <div>payload_chunk</div><div className="mono">0x2a</div>
            <div>question_ref</div><div className="mono">0x1234</div>
            <div>answer_ref</div><div className="mono">0x9999</div>
            <div>guess_info</div><div>value=55, verified=true, is_match=false</div>
          </div>
        </div>
      )}
    </div>
  );
}
