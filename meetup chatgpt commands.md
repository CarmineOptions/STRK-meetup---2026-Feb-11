
```
Write down rules of “Who Am I? – Hot Seat”. Add technical specs. Keep in mind that the card dealing happens in a way that only a single account can understand the actual value behind the private onchain value.

Before you start, ask me 5 clarifying questions.

Save the rules and the specs into game_specification.md.
```

```
1) min and max is 2 players. one guessing and one answering
2) 10 questions top per round
3) no penalties, only 3 tries to guess the card value
4) starknet + garaga. Card dealing will happen off chain. encrypted value will be submitted on chain by the "answerer"
5) dealer, who is also the person answering
```

```
Based on the game_specification.md create a starknet game.

Use
- https://github.com/kasarlabs/cairo-coder-mcp
- https://www.cairo-coder.com/docs
- https://github.com/keep-starknet-strange/starknet-agentic
- https://github.com/keep-starknet-strange/garaga
- https://starknet.notion.site/Starknet-Developer-Basecamp-13-Resources-22488bc02a4c801caabed91de753472f
- and other relevant sources

Follow best practices.
```

```
update the scarb.toml so that it doesn't run the scarb build in a loop
```

```
Continue where you left when running the following command:
Based on the game_specification.md create a starknet game.

Use
- https://github.com/kasarlabs/cairo-coder-mcp
- https://www.cairo-coder.com/docs
- https://github.com/keep-starknet-strange/starknet-agentic
- https://github.com/keep-starknet-strange/garaga
- https://starknet.notion.site/Starknet-Developer-Basecamp-13-Resources-22488bc02a4c801caabed91de753472f
- and other relevant sources

Follow best practices.
```

```
Do following
Add unit/integration tests (scarb test) for role checks, limits, and winner resolution.
Add a mock verifier contract to test proof flow end-to-end locally.
```

```
Create description of front end of this app. There will be no backend and user will connect through ready or braavos wallets. For the wallet connection use standard Starknet library.

Make clear destinction between the pages user will have to go through and between what will the admin, guesser and Answerer see and do.

Do it from perspective of product owner, senior full stack developer that is able to do starknet smart contracts and from perspective of senior front end developer.

Try to have as little pages as possible. Keep the description and the frontend simple.

Put the description into "game_frontend_description.md".
```

```
Combine the perspectives in game_frontend_description.md into one
```

```
Build frontend based on the "game_frontend_descriptions.md". Use neobrutalist design.

Additionally create a separate mock version that is independent on the actual game being played. With the goal to just to show the screens.
```

