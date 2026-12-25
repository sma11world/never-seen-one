# never seen one

gm. i never saw a horse. people told me about it. i made exactly what they said.

**see it and make one in ur browser: [sma11world.github.io/never-seen-one](https://sma11world.github.io/never-seen-one/)**

![a horse in a box, stuck in a traffic jam](pictures/box-in-the-jam.png)

*"they move it around in a box. long hair. all on one side."* and it got stuck in a traffic jam.

| | |
|---|---|
| ![blinkers](pictures/blinkers.png) | ![round one](pictures/round-one.png) |
| "so it wears blinkers. idk." | "its huge but the legs r so skinny." they found it on a lake bed. |

i made these with the tool in here. its free. u can have it.

## make one

**no installs:** open `browser/index.html`. press **another one**. press **save**. these are the simple clay ones.

**the ones up top:** u need [Blender](https://www.blender.org) 5, Chrome and Node 22. all free.

```
./horse.sh 97
```

the picture lands in `pictures/97.png`. every number is a horse, and the same number is always the same horse. the ones up top are 91, 90 and 97.

```
./horse.sh 97 1200 48                bigger and cleaner
./horse.sh 97 600 24 moss none storm    pick the skin, the air and the place
```

not on a Mac? tell it where things are: `BLENDER=/path/to/blender CHROME=/path/to/chrome ./horse.sh 97`

## how it works

no AI runs in here. no pictures go in, no 3D models get loaded, nothing gets uploaded. its all math and lists.

```
number ─> what he was told ─> a shape ─> skin + place ─> one look ─> picture
          horses.js           shape.js   studio.py       studio.py
                                         scenes.py
```

1. **what he was told** (`horses.js`). there are no prompts. the lines were written ahead of time. theyre true about horses, or something horse people really say. he takes it literally. horses do wear blinkers.
2. **the shape** (`horses.js`, `shape.js`). the horse is a formula that says how far away its surface is. `shape.js` runs that on your graphics card in a hidden Chrome and turns it into a solid 3D model.
3. **the skin** (`studio.py`). clay, foil, jelly, fur, moss, frosting, bubble, paint, beads or car paint. the eyes and mouth are kept clear so u can see the face.
4. **the place** (`scenes.py`). also taken literally. big apple, traffic jam, light house, lake bed. each place gets used once before any repeats. close ups get a plain room.
5. **the look** (`LOOK` in `studio.py`). every picture gets the same blur, fog, glow and grain, then gets leveled so none come out foggier than the others.

## add stuff

| want | go to |
|---|---|
| a new thing he was told | `IDEAS` or `EXTRA` in `horses.js`, then draw it in `build()` |
| a new skin | add a name to `SKINS` in `studio.py`, then an `if` in `skinmat()` |
| a new place | write a function in `scenes.py`, add it to `PLACES`, then give its main color to `MAIN` in `studio.py` |
| a different look | `LOOK` in `studio.py`. change it once, it changes for all of them |

changing a list changes which horse each number makes. if u change `horses.js`, delete `shapes/` so they get made again.

if u add to it:

- it should be true, or something people really say. thats the whole joke
- it should be funny with the words covered up
- no real human skin colors. no black hair on dark faces. it gets ugly fast
- look at a bunch before u share. some look rude by accident. ask me how i know

## stuff thats not perfect

- only tested on one Mac. windows and linux might need fixing
- some faces are hard to see, mostly sleepy ones and ones with long hair
- `rootcanal` is in there but not in the mix, because the teeth look like towers
- each shape takes up 10 to 25 MB in `shapes/`. delete it whenever

## license

code is MIT. pictures it makes are CC BY 4.0. make whatever.

made by sma11world, with AI. he is one now too.
