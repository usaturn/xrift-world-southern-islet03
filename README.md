# AI Slop 南の小島 GPT-6.3-Astra

![浅瀬に囲まれた島とヤシの木立](public/thumbnail.png)

XRift で歩いて回れる南の小島です。木陰を抜けると、貝殻やコルク栓の付いた瓶が砂に埋まっています。波が引いた直後は水の膜に空が映り、光沢が消えた後もしばらく黒い濡れ跡が残ります。浜では蟹が横歩きし、沖ではアジサシが滑空します。

## 制作・評価記録

| 項目 | 内容 |
| --- | --- |
| 目的 | AI モデルの評価 |
| プロンプト | [ワールド制作時の指示全文](#制作時のプロンプト) |
| 作業内容 | 南の小島を設計し、地形と歩行判定、青空と雲、波に合わせて黒く濡れる砂浜、風に揺れるヤシ、蟹や海鳥の動き、波音を実装。ブラウザーで表示と歩行を確認し、低フレームレートで地面をすり抜ける問題を修正。 |
| 成果物 | XRift ワールド「AI Slop 南の小島 GPT-6.3-Astra」、[ソースコード](src/World.tsx)、[テクスチャとサムネイル](public/)、[ワールドの動作テスト](scripts/world.test.mjs)（[PR #7](https://github.com/usaturn/xrift-world-southern-islet03/pull/7)） |
| 作業時間と内訳 | [初回制作 27分53秒、波の修正 9分36秒、計 37分29秒](#作業時間と内訳) |
| コーディングエージェント名 | Codex CLI |
| AI モデル名 | GPT-6.3-Astra |
| 利用枠消費量 | ChatGPT Pro 100 プラン週間利用枠 1% |

### 制作時のプロンプト

```text
/goal https://github.com/usaturn/xrift-world-southern-islet03
下記要件で XRift のワールドとして南の国の小さい島を作成してください。
- 全てリアルな表現を目指す
- 真っ白な雲が浮かぶ青空
- 濡れたところは黒くなる砂浜
- 砂浜にありそうなオブジェクト（リアルなヤシの木、蟹、貝殻やガラス瓶など）
- 打ち寄せては返す波
- 動く要素があるオブジェクトは自然に動かす
- 出来る限り緻密な表現をする
- 十分に時間をかけて、しっかりとした計画をたてる
- こちらから指示はしないので commit、push は自由に実行する
- 途中で止めずに完成させて開発サーバを起動する
```

### 作業時間と内訳

初回制作と波の修正を合わせた作業時間は **37分29秒** です。2026年12月17日（日本時間）に、それぞれの作業ブランチを作成してから最終確認の記録を保存するまでを計測しました。ブランチ作成前の調査と、2回の計測の間に行った README の整備や v1 のデプロイは含めていません。

#### 初回制作（27分53秒）

| 工程 | 時間帯 | 所要時間 |
| --- | --- | ---: |
| 設計、実装、ブラウザーでの確認・調整、コミット | 12:02:36〜12:28:28 | 25分52秒 |
| 一括検証、開発サーバーの起動 | 12:28:28〜12:29:31 | 1分03秒 |
| 変更の push、PR 作成 | 12:29:31〜12:29:47 | 16秒 |
| 最終動作確認、記録の保存 | 12:29:47〜12:30:29 | 42秒 |

#### 波の修正（9分36秒）

| 工程 | 時間帯 | 所要時間 |
| --- | --- | ---: |
| XRift の配信環境と開発環境の比較、v1 での再現 | 16:34:31〜16:36:25 | 1分54秒 |
| 回帰テストの追加、修正、描画確認、コミット | 16:36:25〜16:41:00 | 4分35秒 |
| 一括検証 | 16:41:00〜16:41:50 | 50秒 |
| 変更の push、[PR #8](https://github.com/usaturn/xrift-world-southern-islet03/pull/8) の作成とマージ | 16:41:50〜16:42:22 | 32秒 |
| XRift への v2 のデプロイ | 16:42:22〜16:43:08 | 46秒 |
| 配信された v2 と開発サーバーの動作確認、比較動画の作成 | 16:43:08〜16:44:07 | 59秒 |

### XRift で波が止まった原因と修正

v1 では開発サーバーで波が動いていましたが、XRift では砂の濡れ跡だけが変化し、水面が静止していました。開発環境の React Three Fiber は 9.5.0、XRift が読み込む版は 9.6.1 でした。[9.6.0 での変更](https://github.com/pmndrs/react-three-fiber/blob/master/packages/fiber/CHANGELOG.md#960)により、水面のマテリアルはシェーダーに渡す値（uniform）をコピーして保持します。元の値だけを更新していたため、砂の時刻が進んでも水面の時刻は 0 秒のままでした。

v2 では [`useSkyShader`](src/island/useSkyShader.ts) で描画中のマテリアルを参照し、水面と砂に毎フレーム同じ時刻を渡します。空とガラス瓶の反射にも同じ修正を適用しました。開発環境も 9.6.1 にそろえ、[配布モジュールを読み込んで水面と砂の時刻を比較するテスト](scripts/surf.test.mjs)を一括検証に追加しました。

XRift が配信するコードと描画ライブラリを Chromium で読み込み、開始から 1 秒、3.5 秒、6 秒の時点で GPU に渡った水面の時刻を計測しました。v1 ではすべて 0 秒でした。v2 では3回とも砂の時刻と一致し、固定した視点から波が寄せて引く様子を確認できました。その後、利用者も XRift 上で動作を確認しました。

## ローカルで歩く

Node.js 24 と npm を使います。

```sh
npm ci
npm run dev
```

ターミナルに表示された `Local` の URL を開きます。PC では画面をクリックし、マウスで見回し、WASD で移動します。Space でジャンプ、Esc でマウスを解放します。タッチ端末では画面のスティックとスワイプを使います。沖へ歩いて深みに入ると浜に戻ります。

波音は XRift のワールド音量に従います。ブラウザーが音声の自動再生を制限している場合は、画面をクリックまたはタップすると再生が始まります。

## 実装と検証

- `src/island/terrain.ts` で地形を生成します。砂浜の頂点を Rapier の歩行面にも使い、岸では海面の各頂点にも同じ海底の高さを持たせます。
- `surf.ts` と `Shore.tsx` で波、泡、水面反射、砂の濡れ具合を計算します。`SurfSound.tsx` で波の周期と浜からの距離に応じて波音を合成します。
- `layout.ts` でヤシと岩の位置を調整できます。小葉や下草はまとめて描画し、影にも同じ風の変形を適用します。
- 開発用の操作画面と VR エミュレーターは `src/dev.tsx` が読み込みます。本番は XRift が `dist/remoteEntry.js` から `./World` を読み込みます。ローカルでの表示確認には `npm run dev` を使います。
- `./scripts/verify.sh` で依存関係の導入、型検査、テスト、ビルド、配布モジュールの読み込み、XRift CLI の検査を行います。XRift CLI が必要です。ログインは不要です。

## 素材

空と地表のテクスチャは [Poly Haven](https://polyhaven.com/) の CC0 素材です。配信用に JPEG へ再圧縮し、`public/` に同梱しています。サムネイルはこのワールドを描画したものです。

| 用途 | 素材 | 作者 |
| --- | --- | --- |
| 空と水面の反射 | [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) · [3D Valley](https://3dvalley.com/hdri?asset=ph%3Akloofendal_48d_partly_cloudy_puresky) | Greg Zaal, Jarod Guest |
| 砂浜 | [Coast Sand 01](https://polyhaven.com/a/coast_sand_01) | Rob Tuytel |
| 幹とヤシの実 | [Palm Tree Bark](https://polyhaven.com/a/palm_tree_bark) | Dimitrios Savva, Rico Cilliers |
| 岩と蟹の甲羅の模様 | [Rock Boulder Dry](https://polyhaven.com/a/rock_boulder_dry) | Dimitrios Savva, Rico Cilliers |

## agent-workspace での開発

[usaturn/agent-workspace](https://github.com/usaturn/agent-workspace) の登録プロジェクト `usaturn/xrift-world-southern-islet03` です。ワークスペースの `AGENTS.md` と `.agents/projects/xrift-world-southern-islet03.md` の規則を優先します。

### テンプレートの資産

生成時の公式テンプレートと CLI の版は `scripts/template-assets.json` に記録しています。`node scripts/template-assets.mjs restore` は欠けたテンプレートの資産を復元します。島のサムネイルと島専用の素材はリポジトリの履歴から復元してください。テンプレートの `tokyo-station.jpg` はワールドで読み込まず、アップロード対象からも除外しています。
