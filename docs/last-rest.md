# Last Rest combat lab

Open [the lab](https://nhoang.dev/six-feet-under/lab/) under the existing Games
lock. The separate game at `/six-feet-under/` keeps its current art and controls.

## Try the encounter

Choose **Sandbox** and **Fight the Hangman**. The shortcut stages Elias Bell against
the Hangman and two Deadeyes, with the Mirror pact, a revolver, a cavalry saber,
assisted aim and automatic waves off. It keeps your tuning, including the sandbox
default of invincibility. Choose **Lab → Arena → Invincible** to take damage.
**Replay** repeats the opening with the same seed. **Leave** restores your previous
loadout. A shared kit for this encounter appends an optional eighth value, `true`.
Ordinary and older seven-value kit links retain their original behavior.

- Move with the left thumb and drag the right thumb toward a target to shoot.
- Dash across the red lane to leave a violet double. It shoots with you for two seconds.
- Tap the magazine to reload, **Swap** for the saber and **Skill** for Last Rites.
- Under **Lab → Tune**, try different zoom levels, rain, glow, motion and the FPS readout.
  Test a real device in landscape and portrait, including the safe area around the sticks.

## Art workflow

Rebuild from the repository root with Blender 5.3.1 and Aseprite 1.3.18.6. Both
scripts run Cycles in a fresh background scene, then call Aseprite in batch mode.
Set `ASEPRITE` to override the default Windows Steam installation. Intermediate
renders go to `.scratch/`. The optional export checks require Python and Pillow.

```powershell
$blender = 'D:/SteamLibrary/steamapps/common/Blender/blender.exe'
& $blender --background --factory-startup --python-exit-code 1 --python tools/last-rest/elias.py
& $blender --background --factory-startup --python-exit-code 1 --python tools/last-rest/hangman.py
python tools/last-rest/elias-check.py
python tools/last-rest/hangman-check.py
```

Rebuilding replaces the corresponding editable documents under
`assets/source/last-rest/` and the PNG sheets and anchor data under
`public/six-feet-under/lab/art/`. Preserve hand edits before rebuilding.

- Elias has 20 poses in each of eight directions, clockwise from screen right.
  The 224 px cells use a foot pivot at (112, 176). Each row of poses includes
  revolver and saber movement and attack clips. Other weapons keep the original
  separate body and arm renderer. The HUD uses a separately rendered bust.
- The Hangman has 20 poses in 400 px cells with a foot pivot at (200, 310).
  One three-quarter view mirrors with facing. The charge and axe animation follow
  the simulation's wind-up, movement and strike. The noose and blade have animated
  light anchors. Other bosses and the Deadeyes use their existing sheets.

## Court and lighting

`cemetery.js` builds the 3D scenery in combat units with Z up. `court.js` renders
one depth-tested WebGL2 batch at up to 1440 × 810. The orthographic projection
uses the same camera transform as the transparent combat canvas, including shake.
A fixed light map marks candle pools, occlusion and reflection streaks. The shader
adds wet stone, moonlight, storm flashes and moving lights for the hunter,
the noose, the muzzle and the hit. Sprite glows, contact shadows, particles,
telegraphs and rain stay in the 2D pass. Gameplay targeting uses the unshaken
camera. If WebGL2 is unavailable, the previous painted court runs on Canvas 2D.

Run `node --test test/lastRest.test.mjs` for mesh and combat checks. The
`e2e/six-feet-under.spec.mjs` browser tests cover the build, touch controls,
portrait rotation, replay, old kits, the Canvas path and the separate game.
