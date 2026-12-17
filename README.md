# 白波の小島 · Coral Cay

![浅瀬に囲まれた島とヤシの木立](public/thumbnail.png)

XRift で歩いて回れる南の小島です。木陰を抜けると、貝殻やコルク栓の付いた瓶が砂に埋まっています。波が引いた直後は水の膜に空が映り、光沢が消えた後もしばらく黒い濡れ跡が残ります。浜では蟹が横歩きし、沖ではアジサシが滑空します。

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
