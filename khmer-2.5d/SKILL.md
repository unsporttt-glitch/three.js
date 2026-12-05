---
name: khmer-2-5d
description: UN Sport's Khmer history cartoon workflow (2.5D, Khmer voice-over and subtitles). Use when the user types /khmer-2-5d or asks for a new Khmer history cartoon video.
---

# Khmer 2.5D history cartoon

Original 2.5D cartoon videos about Khmer history, for a Khmer audience, 9:16 (1080x1920, 30 fps), with Khmer narration, Khmer subtitles and sound effects. Reference images and videos only show the format. Never copy their characters, stories, faces or art.

**The user does the final render on their own Mac.** You research, write, design, preview and package. You never deliver a final render.

## Engine

- Repo `unsporttt-glitch/three.js`, branch `claude/project-thread-fupxdk`, folder `khmer-2.5d/`. Run `npm install` there once (Playwright; in the cloud use the preinstalled Chromium).
- `web/` three.js page + Khmer fonts (Kantumruy Pro for subtitles, Moul for titles). `web/hero.js` draws the characters, `web/kbach.js` the Khmer gold ornament, `web/kit.js` sets, water, fire, captions.
- `shots/*.js` one file per shot type. Each takes a cfg `{dur, caps, raiseAt, hits}`. Copy `_template.js` for a new shot.
- `stills.js <shot> <t1,t2>` stills for design checks. `render.js --episode <dir> [--preview]` renders a whole episode.
- `sound/sfx.py` effects made in code (swords, drums, gong, royal conch, water, oars, army roar, fire, drone). `sound/build_audio.py <episode_dir>` times shots and subtitles to the narration and writes `timing.json` + `mix.wav`.
- `pack.sh <episode_dir> <dest>` builds the Mac folder zip.

## Locked look (approved "round 3"; do not drift)

Cartoon but noticeable: flat colour with a little volume (soft shading), dark outlines, characters as drawn cards in toon-lit 3D sets. The king or prince stands out: tall gold crown (mokot) with jewels, bare chest with gold collar and armlets, blue/gold sampot with kbach border. Khmer army: helmets with crest, dark scale armour, red sampot, round shields, spears and swords, tall banners with gold kbach. Boats have gold kbach patterns on the hull, parasol, rowers. Enemy (e.g. Cham) must look clearly different. Keep regalia simpler than paintings.

## Workflow

### 1. Topic options (when the user types /khmer-2-5d)
Research Khmer history on the web (prefer scholarly and museum sources: inscriptions, Bayon and Banteay Chhmar reliefs, Zhou Daguan's account). Offer 3 or 4 topics on a `request_decision` card, each with era, a one-line hook and why it works as a 30 to 60 s story. Recommend one. Prefer topics with clear visuals: a hero, a battle, a temple, a journey.

### 2. Script + culture questions (after they pick)
- Write the Khmer voice-over script: short spoken lines, one line per shot, about 4 to 8 s each, hook in the first line. Give each line its shot and the English meaning. Mark names to highlight in subtitles.
- Split subtitles by hand into short chunks (Khmer has no spaces). Mark that a native speaker should check wording.
- Write the plan as `episodes/<name>/episode.json` (see below).
- Ask the user about culture details for that era, in one message, with what the sources suggest for each so they can just confirm: boat style, what the king and queen wear, what the king rides (elephant, horse, palanquin), weapons and armour, banners, buildings, enemy look. Their answers win over sources.
- Build or adapt the shots and send stills (`stills.js`) for a look check before the voice comes.

### 3. Voice (the user sends it)
The user makes the narration in their own paid TTS (kiritts.com, cloned voice of a friend who gave permission). Do not use other TTS accounts. The file may be one take for all lines: find the pauses (`ffmpeg -af silencedetect=n=-35dB:d=0.3`) and set `cut: [start, end]` per line. You can't hear audio: say the split was by pauses and ask them to check.

Shouted words like ចូល! are sound effects, not voice: the king's call is `king_call()` (gong + drum + royal conch), then the army roar.

### 4. Reference preview (only for checking)
```
python3 -I sound/build_audio.py episodes/<name>
node render.js --episode episodes/<name> --preview      # 540x960, 15 fps, about a minute
```
Send the preview mp4 and ask what to change. Fix and send a new preview until they are happy. Never render the full-quality version yourself.

### 5. Ready-to-render folder
```
bash pack.sh episodes/<name> /mnt/project-files/khmer-2.5d/<name>/
```
Send the zip. Tell them: unzip, move the folder anywhere on the Mac, double-click `Render.command` (first time: right-click > Open). It installs the renderer on the first run, keeps the Mac awake, and puts `<name>.mp4` (1080x1920, 30 fps, AAC) next to it. Their Mac has Node 22 and ffmpeg.

## episode.json
```json
{
 "name": "jayavarman-vii",
 "voice": "narration.wav",
 "lines": [
  {"cut": [0, 5.14], "shot": "s08_hero", "caps": [["ប៉ុន្តែ", 0], ["ជ័យវរ្ម័ន", 1]]},
  {"cut": [5.52, 8.41], "shot": "s10_army", "call": true, "caps": [["ព្រះអង្គប្រមូល", 0], ["ទ័ពខ្មែរ", 0]]}
 ]
}
```
`caps` = [text, highlight]. `call: true` adds the king's raised-arm ចូល! with its sound. Use `"voice": "01.wav"` per line instead of `cut` when lines come as separate files. `hold` adds seconds to a shot.

## Sound rules
The narrator always wins. Effects sit on their own bus about 4 dB down and duck another 9 dB while the narrator speaks (`SFX_GAIN`, `DUCK_DB` in `build_audio.py`). Effects come up in the pauses. Mix lands near -15 LUFS, peaks under -1.5 dB. Each shot type has an effect recipe in `RECIPES`; add one for each new shot type.

## Rules
- Commit engine changes to the branch above; `episodes/*` audio and renders are not committed.
- Deliver files in `/mnt/project-files/khmer-2.5d/<name>/`.
- Ask before any paid service. Keep the user's details private.
