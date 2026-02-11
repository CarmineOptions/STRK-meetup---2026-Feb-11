## 1) Initialize the environment
```
install scarb and sozo
```

## 2) Define "Who Am I? (Hot Seat)"
```
Write down rules of “Who Am I? – Hot Seat”. Add technical specs. Keep in mind that the card dealing happens in a way that only a single account can understand the actual value behind the private onchain value.

Before you start, ask me 5 clarifying questions.

Save the rules and the specs into game_specification.md.
```

## 3) Start writing smart contarcts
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

## 4) Forgotten tests
```
add the snforge tests. Including unit and integration tests.
```

## 4) Analyze the output 
```
analyze the codebase and test suite from different perspectives
- senior tester
- senior SW developer focused on smart contracts
- product manager that understands the logic perfectly
propose improvements
```

## 5) Continuing tests
```
add unit and integration tests that will test all the issues mentioned above. If the tests fail, but the logic (behind the tests) is solid, keep them and later we will  resolve.
```

## 6) Get info for deploying smart contracts on Starknet
```
How do I deploy the smart contract on Starknet?
```

## 7) Start with front end
```
Create description of front end of this app. There will be no backend and user will connect through ready or braavos wallets. For the wallet connection use standard Starknet library.

Make clear destinction between the pages user will have to go through and between what will the admin, guesser and Answerer see and do.

Do it from perspective of product owner, senior full stack developer that is able to do starknet smart contracts and from perspective of senior front end developer.

Try to have as little pages as possible. Keep the description and the frontend simple.

Put the description into "game_frontend_description.md".
```

## 8) Correct the description above
```
combine the views into a single one. Do the combination in a way, that it is easy to read and apply for both human and LLMs.
```

## 9) Check that it can work
```
Check smart contracts whether they support the page 4, specifically submitting questions and answers through them. The original idea was that this will be done in person and only when 10 questions were said and answered one of the parties would submit this information.
```

## 10) Build the front end
```
Build frontend based on the "game_frontend_descriptions.md". Use neobrutalist design.

Additionally create a separate mock version that is independent on the actual game being played. With the goal to just to show the screens.
```

## 11) fix a bug
```
The "connect braavos" opens up ready wallet instead of braavos. Fix it.
```
