# 鉄球ビル解体 — 効果音プロンプト（ElevenLabs Sound Effects 用）

## 使い方
1. ElevenLabs の Sound Effects を開く
2. 下のプロンプトを1つずつ貼って生成する（英語の方が安定します）
3. 何回か生成して、いちばん良いものを選ぶ
4. MP3 で書き出し、下の「ファイル名」に変えて保存する
5. できたファイルをまとめてチャットに渡す

## 共通のコツ
- 音の頭に無音があると、当たった瞬間から遅れて聞こえます。頭はすぐ鳴るものを選んでください。
- BGM や声が混ざったものは避けます。
- 長さを指定できる場合は、表の「長さの目安」に合わせます。
- 同じ音が何百回も鳴るもの（レンガ）は、短く乾いた音ほど聞き疲れしません。

---

| ファイル名 | いつ鳴る | 長さの目安 |
|---|---|---|
| whoosh.mp3 | 鉄球を投げた瞬間 | 1秒 |
| hit.mp3 | 鉄球がビルに当たった瞬間 | 1.5秒 |
| brick1.mp3 | レンガ同士がぶつかる（軽） | 0.5秒 |
| brick2.mp3 | レンガ同士がぶつかる（中） | 0.7秒 |
| brick3.mp3 | 大きなかたまりが落ちる（重） | 1秒 |
| rubble.mp3 | ビルが崩れていく間のゴゴゴ | 4秒 |
| glass.mp3 | 窓ガラスが割れる | 1秒 |
| beep.mp3 | 起爆のカウントダウン | 0.3秒 |
| boom.mp3 | 1階が爆破される | 2秒 |
| clear.mp3 | 目標クリア | 2秒 |
| fail.mp3 | 失敗 | 2秒 |

---

### whoosh.mp3
```
A heavy iron wrecking ball thrown hard through the air, short deep low-pitched whoosh passing by, no impact, dry, close
```

### hit.mp3
```
A heavy iron ball slams into a brick wall, deep powerful thud with bricks cracking and crunching, close, dry, short tail
```

### brick1.mp3
```
A single small brick dropping onto other bricks, short dry clack with a tiny crumble, close, no reverb
```

### brick2.mp3
```
A few bricks tumbling against each other, short knocking clatter with grit, close, dry
```

### brick3.mp3
```
A large chunk of brick wall falling onto a rubble pile, heavy thump followed by brief crumbling debris
```

### rubble.mp3
```
A brick building collapsing, continuous low rumble of falling masonry, rolling debris and dust, outdoor, gradually settling
```

### glass.mp3
```
A window pane shattering from impact, sharp glass break followed by small tinkling shards, close
```

### beep.mp3
```
Single short electronic detonator countdown beep, sharp industrial tone, no echo
```

### boom.mp3
```
Demolition charge explosion at the base of a building, sharp deep boom with concrete cracking, short rumbling tail, outdoor
```

### clear.mp3
```
Short triumphant success stinger, punchy brass hit with a metallic clang, game reward sound, no vocals
```

### fail.mp3
```
Short disappointed game failure sound, descending muted brass notes with a soft metallic thud, no vocals
```
