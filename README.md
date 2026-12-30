<a href="https://www.instagram.com/promptedonce/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.svg"><img src="docs/logo-light.svg" alt="promptedonce" width="280"></picture></a>

# Followland character maker

Followland is a small world [@promptedonce](https://www.instagram.com/promptedonce/) is building with AI. The people who
live there are the account's followers. Here you make the character that moves in for you.

![Three character cards: a mermaid explorer, a panda DJ and a dragon](docs/cards.jpg)

## Make yours with one prompt

Paste this into Claude Code or another coding agent:

```text
Clone https://github.com/benchwerk/followland and help me make my character for Followland.
Follow AGENTS.md. Ask me who I want to be, then show me the picture and give me the code to send.
```

It needs Node 22.18 or newer and Chrome or Edge. Chromium and Brave work too; if yours isn't found, set `CHROME` to its
path.

## Or use any AI chat

Copy all of [DESIGN.md](DESIGN.md) into ChatGPT, Claude, Gemini or another chat and say who you want to be. Paste the code it
gives you at <https://benchwerk.github.io/followland/> to see your character.

## Or make it by hand

Open <https://benchwerk.github.io/followland/>, pick the look and copy your code. To run the page on your own computer:

```bash
npm install
npm run dev
```

## Send it in

Follow @promptedonce, then comment your code on the newest video or send it as a message. A code looks like this:

`PO2;Milo;male;curly;red;3;apron;white;bread;moon baker`

That is the nickname, body, hair, hair color, skin, clothes, clothes color, item and role. Own designs add their shapes at
the end. [DESIGN.md](DESIGN.md) explains everything. Older codes that start with `PO1` still work.

- Your nickname and Instagram username can be shown in the videos. If you don't want that, say so when you send the code.
  If you want to be taken out later, send a message.
- Don't use your full name or somebody else's name as a nickname.
- We look at every character before it moves in. Brands, characters from films or games, and anything hateful or sexual stay
  out.
- The role is a word on the card for now.
- You can't play Followland yet.

The page and the tools send nothing to anyone. The code is only text, and it holds everything about the character.

## Change it

| To change | Look in |
| :-- | :-- |
| The lists of choices, and reading a code | `src/look.ts` |
| The shapes of hair, clothes and items | `src/parts.ts` |
| Own designs made of simple shapes | `src/extras.ts` |
| Walking, waving and blinking | `src/people.ts` |
| Island, sea and light | `src/scene.ts` |
| The picture card | `src/card.ts` |

`npm test` checks the codes, every part, the page at phone and laptop size, and the card. It saves pictures in
`test/pictures`. The same test runs on GitHub for every push and pull request. Coding agents get their rules from
[AGENTS.md](AGENTS.md).

## Known limits

- An AI chat can't see the character it writes, so shapes can end up in odd places. Tell it what looks wrong.
- Tried by hand on one Mac with Chrome. GitHub runs the tests on Linux. Windows, real phones, Safari and Firefox are
  untested.

## Licence

[MIT](LICENSE), except the promptedonce logo: please don't use it for your own project. The fonts Space Grotesk and JetBrains Mono are under the SIL Open Font License; the texts are in `public/`.
[three.js](https://threejs.org) is installed from npm under its MIT licence.

Made by [benchwerk](https://github.com/benchwerk) with Claude Code.
