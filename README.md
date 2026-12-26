# never seen one

Horses by someone who never saw a horse. People told him about it, and he made exactly what they said.

**Make one in your browser: [sma11world.github.io/never-seen-one](https://sma11world.github.io/never-seen-one/)**

![A shaggy grey horse in a cardboard box, stuck in red jam with toy cars](making/final/box-in-the-jam.jpg)

| | |
|---|---|
| ![A grumpy purple beaded horse with car turn signals on both sides of its head](making/final/blinkers.jpg) | ![A round shiny purple horse on four thin legs, in a lake that is also a bed](making/final/round-one.jpg) |

## what it does

It has a list of things people really say about horses. It picks a few, takes every word literally, and builds that in 3D. No AI runs in the tool, and no pictures go in.

## make one

Open `tool/index.html` in a browser. Press **another one** for a new picture and **save** to keep it. Every picture has a number, and the same number always makes the same picture.

The page makes simple clay horses. The shiny and furry ones up top need [Blender](https://www.blender.org) 5, Chrome and Node 22, which are all free. The picture lands in `pictures/97.png`.

    ./horse.sh 97
    ./horse.sh 97 1200 48                   bigger and cleaner
    ./horse.sh 97 600 24 moss none storm    pick the skin, the air and the place

If you are not on a Mac, tell it where things are: `BLENDER=/path/to/blender CHROME=/path/to/chrome ./horse.sh 97`

## how it works

- `horses.js` has the things people say about horses. They were written ahead of time. To add one, use `IDEAS` or `EXTRA`, then draw it in `build()`.
- `shape.js` turns a horse into a solid 3D model on your graphics card.
- `studio.py` has the skins, the light and the look. To add a skin, use `SKINS` and `skinmat()`.
- `scenes.py` has the places, which are also taken literally. To add one, write a function and put it in `PLACES`, then give its main color to `MAIN` in `studio.py`.
- `tool/never-seen-one.js` is the simple clay version for the browser.

## good to know

- Changing a list changes which horse each number makes. If you change `horses.js`, delete `shapes/` so they get made again.
- If you add a line, it should be something people really say. That is the whole joke.
- It was only tested on one Mac. Windows and Linux might need fixing.
- Some faces are hard to see, mostly sleepy ones and ones with long hair.
- Each shape takes up 10 to 25 MB in `shapes/`. You can delete it whenever you want.

## license

The code is free, MIT license. The pictures it makes are CC BY 4.0. The page font is Zeroes Three, which is in the public domain.

Made by [sma11world](https://github.com/sma11world/sma11world), with AI. See [how it was made](https://sma11world.github.io/never-seen-one/making/), bad pictures too.
