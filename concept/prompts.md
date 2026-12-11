# 鉄球ビル解体 — 世界観ラフ案プロンプト（Nano Banana 3 用）

## 使い方
1. Gemini アプリ（gemini.google.com/images）を開く
2. 縦横比を 9:16 にする
3. `ref-aim.jpg` と `ref-result.jpg` を参考画像として添付する
4. 下のプロンプトを1つ貼って生成する（1回で4枚まで出せます）
5. 気に入った1枚をこのチャットに貼る

どのプロンプトも、3Dのゲーム画面はほぼそのままで、上に重ねる UI だけを描き直すように書いてあります。文字は数字と % だけにしてあり、ほかの文字は後からゲーム側で載せます。

---

## A. 工事現場の操作盤

```
Redesign the game UI for this vertical 9:16 mobile 3D physics game. The attached screenshots show the current game: the player throws one iron wrecking ball at a building made of hundreds of bricks; hitting a red detonator triggers a bottom-up demolition.
Keep the 3D game scene (building, iron ball, background) almost unchanged and redesign only the UI overlay:
1) a slim top HUD whose hero element is the demolition percentage versus the target (show "46%" large and "68%" small), with a progress bar and a target marker, plus a small stage number and win streak;
2) a small aim readout near the bottom (angle and direction);
3) a one-line next-action prompt at the bottom.
The top HUD must take less than 12% of the screen height so the whole building stays visible.
Text: numerals and % only. Render every other label as short placeholder bars. No words in any language.

Art direction: a demolition site control panel. Riveted steel plates, yellow-black hazard stripes, stencil numerals, an analog needle gauge for the percentage, a red detonator lamp, worn yellow paint and scratches. Chunky, physical, industrial.
Palette: steel #1c1d20, hazard yellow #ffc828, detonator red #ff4a2a, chalk white #d9d2c3.
Avoid: glassmorphism, rounded pill chips, translucent dark panels, neon gradients, generic mobile game buttons.
```

## B. 昭和のテレビ中継

```
Redesign the game UI for this vertical 9:16 mobile 3D physics game. The attached screenshots show the current game: the player throws one iron wrecking ball at a building made of hundreds of bricks; hitting a red detonator triggers a bottom-up demolition.
Keep the 3D game scene (building, iron ball, background) almost unchanged and redesign only the UI overlay:
1) a slim top HUD whose hero element is the demolition percentage versus the target (show "46%" large and "68%" small), with a progress bar and a target marker, plus a small stage number and win streak;
2) a small aim readout near the bottom (angle and direction);
3) a one-line next-action prompt at the bottom.
The top HUD must take less than 12% of the screen height so the whole building stays visible.
Text: numerals and % only. Render every other label as short placeholder bars. No words in any language.

Art direction: a 1970s Japanese live TV broadcast of a building demolition. CRT scanlines and slight screen curvature, a broadcast scoreboard with segmented seven-segment numerals, a red on-air dot, a timecode-style aim readout, warm faded film colors.
Palette: deep navy #0e1a2b, cream #f2e6c9, broadcast red #e8412e, teal #3fb7c4.
Avoid: glassmorphism, rounded pill chips, translucent dark panels, neon gradients, generic mobile game buttons.
```

## C. 青焼き設計図

```
Redesign the game UI for this vertical 9:16 mobile 3D physics game. The attached screenshots show the current game: the player throws one iron wrecking ball at a building made of hundreds of bricks; hitting a red detonator triggers a bottom-up demolition.
Keep the 3D game scene (building, iron ball, background) almost unchanged and redesign only the UI overlay:
1) a slim top HUD whose hero element is the demolition percentage versus the target (show "46%" large and "68%" small), with a progress bar and a target marker, plus a small stage number and win streak;
2) a small aim readout near the bottom (angle and direction);
3) a one-line next-action prompt at the bottom.
The top HUD must take less than 12% of the screen height so the whole building stays visible.
Text: numerals and % only. Render every other label as short placeholder bars. No words in any language.

Art direction: a demolition engineer's blueprint. Blueprint paper texture, thin white technical line drawings, dimension lines measuring the building height, hand-drawn circles around the detonators, the percentage written like a measurement annotation, a drafting stamp, pencil and ruler marks.
Palette: blueprint blue #1f4f8f, paper white #e9f1ff, marker yellow #ffd23f, warning red #ff6a4a.
Avoid: glassmorphism, rounded pill chips, translucent dark panels, neon gradients, generic mobile game buttons.
```

## D. アーケード筐体

```
Redesign the game UI for this vertical 9:16 mobile 3D physics game. The attached screenshots show the current game: the player throws one iron wrecking ball at a building made of hundreds of bricks; hitting a red detonator triggers a bottom-up demolition.
Keep the 3D game scene (building, iron ball, background) almost unchanged and redesign only the UI overlay:
1) a slim top HUD whose hero element is the demolition percentage versus the target (show "46%" large and "68%" small), with a progress bar and a target marker, plus a small stage number and win streak;
2) a small aim readout near the bottom (angle and direction);
3) a one-line next-action prompt at the bottom.
The top HUD must take less than 12% of the screen height so the whole building stays visible.
Text: numerals and % only. Render every other label as short placeholder bars. No words in any language.

Art direction: a 1990s arcade cabinet. A thin cabinet bezel around the screen, chunky pixel-font numerals, CRT glow, a segmented power-meter style progress bar, a blinking lamp for the next action, flame side art at the edges.
Palette: cabinet black #12081f, hot pink #ff3fb4, arcade yellow #ffe14a, cyan #39e5ff.
Avoid: glassmorphism, rounded pill chips, translucent dark panels, generic mobile game buttons.
```
