# Playful Studio

AIと一緒に制作したアプリ、イラスト、映像を紹介する個人ポートフォリオです。React、TypeScript、Vite で構成し、GitHub Pages に静的ファイルを公開します。

## ローカルで起動

Node.js 22.12 以上の 22 系を使用してください。

```sh
npm ci
npm run dev
```

ターミナルに表示された Local URL を開きます。開発時はサンプル作品を表示します。

```sh
npm run typecheck
npm run build
npm run preview
```

本番ビルドの出力先は `dist/` です。作品詳細の URL は `/リポジトリ名/#/art/作品ID` の形式です。ハッシュより前の URL で同じ HTML を取得するため、GitHub Pages でも詳細ページを直接開いたり再読み込みしたりできます。

## 作品を追加・編集・削除

1. 画像や動画を `public/media/<カテゴリーID>/` に保存します。フォルダは初回追加時に作成します。
2. `src/data/` 内の該当配列に作品を追加します。編集は該当オブジェクトを修正し、削除は配列から取り除きます。素材を共有している場合は参照を確認してから素材ファイルを削除します。
3. 全カテゴリーで重複しない ID を付けます。詳細 URL を維持するため、公開後は ID を固定してください。制作日は `YYYY-MM-DD`、画像の幅と高さは実ピクセル数で指定します。パスは `public/` からの相対パスで、先頭にスラッシュを付けません。
4. ローカルで一覧と詳細を確認し、`npm run build` を実行します。

```ts
{
  id: 'morning-sketch',
  category: 'art',
  title: '朝のスケッチ',
  date: '2026-11-25',
  cover: {
    src: 'media/art/morning-sketch.webp',
    alt: '窓から朝日が差し込む部屋',
    width: 900,
    height: 1200,
  },
  description: '窓辺の光を描いたイラスト。',
  tools: ['ChatGPT Image Generation'],
  prompt: '窓辺のやわらかな朝の光を描いたイラスト',
}
```

| カテゴリー | 作品データの追加項目 |
| --- | --- |
| Apps | `src/data/apps.ts` に登録します。 |
| Art | `cover` が作品画像です。`prompt` に使用したプロンプトを指定できます。 |
| Movies | `duration`（例 `'1:30'`）と本編の `video` を指定します。 |
| Software | PC 向けソフトウェアを `src/data/software.ts` の `software` に `category: 'software'` で登録します。素材は `public/media/software/` に保存します。 |
| Works | 業務効率化・自動化・その他の制作実績を `src/data/works.ts` の `portfolioWorks` に `category: 'works'` で登録します。素材は `public/media/works/` に保存します。 |

Codex に追加を依頼する際は、登録先のカテゴリー、作品名、制作日、作品説明、サムネイルのファイルを渡してください。詳細に掲載する追加情報があれば、以下の項目も伝えてください。

| 任意項目 | 登録する情報 |
| --- | --- |
| `updatedAt` | 最終更新日（`YYYY-MM-DD`） |
| `screenshots` | `cover` と同じ形式の画像オブジェクトの配列 |
| `purpose`、`highlights` | 制作目的、工夫した点（それぞれ文字列） |
| `features`、`tools` | 主な機能、使用したAI・開発ツール（それぞれ文字列の配列） |
| `url` | 公開ページの URL。非公開の作品はこの項目を省略できます。 |
| `introVideo` | 紹介動画。下記の動画形式で指定します。 |

動画の指定例は `{ kind: 'youtube', id: '動画ID' }` または `{ kind: 'mp4', src: 'media/movies/clip.mp4' }` です。YouTube は埋め込みが許可された動画を使用します。ローカル動画には Safari が再生できる H.264 の MP4 を推奨します。

作品は制作日の降順で並びます。新着には最大6件が表示されます。0件のカテゴリーはナビゲーションとトップのカードから外れ、直接アクセス時には空の案内が表示されます。カテゴリーを増やす場合は `src/types.ts` の型とデータファイル、`src/data/catalog.ts` の設定、`src/style.css` のテーマを追加します。

### サンプルの切り替え

サンプルデータは `src/data/samples.ts`、素材は `public/media/samples/` にまとまっています。開発時にも非表示にするには `.env.development.local` に `VITE_INCLUDE_SAMPLES=false` と記述し、開発サーバーを再起動します。本番ビルドでは既定でサンプル作品が非表示になり、GitHub Actions の公開成果物からはサンプル素材も除外されます。本番相当のサンプル入りビルドを手元で確認する場合は、一時的に `.env.production.local` に `VITE_INCLUDE_SAMPLES=true` と記述します。

## GitHub Pages に公開

1. GitHub に公開リポジトリを作成します。GitHub Free で Pages を利用できます。公開リポジトリにはソースと登録した作品素材が表示されます。
2. リポジトリの **Settings → Pages → Build and deployment → Source** で **GitHub Actions** を選びます。
3. ローカルリポジトリに `origin` を設定し、`main` へ反映します。既定ブランチが別名の場合は `.github/workflows/pages.yml` の起動条件を合わせてください。
4. **Actions → Deploy to GitHub Pages** の成功を確認し、`github-pages` 環境の公開 URL を開きます。既に `main` をプッシュ済みなら **Run workflow** で起動できます。
5. トップ、詳細 URL の再読み込み、スマートフォンでの表示を確認します。

[GitHub Pages のカスタムワークフロー](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

## 表示とモーションの仕様

トップは空に浮かぶスタジオを描いた WebP を使用します。PC 用の `public/media/studio/sky.webp` は約 5:2、幅 800px 以下の `sky-mobile.webp` は約 3:2 です。差し替え時は PC 用 2000×800px を目安に左側を見出し用の空にし、スマートフォン用は 1200×800px を目安に建物を中央に配置します。カテゴリーの立体アイコンは同じフォルダの `<カテゴリーID>.webp` を使います。色・書体・間隔・角丸・影・動きは `src/style.css` で管理します。

公開作品が0件のときはトップにプロフィールへのリンクを表示します。1件以上になるとカテゴリーと新着作品を表示します。幅960px以下ではヘッダーのメニューボタンでナビゲーションを開きます。OSの動き軽減設定を優先し、通常時はヘッダーから演出を一時停止できます。

背景動画は任意です。追加する場合は、同じ構図で雲や光だけが動く無音の H.264 MP4（推奨 1920×768px、5:2、6〜10秒のループ、3MB以内）を `public/media/studio/` に置き、`.env.local` に `VITE_HERO_VIDEO=media/studio/sky.mp4` と指定して開発サーバーを再起動します。公開する場合はビルド環境にも同じ値を設定します。動画は表示領域に入ったときに読み込み、再生が始まるまで静止画を表示します。幅800px以下、動き軽減時、節約モードまたは2Gを検出した場合、再生失敗時は静止画を使用します。作品動画は再生操作で開始します。

## 自動レビュー

Node.js と Google Chrome または Microsoft Edge を利用します。`npm ci` で Playwright Core が入ります。実行前に `scripts/review-summary.txt` に今回の変更内容を記載し、`npm run review` を実行します。型チェック・本番ビルドに成功すると、一時的にローカル専用 Vite サーバーを起動して撮影し、終了時に停止します。既存の開発サーバーはそのまま利用できます。

出力先は `review.local/runs/日時_JST_識別子/` です。トップ、各カテゴリーの一覧と最新の代表作、About、展開メニュー、作品0件のトップを幅1440px・390pxで保存します。作品のないカテゴリーだけ撮影用サンプルで補います。1440pxのメニュー画像はコンパクトなヘッダーを再現します。ロゴと装飾はブラウザで描画したPNG、背景とアイコンはWebPです。変更内容と確認結果を review.md に記録し、最後に READY.txt を作成します。

共有先は [Playful Studio｜サイト確認](https://chatgpt.com/space/page_6b34e196cbb081918ec2fee071201baa) です。npm run review -- --space は複製環境の画像をローカルに作成します。プロフィールは初期表示のみ撮影します。撮影と共有は別工程です。Codex が画像を確認し、Pages 連携で画像本体と結果を掲載して読み戻します。旧 STUDIO_REVIEW_DIR は無効です。

### サムネイルと操作動画

作品の `cover` には任意で `fit: 'contain'`（全体表示）または `fit: 'cover'`（枠を埋める）、`position: '50% 30%'` などの表示位置を指定できます。Apps、Software、Works は全体表示、Art と Movies は枠を埋める表示が初期値です。Art の一覧は元の縦横比を優先します。アイコン素材には `presentation: 'icon'` を指定します。読み込みエラーや短辺160px未満の単独画像にはカテゴリーアイコンを使用します。2倍解像度の同じ構図の画像は `src2x` に指定できます。

`npm run review` は静止画とともに1440px・390pxのトップと詳細を計4本録画します。390pxはブラウザー上のスマートフォン相当表示です。録画は通常の動きで対象ページだけを収録し、外部通信を遮断します。詳細動画はギャラリーのあるサンプルを先頭に表示し、拡大・画像切り替え・一覧復帰を確認します。

初回は必要に応じて `npx playwright-core install ffmpeg` でPlaywrightの録画用バイナリを用意します。システムのFFmpegで無音H.264 MP4に変換し、変換できなければWebMを保存します。動画ごとに失敗を記録し、ほかの撮影を継続します。最後に review.md と READY.txt の結果を確認します。

## 作品の自動掲載

[登録・更新・再撮影・公開設定・復元手順](WORKS.md)を参照。My Fitness の下書きは `npm run work:preview -- fitness`、検証は `npm run test:work`、画像・動画の確認資料は `npm run review` で作成します。

正式名称は work.json の title だけで管理し、本文中では {title} を使います。紹介用MP4はポスターの再生ボタンを押してから読み込みます。既存のハッシュURLを維持し、ページタイトルとOGPはブラウザーで更新します。JavaScriptを実行しないSNSではサイト共通の情報が表示されます。

作品の登録時は npm run work:validate -- fitness で表示・素材を検査します。公開対象の検査は npm run build に含まれ、異常時はその後のPages転送に進みません。公開作品の検査にはChromeが必要です。npm run test:release は一時コピーで公開条件を検証し、デプロイは行いません。

### Windowsソフトの掲載

[Windowsソフトの登録手順](WORKS.md)に従って、更新確認・隔離撮影・候補選定を行います。Macro Studio は npm run work:preview -- macro-studio でMy Fitnessと一緒に確認できます。npm run test:desktop で8幅のChromium・WebKitを検証します。ソフト本体の配布と本番公開は行いません。

Windows作品は動画を先に見せる構成です。機能の詳細、画像の原寸表示、最新3件と過去の履歴を確認できます。更新は npm run work:update -- macro-studio で候補を取得し、[撮影・選定手順](WORKS.md)で採用版を確定します。

### Windows作品の一括確認

npm run work:preview -- macro-studio で5作品を同時に表示します。npm run test:stills で両エンジン各8幅を確認し、npm run review -- --stills で動画のない確認資料を作成します。再撮影は [WORKS.md](WORKS.md) を参照してください。

## ローカル編集

[初心者向け操作マニュアル](EDITOR.md) を参照。Node.js 26 で npm ci 後、npm run edit で起動します。保存内容はこのPCだけに残ります。

## カテゴリーと掲載候補

ホームでは「アプリ、ソフトウェア、ゲーム、イラスト、動画、スキル、実績、プロフィール」の順に対象があるページを表示します。ヘッダーの「作品一覧」から最初の5種類を開けます。スキル・実績は作品数とは独立し、新着作品に重複掲載しません。

ローカル編集では掲載候補も確認できます。[編集手順](EDITOR.md) と [データ仕様](WORKS.md) を参照してください。カテゴリーの回帰確認は npm run test:sections、静止画レビューは npm run review -- --sections です。

## アプリの下書きとゲーム

ローカル編集サイトではアプリ4作品、Windowsソフト4作品が表示されます。新着は制作日順の最大6件で、下の「すべての作品を見る」から #/all を開けます。ゲームは初期設定で常に表示し、未登録なら制作中の案内に切り替わります。イラストと動画は自動表示です。

My Todo・My Habit・My Diet の撮影と確認は [作品管理手順](WORKS.md) を参照してください。今回は npm run review -- --apps で画像と文章だけを生成します。

## プロフィールと作品表示

ローカル編集環境を起動し、[プロフィールを編集](http://127.0.0.1:4192/?edit=profile#/about) を開きます。すべて任意入力です。詳しくは [編集手順](EDITOR.md) を参照してください。npm run test:profile は独立した環境で表示・保存を検証します。npm run review -- --profile は静止画のみを作ります。比較元は前回のアプリレビューです。別の比較元は STUDIO_BEFORE_DIR で all.png と todo-pc.png を含むフォルダーを指定します。

## 手動編集を始める前に

デスクトップの「Playful Studio 編集を開始」を開き、[ホーム](http://127.0.0.1:4192/) で編集モードを選びます。作業の区切りに「設定」から手動バックアップを保存します。詳しい操作と復元手順は [編集マニュアル](EDITOR.md) にあります。本文を空欄にする操作と「保護を解除して元データを採用」は別の操作です。

静止画点検は npm run test:sections と npm run review -- --final を使います。複製環境でアイコン、表示幅、実績、保存、8作品の更新と再起動後の一致を検証します。レビューには実データを含めません。[文章確認候補](COPY-REVIEW.md) の内容は未反映です。

## 横長の作品カード

ホームの新着は最大6件です。全作品・アプリ・ソフトウェアは幅900px以上で2列、狭い画面では1列です。カードの編集は EDITOR.md、素材仕様は WORKS.md を参照してください。

`npm run test:cards` で複製環境を検証します。コミット後に `npm run review -- --cards` で動画なしの比較資料を作成できます。STUDIO_CARDS_BEFORE に旧全作品一覧のPNGを指定できます。既定は2026年12月30日0時34分のローカル資料です。Chromeが起動できない場合は STUDIO_CHROMIUM を msedge に設定します。

作品一覧では表示中の件数が奇数なら2列の最終行を中央に揃えます。配置の確認画像は npm run review -- --space --layout で複製環境から生成できます。Spaceへの掲載は撮影後に別途確認してください。

## 新着と作品詳細

[ホーム](http://127.0.0.1:4192/) の新着は表示対象の先頭6件を幅1160px以上で3列、760〜1159pxで2列、760px未満で1列に配置します。各一覧の列数は従来通りです。

npm run test:detail で列数の境界、非表示時の繰り上げ、全作品の詳細、コピーと展開操作を確認します。npm run review -- --space --detail で編集データを読み直し、キャッシュを使わない複製環境で画像とフォントの準備後に撮影します。撮影ID付きの同じ実行分のみを共有し、編集版とコミットを照合します。プロフィールは連絡先をマスクし、コピー例だけ架空のアドレスを使います。Spaceの最新分と履歴は見出しで区切ります。

## 受注実績

[実績のローカル編集](http://127.0.0.1:4192/#/works) の使い方は EDITOR.md を参照してください。npm run test:jobs は専用の複製環境で追加・複製・画像管理・並び順・再起動・バックアップを検証します。実績の本文と画像は公開ビルドに同期されません。

受注実績の確認資料は npm run review -- --space --detail --gallery で撮影します。非表示の実績は通常画面に含めず、追加・編集・ギャラリーの操作は複製環境の例で確認します。

## ローカルの直接編集

[初心者向け編集ガイド](EDITOR.md) を参照。npm run test:visual は分離した環境で追加・複製・復元・装飾を両ブラウザーで検証します。npm run review -- --space --visual は静止画と操作案内GIFをローカル生成します。比較用には STUDIO_BEFORE に作業前の撮影画像を指定します。内容確認後に既存のSpaceに共有してください。
