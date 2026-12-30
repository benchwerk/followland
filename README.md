# Followland character maker

Followland is a small world [@promptedonce](https://www.instagram.com/promptedonce/) is building with AI. The people who
live there are the account's followers. Here you make the character that moves in for you.

![Three character cards: a baker, a knight and a wizard](docs/cards.jpg)

## Make yours with one prompt

Paste this into Claude Code or another coding agent:

```text
Clone https://github.com/benchwerk/followland and help me make my character for Followland.
Follow AGENTS.md. Ask me who I want to be, then show me the picture and give me the code to send.
```

It needs Node 22.18 or newer and Chrome or Edge. Chromium and Brave work too; if yours isn't found, set `CHROME` to its
path.

## Or make it by hand

Open <https://benchwerk.github.io/followland/>, pick the look and copy your code. To run the page on your own computer:

```bash
npm install
npm run dev
```

## Send it in

Follow @promptedonce, then comment your code on the newest video or send it as a message. A code looks like this:

`PO1;Milo;curly;red;3;apron;white;baker;bread`

That is the nickname, hair, hair color, skin (1 is lightest, 6 is darkest), clothes, clothes color, job and item.
[AGENTS.md](AGENTS.md) lists every choice.

- Your nickname and Instagram username can be shown in the videos. If you don't want that, say so when you send the code.
  If you want to be taken out later, send a message.
- Don't use your full name or somebody else's name as a nickname.
- Only the parts in this repo work in the world. The job is a word on the card for now. The clothes and the item are what
  people see.
- You can't play Followland yet.

The page and the tools send nothing to anyone. The code is only text, and it holds everything about the character.

## Change it

| To change | Look in |
| :-- | :-- |
| The lists of choices, and reading a code | `src/look.ts` |
| The shapes of hair, clothes and items | `src/parts.ts` |
| Walking, waving and blinking | `src/people.ts` |
| Island, sea and light | `src/scene.ts` |
| The picture card | `src/card.ts` |

`npm test` checks the codes, every part, the page at phone and laptop size, and the card. It saves pictures in
`test/pictures`. The same test runs on GitHub for every push and pull request. Coding agents get their rules from
[AGENTS.md](AGENTS.md).

## Known limits

- Tried by hand on one Mac with Chrome. GitHub runs the tests on Linux. Windows, real phones, Safari and Firefox are
  untested.

## Licence

[MIT](LICENSE). The fonts Space Grotesk and JetBrains Mono are under the SIL Open Font License; the texts are in `public/`.
[three.js](https://threejs.org) is installed from npm under its MIT licence.

Made by [benchwerk](https://github.com/benchwerk) with Claude Code.
