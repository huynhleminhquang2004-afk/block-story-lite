# Block Story Lite

**A free skill for Claude that turns one strange rule into a blocky 3D story Short.** You talk to Claude. Claude writes the story with you, builds the shots, times every cut to a spoken word and renders a 1080x1920 MP4.

![Five More Minutes, the free example](docs/five-more-minutes.gif)

*"In this world, saying five more minutes costs you twenty years."* This 18 second example comes with the skill, with its full source.

- **No paid account.** A free offline voice, free word timing, skies and surfaces drawn by code.
- **No Blender, no AI video.** Every frame is three.js code inside [Remotion](https://www.remotion.dev), so you can change one shot without starting again.
- **No editing app.** Captions, pop-up numbers and cuts follow the voice by themselves.

## Install

In **Claude Code**, say:

```
Install the skill from https://github.com/huynhleminhquang2004-afk/block-story-lite into ~/.claude/skills/block-story-lite, then run its free setup.
```

Or by hand:

```
git clone https://github.com/huynhleminhquang2004-afk/block-story-lite.git ~/.claude/skills/block-story-lite
bash ~/.claude/skills/block-story-lite/scripts/setup.sh free
```

In the **Claude app**: download `block-story-lite.skill` from the [Releases](../../releases) page and upload it as a skill. It needs a plan that can use skills and run code.

## Use it

> Use block-story-lite. Show me the free example as stills.

> Make a short: in this world, every lie turns one of your hairs white.

> Find me a strange rule nobody has used yet.

## What you need

- Claude on a plan that can use skills and run code
- macOS, Linux or Windows with WSL; Node 20+, ffmpeg, Python 3.9 to 3.13; about 2 GB of space
- Some patience: with no graphics chip a frame takes 2 to 3 seconds, so the 18 second example renders in about 20 minutes. A computer with a graphics chip is much faster.

## What is inside

| | Lite (free) | [Block Story Studio](https://quangster857.gumroad.com/l/block-story-studio) ($29) |
|---|---|---|
| One narrator, "In this world" stories | yes | yes |
| Block people, 17 faces, 12 hair styles, streets, houses, rooms, school | yes | yes |
| Free offline voice, captions, pop-up numbers | yes | yes |
| Several characters talking, one voice each | | yes |
| Hands with fingers, 24 meme faces, mouths that follow the letters, hair that swings | | yes |
| Body shapes and props, so your cast does not look like everyone's | | yes |
| Elevator, endless hallway, library and museum sets, monster, ghost | | yes |
| Music that follows the mood, 92 recorded sound effects | | yes |
| Trend-to-script method, comedy guide, thumbnail builder | | yes |

Lite is complete: you can publish what you make with it. If you like it and want comedy with a whole cast, the studio version is there. A star helps other people find this.

## Before you publish

1. **Make your own cast.** Milo and Eve ship with every copy.
2. **One new story per video.** YouTube does not pay for mass-produced, repetitive videos.
3. **No characters, names or logos** of games, films or other channels.

## Credits and licence

Built on [rkstory1/blockcast](https://github.com/rkstory1/blockcast) (MIT): the engine, the "In this world" formula and most of the pipeline come from there. Lite adds the free offline voice and word timing, skies and surfaces drawn by code, a shot checker, caption and clock fixes, and the example "Five More Minutes".

MIT, see `LICENSE`. Other parts and their licences: `THIRD-PARTY.md`. Not affiliated with any game, YouTube, Anthropic or Remotion.
