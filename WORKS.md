# 作品の掲載と撮影

Node.js 22.13以降、npm ci、Chrome、録画にはFFmpeg（libx264）とPlaywrightのffmpegが必要。WebKit試験には対応ブラウザーを導入する。既存のsrc/data各カテゴリーも引き続き使用可。下書きは必ず以下の方式で管理し、publicや従来の公開用配列に登録しない。

## 新規登録

1. `npm run work:add -- my-app` で works/my-app/work.json を作る。IDは半角英小文字・数字・ハイフン。既存IDは変更しない。カテゴリは apps、software、works、art、movies。データ型は src/types.ts を参照。従来の作品とIDを重複させない。
2. work.json に title、date（YYYY-MM-DD）、description、cover、status を記入する。edition と同名の子フォルダーに画像や動画を配置し、ファイル名だけを記入。cover.src、screenshots[].src、introVideo.src と poster を参照する。英数字・ハイフン・下線のファイル名を使用。画像は幅・高さ・altを必ず記入し、必要なら fit、position、src2x を指定。動画作品は duration と video が必須。YouTube は kind が youtube、id は動画ID。
3. `npm run work:validate -- my-app` で型と素材を検査。`npm run work:preview -- my-app` で対象下書きと公開作品を確認。4188番を使用。設定変更後は Ctrl+C で終了して再起動する。通常の開発サーバーには下書きを出さない。
4. 設定を保存すると、次の起動・ビルドで一覧、新着、詳細ページを自動生成する。公開には別途承認が必要。ブラウザーに公開する情報のみ書く。Gitの作業ブランチとローカルサーバーは秘密保管庫ではない。

## 掲載と利用条件

- publication は draft または published。承認後に published に変え、ビルド結果を確認する。取り下げは draft に戻して再ビルドする。公開済みサイトへの反映は承認後のデプロイが必要。公開終了後も紹介を残す場合は published のまま status を公開終了にする。リンクと価格が消える。status の他の値は開発中、完成、更新継続中。
- access は当面 `{"kind":"showcase"}`。無料なら `{"kind":"free","links":[{"label":"アプリを開く","url":"https://example.org/"}]}`。販売は kind を paid にして price に「980円」などを設定。購入・販売サイト・ダウンロードなど複数のHTTPSリンクを指定できる。決済処理なし。
- 本番ビルド時は公開設定のデータと参照素材だけをViteに渡す。下書き、未採用の画像、元データはコピーしない。確認時は dist/works と dist/assets を検査する。

## My Fitness の更新

- 隣の MyFitness を読み取り、`npm run work:update -- fitness` で capture.json の基準リビジョンとの差、依存、Git初回日・最終日・未コミット状態を確認する。結果は review.local のローカル用。新しい機能や文言はREADME、変更履歴と実装で確認してから work.json の説明、機能、日付、履歴を手で更新。確認後に capture.json の revision を更新する。初回日はGitの初回記録。packageの0.0.0はリリース版数として表示しない。
- `npm run work:capture -- fitness` は新規の review.local/fitness/v日時番号 に候補を生成する。既存環境の.env、実ブラウザー、実記録、サービスワーカーを使わず、ソースからメモリー内で構築。通信を遮断し、仮想オリジンに架空のIndexedDBを作る。実データと接続しての確認は行わない。PNGは1170×2532。WebP、無音MP4、ポスター、3案、candidate.json を確認。生のWebMや候補JSONは共有しない。
- `npm run work:adopt -- fitness v日時番号` で別版にコピーし、確認後に work.json の edition だけを切り替える。紹介文や採用済み画像は上書きしない。正式採用は A.webp。B.webp、C.webp は比較用で公開不可。変更時は再承認後に cover.src と review.json を更新する。背景は backdrops 配下。再撮影で記録方式や画面が変わったら scripts/fitness.cjs のデータ形式と操作を点検。通信制限は解除しない。
- 他作品の撮影は capture.json と専用アダプターを用意して scripts/work.cjs に登録。画面操作と架空データはアダプター、合成は scripts/compose.cjs、掲載は scripts/catalog.mjs が担当。Windowsソフトは以下を参照。ゲーム専用の撮影処理は未実装。
- `npm run test:work` は本番ビルド、My Fitnessの下書き除外、ブラウザー試験。レビュー対象は scripts/review-target.json で指定（ギャラリー・MP4付きの作品、filesは安全確認済みの画像・動画のみ、selected.webp は採用画像）。従来のサンプル確認だけに戻す場合は空オブジェクトにする。変更要約を更新してコミット後 `npm run review`。失敗時は画像と報告を確認し、修正後に別日時で再実行。全件成功後のみ READY.txt を作成し、Drive上の照合後に最後に送る。
- 復元時は旧 edition に戻すか、git show で過去の work.json を確認し必要な変更だけ復元する。初回の基準は backup/pre-fitness-375b69c。未コミットの作業を破棄しない。

## 正式名称と公開前の検査

- work.json の title を正式名称とし、紹介文・見出し・画像説明など作品名の挿入箇所には {title} を使う。画像のaltには名前を自動で補う。旧称は作品フォルダーの review.json の aliases 配列に追加する。タイトルや旧称の直接記入は検査エラー。URL・IDは変更しない。
- 紹介動画は introVideo.poster が必須。撮影時は記録入力画面から自動生成する。任意の作品では npm run work:poster -- fitness 10 のIDと秒数を置き換える。FFmpegが指定位置から review.local にWebP候補を生成する。採用後は新しい版にコピーし、ファイル名をposterに指定する。
- review.json の reviewOnly は公開禁止のファイル名配列。確認済みの名称と配信素材のハッシュを checkedMedia に記録する。下書きで npm run work:validate -- fitness を実行し、警告に表示されたハッシュを、全画像と動画に実記録、個人情報、認証情報、名称違いがないことを目視確認してから記入する。ハッシュは変更検知用で、写っている情報の意味までは自動判別できない。
- 公開用に指定した作品はビルドで名称・機密情報らしい文字列・素材と承認の一致を検査する。出力ファイル、一覧から詳細へのリンク、画像読み込み、文字のはみ出し、MP4再生、利用リンクのHTTPS応答も検査する。HEADが拒否された場合はリンク先を確認する。失敗した生成物は配信しない。
- npm run test:release は review.local に作る隔離コピーで公開時の除外と異常系を確認する。npm run test:work は実ブラウザーエンジンで8幅、390・1440pxでHTTP 503、遅延、再生、一時停止、末尾へのシーク後の再生終了、再試行・再再生・再読み込みを確認する。
- scripts/review-target.json の baseline は旧プレーヤー画像がある過去のローカル実行名。対象が存在するときだけ比較画像を生成する。再生前は poster、再生中は playing、比較は comparison。日時とコミットで版を識別する。再生前の専用UIは紹介動画のみ。Moviesの従来プレーヤーは維持する。

## Windowsソフトの登録

Macro Studio の例では ID が macro-studio、category が software、publication が draft、access.kind が showcase。version は確認した製品版数、devices は確認環境。features は「見出し｜説明」、featureIcons は対応するアイコン名。review.json の companions は確認用サーバーで併載する下書きのID。通常の本番ビルドでは読み込まない。

1. npm run work:add -- 新規ID を実行。work.json の文章・OS・技術・版数・更新履歴、capture.json の source（隣の開発フォルダー名）、revision、versionFile、adapter、driver、screens、poster、monitors、review.json の確認専用素材を設定する。backdrops に16対10の背景3枚を用意する。
2. npm run work:update -- macro-studio でGit差分とソース版数を取得する。インストール済みの版数、実装、更新履歴も確認し、紹介文や版数は人が確定する。バージョンが設定と違う場合は撮影を停止する。
3. npm run work:capture -- macro-studio で review.local/macro-studio/v日時番号 に生成する。既存版は保持する。Windows 11、開発環境のPython・Tk・OpenCV・NumPy、Chrome、FFmpegが必要。仮想環境の再インストールは行わない。
4. scripts/windows/session.py が非表示の専用デスクトップと一時保存領域を作成。同一プロセスのウィンドウだけを描画。macro.py が架空の入荷表と操作を用意し、グローバルフック、トレイ、実デスクトップの録画を使わずに開発版の画面と再生エンジンを動かす。movie.py は画面と実行イベントを時系列で合成してカーソルと字幕を付ける。操作紹介は連続した画面録画ではない。実キーの収集やOSへの入力送信は禁止。
5. scripts/windows.cjs がエンコード、実画面のモニター合成、比較画像を担当。別のWindowsソフトを追加するときは安全な専用ドライバーを登録し、製品固有の起動・保存先・入力先・版数取得を確認する。Tk以外のソフトは描画方法も個別対応する。
6. 候補の全画面と動画を確認。実記録、ユーザー名、パス、通知などがないことを確認し、npm run work:adopt -- macro-studio v日時番号 で確認用素材だけをコピーする。edition、cover、reviewOnly を手で選び、確認済みハッシュを更新する。ソフト本体や開発側のファイル、一時プロファイル、AVIをコミットしない。
7. npm run work:validate -- macro-studio と npm run work:preview -- macro-studio で検査。npm run test:desktop はMacro StudioとMy Fitnessの併載確認。npm run test:release は一時コピーで両方の掲載可否を試験する。scripts/review-target.json に共有してよいファイル名を指定し、変更要約とコミット後に npm run review を行う。

### Windows作品の表示設定と再撮影

- work.json の theme は lavender（Macro Studio、既定）、blue または navy（Video Studio候補）、mint（Block Studio候補）。機能は「見出し｜短い説明｜展開文」。従来の2項目も利用可能。purpose・highlights は改行で区切った「小見出し｜本文」、tools は「技術名｜用途」の配列。
- history の date は YYYY-MM-DD、text は版数・空白・本文の順。同日は新版を先に置く。work:update の releases はバージョンを含むコミット件名の候補。内容を確認して採用分だけ反映する。
- capture.json の plate は16対10のモニター背景、monitor は専用ドライバーが書く画面PNGの拡張子なしの名前。1600×1000の左296・上124から幅1008で合成。ポスターには poster 指定の画面と result.png を使用。movie.py の render に正式名、画像・字幕・秒数・注目位置の列を渡す。位置ゼロは入力表、end は終了カード。記録は模擬イベント、入力は実際の再生結果を使う。生成後の旧版は削除しない。
- scripts/review-target.json の baseline に前回のローカルレビュー日時フォルダー名を指定。比較対象の詳細画像、B案と動画を保持してから再撮影する。旧資料がない環境では比較を省略する。共有前に新旧の内容を確認する。

### 静止画だけのWindows作品

1. npm run work:batch -- update video-studio block-studio model-studio で候補の版数、初回・最新コミットと変更内容を取得。日付はGitの初回記録と採用版の更新履歴を確認する。既存文章は上書きしない。
2. npm run work:batch -- capture video-studio block-studio model-studio で個別の候補を生成。一つの失敗で後続は停止せず最後に失敗を返す。単体は npm run work:capture -- video-studio。capture.json の stills、driver、screens、monitors、band で静止画モード、専用処理、画像と背景を指定する。制作物の実行ファイルは配布しない。
3. Windows、Node、Chrome、FFmpeg、既存の.NET FrameworkとModel Studioの.NET 10 SDK、復元済みの各NuGetキャッシュが必要。scripts/stills/render.ps1 と capture.json のソース参照先を合わせる。開発版変更時は起動経路と描画処理の副作用を再確認。専用コピーのみでWPFを描画。Videoは空DBと架空の行を使用しWeb版の通信をPlaywrightでローカル処理。Blockはサービス、トレイ、実設定読込を起動しない。Modelは模擬Engine、専用DBと架空の保存先を使う。生成風景と背景は scripts/stills 配下。作業用コピーを含む review.local は共有しない。
4. 全画像を確認後、npm run work:adopt -- 作品ID v番号 で新規版だけコピー。editionとcoverを選び、reviewOnlyで他案と比較画像を除外する。確認済みハッシュを更新。紹介動画なしではintroVideoを省略。後から動画を登録する場合は別の新規版にポスターとMP4を追加しintroVideoを指定する。
5. npm run work:validate -- macro-studio、npm run test:stills と回帰試験を実行。既存プレビューは作品データ変更時に再起動する。静止画限定の依頼では要約更新とコミット後に npm run review -- --stills。静止画の3案と比較画像、採用候補、全画面、掲載文章を照合し、DriveではREADYを最後に送る。

## ローカル編集の仕様

自動生成候補（review.local）、採用データ（works）、手動差分（.studio.local）の順に分離する。候補生成は既存の work:update を使い、採用時だけ works を更新する。編集サーバーの再起動時に採用データをメモリでビルドし、作品ID・項目キー単位の手動差分を優先する。自動更新時はキーを維持し、削除・改名・位置依存の項目変更後は保護一覧で比較する。公開時は個別承認した値と画像だけを本来の作品設定に移し、従来の公開検証を行う。編集DBはコミットしない。

editor/api.js が通信、server.mjs がループバック限定の配信とリクエスト検査、storage.mjs が版番号を照合した保存と画像管理を担当。編集専用コードは本番のエントリーに追加しない。npm run build 後に npm run test:editor で隔離テスト、コミット後に npm run review -- --editor でテスト用静止画を作成する。操作と復元は [EDITOR.md](EDITOR.md) を参照。

## ゲーム・スキル・実績のデータ仕様

- ゲームは既存の作品設定で category を games にします。GameWork の genre（ジャンル）、devices（対応機種）、instructions（遊び方）、features（特徴）、tools（開発環境）と既存の画像・動画・更新履歴・access を利用します。試作中は publication を draft、access.kind を showcase とします。
- editor/stories.json の各項目は page（skills または works）とページ内の固定 id を持ちます。title、intro、action、tools、icon、links を登録し、実績には period、classification、result を加えます。links は作品IDの配列で、studio は当サイトです。以前の works 項目は保管専用です。自動掲載からは復帰させません。
- 本番ビルドは publishedStories で publication が published の行だけを組み込みます。関連作品は表示先の作品カタログから解決します。下書きデータ、編集履歴、アップロードしたファイルを public にコピーしないでください。手動追加した項目は承認時に内容と画像を確認し、固定IDを維持して採用データへ移します。
- 編集側の差分は従来の版管理DBを使用します。追加、削除フラグ、分類、関連先、テーマの2色、表示設定を保存し、元の文章・画像を残します。分類が複数ある場合だけ絞り込みが表示されます。
- 静止画比較は変更作業前のトップとカテゴリーを review.local/old-top.png と old-cat.png に用意し、テスト成功後に npm run review -- --sections を実行します。今回の比較元は 55d66cb です。

## スマートフォンアプリ静止画アダプター

対象IDは todo / habit / diet。開発フォルダーはこのプロジェクトと同じ親フォルダーに置き、各アプリ側の依存関係が準備済みの状態で実行します。撮影時にソフトの再インストールや環境変数の読み込みは不要です。

1. npm run work:update -- todo でGitの変更候補と作業ツリーの状態を確認します。未コミット変更もある場合は実際のソースを読み、公開できる事実だけを選びます。制作日は初回コミット日、更新日は確認済みのコミットを基準としています。パッケージ版が不明な場合は省略します。
2. npm run work:capture -- todo で新しい候補を作ります。capture.json の steps と screens が対応し、先頭のコロンは画面テキスト、それ以外はボタン名です。scripts/mobile の seed.js で架空データを生成し、アプリの画面をメモリ上でビルドします。WebKitの一時コンテキストでサービスワーカーと外部接続を遮断します。原寸PNGは review.local の候補にのみ残します。
3. 画像の内容、正式名称、重要な機能の変更、機密情報の有無を確認し、npm run work:adopt -- todo v番号 で新しい版にコピーします。work.json の edition、cover、screenshots、review.json の reviewOnly と確認済みの checkedMedia を目視確認後に更新します。採用済みフォルダーや手動差分は上書きしません。summary は一覧専用の短文です。
4. npm run work:validate -- todo、npm run test:stills、npm run test:editor と npm run test:sections で検証します。編集サーバーを再起動して差分を確認します。再実行時は既存IDを使い、companions に同じIDを重ねません。
5. コミット後に npm run review -- --apps を使います。比較元は 99d8ed8 の実績文と、補正を無効化した同一レイアウトのアイコンです。撮影対象を増やすときは editor/app-review.mjs の対象と件数テストも見直します。非公開の原本、ソース、DB、認証情報は共有しません。

## 掲載名と画面表示

掲載名の正本は各 work.json の title です。My Todo・My Habit・My Diet は capture.json の manifestName で撮影元アプリを照合します。source と ID は維持し、旧表記は review.json の aliases で検出します。自動更新は候補のみを作ります。手動編集の上書きは禁止です。

一覧はサムネイル、カテゴリー、タイトル、最大3行の概要で構成します。日付・状態は詳細と管理に残します。技術情報は内部データだけに残し、前後作品リンクは生成しません。ギャラリー操作・関連作品は維持します。プロフィールは作品生成対象外です。本文・編集ガイド・掲載チェックを本番へ自動転送しません。

## 手動編集保護とカテゴリー素材

My Todo の review.json の lockedCover は B.webp です。更新候補の作成では選択済み画像を維持し、再撮影時は既存の3案と比較画像をそのまま継承します。本人の変更指示なく解除しません。ローカル編集の画像選択は独立しています。

表示用のC案は public/media/icons、A・B・旧案は editor/icons、旧プロフィールは public/media/studio/about.webp を兼用します。旧画像の編集用URLは維持します。手動の pic、text、order、hide、chip などはSQLiteの履歴で作品データとは分けます。空文字の手動値も優先します。比較は「設定」の手動編集の保護・比較から行います。

旧 add:works は互換用です。新規登録は受注実績ページの編集画面から行います。

## 作品カードの仕様

作品フォルダーに card.json（start・end は背景の色、copy は紹介文の初期値、checked は scripts/catalog.mjs の検証値）と card/main.webp、panel.webp、object.webp を揃えます。順に実画面、強調部分、透過装飾です。検証値は素材確認後に更新します。設定がなければ従来形式です。下書きのカード素材を public には置きません。

位置の初期値は src/cards.css、編集差分は layout:作品ID/部位/項目、画像は pic:作品ID/card/部位で管理します。タイトルと紹介文は既存の title と short の手動値を優先します。旧カバーは保持します。Model Studio の椅子は別途制作した参考モデル、My Todo の買い物行は強調用、Video Studio の再生部分はデモ素材のモバイル再生表示です。

幅900px以上の作品グリッドでは表示中の最終奇数カードを1列分の幅で中央に配置。スマホ用の配置は layout:作品ID/部位/smalldx、smalldy、smallzoom、smalltilt の差分として保存します。再生成時も編集値が優先されます。カードの強調部分には撮影済みデモの行・列を抜粋して使用します。

## 詳細画像と解像度

カードがある作品は詳細の先頭と拡大表示でも CardLayers を使い、見出しと本文を画像には重ねません。関連作品欄と下書きバッジは詳細に出しません。publication の判定は従来どおりです。

同名の内部制作SVGがある場合は、画面の文字などをベクターで表示します。旧WebPはライブラリで再利用可能です。外部から取得したSVGは置かないでください。mainWidth を指定した作品では幅540pxの small.webp と原寸の main.webp を出し分けます。checked は採用した main、panel、object、必要なら small.webp の順で連結したバイト列の SHA-256 です。元画像や画面内容が変わる場合はデモと照合してから更新してください。

### 画質確認（b81e133との比較）

1440pxでの通常カード幅は588px。各欄は横×縦ピクセル / KiB、SVGは固定画素数のないベクターです。小画像は別途選択される幅540pxのWebPで、通常は原寸と同時には取得しません。

|作品|メイン 旧 → 新|パネル 旧 → 新|小画像 KiB|
|---|---|---|---|
|Block Studio|403×353 / 7.1 → SVG / 1.7|223×153 / 6.1 → SVG / 0.8|—|
|My Diet|880×1333 / 79.8 → 975×1477 / 248.7|265×295 / 15.4 → SVG / 0.9|48.1|
|My Fitness|880×952 / 28.7 → 1170×1266 / 92.4|325×173 / 17.0 → SVG / 0.5|17.2|
|My Habit|880×1371 / 42.6 → 975×1519 / 115.3|690×435 / 14.6 → 同じ|25.6|
|Macro Studio|325×388 / 5.3 → SVG / 2.1|215×100 / 15.8 → SVG / 0.9|—|
|Model Studio|608×438 / 106.7 → 同じ|640×560 / 16.2 → 同じ|—|
|My Todo|880×1390 / 48.0 → 975×1540 / 134.8|708×148 / 6.3 → SVG / 0.5|29.1|
|Video Studio|880×556 / 95.1 → 1150×727 / 152.9|800×451 / 41.3 → 同じ|48.8|

## 共通の詳細表示

features は「機能名｜短い説明｜任意の詳細」の形式で、詳細があるときだけ展開できます。既存の一文形式にも対応します。featureIcons は省略可能です。history は日付の降順で最初の3件を表示します。本文先頭の「1.2.3 」形式の版番号だけを分け、履歴なしでは欄を表示しません。スマホ画像の sizes には auto を使用せず、自然な縦横比を保ちます。

## 受注実績の仕様

登録順は order:jobs、手動順は order:manualJobs、各項目と画像は job/識別子 配下の既存のテキスト・画像・順序キーで管理します。share:job/識別子 が真のものだけ閲覧対象です。自動掲載と公開ビルドはこのローカル領域を読みません。表示日は src/date.js で変換し、並べ替え・datetime はISO形式を使います。機能アイコンは featureIcons で順番に指定し、手動の見出し変更から独立させます。

受注実績の閲覧・プレビューは作品と共通の ImageViewer を利用します。gallery の表示位置とフォームの未保存値は履歴に含めず、保存成功時だけ1版を追加します。日付は YYYY.MM.DD で表示し、保存値と datetime はISO形式です。

## 直接編集との互換性

手動追加は block と UUID、表示・復元待ち・完全削除は hide / bin / dead、見た目は design / symbol としてローカルに分離。作品IDを変えず、機能の名称変更時は editor/identity.json の旧キーまたは生成データの featureIds、履歴は id を維持する。既存項目のキーを別の意味に再利用しない。明示IDなしでは名前や日付・内容から照合するため、改名や同名項目を含む更新は事前にキーを確認する。保存済みの手動データを生成元で置き換えない。画像ライブラリは履歴と共有する。
