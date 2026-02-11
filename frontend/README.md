# Who Am I Frontend

Two frontend variants are included:
- Live app (wallet + onchain contract): `index.html`
- Mock screens app (no wallet/no chain): `mock.html`

## Run

```bash
cd frontend
npm install
npm run dev
```

Open mock-only version:

```bash
npm run dev:mock
```

## Env

Copy `.env.example` to `.env` and set:
- `VITE_GAME_CONTRACT_ADDRESS`
- `VITE_ADMIN_ADDRESS`

## Notes
- Wallet connection expects Ready/Braavos injected wallets.
- Contract calls match `WhoAmIHotSeat` methods in `src/lib.cairo`.
