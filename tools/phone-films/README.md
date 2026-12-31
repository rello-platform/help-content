# Films for a phone

Cuts an upright film (1080 x 1350) out of a help video (1440 x 900). The frame goes where the pointer goes and to what the voice
names, and stands still in between. Nothing is recorded or spoken again: same pictures, same length, and the sound is copied, so
the captions and chapters of the computer's film fit. Only phones get it.

It needs a Mac (the text on the pictures is read with the system's own reader), Python 3.9 or later and ffmpeg with libx264:

```sh
mkdir -p <work>/all <work>/plans <out>
python3 -m venv <work>/venv && <work>/venv/bin/pip install -r tools/phone-films/requirements.txt
swiftc -O tools/phone-films/ocr.swift -o <work>/ocr
```

`<clone>` is this repository's folder. `<work>` and `<out>` are folders of yours outside it (about half a GB for all films).

## A new video, or one that was taken or voiced again

```sh
cd tools/phone-films; py=<work>/venv/bin/python3
$py read.py  <clone> <app> <slug> <work>        # looks at the film
$py plan.py  <clone> <app> <slug> <work> -v     # decides where the frame stands, and prints it
$py judge.py <clone> <work> <work>/plans -v     # what the plan doesn't manage
$py make.py  <clone> <work> <out> 9             # makes the films without a proof of their plan; starts none after 9 minutes
$py proof.py <clone> <work> <out> <out>/films   # checks every film against its plan and its source
$py put.py   <clone> <work> <out> <slug>        # film, poster and the phone field into the repository
```

If the film was made before, first delete `<work>/all/<slug>.*`, `<work>/plans/<slug>.plan` and `<out>/proof/<slug>.json`: each step
keeps what is already there. For every video at once: `all.py read <clone> <work>`, then
`all.py plan <clone> <work>`. Run one `make.py` at a time.

**A proof belongs to its plan**, the plan file's digest. Change a plan and its proof no longer counts: `make.py` makes that film
again, and `proof.py` and `put.py` refuse the old proof. Each of the three ends with 1 when something is not in order: `make.py`
when a film can't be made or its proof is not good, `proof.py` unless every plan has a proved film and every film a plan (so also
when nothing is proved), `put.py` when it puts nothing in place. Go on to the next step only after a 0.

**Look before you put it in place.** `<out>/sheets/<slug>.jpg` has a picture of every stop beside the words said there. The numbers of
`judge.py` point at places to look at; they don't decide. `watch.py` gives the pictures of a stretch in the size of a phone, and
`glimpse.py` lists what the voice names and the frame shows only for a moment.

## What the plan weighs

The plan is the cheapest way through the film. A cost is in seconds of trouble for the reader; the numbers stand at the top of
`plan.py`. In words, the most important first:

1. The pointer is in the frame when it gets somewhere, with the words of its row and the card or dialog it stands in.
2. What the voice names is in the frame while it is said. `NAMED`
3. Letters are 11 px or more on a phone 375 px wide. In a list of several things 8 px is enough. `GOOD`, `LEAST`, `LET`
4. At most 10 moves a minute, none under 0.6 s, no move so small that it shows nothing new, no stop too short to look around in.
   `CALM`, `NUDGE`, `REST`. A move that comes late costs most. `LATE`
5. No words cut at the side when they would fit, and not much empty screen. `CUT`, `LONE`
6. A new page shows whole for 1.3 s, when there is time. `OPEN_S`

A frame that is wider than 720 px of the recording is higher than the screen, so it has a dark band above and below. That is meant.

## By hand

`by-hand.json` holds what the rule can't do for one film: `was` is the second at which the plan has the move, `at`, `for` and `to`
(left, top, width) replace its values, `drop` takes it out, and `why` says why. When a film is taken again and that move isn't
planned any more, `plan.py` stops: look again, and change the entry or take it out.

## Files

| File | What it does |
|---|---|
| `read.py`, `track.py`, `ocr.swift` | the pointer in every picture; at every stop the words, edges and empty places |
| `common.py` | what the others share: a film's facts, the names in its captions, where a plan looks |
| `plan.py`, `by-hand.json` | the plan |
| `render.py`, `make.py` | the film with ffmpeg; `make.py` also makes the poster, the sheet and the proof |
| `judge.py`, `glimpse.py`, `sheet.py`, `watch.py` | for looking |
| `proof.py`, `put.py` | the last check, and into the repository |
