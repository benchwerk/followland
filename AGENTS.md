# Rules for coding agents

This repo makes characters for Followland, the world @promptedonce builds out of its Instagram followers. Find out which
of the two jobs below the user wants. If they only pasted the prompt from the README, it is the first one.

## Job 1: make a character

1. Run `npm install`.
2. Read `DESIGN.md`. It has every choice, the code format and the shapes. Find out who they want to be, what makes that
   character special, and a nickname. Ask one question at a time and skip what they already told you. They can be anyone
   or anything; build what the lists don't have from shapes.
3. Write the code. Never change the code of this repo for one character: the world only reads the code line.
4. Run `npm run card -- "PO2;Milo;male;curly;red;3;apron;white;bread;moon baker"` with their code. On Mac and Linux, put a
   code that somebody else wrote in single quotes. Add `--no-gpu` on a machine without a graphics chip. It says what is
   wrong with a bad code. Open the picture it saves in `cards/` and look at it: shapes that float, cover the
   face or sit in the wrong place need new numbers. Fix them, then show the picture to the user.
5. Ask what they want to change and repeat step 4 until they are happy.
6. Tell them that their nickname and Instagram username can be shown in the videos. If they don't want that, they say so
   when they send the code. They can also ask to be taken out later.
7. Give them the code and tell them to follow @promptedonce and comment it on the newest video, or send it as a message.
   They send it themselves. Never post or message for them.

If no browser is found, run `npm run dev` and let them use the page.

Nicknames, roles and designs: no full real names, no other people's names, no brands or characters from films and games,
nothing hateful or sexual. Suggest something new instead.

## Job 2: change the code

Do all of this for every change, without being asked.

1. Run `npm test` before you start and copy `test/pictures` to a folder outside the repo.
2. Make the change, then run `npm test` again. On a machine without a graphics chip use `npm test -- --no-gpu`. Every
   check must pass. Never loosen a check to make it pass.
3. Open every new picture in `test/pictures` and compare it with the old one.
4. Give the diff and both sets of pictures to a new agent that has not seen your conversation. In Claude Code, use the
   `reviewer` agent. If you can't start one, tell the user that the review is missing.
5. Fix what it found and start again at step 2. Then tell the user what changed, what you tested and what you couldn't.

Codes that people already sent must keep working. Add choices at the end of a list in `src/look.ts`, and never rename or
remove one. A new choice also needs its shape in `src/parts.ts` and its name in the table in
`DESIGN.md`. The kinds of shapes in `src/extras.ts` must keep their form too.
