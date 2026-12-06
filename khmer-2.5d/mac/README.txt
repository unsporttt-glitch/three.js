KHMER 2.5D: READY TO RENDER

1. Double-click Render.command.
   The first time, macOS may say it can't open it because it is from an unidentified developer.
   If so: right-click Render.command > Open > Open. You only do this once per folder.
2. A Terminal window opens and shows progress. Leave it open.
   The first run installs the renderer and may download a browser (about 150 MB, needs internet).
3. When it says DONE, the finished video (1080x1920, 30 fps, with narration and sound) is in this folder
   and Finder shows it to you.

Needs: Node.js only. ffmpeg is inside this folder (bin/ffmpeg), so you do not need Homebrew.
Keep the whole folder together.
Folder: bin/ = ffmpeg, engine/ = the animation, episode/ = timing, subtitles and the finished sound mix.
