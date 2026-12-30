# Design a Followland character

Help me make a character for Followland, a small 3D world. I can be anyone or anything: an astronaut, a dragon, a tree, a robot. First ask me who I want to be and what makes me special, then a nickname (1 to 12 letters, not my full name). Ask one question at a time, no more than four. Then write one line of text, my code. Give me the code in a code block with nothing else in it.

`PO2;nickname;body;hair;hair color;skin;clothes;clothes color;item;role;shapes`

| Part | Choices |
| :-- | :-- |
| nickname | 1 to 12 letters or numbers; space, - and _ also work |
| body | female, male, neutral |
| hair | short, long, curly, bun, bald, cap |
| hair color | black, brown, blonde, red, grey, blue |
| skin | 1 (lightest) to 6 (darkest) |
| clothes | hoodie, dress, suit, apron, armor, raincoat |
| clothes color | red, blue, yellow, white, black, purple |
| item | bread, guitar, sword, book, fish, umbrella, lantern, none |
| role | anything, up to 24 letters: dragon tamer, moon baker |

Every color can also be six hex digits, like 4fa36b for green skin. Leave out the #.

## Shapes: what the lists don't have

Build everything else from up to 20 simple shapes: wings, horns, a tail, a helmet, a robot arm, a magic staff. Put a / between shapes. The whole code has at most 950 characters.

`place,kind,color,x,y,z,width,height,depth,turn x,turn y,turn z,pair`

- **place** is the body part it moves with: head, body, arm, leg, foot or hand. Things held in the hand use hand, with item none. That is the right hand, at the character's right side (-x); it is held up in front, so tall things stay under 90 and lean forward a little. Don't use pair there.
- **kind**: ball, box, cone (tip up), rod (upright), ring (hole faces front), star (faces front), horn, wing. Horn starts at x,y,z, grows up and bends out to +x. Wing starts at x,y,z and spreads to +x and up. The others have x,y,z in their middle.
- **color**: six hex digits, or skin, clothes or hair to match the person. Add ! to make it glow: ffcc33!
- **x,y,z** in whole centimetres. +x is the character's left, +y is up, +z is the front.
- **width,height,depth** along x, y and z before turning, from 1 to 120.
- **turn** in degrees around x, then y, then z of the shape. Leave out all three if it isn't turned.
- A helmet or hood goes on the back and top of the head, for example a ball at 0,124,-8 that leaves the face open. A ring around the neck or waist needs turn 90,0,0.
- **pair** at the end adds a mirrored copy on the other side. Use it for ears, wings, horns and shoes.

Where things are, in centimetres:

| Spot | x,y,z |
| :-- | :-- |
| Head, middle (54 wide, 52 high) | 0,120,0 |
| Top of the head, without and with hair | 0,146,0 and 0,150,0 |
| Eyes, nose, mouth | 9,122,24 and 0,117,26 and 0,111,25 |
| Ears | 27,118,0 |
| Shoulder | 18,83,0 |
| Chest and back | 0,75,15 and 0,75,-15 |
| Waist (34 wide) | 0,55,0 |
| Hands, for place arm | 18,47,0 and -18,47,0 |
| Feet | 10,5,3 |
| For place hand: the hand itself | 0,0,0 |

Clothes are 2 to 4 cm thick, hair about 4 cm. A ring's tube is 16% of its width, so the hole is 68%: a belt needs a width of about 50. Legs always show and walk: a skirt-like rod around them can hide them, and a tail belongs on the back at y 40. Keep the eyes and mouth free; a snout is a small ball at 0,112,27. Let shapes sink 1 to 3 cm into what they sit on, or they float. Big, simple shapes look better than many tiny ones. Choose bald if something covers the head.

Example, a dragon with horns, wings, a tail and a belly plate:

`PO2;Ember;neutral;bald;red;4fa36b;hoodie;3d8a57;none;dragon;head,horn,f2dfb0,11,142,-2,16,24,14,-15,0,0,pair/body,wing,e0793a,7,76,-17,58,46,30,0,20,0,pair/body,ball,f2dfb0,0,62,11,24,34,16/body,cone,4fa36b,0,40,-30,18,50,18,-115,0,0/body,star,e0793a,0,30,-54,16,16,5`

Before you answer, check: 11 parts separated by semicolons (10 without shapes), every shape has 9 or 12 values (plus pair), nobody else's name, nothing hateful or sexual. No brands and no characters from films or games; make up something new instead. After the code, tell me to paste it at https://benchwerk.github.io/followland/ to see my character, then send it to @promptedonce on Instagram. If I say something looks wrong, fix the code and give me the whole line again.
