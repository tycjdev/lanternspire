/* Lanternspire: the worlds of floors 11 to 100. Small models are written as short lists of shapes, and each floor is one line in a table.
   Shapes: e ball, b box, c tube (last number is how wide the top is), r ring standing up. Each has a middle x y z, sizes, and colors.
   Boxes and tubes start at y and go up. A color with * shines. "-" cuts a hole. Extra letters: s stripes, h bands, d loose like leaves */
(function () {
  const { abs, floor, hypot, atan2, max, min, round, sin, cos } = Math,
    { MODEL, W } = World;
  const hash = (a, b, c = 0) => {
    let n = (a * 374761 + b * 668265 + c * 69069) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const SHAPES = `
teapot=e 0 .75 0 .72 .62 .72 f2e2c4,e9d6b2 h|c 0 1.25 0 .34 .16 .8 c4604e|e 0 1.5 0 .13 .13 .13 c4604e|c .78 .55 0 .14 .7 .6 e9d6b2|r -.8 .8 0 .32 .1 .12 c4604e
teahouse=e 0 1.3 0 1.35 1.25 1.35 c9dfe4,bcd3da h|c 0 2.35 0 .7 .3 .7 4f8f9a|e 0 2.8 0 .22 .22 .22 4f8f9a|c 1.45 1.1 0 .24 1.3 .55 bcd3da|r -1.5 1.4 0 .55 .17 .2 4f8f9a|b 0 0 1.2 .32 .95 .2 6a4430|b -.7 1.2 1.08 .2 .4 .16 *ffd98a|b .7 1.2 1.08 .2 .4 .16 *ffd98a
cup=c 0 0 0 .38 .55 1.3 fff4e0,f0e2c8|c 0 .5 0 .4 .1 1 8a5230|r .5 .3 0 .2 .07 .08 e0605a
oven=b 0 0 0 1.1 1.7 .9 a8604a,95533f h|b 0 1.7 0 .4 .9 .4 7a4636|b 0 .25 .8 .62 .8 .3 *ff9a3c|b 0 1.05 .85 .8 .14 .2 5a4a4a
bread=e 0 .3 0 .55 .36 .35 d9973f,c98330|b 0 .5 0 .06 .1 .3 f3d79a
salt=c 0 0 0 .34 2.2 .3 ffffff,e8f2fa|c .4 0 .2 .24 1.3 .2 f4fafe,dcebf6|c -.35 0 -.1 .2 1 .2 e8f2fa
saltS=c 0 0 0 .16 .5 .2 ffffff,e8f2fa|c .2 0 .1 .12 .3 .2 f4fafe
leek=c 0 0 0 .13 1.1 1 f4f7e4,e4edc8|c 0 1.1 0 .15 .8 2.2 5fa04c,79b85a d
bowl=c 0 0 0 .5 .6 1.7 4f789a,54789a h|c 0 .5 0 .76 .08 1 e8a84a
spoon=c 0 0 0 .08 1.7 1 b8c0cc|e 0 1.9 0 .3 .42 .14 cfd6e0
pancake=c 0 0 0 .95 .24 1 e0a94e,d59a40|c .05 .24 0 .9 .24 1 efc06a,e0a94e|c -.05 .48 .05 .92 .24 1 e0a94e,d59a40|c 0 .72 0 .86 .2 1 efc06a|b .05 .92 0 .22 .16 .2 fff0a0|c .5 .1 .72 .16 .74 1 a85a28
pancakeT=c 0 0 0 1.5 .5 1 d59a40,e0a94e|c 0 .5 0 1.3 .5 1 efc06a,e0a94e|c 0 1 0 1.1 .5 1 d59a40,e0a94e|b 0 1.5 0 .3 .25 .3 fff0a0
stove=b 0 0 0 1 1.3 .8 3e4552,363c48|b 0 1.3 0 1.1 .14 .9 5a6474|c .5 1.4 -.3 .2 2 1 363c48|b 0 .4 .7 .5 .5 .2 1c2028|c -.4 1.44 .2 .3 .1 1 5a3a34
pineS=c 0 0 0 .13 .5 1 5f4032|c 0 .4 0 .8 .8 .4 4f7a7c,e8f2fa|c 0 1 0 .62 .7 .4 5b888a,f4fafe|c 0 1.5 0 .42 .8 .1 e8f2fa,5b888a
pepper=c 0 0 0 .5 .5 .7 7a4c3a|c 0 .5 0 .32 .9 1 8a5844 h|c 0 1.4 0 .46 .5 .8 7a4c3a|e 0 2.1 0 .28 .28 .28 c9993f
dune=e 0 -.1 0 1.2 .55 .8 d9a066,cf955c
corn=e 0 .12 0 .2 .2 .2 3a3034,4a3e40
basket=c 0 0 0 .7 .75 1.2 b98a58,a67a4c h|c 0 .7 0 .84 .12 1 8a6446|r 0 .75 0 .72 .1 .1 8a6446|e .2 .85 .1 .4 .3 .3 e0605a,fff4e0
blanket=b 0 0 0 .9 .06 .7 e0605a,fff4e0
sandwich=b 0 0 0 .5 .14 .4 efc06a|b 0 .14 0 .54 .08 .44 79b85a|b 0 .22 0 .5 .1 .4 f2867a|b 0 .32 0 .5 .16 .4 efc06a
potG=c 0 0 0 .5 .7 1.1 c4c8ce,b4b9c0|c 0 .62 0 .5 .1 1 8f949c|b 0 .5 0 .72 .12 .1 9da2aa
potT=c 0 0 0 .55 .6 1.1 c4c8ce,b4b9c0|c .1 .6 0 .5 .6 1.1 d4d8dc,c4c8ce|c -.05 1.2 0 .42 .5 1.1 c4c8ce,b4b9c0
ladle=c 0 0 0 .1 2.6 1 8f949c|e 0 .2 0 .6 .4 .6 a9aeb6
pan=c 0 0 0 1.7 .3 1.05 30343c,383d47|c 0 .2 0 1.5 .2 1 454b57|e 0 .3 0 1.5 1.5 1.5 8f949c,9da2aa|c 0 1.75 0 .3 .3 1 4a3038
letterbox=c 0 0 0 .4 1.3 1 d2483f,c23f38|e 0 1.3 0 .44 .32 .44 e0605a|b 0 1 .34 .26 .08 .12 2a2230|b 0 .5 .36 .18 .24 .08 fff4e0
paperF=c 0 0 0 .05 .8 1 7fb87a|c 0 .7 0 .12 .4 3 f7a9c8,f28fb4 s|c 0 .75 0 .1 .3 1.6 *ffe08a
paperF2=c 0 0 0 .05 .6 1 7fb87a|c 0 .55 0 .12 .34 3 8fc4ee,b9ddf7 s
envelope=b 0 0 0 .6 .8 .06 fff8ea|b 0 .42 .05 .5 .06 .04 d9c9ae|e 0 .45 .08 .12 .12 .06 d2483f
popper=c 0 0 0 .2 1.4 3 f7c74e,e0605a h|e 0 1.7 0 .7 .4 .7 f2867a,8fc4ee,fff4e0,a98be0 d
confetti=e 0 .05 0 .6 .08 .6 f2867a,8fc4ee,fff4e0,f7c74e d
ribbon=r 0 .5 0 .5 .12 .12 a98be0|r .6 .4 .1 .4 .1 .12 f7c74e
cliffP=b 0 0 0 .8 1.7 .7 f4f2ec,e4e2dc|b .2 1.7 0 .5 1 .5 fdfcf8,ecebe4
birdP=b 0 1.2 0 .1 .12 .4 ffffff|b .35 1.3 0 .3 .05 .2 e8eef5|b -.35 1.3 0 .3 .05 .2 e8eef5|c 0 0 0 .04 1.2 1 9d9383
nest=c 0 0 0 .8 .5 1.3 a67a4c,8a6446 d|c 0 .25 0 .7 .4 1 6a4a36|e .2 .5 0 .25 .32 .25 e8f4fa|e -.25 .5 .1 .25 .32 .25 e8f4fa
kite=c 0 0 0 .04 1.8 1 efe7d6|b 0 1.8 0 .1 1.6 .06 6a4a36|b 0 2 0 .3 1.1 .05 f2867a|b 0 2.3 0 .6 .5 .05 f7c74e,f2867a|b .1 1.5 0 .16 .2 .05 8fc4ee
kiteB=c 0 0 0 .04 2.2 1 efe7d6|b 0 2.4 0 .34 1.2 .05 54789a|b 0 2.7 0 .66 .5 .05 8fc4ee,54789a|b -.1 2 0 .16 .2 .05 f7c74e
post=b 0 0 0 1.2 1.6 .9 e8d2a8,dcc496|b 0 1.6 0 1.4 .2 1.1 b8473c|b 0 1.8 0 1 .3 .8 c4604e|b 0 0 .85 .3 1 .1 6a4430|b -.75 .7 .85 .22 .4 .1 *ffd98a|b .75 .7 .85 .22 .4 .1 *ffd98a
milestone=e 0 .3 0 .3 .5 .2 b2aebb,9a96a5
wordtree=c 0 0 0 .2 1.1 .8 6f4c38,5f4032|e 0 1.8 0 .95 .85 .95 5f9e5a,79b85a,fff8e0,4f8a4c d|e .5 1.5 .3 .5 .45 .5 79b85a,fff8e0 d
page=b 0 0 0 .4 .04 .5 fff8ea
pages=b 0 0 0 .4 .5 .04 fff8ea,efe7d2|b .3 0 .3 .3 .36 .04 fdf6e2
inkwell=c 0 0 0 .8 1 1 3a4a8a,2f3d78|c 0 1 0 .8 .3 .4 2f3d78|c 0 1.2 0 .36 .3 1.1 26305e|c .3 1.2 0 .06 1.8 3 fff8ea,dfe8f4
inkblob=e 0 .05 0 .5 .22 .45 26305e,2f3d78
quill=c 0 0 0 .04 .6 1 4a3a34|c .02 .5 0 .06 1.2 3 fff8ea,dfe8f4 d
boatP=b 0 0 0 .7 .3 .3 fff8ea|b 0 .3 0 .9 .16 .4 efe7d2|c 0 .4 0 .4 .7 .1 fdf6e2
steamer=b 0 0 0 1.5 .7 .7 fff8ea,efe7d2|b 0 .7 0 1.1 .6 .5 fdf6e2|c -.4 1.3 0 .24 .9 1 e0605a h|c .4 1.3 0 .24 .9 1 e0605a h
torn=c 0 0 0 .22 1.6 .6 8a7d74,776b64|b .3 1 0 .4 .14 .1 8a7d74|b -.3 1.3 0 .3 .14 .1 776b64|b .5 1.1 .1 .2 .4 .04 fff8ea
hedge=b 0 0 0 .55 1.6 .55 3d7a4a,4a8f54,57a05e|b 0 1.6 0 .4 .14 .4 66b066
hedgeB=b 0 0 0 1.5 2.8 .8 3d7a4a,4a8f54,57a05e|e 0 2.9 0 .8 .7 .7 4a8f54,66b066|b .8 1.6 .75 .3 .2 .1 fff8ea
reedS=c 0 0 0 .05 1.8 1 b4c0cc|c .15 0 .1 .04 1.5 1 cfd8e0|c 0 1.3 0 .1 .4 1 8fa0b2|c -.14 0 -.1 .04 1.3 1 a4b2c0
bellR=c 0 0 0 .8 .2 1.1 8fa0b2|c 0 .2 0 .8 1.3 .6 cfd8e0,b4c0cc h|e 0 1.5 0 .48 .34 .48 cfd8e0|r 0 1.95 0 .2 .08 .1 8fa0b2
popup=b 0 0 0 1 1.3 .08 f7dfa8,efd290|b 0 1.3 0 .8 .3 .08 d2584e|b 0 1.6 0 .5 .3 .08 d2584e|b 0 1.9 0 .2 .2 .08 d2584e|b 0 0 .08 .22 .7 .06 54789a|b -.6 .6 .08 .2 .3 .05 8fc4ee|b .6 .6 .08 .2 .3 .05 8fc4ee
popup2=b 0 0 0 .8 1.6 .08 cfe4d8,bcd8c8|b 0 1.6 0 .9 .16 .08 54789a|b 0 0 .08 .2 .7 .06 c4604e|b 0 1 .08 .26 .34 .05 fff4e0
popTree=b 0 0 0 .12 .7 .08 8a6446|r 0 1.2 0 .01 .55 .07 66b066
bookO=b -.8 0 0 .8 .2 1 fff8ea,efe7d2|b .8 0 0 .8 .2 1 fff8ea,efe7d2|b 0 0 0 1.7 .08 1.1 8a3f38|b 0 .1 0 .06 .16 1 c9b48e
bookUp=b 0 0 0 1.2 2.4 .3 8a3f38,7a352f|b .1 .1 .06 1.05 2.2 .2 fff8ea|b -1.1 0 0 .16 2.4 .36 6a2c28|b 0 1.5 .28 .5 .3 .06 f0cb6a
pumpkin=e 0 .45 0 .6 .48 .6 e8892f,d9771f s|c 0 .85 0 .08 .25 .6 5f8a3c
label=c 0 0 0 .05 .7 1 8a6446|b 0 .6 0 .4 .3 .05 fff8ea|b 0 .72 .05 .28 .04 .02 5a6f9a
column=c 0 0 0 .34 .2 1 b9b8a4|c 0 .2 0 .26 1.5 .9 cfcdb8,c0beaa,7fa06a|c 0 1.7 0 .36 .16 1 b9b8a4
ruin=b 0 0 0 .8 .6 .3 c0beaa,b0ae9c,7fa06a|b -.5 .6 0 .3 .7 .3 cfcdb8,7fa06a
statueT=b 0 0 0 .7 .5 .7 a8a694|c 0 .5 0 .5 1.5 .6 cfcdb8,c0beaa|e 0 2.3 0 .36 .4 .36 d8d6c4|e .3 1.9 .2 .3 .16 .3 cfcdb8|c 0 2.6 0 .3 .1 1.2 e4c465
candleH=b 0 0 0 .8 1.2 .7 3e4a68,364058|b 0 1.2 0 .95 .2 .85 2c3450|b 0 1.4 0 .6 .3 .5 2c3450|b 0 .4 .65 .2 .45 .1 *ffc65c
ladder=b -.32 0 0 .06 2.3 .06 9c6b42,8a5c38|b .32 0 0 .06 2.3 .06 9c6b42,8a5c38|b 0 .35 0 .3 .07 .05 c89058|b 0 .8 0 .3 .07 .05 c89058|b 0 1.25 0 .3 .07 .05 c89058|b 0 1.7 0 .3 .07 .05 c89058
sunbox=b 0 0 0 .62 1.24 .3 *ffd95a|b 0 .3 0 .85 .64 .28 *ffe69a
candle=c 0 0 0 .14 .6 1 fff4dc,efe2c4|e 0 .72 0 .07 .14 .07 *ffc65c
lighth=c 0 0 0 .7 2.8 .65 fff4e0,d2483f h|c 0 2.8 0 .6 .12 1 3a3450|c 0 2.9 0 .36 .6 1 *ffe39a|c 0 3.5 0 .5 .4 .1 b8473c
name=b 0 0 0 .5 .04 .1 5a6f9a
penB=c 0 0 0 .02 .5 5 3a3450|c 0 .5 0 .1 2 1 2f4f8a|c 0 2.2 0 .11 .3 1 f0cb6a
palm=c 0 0 0 .12 1.9 .8 a67a4c,8a6446 h|e .5 1.95 0 .6 .14 .24 5fa04c|e -.5 1.95 0 .6 .14 .24 4f8a4c|e 0 1.95 .5 .24 .14 .6 5fa04c|e 0 1.95 -.5 .24 .14 .6 4f8a4c|e .1 1.8 .1 .14 .14 .14 7a4c3a
ship=b 0 0 0 1.5 .8 .6 8a5a3a,7a4c30 h|b -1.2 .8 0 .5 .6 .55 93683f|c .1 .8 0 .08 2.4 1 6a4a36|b .1 1.6 0 .8 1 .06 fff4e0,efe2c4|b .1 3 0 .3 .2 .04 2a2230
qmark=r 0 1.6 0 .4 .14 .12 *7fe8e0|b -.4 1.2 0 .3 .4 .3 -|c 0 .7 0 .13 .5 1 *7fe8e0|e 0 .3 0 .16 .16 .16 *7fe8e0
glowC=c 0 0 0 .2 1.2 .2 6a5a9a,7a6ab0|c .3 0 .1 .15 .8 .2 *7fe8e0|c -.25 0 .15 .13 .6 .2 7a6ab0
sketch=c 0 0 0 .08 .8 1 5a5a66|r 0 1.4 0 .6 .07 .05 5a5a66|r .3 1.1 .1 .3 .06 .05 7a7a86
sketchG=c 0 0 0 .03 .3 1 9a9aa6|c .12 0 .05 .03 .4 1 7a7a86
pencil=c 0 0 0 .02 .6 14 f3d79a|c 0 .2 0 .1 .3 1 3a3a44|c 0 .6 0 .3 2.6 1 f7c74e,efb93a s|c 0 3.2 0 .31 .2 1 b8c0cc|c 0 3.4 0 .3 .3 1 f2867a
bookS=b 0 0 0 .7 .3 .5 8a3f38|b .1 .3 0 .65 .26 .5 54789a|b -.05 .56 0 .6 .3 .45 c9973f|b .05 .86 0 .66 .22 .5 5f8f5a
bookT=b 0 0 0 1 .5 .7 8a3f38,7a352f|b .1 .5 0 .9 .5 .7 54789a,486885|b -.1 1 0 1 .45 .7 c9973f,b8862f|b .1 1.45 0 .85 .5 .7 5f8f5a,527d4e|b 0 1.95 0 .9 .4 .7 a98be0,9678cc
readlamp=c 0 0 0 .7 .14 1 3a3450|c 0 .1 0 .08 2.6 1 5a5266|c .3 2.4 0 .8 .6 .4 4f8f6a|e .3 2.4 0 .55 .14 .55 *fff0b0
icefall=b 0 0 0 1.1 2.4 .4 bfe4f4,a4d4ea s|b 0 2.4 0 1.3 .5 .7 f4fafe,8d93a3|c .9 0 .4 .3 1.4 .2 e8f6fc|c -.8 0 .4 .3 1.8 .2 bfe4f4
snowS=e 0 0 0 .5 .24 .4 ffffff,eef5fb
snowR=e 0 .1 0 .7 .5 .6 ffffff,e4eef8,b9c4d6
iceberg=c 0 0 0 .9 1.4 .4 bfe4f4,d8f0fa|c .5 0 .3 .5 .8 .3 a4d4ea,ffffff
iceship=b 0 0 0 1.4 .8 .6 6a7a94,5c6c86 h|c .1 .8 0 .08 2.4 1 5c6c86|b .1 1.8 0 .6 .08 .06 d8f0fa|b .1 2.5 0 .4 .08 .06 d8f0fa|c .6 0 .5 .3 1 .2 d8f0fa
igloo=e 0 .1 0 .95 .9 .95 f4fafe,dcebf6 h|b 0 0 .8 .4 .6 .4 e8f2fa|b 0 0 1.1 .22 .45 .3 3a4a6a
bear=e 0 .5 0 1.6 1 1 8a6a54,7a5c48|e 1.5 .6 .2 .6 .55 .55 8a6a54|e 1.3 1.1 .2 .16 .18 .12 6a4e3e|e 1.7 1.1 .2 .16 .18 .12 6a4e3e|e 2 .5 .3 .2 .16 .2 d9c0a4|e 0 1.3 0 1.2 .36 .7 ffffff,eef5fb
bearF=e 0 1 0 1.8 1.4 1.2 8a6a54,7a5c48|e 0 .9 1 .9 .8 .7 97765e|e -.7 1.7 .9 .28 .3 .2 6a4e3e|e .7 1.7 .9 .28 .3 .2 6a4e3e|e 0 2.2 0 1.3 .4 .8 ffffff,eef5fb
iceC=c 0 0 0 .2 1.1 .2 *a4f0d0|c .25 0 .1 .16 .7 .2 bfe4f4|c -.2 0 .1 .14 .5 .2 *c4a4f0
aurora=c 0 0 0 .5 .3 .8 bfe4f4|c 0 .2 0 .3 3.4 .4 *a4f0d0,*c4a4f0 h
belltree=c 0 0 0 .16 1.9 .5 2c2838,383348|b .3 1.4 0 .5 .1 .08 383348|b -.3 1.1 0 .4 .1 .08 2c2838|c .7 1 0 .17 .36 .5 c9a04a|c -.6 .7 0 .15 .34 .5 b08a3c
bellB=c 0 0 0 .95 .24 1.1 b08a3c|c 0 .24 0 .95 1.6 .55 c9a04a,b8903e h|e 0 1.85 0 .52 .3 .52 d9b45a|r 0 2.25 0 .22 .08 .1 8a6a30
barestem=c 0 0 0 .14 1.7 .4 4a4a66,3e3e58|b .3 1 0 .4 .08 .07 4a4a66|b -.25 1.3 0 .3 .08 .07 3e3e58
sunHalf=r 0 0 0 .01 1.5 .24 *ff9a5c|r 0 0 0 1.9 .1 .16 *ffc88a
blanketP=e 0 .1 0 1.1 .7 .8 a9b8d8,8fa0c8,d8c8e0 h|e .5 .5 .2 .5 .3 .4 f2b8c4,e8a4b4
blanketB=e 0 .4 0 1.8 1.3 1.2 a9b8d8,8fa0c8 h|e .3 1.4 0 1.1 .7 .9 f2b8c4,e8a4b4 h|e -.7 1.2 .4 .6 .4 .5 fff4e0
pillow=e 0 .22 0 .55 .26 .4 fff8ea,efe7f4
lampS=c 0 0 0 .16 .1 1 6b6478|c 0 .1 0 .05 .7 1 5a5266|c 0 .8 0 .14 .28 1 *ffe39a|c 0 1.08 0 .2 .14 .2 4a4356
quiet=r 0 1.2 0 1.3 .22 .22 e4eaf2,d4dce8|b 0 -.6 0 2 .6 1 -
mirrorT=c 0 0 0 .2 1.4 .8 d8dcea,b4bcd4,eef0fa s|e 0 2 0 .85 .8 .85 a89ad8,b9ace6,9486c8 d
stall=b 0 0 0 .9 .7 .5 a67a4c,93683f|b -.8 .7 -.3 .06 1 .06 6a4a36|b .8 .7 -.3 .06 1 .06 6a4a36|b 0 1.6 0 1.05 .16 .75 7ad0c0,fff4e0 s|e -.4 .8 0 .18 .18 .18 f2867a|e .1 .8 .1 .18 .18 .18 f7c74e|e .5 .8 0 .18 .18 .18 a98be0
signB=c 0 0 0 .06 1 1 8a6446|b 0 .8 0 .5 .4 .06 fff4e0|b -.1 .95 .06 .3 .05 .02 5a6f9a
drop=e 0 .4 0 .34 .4 .34 a4d4ea,d8f0fa|c 0 .65 0 .2 .4 .1 d8f0fa
arcG=r 0 0 0 1.5 .3 .4 9adcf0,c4ecfa
glassW=r .2 .2 0 1.4 .4 .7 4a5a7a,6a7ea4,8fb0d0|b 0 -.6 0 2.2 .8 .8 3e4a68
shell=c 0 0 0 .3 .3 .3 f7c8b4,f2b09c s
shardB=c 0 0 0 .2 .9 .3 3a4258,56668a|c .25 0 .1 .14 .5 .3 4a5a7a
bunting=c 0 0 0 .06 1.8 1 fff4e0|b .5 1.5 0 .5 .05 .03 efe7d6|b .25 1.25 0 .1 .26 .03 f2867a|b .55 1.25 0 .1 .26 .03 8fc4ee|b .85 1.25 0 .1 .26 .03 f7c74e
present=b 0 0 0 .35 .5 .35 8fc4ee,7fb4de|b 0 0 0 .08 .52 .37 f2867a|b 0 .5 0 .2 .14 .1 f2867a
cake=c 0 0 0 .7 .5 1 fff4e0,f7a9c8 h|c 0 .5 0 .5 .4 1 fff4e0,f2867a h|c .2 .9 0 .05 .3 1 8fc4ee|c -.2 .9 .1 .05 .3 1 f7c74e|e .2 1.28 0 .05 .1 .05 *ffc65c|e -.2 1.28 .1 .05 .1 .05 *ffc65c
prism=c 0 0 0 .4 1.8 .1 e8f4ff,c4e0ff,f0d8ff,d8ffe8 h|c .4 0 .2 .24 .9 .1 f0d8ff,d8ffe8
prismB=c 0 0 0 1 3.4 .1 e8f4ff,c4e0ff,f0d8ff,d8ffe8 h|c .9 0 .2 .5 1.8 .1 f0d8ff,ffe8c4|c -.8 0 .2 .5 2.2 .1 d8ffe8,c4e0ff
udhouse=c 0 0 0 .2 .7 6 c4604e,ad5144 s|b 0 .7 0 .9 1.4 .7 f2e2c4,e2cda8|b 0 1.6 .66 .2 .5 .08 6a4430|b -.5 1 .66 .16 .3 .08 7fb0c4|b .5 1 .66 .16 .3 .08 7fb0c4
udchim=c 0 0 0 .5 1.8 1.2 b8604a,a65440 h|c 0 1.8 0 .75 .2 1 7a4636|b 0 2 0 1.2 .3 .8 c4604e
glassS=b 0 0 .5 .7 .25 .3 b4e0f4|b 0 0 0 .7 .5 .3 c4ecfa|b 0 0 -.5 .7 .75 .3 d8f4ff
glassSB=b 0 0 1 1.3 .4 .4 b4e0f4|b 0 0 .4 1.3 .8 .4 c4ecfa|b 0 0 -.2 1.3 1.2 .4 d8f4ff|b 0 0 -.8 1.3 1.7 .4 b4e0f4|b 0 1.7 -.8 .7 .8 .2 *fff0d0
gem1=c 0 0 0 .3 .9 .5 e0605a,f2867a|c 0 .9 0 .15 .3 .1 f2867a
gem2=c 0 0 0 .3 .7 .5 54a8d8,8fc4ee|c 0 .7 0 .15 .3 .1 8fc4ee
gem3=c 0 0 0 .3 1.1 .5 f0b93a,f7d883|c 0 1.1 0 .15 .3 .1 f7d883
kalei=r 0 1.5 0 1.3 .2 .2 e0605a,54a8d8,f0b93a,66b066,a98be0|r 0 1.5 0 .85 .2 .2 f0b93a,a98be0,8fc4ee|r 0 1.5 0 .4 .2 .2 *fff4e0
mirror=r 0 1.7 0 1.6 .2 .3 e0b04a,c9993f|r 0 1.7 -.1 .01 1.5 .12 c4d8f0,dceaff,b0c8e8
cloudS=e 0 .5 0 .55 .4 .4 ffffff,eef3fb|e .5 .6 0 .24 .22 .2 5a5266|c -.3 0 .15 .06 .3 1 5a5266|c .25 0 .15 .06 .3 1 5a5266
cloudP=e 0 .2 0 .9 .5 .7 ffffff,eef3fb|e .5 .4 .1 .55 .45 .5 ffffff
cloudT=e 0 .8 0 1.6 1 1.1 ffffff,eef3fb|e .6 1.7 0 1.1 .9 .9 ffffff,eef3fb|e -.5 2.2 -.1 .8 .8 .7 ffffff
star=e 0 .4 0 .3 .3 .3 *fff0a0|c 0 .5 0 .16 .6 .1 *ffe07a|b 0 .34 0 .7 .16 .14 *ffe07a|b 0 .1 .1 .14 .3 .5 ffd35c
starB=e 0 1.4 0 .8 .8 .5 *fff0a0|c 0 1.8 0 .5 1.5 .1 *ffe07a|b 0 1.3 0 1.8 .5 .35 *ffe07a|b -.8 .1 0 .4 1.2 .35 ffd35c|b .8 .1 0 .4 1.2 .35 ffd35c
shard0=c 0 0 0 .1 .3 .2 *ffe07a|c .15 0 .1 .08 .2 .2 ffd35c
comet=e 0 .4 0 .6 .6 .6 7a6a7a,695a6a,*ff9a5c|c .5 .7 -.2 .3 1 .2 *ffb06a d
crater=c 0 0 0 1.7 .7 .8 7a6a7a,695a6a|c 0 .3 0 1.1 .6 1.2 -|e 0 .5 0 .7 .6 .7 *ff9a5c,7a6a7a
stair=b 0 0 .4 .4 .2 .2 d8a8b8|b 0 0 0 .4 .4 .2 c898a8|b 0 0 -.4 .4 .6 .2 d8a8b8
stairT=b -.9 0 .3 .3 .4 .6 d8a8b8|b -.3 0 .2 .3 .9 .6 c898a8|b .3 0 .1 .3 1.4 .6 d8a8b8|b .9 0 0 .3 1.9 .6 c898a8|b .9 1.9 0 .5 .1 .7 f0cb6a
tinytower=c 0 0 0 .5 1.6 .8 8d83aa,9a8fb6 h|c 0 1.6 0 .55 .5 .1 5a4f86|b 0 .2 .4 .14 .36 .14 *ffd35c|e 0 2.15 0 .1 .1 .1 *ffe39a
goldG=c 0 0 0 .04 .7 1 e8c95e|c .15 0 .1 .04 .9 1 f0d48a|c -.12 0 .08 .04 .6 1 5f86c8|c -.12 .55 .08 .1 .12 1 8fb0f0
tableT=c 0 0 0 .2 .8 .6 fff4e0|c 0 .8 0 1.2 .14 1 fff4e0,e8f0f8|c .4 .94 0 .16 .2 1.3 8fc4ee|c -.3 .94 .2 .24 .26 1.2 f2867a
moonR=e 0 .1 0 .6 .4 .5 b4b4be,a4a4b0|e .2 .4 .1 .16 .1 .16 8c8c98
sunP=r 0 .3 0 .01 1.6 .1 ffb054,ffc87a s|r 0 .3 -.05 1.9 .2 .08 e0605a|b 0 -.7 0 2.4 .7 .6 -|b -1.6 0 -.2 .08 2.4 .08 8a6446|b 1.6 0 -.2 .08 2.4 .08 8a6446
ropeP=b 0 0 0 .3 .3 .3 a67a4c|c 0 .3 0 .04 2 1 e4d2a4|r 0 2.3 0 .24 .1 .1 6a4a36
flatC=b 0 .5 0 .8 .5 .05 fff8ea|b .2 1 0 .4 .3 .05 fff8ea|b 0 0 0 .05 .5 .05 8a6446
shed=b 0 0 0 1.1 1.4 .9 8a9ab0,7c8ca2 s|b 0 1.4 0 1.3 .2 1.1 5a6a84|b 0 1.6 0 .9 .3 .8 5a6a84|b -.6 .6 .85 .22 .4 .1 fff0a0|c .7 1.8 0 .06 .8 1 6a4a36|b .85 2.4 0 .3 .1 .05 e0605a
pen=b 0 .3 0 .7 .1 .06 fff4e0|b 0 .6 0 .7 .1 .06 fff4e0|b -.5 0 0 .08 .85 .08 fff4e0|b .5 0 0 .08 .85 .08 fff4e0
cloudR=e 0 1.5 0 .7 .35 .5 6a7a94,7c8ca6|c 0 .1 0 .5 1.2 1 8fc4ee d
cloudN=e 0 1.4 0 .6 .35 .5 ffffff,e4eef8|e 0 0 0 .7 .16 .6 ffffff
rocky=c 0 0 0 .6 1 .7 8a7f90,9a8fa0|c .4 0 .2 .4 .6 .7 7a6f80
edgeR=c 0 0 0 1.3 1.6 .8 8a7f90,9a8fa0|c 0 1.6 0 1 .9 .7 9a8fa0,7a6f80|b 1 2.3 0 .9 .16 .3 a67a4c
bed=b 0 0 0 1.9 .7 1 8a5a3a|b 0 .7 0 1.8 .4 .9 f7dfd0,fff4e8|b 0 0 -1 2 2.2 .2 a8704a,986440|e -.8 1.4 -.4 .7 .4 .4 ffffff|e .8 1.4 -.4 .7 .4 .4 ffffff
tent=c 0 0 0 .9 1 .9 fff4e0,e0605a s|c 0 1 0 1.05 1 .1 e0605a,fff4e0 s|b 0 2 0 .04 .4 .04 6a4a36|b .15 2.25 0 .16 .16 .03 f7c74e
tent2=c 0 0 0 .8 .9 .9 fff4e0,54789a s|c 0 .9 0 .95 .9 .1 54789a,f7c74e s
lightP=c 0 0 0 .06 1.9 1 5a5266|e 0 2 0 .16 .16 .16 *ffd35c|e .4 1.8 0 .1 .1 .1 *f2867a|e -.4 1.8 0 .1 .1 .1 *8fe0ff
carousel=c 0 0 0 1.7 .3 1 e0b04a,c4604e|c 0 .3 0 .2 1.9 1 fff4e0,e0605a h|c 0 2.1 0 1.8 1 .15 e0605a,fff4e0 s|b -1.1 .7 .4 .3 .4 .14 fff4e0|b 1.1 .9 .4 .3 .4 .14 8fc4ee|b -1.1 .3 .4 .05 1.8 .05 f0cb6a|b 1.1 .3 .4 .05 1.8 .05 f0cb6a|e 0 3.2 0 .2 .2 .2 *ffd35c
bump=e 0 .3 0 .6 .26 .45 e0407a,c43468|b 0 .4 0 .3 .2 .25 2a2230|c -.4 .4 0 .03 1.3 1 b8c0cc|b .5 .25 0 .1 .12 .2 *fff0a0
bump2=e 0 .3 0 .6 .26 .45 3ab0d8,2f9ac0|b 0 .4 0 .3 .2 .25 2a2230|c -.4 .4 0 .03 1.3 1 b8c0cc|b .5 .25 0 .1 .12 .2 *fff0a0
booth=b 0 0 0 .9 1.8 .7 e0407a,c43468 s|b 0 1.8 0 1.1 .3 .9 f7c74e|b 0 .8 .66 .5 .6 .1 *fff0b0|b 0 2.1 0 .7 .5 .1 *ff7ab0
neonG=c 0 0 0 .04 .5 1 *5af0b0|c .15 0 .1 .04 .7 1 3ac890
toybear=e 0 .5 0 .5 .5 .42 b98a58,a67a4c|e 0 1.2 0 .42 .4 .38 c4965f|e -.32 1.55 0 .15 .15 .1 a67a4c|e .32 1.55 0 .15 .15 .1 a67a4c|e 0 1.1 .34 .17 .14 .12 f0dcb8|e 0 .5 .36 .26 .3 .1 f0dcb8
prize=b 0 0 0 1 .8 .5 c4604e,fff4e0 s|b 0 1.7 0 1.1 .2 .7 f7c74e|b -.9 .8 0 .06 .9 .06 8a5a3a|b .9 .8 0 .06 .9 .06 8a5a3a|e -.4 1 0 .2 .24 .2 a98be0|e .1 1 0 .2 .24 .2 8fc4ee|e .5 1 0 .2 .24 .2 f2867a
balloon=c 0 0 0 .02 1.4 1 efe7d6|e 0 1.8 0 .4 .5 .4 e0605a,ea726a
balloon2=c 0 0 0 .02 1.1 1 efe7d6|e 0 1.5 0 .38 .48 .38 f7c74e,fbd46a
balloon3=c 0 0 0 .02 1.7 1 efe7d6|e 0 2.1 0 .4 .5 .4 8fc4ee,a4d2f4
balloonB=b 0 0 0 .5 .6 .5 a67a4c,93683f|b -.4 .6 .3 .04 1 .04 6a4a36|b .4 .6 .3 .04 1 .04 6a4a36|e 0 2.7 0 1.4 1.5 1.4 d2483f,e0605a s
candleT=c 0 0 0 .16 1.4 1 8fc4ee,fff4e0 h|e 0 1.55 0 .1 .2 .1 *ffc65c
candleT2=c 0 0 0 .16 1.1 1 f2867a,fff4e0 h|e 0 1.25 0 .1 .2 .1 *ffc65c
cakeB=c 0 0 0 1.8 1 1 f7a9c8,fff4e0 h|c 0 1 0 1.35 .8 1 fff4e0,a4e0c8 h|c 0 1.8 0 .9 .7 1 f7c74e,fff4e0 h|c 0 2.5 0 .1 .7 1 8fc4ee|e 0 3.35 0 .14 .26 .14 *ffc65c
tentBig=c 0 0 0 1.8 1.4 .9 b8a88a,a8987a s|c 0 1.4 0 2 1.3 .1 a8987a,b8a88a s|b 0 0 1.5 .5 1.2 .3 2a2438|b 0 .9 1.75 .1 .2 .1 *ffd35c
boxes=b 0 0 0 .4 .5 .4 b98a58,a67a4c|b .5 0 .3 .3 .35 .3 a67a4c|b .1 .5 0 .3 .35 .3 c4965f
dead=c 0 0 0 .18 1.6 .4 3a2c4a,2e2240|b .35 1 0 .4 .1 .08 3a2c4a|b -.3 1.3 .1 .35 .1 .08 2e2240
track=b 0 0 -.3 .8 .1 .06 8d93a3|b 0 0 .3 .8 .1 .06 8d93a3|b -.5 0 0 .1 .06 .45 6a4a36|b 0 0 0 .1 .06 .45 6a4a36|b .5 0 0 .1 .06 .45 6a4a36
station=b 0 0 0 1.7 .4 .9 6a5a7a,5c4e6c|b 0 .4 -.5 1.4 1.5 .3 4a3e5c|b 0 1.9 -.1 1.8 .2 .9 7a4a8a|b -.6 .9 -.2 .24 .5 .1 *8fe0c0|b .6 .9 -.2 .24 .5 .1 *8fe0c0|r 0 2.5 0 .01 .34 .1 *fff0d0
poster=b 0 0 0 .8 1.5 .07 f7dfa8,efd290|r 0 .9 .06 .01 .42 .04 f0c8a0|b -.16 .95 .1 .06 .1 .03 2a2230|b .16 .95 .1 .06 .1 .03 2a2230|b 0 .68 .1 .22 .1 .03 d2483f|b 0 1.2 .08 .4 .2 .04 5a3a8a
posterB=b 0 0 0 1.7 3.4 .2 f7dfa8,efd290|r 0 2.1 .2 .01 1 .08 f0c8a0|b -.4 2.2 .28 .13 .24 .05 2a2230|b .4 2.2 .28 .13 .24 .05 2a2230|b 0 1.6 .28 .5 .22 .05 d2483f|b 0 2.8 .22 1 .45 .08 5a3a8a
bench=b 0 0 0 .8 .4 .2 c4604e,ad5144|b 0 .4 -.2 .8 .5 .08 e0b04a
curtain=b 0 0 0 1.9 3 .3 b8303a,a02832 s|b 0 3 0 2.1 .3 .4 e0b04a|b 0 0 .2 .5 1.7 .3 1c1428
houseL=b 0 0 0 1 1.5 .8 f0cfa8,e2bd92|b 0 1.5 0 1.2 .25 1 a8544a|b 0 1.75 0 .8 .35 .7 a8544a|b 0 2.1 0 .4 .25 .4 a8544a|b 0 0 .76 .24 .9 .08 6a4430|b -.6 .6 .76 .2 .4 .08 *ffd98a|b .6 .6 .76 .2 .4 .08 *ffd98a
tableL=b 0 .7 0 1.6 .12 .5 a8704a,986440|b 0 .82 0 1.5 .03 .24 fff4e0|b -1.3 0 0 .1 .7 .4 7a4c30|b 1.3 0 0 .1 .7 .4 7a4c30|e -.6 .95 0 .3 .22 .2 c98330|c .5 .82 0 .2 .24 1.3 4f789a
chair=b 0 .45 0 .34 .1 .34 a8704a|b 0 .5 -.3 .34 .8 .07 986440|b -.28 0 .25 .06 .45 .06 7a4c30|b .28 0 .25 .06 .45 .06 7a4c30|b 0 0 -.3 .34 .45 .06 7a4c30
heather=e 0 .1 0 .5 .3 .45 9a6aa8,8a5c98,6f8a5a d
comfy=b 0 .1 0 .8 .5 .7 8a4a3a,7a3f32|b 0 .5 -.6 .8 1.2 .25 974f3e|b -.75 .4 0 .2 .5 .7 974f3e|b .75 .4 0 .2 .5 .7 974f3e|b 0 .6 .1 .55 .14 .5 e0b04a
clockF=c 0 0 0 .05 1 1 5fa04c|r 0 1.3 0 .3 .09 .09 e0b04a|r 0 1.3 -.02 .01 .3 .06 fff4e0|b 0 1.3 .06 .03 .22 .03 2a2230|b .1 1.28 .06 .12 .05 .03 2a2230
clockB=b 0 0 0 1 3 .8 7a4c30,8a5a3a|b 0 3 0 1.2 .3 1 6a4028|r 0 2.1 .75 .01 .75 .1 fff4e0|r 0 2.1 .8 .7 .1 .1 e0b04a|b 0 2.1 .9 .06 .5 .04 2a2230|b .2 2.06 .9 .24 .1 .04 2a2230
seat=b 0 0 0 .3 .4 .3 a02832|b 0 .4 -.25 .3 .5 .08 b8303a
stage=b 0 0 0 2 .5 1 8a5a3a,7a4c30 s|b -1.7 .5 -.4 .4 2.4 .3 b8303a s|b 1.7 .5 -.4 .4 2.4 .3 b8303a s|b 0 2.7 -.4 2.1 .4 .35 e0b04a|b 0 0 .95 .5 .5 .1 *ffd98a
tomato=c 0 0 0 .05 1.1 1 8a6446|e 0 .6 0 .34 .5 .34 4f8a4c,5fa04c,d2483f d
gshed=b 0 0 0 1 1.5 .9 7f9a6a,72895e s|b 0 1.5 0 1.2 .2 1.1 5a4a3a|b 0 1.7 0 .8 .3 .8 5a4a3a|b .55 .6 .85 .2 .4 .1 *ffd98a
puddleR=e 0 0 0 .8 .05 .6 a4d4f4,8fc4ee
bootsY=b -.18 0 0 .12 .4 .14 f7c74e|b -.18 0 .16 .12 .16 .14 f7c74e|b .2 0 0 .12 .4 .14 f7c74e|b .2 0 .16 .12 .16 .14 f7c74e
umbO=c 0 0 0 .05 1.2 1 6a4a36|c 0 1.2 0 .9 .5 .1 54a8d8,fff4e0 s
umbB=c 0 0 0 .14 2 1 6a4a36|c 0 2 0 2 1 .1 f7c74e,e0605a s
platform=b 0 0 0 1.8 .4 .8 8a7f90,7a6f80|b -1.4 .4 -.4 .08 1.8 .08 3a4a5a|b 1.4 .4 -.4 .08 1.8 .08 3a4a5a|b 0 2.1 -.2 1.8 .16 .7 3f5f5a|r 0 1.7 0 .01 .3 .1 *fff4e0
platLamp=c 0 0 0 .07 1.7 1 3a4a5a|e 0 1.85 0 .2 .22 .2 *ffe39a
yellow=b 0 0 0 1.3 1.8 1 f4ead2,e8dcc0|b 0 1.8 0 1.5 .25 1.2 7a5a4a|b 0 2.05 0 1.1 .35 .9 7a5a4a|b 0 2.4 0 .6 .3 .5 7a5a4a|b 0 0 .95 .3 1.1 .1 f7c74e|b -.8 .7 .95 .24 .5 .1 *ffd98a|b .8 .7 .95 .24 .5 .1 *ffd98a
kitchen=b 0 0 0 1.7 1.1 .5 f4ead2,e8dcc0|b 0 1.1 0 1.8 .12 .6 a8704a|b -.9 1.2 -.1 .5 .7 .4 3e4552|c -.9 1.9 0 .3 .3 1.2 4f789a|b .8 2 -.3 .8 .8 .2 7fa06a|b 0 0 .5 .4 .9 .1 6a4430
cupboard=b 0 0 0 .6 1.6 .35 7fa06a,72925e|b 0 .8 .33 .5 .04 .05 5a7a4a|b -.05 1.1 .33 .04 .2 .06 f0cb6a
oakB=c 0 0 0 .6 2.4 .6 8a7f78,7a706a|b .6 2 0 .8 .2 .2 8a7f78|b -.6 2.3 0 .7 .2 .2 7a706a|b 0 2.4 .2 .2 1 .2 8a7f78|b .9 2.1 0 .14 .8 .14 7a706a|b -.9 2.4 0 .14 .7 .14 8a7f78
fadeT=c 0 0 0 .1 .8 1 b0a89a|e 0 1.3 0 .6 .6 .6 c8ccb0,b8bea4,dcdccc d
chalkW=r 0 0 0 .7 .1 .06 ffffff|r .9 0 .05 .5 .09 .06 e4eef8
chalkB=r 0 .2 0 1.5 .16 .16 ffffff|r .3 .2 .1 1 .14 .14 e4eef8|b 0 -.5 0 2.4 .7 .6 -
stepsL=b 0 0 .4 .8 .3 .3 8a7a9a|b 0 0 -.1 .8 .6 .3 978aa8|b 0 0 -.6 .8 .9 .3 8a7a9a|c -.6 .9 -.6 .07 .9 1 5a5266|c -.6 1.8 -.6 .16 .3 1 *ffe39a
stepsB=b 0 0 1 1.6 .4 .4 8a7a9a|b 0 0 .4 1.6 .8 .4 978aa8|b 0 0 -.2 1.6 1.2 .4 8a7a9a|b 0 0 -.8 1.6 1.7 .4 978aa8|c -1.3 1.7 -.8 .1 1 1 5a5266|c -1.3 2.7 -.8 .24 .4 1 *ffe39a|c 1.3 1.7 -.8 .1 1 1 5a5266|c 1.3 2.7 -.8 .24 .4 1 *ffe39a
houseP=b 0 0 0 1 1.6 .8 dcdce4|b 0 .1 0 .9 1.4 .9 f4f4f8|b 0 1.6 0 1.1 .1 .9 7a7a86|b 0 1.7 0 .7 .4 .6 dcdce4|b 0 0 .88 .26 .9 .06 9a9aa6|b -.55 .7 .88 .2 .4 .06 9a9aa6
frameP=b -.9 0 .7 .06 1.7 .06 7a7a86|b .9 0 .7 .06 1.7 .06 7a7a86|b -.9 0 -.7 .06 1.7 .06 7a7a86|b .9 0 -.7 .06 1.7 .06 7a7a86|b 0 1.7 .7 1 .08 .06 7a7a86|b 0 1.7 -.7 1 .08 .06 7a7a86|b .9 1.7 0 .06 .08 .8 7a7a86|b -.9 1.7 0 .06 .08 .8 7a7a86
lampB=c 0 0 0 .6 .3 .7 6b6478|c 0 .3 0 .14 3 1 5a5266|c 0 3.3 0 .4 .8 1 *ffe39a|c 0 4.1 0 .6 .4 .2 4a4356
chalkO=r 0 0 0 1 .1 .04 e4e4ec|b 0 .5 0 .3 .06 .04 e4e4ec
chalkO2=b 0 1.5 0 .6 .08 .04 e4e4ec|b -.6 0 0 .05 1.55 .04 e4e4ec|b .6 0 0 .05 1.55 .04 e4e4ec|e -.2 1 0 .08 .08 .05 e4e4ec|e .2 1 0 .08 .08 .05 e4e4ec
chalkL=b 0 0 0 1.8 2.2 .1 4a5260,424a58|r 0 1.2 .1 .6 .1 .05 f4f4fa|b 0 .5 .1 .3 .06 .05 f4f4fa
beam=b 0 0 0 .14 2.6 .14 8a6446,7a563c|b 0 2.5 0 .6 .14 .1 7a563c
planks=b 0 0 0 .7 .08 .2 93683f|b .2 .08 .1 .6 .08 .2 a67a4c
atticS=b 0 0 .8 .9 .4 .3 93683f|b 0 0 .2 .9 .9 .3 8a5f3a|b 0 0 -.4 .9 1.4 .3 93683f|b 0 0 -1 .9 1.9 .3 8a5f3a|b -.95 0 0 .08 2.6 .1 7a4c30|b .95 0 0 .08 2.6 .1 7a4c30
windowB=b 0 0 0 1.5 3 .3 7a6a8a,6c5e7c|b 0 .8 .2 .9 1.7 .2 *b8c8ff|b 0 .8 .3 .06 1.7 .14 5a4e6a|b 0 1.6 .3 .9 .08 .14 5a4e6a
trunk=b 0 0 0 .6 .5 .4 8a5a3a|b 0 .5 0 .6 .12 .4 a8704a|b 0 .3 .38 .1 .2 .06 f0cb6a
hats=c 0 0 0 .5 .05 1 5a4e8a|c 0 .05 0 .3 .8 .1 5a4e8a,6a5e9a
dark=c 0 0 0 .3 1.8 .1 1c1838,262048|c .3 0 .2 .2 1 .1 262048
darkB=c 0 0 0 1.4 .4 .8 1c1838,262048|r 0 1.9 0 1.5 .3 .3 262048,1c1838|e 0 1.9 0 .3 .3 .3 *fff0b0
treeR=c 0 0 0 .16 1 .8 6f4c38|e 0 1.6 0 .8 .75 .8 c9603a,d9773f,e89a4a d
treeG=c 0 0 0 .16 1 .8 6f4c38|e 0 1.6 0 .85 .8 .85 4f9a57,66b066,3d8350 d|e .4 1.9 .2 .45 .4 .45 8cca75,66b066 d
treeB=c 0 0 0 .16 1 .8 54404a|e 0 1.6 0 .85 .8 .85 3c5a7a,4a6c8c,33506b d
treeP=c 0 0 0 .16 1 .8 8a6a7a|e 0 1.6 0 .85 .8 .85 f7b8d0,fbd0e0,f0a4c0 d
wheatS=c 0 0 0 .05 .8 1 e3bb55|c .16 0 .1 .05 .9 1 d1a544|c -.14 0 .12 .05 .7 1 f0cf70
stoneP=e 0 .05 0 .4 .26 .35 a8a4b0,98949f
archway=b -.75 0 0 .22 1.9 .3 9a8fb6,8d83aa|b .75 0 0 .22 1.9 .3 9a8fb6,8d83aa|b 0 1.8 0 .97 .35 .3 9a8fb6,8d83aa|b 0 0 -.1 .55 1.8 .1 *ffe39a`;
  const SHAPE = {};
  SHAPES.trim().split('\n').forEach((l) => {
    const i = l.indexOf('=');
    SHAPE[l.slice(0, i)] = l
      .slice(i + 1)
      .split('|')
      .map((p) => {
        const a = p.split(' ');
        return { t: a[0], n: a.slice(1, 7).map(Number), c: a[7] === '-' ? null : a[7].split(',').map((c) => (c[0] === '*' ? '*#' + c.slice(1) : '#' + c)), f: a[8] || '' };
      });
  });
  // is a point inside a shape? k makes the whole thing bigger
  const inside = ({ t, n: [cx, cy, cz, a, b, c] }, x, y, z) => {
    x -= cx;
    y -= cy;
    z -= cz;
    if (t === 'e') return (x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2 <= 1;
    if (t === 'b') return abs(x) <= a && abs(z) <= c && y >= 0 && y <= b;
    if (t === 'c') return y >= 0 && y <= b && hypot(x, z) <= a * (1 + (c - 1) * (y / b));
    return abs(z) <= c && abs(hypot(x, y) - (a < 0.05 ? 0 : a)) <= b;
  };
  const size = (P) => {
    let w = 0,
      h = 0,
      d = 0;
    P.forEach(({ t, n: [cx, cy, cz, a, b, c], c: col }) => {
      if (!col) return;
      const top = t === 'c' ? max(a, a * c) : t === 'r' ? a + b : a;
      w = max(w, abs(cx) + top);
      d = max(d, abs(cz) + (t === 'c' ? top : c));
      h = max(h, cy + (t === 'r' ? a + b : b));
    });
    return [w, h, d];
  };
  // draws a list of shapes, k times as big, with n blocks to one tile
  function draw(m, vox, P, k, n, dz = 0, sway = 0) {
    const [w, h, d] = size(P),
      nx = min(63, 2 * floor(w * k * n) + 1),
      nz = min(63, 2 * floor(d * k * n) + 1),
      ny = min(63, floor(h * k * n) + 1);
    vox(m, 0, 0, dz, nx, ny, nz, (i, j, l) => {
      const x = (i + 0.5 - nx / 2) / n / k,
        y = (j + 0.5) / n / k,
        z = (l + 0.5 - nz / 2) / n / k;
      for (let q = P.length - 1; q >= 0; q--) {
        const p = P[q];
        if (!inside(p, x, y, z)) continue;
        if (!p.c) return 0;
        const L = p.c.length;
        if (p.f === 'd' && hash(i, j, l) < 0.16) continue;
        if (p.f === 's') return p.c[(((floor((p.t === 'b' ? (x - p.n[0]) / max(0.16, p.n[3] / 4) : (atan2(z - p.n[2], x - p.n[0]) / 6.2832) * 8 + 8)) % L) + L) % L)];
        if (p.f === 'h') return p.c[floor((y - p.n[1] + 9) / max(0.12, p.n[4] / 5)) % L];
        return p.c[floor(hash(i >> 1, j >> 1, l >> 1) ** 1.5 * L)];
      }
      return 0;
    }, sway, 1 / n);
  }
  const LEAFY = /^(reed|leek|paperF|sketchG|goldG|neonG|heather|wheatS|tomato|kite|balloon[23]?$|clockF)/;
  for (const k in SHAPE) MODEL[k] = (m, vox) => draw(m, vox, SHAPE[k], 1, 9, 0, LEAFY.test(k) ? 4 : 0);
  // the same thing as big as a house, with a lit way up in front
  const landmark = (k, s) => {
    const id = k + '*' + s;
    MODEL[id] = MODEL[id] || ((m, vox) => {
      const d = size(SHAPE[k])[2] * s;
      draw(m, vox, SHAPE[k], s, 4.4, 1.05 - min(d, 5));
      draw(m, vox, SHAPE.archway, 1, 8, 1.35);
    });
    return id;
  };

  /* ---------- light: sun, sky light, ground light, how high, how dark ---------- */
  const LIGHT = {
    day: [[0.7, 0.62, 0.48], [0.55, 0.58, 0.66], [0.46, 0.42, 0.38], 1, 0.9, 0],
    morning: [[0.72, 0.58, 0.38], [0.52, 0.56, 0.62], [0.42, 0.39, 0.34], 0.6, 0.5, 0],
    sunset: [[0.8, 0.45, 0.25], [0.5, 0.43, 0.5], [0.42, 0.32, 0.34], 0.42, 2.2, 0.2],
    evening: [[0.62, 0.4, 0.28], [0.44, 0.4, 0.52], [0.34, 0.28, 0.36], 0.45, 2.4, 0.45],
    grey: [[0.42, 0.42, 0.46], [0.56, 0.57, 0.61], [0.4, 0.4, 0.43], 0.9, 0.9, 0.05],
    white: [[0.55, 0.54, 0.52], [0.66, 0.68, 0.74], [0.56, 0.56, 0.6], 1, 0.9, 0],
    night: [[0.24, 0.29, 0.52], [0.31, 0.34, 0.55], [0.17, 0.18, 0.34], 0.9, 0.9, 0.95],
    dusk: [[0.3, 0.3, 0.46], [0.38, 0.38, 0.54], [0.24, 0.24, 0.38], 0.6, 2.2, 0.7],
    warm: [[0.5, 0.36, 0.22], [0.42, 0.38, 0.48], [0.32, 0.26, 0.32], 0.7, 1.4, 0.7],
  };
  /* floor | land | light | ground, path, wild, haze, sky | far | near | small | in the way | way up | more
     things: name:how often:smallest:biggest. More: glow:thing:reach:color, fall:color:speed, wind, lamps, cliff:color, wa, wb */
  const TABLE = `
11|hill .3 .3|grey|8fa88a 9a8c7c 7f9a7c c4d0d4 9fb4c0|teahouse:.05:.8:1.2 treeG:.2 teapot:.05:1:1.6|teapot:.1:.8:1.2 cup:.12:.8:1.2|cup:.02:.6:.9 grassG:.12|teapot|teahouse*2.3|fall:a4c4dc:9
12|hill .8 .5|sunset|b87a54 8f5a40 a86a48 f0a070 d86a4a|oven:.07:.9:1.5 bread:.1:1:2|bread:.12:.8:1.4 oven:.03:.6:.8|bread:.02:.5:.8|oven|oven*2.6|glow:oven:3:1.3,.6,.25 dust:1,.6,.3
13|hill .2 .2|white|eef0f4 d4dae4 e4eaf2 dceaf8 5fa8e8|salt:.16:.8:1.8|salt:.1:.7:1.1 saltS:.3|saltS:.05:.7:1.1|salt|salt*2.8|dust:1,1,1
14|hill .5 .4|grey|8fae72 b09a78 7f9f64 d0dcd8 a8bcc8|leek:.3:1:1.8 bowl:.03:1:1.6 treeG:.1|leek:.3:.8:1.3 spoon:.05|leek:.04:.5:.7 grassG:.1|bowl|bowl*3|wa:b8702c wb:e8a84a
15|hill 1 .5|morning|e0b060 c48a44 d49e4e ffe8c0 8cc8ea|pancakeT:.08:.9:1.5 pancake:.1:.9:1.4|pancake:.14:.6:1|flowers:.05 grass:.1|pancake|pancake*2.7|wa:e8c040 wb:fff0a0
16|hill .4 .4|dusk|c0d2e4 9aaac4 b0c4da a8bcd8 5a749c|pineS:.4:.9:1.7|pineS:.16:.7:1.1 snowR:.16|snowS:.05:.6:1|pineS|stove*2.4|fall:ffffff:1.4
17|hill .7 .9|sunset|d9a066 b8804e cf955c f4b888 d8705a|dune:.14:1:2 pepper:.03:.8:1.4|corn:.1:.8:1.4 dune:.1:.6:1 pepper:.03:.6:.8|corn:.05:.6:1|pepper|pepper*2.4|wind:3 dust:.5,.3,.2
18|hill .3 .4|day|8cc060 d9b880 7cb054 dff0e0 5fb4ea|basket:.04:.9:1.6 treeG:.12 blanket:.1|blanket:.12 sandwich:.08 basket:.04:.7:.9|flowers:.08 sandwich:.01:.6:.8 grassG:.12|basket|basket*2.8|
19|hill .1 .1|grey|b8bcc2 a4a8b0 acb0b8 ccd0d6 9aa0aa|potT:.12:.9:1.6 potG:.14:.9:1.4|potG:.2:.7:1.2|potG:.02:.5:.7|potG|potT*2.8|
20|hill .9 .1|dusk|3e434e 565c6a 333843 5a4a58 2a2234|ladle:.04:1:1.6 potG:.1:1:1.8|potG:.1:.8:1.2 ladle:.03|corn:.04:.6:1|potG|pan*2|glow:ladle:3:1.2,.7,.3 lamps dust:1,.6,.4
21|hill .4 .4|morning|a4cc88 d8c8a4 94bc78 f8ecdc 8ccdf0|letterbox:.05:.9:1.4 paperF:.2:1:1.8 paperF2:.2:1:1.8|paperF:.2:.8:1.2 paperF2:.16:.8:1.2 envelope:.06|paperF:.03:.5:.8 paperF2:.03:.5:.8|envelope|letterbox*3|dust:1,.9,.95
22|hill .3 .4|evening|d89ab8 b87a9c c88aa8 f0b0cc c878b0|popper:.08:.9:1.4 treeP:.24 ribbon:.08:.9:1.6|ribbon:.12 treeP:.08 confetti:.2|confetti:.08:.6:1.1|popper|popper*2.4|fall:ffd35c,f2867a,8fc4ee,ffffff:1.6
23|cliff 0 0|white|eceae2 d0cabc dedbd2 dfeaf4 6fb0ea|birdP:.14:.9:1.4|cliffP:.08:.7:1 birdP:.1:.7:1|birdP:.02:.6:.8 page:.02:.4:.6|cliffP|nest*2.8|cliff:dcd8cc wind:2
24|hill .8 1|day|88c070 c8a880 78b062 dcf0f8 58a8ec|kite:.07:1:1.7 kiteB:.07:1:1.7 treeG:.08|kite:.05:.8:1.1 grassG:.4|grassG:.22 flowers:.05|stoneP|kiteB*2.2|wind:3.4
25|hill .3 .3|evening|7a8a64 a89478 6c7c58 c89a80 8a6a9c|treeR:.22 lampPost:.03 treeG:.1|lampPost:.09:.9:1.1 milestone:.08 treeR:.08:.7:1|grassG:.12 milestone:.01:.6:.7|milestone|post*2.5|glow:lampPost:3:1.2,.85,.45 lamps
26|hill .4 .4|morning|5f9058 9a8a68 52824c b8dca8 7cc0a0|wordtree:.45:.9:1.7|wordtree:.18:.7:1.1 pages:.1 bush:.14|page:.03:.5:.8 grassG:.18|wordtree|wordtree*3|dust:.9,1,.7
27|hill .2 .2|morning|d8ccaa b8a888 c8bc98 f4ecd4 dcd0b4|quill:.1:.9:1.7 inkblob:.1:1:2|quill:.08:.7:1.1 inkblob:.16|inkblob:.02:.5:.8 page:.02:.4:.6|inkblob|inkwell*2.2|wa:1c2450 wb:38467e
28|hill .3 .3|day|a8c890 d4c4a0 98b880 eef4f0 9cd0ec|boatP:.05:.8:1.3 treeG:.2 reeds:.1|boatP:.05:.7:1 reeds:.2 paperF2:.06|flowers:.06 grassG:.12|boatP|steamer*2|wa:4f90b8 wb:8cc4e0
29|hill .4 .5|dusk|7a7468 948878 6c665c 8c8c98 4c4e60|torn:.4:.9:1.7|torn:.18:.7:1 pages:.16|page:.05:.5:.9|torn|bookUp*2.1|gate wind:3.6 fall:fff8ea:3 fall2
30|hill .1 .1|sunset|6a9a5c c8a478 5c8a50 f4b48c d87a70|hedge:.7:.9:1.5|hedge:.5:.8:1.1 paperF:.06|pages:.02:.5:.7 flowers:.05|hedge|hedgeB*2|lamps
31|hill .2 .3|morning|98a8a8 b4b0a4 889a9c d8e2e6 a4bcc8|reedS:.5:1:1.7|reedS:.4:.8:1.2|reedS:.05:.4:.6|reedS|bellR*2.6|wa:6f8a9c wb:a4bcc8 dust:.9,.95,1
32|hill .2 .2|day|f0dc9c d8a878 e4cf8c fbe8c8 7cc4ec|popup:.1:1:1.5 popup2:.1:1:1.5 popTree:.16:1:1.6|popup:.05:.8:1 popup2:.05:.8:1 popTree:.12|flowers:.03 popTree:.012:.5:.7|popTree|bookO*2.2|gate
33|hill .4 .4|sunset|c89a58 a87c50 b88c4c f4d0a0 e8a884|pumpkin:.1:1:2 treeR:.16 wheatS:.3|pumpkin:.14:.7:1.1 label:.08 wheatS:.2|pumpkin:.02:.4:.6 wheatS:.06:.6:.9|pumpkin|pumpkin*4|dust:1,.8,.5
34|hill .4 .4|dusk|6a8a5c 9a9480 5c7c50 7c9484 4a6470|column:.1:.9:1.6 ruin:.08:1:1.5 treeG:.2:1:1.6|column:.1:.7:1.1 ruin:.08 bush:.24|grassG:.14 bush:.02:.4:.6|ruin|statueT*2.2|
35|hill .3 .2|night|3e4a60 5c5a70 364056 242c48 0c1026|candleH:.12:1:1.4 candle:.1:1:2|candleH:.06:.8:1 candle:.14|candle:.02:.6:.9|candle|lighth*1.9|glow:candle:2.4:1.2,.75,.3 glow2:candleH:2.4:1.2,.75,.3 dust:1,.8,.4
36|hill .5 .5|day|e4dcb8 7c94c0 d4cca4 f4f0dc a4cce8|penB:.06:.9:1.4 wheatS:.3 bookS:.05|name:.16:.8:1.4 wheatS:.2 bookS:.04:.6:.8|name:.06:.5:.9|bookS|bookO*2.4|
37|hill .2 .3|day|ecd49c d4b47c dcc48c d4f0f4 48b8e8|ship:.03:1:1.4 palm:.2:.9:1.4|palm:.1:.8:1.1 barrel:.08 crate:.06|shell:.03|barrel|ship*2|wa:2a90b8 wb:68c8dc
38|cliff 0 0|night|4a4468 5e567c 3e3858 28244a 100e28|glowC:.12:.9:1.6 qmark:.05:.9:1.4|glowC:.14:.7:1.1 qmark:.03:.6:.9|glowC:.02:.4:.6|glowC|qmark*2.6|cliff:3e3858 glow:glowC:2.4:.4,1,1 glow2:qmark:2.6:.4,1,1 dust:.5,1,1
39|hill .1 .2|white|fbfbfa e0e0e4 f4f4f4 ffffff f4f6fa|sketch:.2:.9:1.6|sketch:.14:.7:1 sketchG:.3|sketchG:.12:.7:1.2|sketch|pencil*1.8|
40|hill .8 .2|warm|6a4e3e 8a6a4c 5c4234 4a3438 20162a|bookT:.22:.8:1.4 bookS:.2:1:1.5|bookS:.24:.8:1.2 quill:.05|page:.04:.5:.9|bookS|bookT*2.2|lamps dust:1,.85,.5
41|hill .4 .5|morning|f0f6fc c4d4e8 e4eef8 d4e4f4 6ca4dc|pineS:.36:.8:1.5|pineS:.12:.7:1 snowR:.14|snowS:.04:.6:1|pineS|icefall*2.2|fall:ffffff:1.3
42|hill .2 0|grey|a4d8d4 8cbcc4 94ccc8 cce4e8 8ab4c4|iceship:.03:1:1.4 iceberg:.1:.8:1.6|iceberg:.1:.5:.9 crate:.06 barrel:.06|snowS:.03:.6:1|iceberg|iceship*2|dust:1,1,1
43|hill .3 .3|white|e0eaf4 b8c8dc d0dcea dce6f0 a4bcd4|igloo:.12:.9:1.4 pineS:.08|igloo:.06:.7:.9 snowR:.16|snowS:.04|snowR|igloo*2.8|gate fall:ffffff:1
44|hill 1 .8|dusk|dce6f0 a8b8cc c8d4e4 b0c0d4 6c80a4|bear:.05:1:1.7 pineS:.14:.8:1.3|snowR:.2 pineS:.08:.6:.9|snowS:.05|snowR|bearF*2.1|fall:ffffff:.8
45|hill .3 0|night|7ca4b8 94b4c4 6c94ac 1c3c4c 0c1a30|iceC:.14:1:1.8 pineS:.2:.9:1.5|iceC:.12:.7:1.1 snowR:.1|iceC:.02:.4:.7 snowS:.03|iceC|aurora*1.8|glow:iceC:2.6:.5,1.1,.9 dust:.5,1,.8
46|hill .3 .3|dusk|9ca8bc 7c88a0 8c98ac 747c98 40465f|belltree:.4:1:1.7|belltree:.16:.8:1.1 snowR:.1|snowS:.03|belltree|bellB*2.4|
47|hill .4 .5|night|8088a8 6c7494 747c9c 5c4a6c 28203c|barestem:.24:.9:1.6 snowR:.1|barestem:.14:.7:1.1 snowR:.14|snowS:.03|barestem|sunHalf*2|dust:1,.6,.4
48|hill 1.1 .9|grey|c4c8dc a4a8c4 b4b8d0 d4d4e4 a8b0cc|blanketP:.14:1:2|blanketP:.14:.6:1 pillow:.16|pillow:.03:.6:.9|blanketP|blanketB*2.2|dust:1,1,1
49|hill .3 .3|night|4c5878 6c6c8c 404c6a 202844 0a0e20|barestem:.1:1:1.6 snowR:.06 stoneP:.1|lampS:.12:.9:1.2 stoneP:.12|snowS:.02 grassD:.1|stoneP|lampB*1.9|glow:lampS:3:1.3,.9,.45 posts
50|hill .1 .1|white|f8fafd e4eaf2 f2f5fa ffffff f4f8fd|snowR:.1:1:2|snowR:.14:.8:1.4|snowS:.03|snowR|quiet*2.2|fall:ffffff:.5
51|hill .3 .4|evening|8a84b8 b0acd0 7c76a8 b0a0d8 5c4c94|mirrorT:.4:.9:1.6|mirrorT:.16:.7:1 gem2:.05:.5:.8|grassD:.1 drop:.012:.4:.6|mirrorT|mirrorT*2.8|dust:.9,.85,1
52|hill .1 0|day|d8c8a8 c0a888 c8b894 f4e4d0 74bce8|stall:.12:1:1.4 signB:.1:1:1.4|stall:.08:.8:1 signB:.1 crate:.1|flowers:.02 crate:.01:.6:.8|crate|stall*2.4|gate
53|hill .4 .3|day|8cb8a0 c0b8a0 7ca890 d4ecf0 5cacdc|arcG:.05:1:1.6 treeG:.16 drop:.1:1:1.8|drop:.12:.8:1.2 reeds:.14|flowers:.05 drop:.015:.5:.7|drop|arcG*2.4|wa:3c84b0 wb:8cd0f0
54|hill .3 .3|night|3a4058 565e7c 30364c 1c2440 080c1e|shardB:.2:1:1.8 glassW:.03:.8:1.2|shardB:.16:.7:1.1 shell:.08|shell:.03 shardB:.015:.4:.5|shardB|glassW*2|wa:141c3c wb:4a6490 dust:.7,.85,1
55|hill .9 .4|morning|98cc74 dcc094 88bc66 fbecd4 8cd0f0|bunting:.08:1:1.4 treeP:.16 present:.05:1:1.6|bunting:.08 present:.1 cake:.04|flowers:.1 present:.01:.5:.7|present|cake*2.8|fall:f2867a,f7c74e,8fc4ee:.7
56|hill .3 .3|white|c8d8dc a8bccc b8ccd4 f0f4fc 94ccf0|prism:.2:1:1.9|prism:.16:.7:1.1|prism:.02:.3:.5|prism|prismB*1.8|dust:1,1,1
57|hill .3 .2|morning|c4b498 a49078 b4a488 f0dcc8 94b8dc|udhouse:.14:1:1.4|udhouse:.05:.8:1 pot:.1 boot:.08|boot:.02:.6:.8|pot|udchim*2.2|
58|hill .9 .3|night|5c7090 88a0bc 506484 34486c 141c3c|glassS:.12:1:1.8 treeB:.2|glassS:.1:.7:1 lampS:.06 bush:.08|bowl:.01:.3:.4 grassD:.12|glassS|glassSB*1.9|glow:lampS:2.6:1,.95,.7 dust:.8,.9,1
59|hill .4 .3|evening|7c5c98 a884b8 6e5088 a868a0 4c2c6c|gem1:.12:1:2 gem2:.12:1:2 gem3:.12:1:2|gem1:.08:.7:1.1 gem2:.08:.7:1.1 gem3:.08:.7:1.1|gem3:.015:.3:.5 gem2:.015:.3:.5|gem1|kalei*2.1|dust:1,.8,1
60|hill .5 0|dusk|a8c0dc 88a4c8 98b0d0 b8c8e8 6c80b8|prism:.12:1:1.8 iceberg:.08|drop:.12 prism:.1:.7:1|drop:.02:.4:.6|drop|mirror*2|lamps dust:.9,.95,1
61|sky 0 0|day|f4f8fe dce4f4 ecf2fa c4e0f8 4c9ce8|cloudT:.012:.6:1 cloud:.014:.7:1.4|_|cloudS:.02:.8:1.2 cloudP:.02:.4:.7|cloudP|cloudT*1.9|cliff:c8d4e8 wind:2 dust:1,1,1
62|hill .4 .4|night|3c4068 585c84 33375a 24244c 0a0a22|star:.1:.8:1.6 stoneP:.12:1:1.8|star:.08:.6:1 shard0:.1|shard0:.03|star|starB*1.8|glow:star:2.8:1.2,1,.5 dust:1,.9,.5
63|hill .3 .3|night|6a6078 847890 5c546a 3c3060 120e2c|comet:.07:.9:1.6 rocky:.14|rocky:.14:.6:1 comet:.03:.5:.7|stoneP:.03:.5:.8|rocky|crater*1.9|glow:comet:2.8:1.3,.6,.3 dust:1,.6,.4
64|hill 1 .6|evening|c08aa0 a07488 b07c94 f0a8b4 b8689c|stair:.24:1:2.2|stair:.18:.8:1.2 treeP:.06|stair:.012:.4:.5 grass:.06|stair|stairT*2.1|
65|hill .4 .5|evening|b0a060 988c70 a09054 e8c080 4c68b0|tinytower:.01:.7:1 goldG:.5 treeB:.05|goldG:.5:.9:1.3|goldG:.1:.6:.9|tinytower|tinytower*2.7|dust:1,.9,.5
66|hill .5 .6|dusk|a8a8b4 94949f 9c9ca8 4c5070 0c0e20|moonR:.18:1:2.2 tableT:.015|moonR:.18:.7:1.1|moonR:.03:.4:.6 cup:.008:.6:.7|moonR|tableT*2.3|dust:.9,.95,1
67|hill .3 .2|morning|d8a878 b88c68 c89868 ffd4a0 f0a08c|sunP:.02:1:1.3 flatC:.12:1:1.8 ropeP:.08|ropeP:.1 flatC:.08:.7:1 crate:.08|flowers:.02|ropeP|sunP*2.1|gate
68|hill .3 .4|day|88b078 b4a888 7aa26c d0e0ea 78b0dc|cloudR:.08:1:1.4 cloudN:.08:1:1.4 pen:.1 treeG:.06|pen:.2:1:1.2 cloudR:.04 cloudN:.04|grassG:.14 flowers:.04|pen|shed*2.3|wind:2.6 fall:a4c4dc:6
69|cliff 0 0|dusk|94889c a898a8 887c90 b4b0d0 6474ac|rocky:.14:.9:1.5 windsock:.04|rocky:.12:.6:.9 windsock:.04|stoneP:.03:.5:.8 grassD:.08|rocky|edgeR*1.9|cliff:786c84 wind:3.8
70|hill .8 .3|sunset|f0c8b0 d8a894 e4b8a4 ffd0b0 f09a88|pillow:.16:1:2.6 blanketP:.1:1:1.8|pillow:.16 blanketP:.05:.6:.8|pillow:.02:.5:.7|pillow|bed*1.8|lamps dust:1,.9,.7
71|hill .2 .2|warm|5c5478 8c7890 504868 5c3c70 1c1034|tent:.09:1:1.6 tent2:.09:1:1.6 lightP:.06|lightP:.12 tent:.04:.7:.9 balloon:.05|confetti:.03:.4:.6 grassD:.06|crate|carousel*2|glow:lightP:3:1.3,.8,.5 dust:1,.8,.5
72|hill .2 .1|night|2c5a58 48707c 264e4e 2c2458 100a28|bump:.08:1:1.4 bump2:.08:1:1.4 lightP:.05|bump:.06 bump2:.06 neonG:.4|neonG:.1:.6:1.1|bump|booth*2.4|glow:neonG:1.4:.3,1,.7 dust:.4,1,.8
73|hill .2 .2|evening|a07858 b89070 906a4e d89080 7c4c7c|toybear:.1:1:2 prize:.08:1:1.4 tent2:.05|prize:.08:.8:1 toybear:.1:.7:1.1|toybear:.012:.4:.5 confetti:.03|toybear|toybear*2.9|lamps0 dust:1,.8,.5
74|hill .7 .7|morning|a0c478 d4b490 90b46a ffe0c0 f4b0a0|balloon:.1:1:2 balloon2:.1:1:2 balloon3:.1:1:2|balloon:.06 balloon2:.06 balloon3:.06 grassG:.3|grassG:.16 flowers:.05|stoneP|balloonB*2.1|wind:2 dust:1,.95,.8
75|hill .8 .5|white|f8d4dc e8c0a8 f0c4d0 fff0ec c8e4f8|cake:.14:1:2 candleT:.12:1:1.6 candleT2:.12:1:1.6|candleT:.1:.7:1 candleT2:.1:.7:1 cake:.06:.7:1|flowers:.05 confetti:.02:.4:.6|cake|cakeB*1.8|glow:candleT:2:1.1,.7,.3
76|hill .3 .3|grey|6c7468 847c6c 60685c 7c848c 4c5460|boxes:.12:1:1.6 umbO:.06 tent:.03|boxes:.14:.7:1.1 suitcase:.12 hat1:.06:.7:1|boot:.02:.6:.8 suitcase:.01|boxes|tentBig*1.9|fall:a4c4dc:9
77|hill .3 .3|night|4c3c5c 685474 423450 3c2450 160c24|dead:.26:1:1.8 track:.05|dead:.14:.8:1.1 track:.08 stoneP:.08|stoneP:.02:.5:.7 grassD:.08|dead|station*2|dust:.6,1,.8
78|hill .2 .2|dusk|7c7864 948870 706c5a a89c9c 685c78|boxes:.12:1:1.5 tentBig:.03:.7:1 tent:.05|boxes:.12:.7:1 crate:.1 barrel:.08|grassG:.1|boxes|boxes*2.6|lines
79|hill .1 0|day|d8b080 c09870 c8a074 f4dcb8 88b8e4|poster:.3:1:1.6 posterB:.02:.6:.8|poster:.2:.9:1.1 lampPost:.03|confetti:.03:.4:.6 page:.02:.4:.6|poster|posterB*1.9|gate
80|hill .6 .1|night|7c5040 a06c50 6c4438 4c2450 180a24|bench:.3:1:1.4 tent:.05|bench:.2 lightP:.1|confetti:.05:.5:.9|bench|curtain*1.8|glow:lightP:3:1.3,.8,.5 lamps dust:1,.7,.9
81|hill .2 .1|sunset|a89478 b8a084 9c8a70 fcc890 e8906c|houseL:.14:1:1.4 treeR:.1|houseL:.05:.8:1 pot:.12 lampPost:.05 fence:.1|flowers:.03 pot:.01:.5:.6|pot|houseL*2.2|gate glow:houseL:2.6:1.2,.8,.4 dust:1,.85,.5
82|hill .4 .3|evening|80965c b49c78 748a54 e4b48c 9c78a0|tableL:.1:1:1.6 treeR:.12 treeG:.1|tableL:.08:.8:1 candle:.1 barrel:.08|bread:.02:.4:.6 grassG:.1|barrel|tableL*2.5|glow:candle:2.2:1.2,.8,.4 dust:1,.85,.5
83|hill .5 .6|grey|848c70 948c7c 788064 c4c8d0 98a4b4|heather:.5:1:1.8 stoneP:.08|heather:.4 stoneP:.08|heather:.08:.5:.8|stoneP|comfy*2.4|dust:.9,.9,1
84|hill .2 .2|evening|6c9460 bca888 608856 dcc0a0 8c80b4|clockF:.3:1:1.8 bush:.16|clockF:.24:.8:1.2 bush:.14|clockF:.04:.5:.7 flowers:.05|clockF|clockB*1.9|dust:1,.9,.7
85|hill .8 0|warm|684840 846050 5c3e38 4c2c44 180e20|seat:.6:1.1:1.3|seat:.4 lightP:.06|confetti:.02:.4:.6 flowers:.02|seat|stage*1.8|glow:lightP:3:1.3,.85,.5 lamps dust:1,.8,.5
86|hill .2 .2|evening|70985a b09874 648c50 ecc49c b0849c|shed:.03:1:1.3 tomato:.2 fence:.12 treeG:.1|fence:.2 tomato:.2 pot:.1|grassG:.12 flowers:.06|tomato|gshed*2.3|dust:1,.9,.6
87|hill .3 .3|day|7cae68 b4a07c 70a05e d8ecf8 58acf0|umbO:.08:1:1.4 treeG:.16 bootsY:.04:1:1.5|bootsY:.08 umbO:.05 bush:.12|grassG:.12 flowers:.05|bootsY|umbB*1.9|wa:5ca4e0 wb:a4d8fa
88|hill .3 .3|night|44506c 6c7088 3a465e 28304c 0a0e20|treeB:.24:.9:1.5 platLamp:.05 track:.05|platLamp:.1 track:.1 suitcase:.06|grassD:.12|suitcase|platform*2|glow:platLamp:3:1.2,.9,.5 dust:1,.85,.5
89|hill 1 .5|morning|84b866 c8ac84 78ac5c f4e8d0 84c4ec|treeG:.16 yellow:.012:.8:1 treeP:.06|fence:.2 flowers:.3 bush:.14|flowers:.12 grassG:.16|bush|yellow*2.1|dust:1,.95,.7
90|hill .3 0|warm|a87c58 94694a 98704e 5c4038 20141c|cupboard:.16:1:1.4 candleH:.03|cupboard:.1:.8:1 chair:.14 pot:.1|cup:.01:.5:.6|chair|kitchen*1.9|glow:pot:1.6:1,.7,.4 lamps dust:1,.8,.5
91|hill .4 .5|morning|d4ccaa c8b8a0 c8c2a4 f0ecdc c0d0d8|fadeT:.16:.9:1.6 hay:.02|fadeT:.1:.7:1 grass:.24|grass:.12 sketchG:.05|hay|oakB*2.2|dust:1,1,.9
92|hill .3 .3|white|e4e0d0 c8c4b8 d8d4c6 f4f4f4 cfdfec|chalkW:.16:1:1.8|chalkW:.12:.8:1.1 sketchG:.1|shell:.004 sketchG:.05|chalkW|chalkB*2|wa:8fa8b8 wb:e4eef4
93|hill 1.3 .3|evening|7a7090 9a8ca8 6c6480 8c6c94 3c2c60|stepsL:.12:1:1.6 treeB:.12|stepsL:.1:.8:1 lampS:.12|grassD:.1|stepsL|stepsB*1.9|glow:lampS:3.2:1.3,.95,.5 glow2:stepsL:3.2:1.3,.95,.5 posts dust:1,.85,.5
94|hill .1 .1|white|f0f0f2 cfcfd8 e6e6ea fafafc eceef4|houseP:.12:1:1.4 frameP:.06:1:1.4 sketch:.1|houseP:.04:.8:1 frameP:.05:.8:1 sketchG:.2|sketchG:.08|sketch|frameP*2.4|gate
95|hill .1 .3|white|f8f8f6 e4e2dc f2f2f0 ffffff f8f8fc|sketchG:.06|sketchG:.1|sketchG:.04|stoneP|lampB*1.8|posts0
96|hill .6 .2|night|486848 5c6c54 3e5c40 141c2c 05070f|stoneP:.05|grassG:.3 bush:.1|grassG:.16 flowers:.06|stoneP|basket*2.8|dust:1,.85,.5
97|hill .1 .1|dusk|5c6470 747c88 525a66 7c8494 383e4c|chalkO:.14:1:2 chalkO2:.14:1:2|chalkO:.1:.7:1 chalkO2:.1:.7:1|sketchG:.03|chalkO2|chalkL*1.9|
98|cliff 0 0|warm|7a5a40 8f6c4c 6e5038 2c1e24 0c080e|beam:.2:1:1.4|beam:.1:.8:1 trunk:.05 planks:.08|planks:.03:.5:.8|trunk|atticS*2|cliff:5c4230 lamps0 dust:.8,.7,.6
99|hill .2 0|night|6c5a70 8a7488 5e4e62 342c4c 0c0a1c|hats:.14:1:1.6 bookS:.12 trunk:.08|trunk:.1 hats:.1 candle:.12 bookS:.08|page:.02:.4:.6|trunk|windowB*1.9|glow:candle:2.6:1.2,.8,.4 lamps dust:1,.85,.5
100|sky 0 0|night|2a2650 3a3464 221e44 0c0a1e 040310|dark:.02:1:3|_|dark:.012:.4:.7|dark|darkB*1.9|cliff:141030 lamps dust:.6,.6,1`;
  const hx = (c) => '#' + c,
    shade = (c, k) => '#' + [0, 2, 4].map((i) => max(0, min(255, round(parseInt(c.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
  const list = (t, a, b) =>
    t === '_'
      ? []
      : t.split(' ').map((q) => {
          const [k, n, lo, hi] = q.split(':');
          return [k, +n, +(lo || a), +(hi || (lo ? +lo * 1.3 : b))];
        });
  TABLE.trim().split('\n').forEach((l) => {
    const [f, land, li, cols, far, near, deco, rock, mark, more] = l.split('|'),
      [g, path, wild, fog, sky] = cols.split(' '),
      [kind, rise, bump] = land.split(' '),
      L = LIGHT[li],
      [mk, ms] = mark.split('*'),
      w = (W[+f] = { land: kind, rise: +rise, bump: +bump, ground: [hx(g), shade(g, 0.94), shade(g, 1.05)], path: hx(path), wild: [hx(wild), shade(wild, 0.92)], fog: hx(fog), sky: hx(sky), sun: L[0], amb: L[1], gnd: L[2], sunE: L[3], sunA: L[4], night: L[5], far: list(far, 0.9, 1.5), near: list(near, 0.8, 1.2), deco: list(deco, 0.7, 1.1), rock, mark: landmark(mk, +ms), big: mk, story: 'sign', dust: null });
    if (kind === 'sky') w.bridges = 1;
    more.split(' ').filter(Boolean).forEach((q) => {
      const [k, a, b, c] = q.split(':');
      if (k === 'glow') w.glow = [a, c.split(',').map(Number), +b];
      else if (k === 'glow2') c && (w.glow2 = [a, c.split(',').map(Number), +b]);
      else if (k === 'fall') w.fall = [a.split(','), +b];
      else if (k === 'dust') w.dust = a.split(',').map(Number);
      else if (k === 'wind') w.wind = +a;
      else if (k === 'cliff' || k === 'wa' || k === 'wb') w[k] = hx(a);
      else if (k === 'lamps') w.lamps = 1;
      else if (k === 'gate') w.gate = 'gate';
      else if (k === 'lines') w.lines = 'washing';
      else if (k === 'posts') w.posts = 1;
    });
    if (w.land === 'sky') w.path = hx(path);
  });
  World.SHAPE = SHAPE;
  World.landmark = landmark;
})();
