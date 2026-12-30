# Rules for coding agents

This repo makes characters for Followland, the world @promptedonce builds out of its Instagram followers. Find out which
of the two jobs below the user wants. If they only pasted the prompt from the README, it is the first one.

## Job 1: make a character

1. Run `npm install`.
2. Find out who they want to be (job), what they wear and in which color, what they carry, their hair, hair color and
   skin, and a nickname. Ask one question at a time and skip what they already told you. If they ask for something that
   isn't in the list, offer the closest two choices.
3. Build the code from this list only. Don't add parts for one character: the world only knows these.

   `PO1;nickname;hair;hair color;skin;clothes;clothes color;job;item`

   | Part | Choices |
   | :-- | :-- |
   | nickname | 1 to 12 letters or numbers; space, - and _ also work |
   | hair | short, long, curly, bun, bald, cap |
   | hair color | black, brown, blonde, red, grey, blue |
   | skin | 1 (lightest) to 6 (darkest) |
   | clothes | hoodie, dress, suit, apron, armor, raincoat |
   | clothes color | red, blue, yellow, white, black, purple |
   | job | baker, doctor, thief, police, farmer, wizard, builder, musician, knight |
   | item | bread, guitar, sword, book, fish, umbrella, lantern, none |

4. Run `npm run card -- "PO1;Milo;curly;red;3;apron;white;baker;bread"` with their code. On Mac and Linux, put a
   code that somebody else wrote in single quotes. Add `--no-gpu` on a machine without a graphics chip. It says what is
   wrong with a bad code. Open the picture it saves in `cards/`, look at it, and show it to the user.
5. Ask what they want to change and repeat step 4 until they are happy.
6. Tell them that their nickname and Instagram username can be shown in the videos. If they don't want that, they say so
   when they send the code. They can also ask to be taken out later.
7. Give them the code and tell them to follow @promptedonce and comment it on the newest video, or send it as a message.
   They send it themselves. Never post or message for them.

If no browser is found, run `npm run dev` and let them use the page.

Nicknames: no full real names, no other people's names, nothing hateful or sexual. Ask for another one instead.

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
remove one. A new choice also needs its shape in `src/parts.ts` and its name in the table above.
