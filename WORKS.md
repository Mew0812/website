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

## Fitness の更新

- 隣の MyFitness を読み取り、`npm run work:update -- fitness` で capture.json の基準リビジョンとの差、依存、Git初回日・最終日・未コミット状態を確認する。結果は review.local のローカル用。新しい機能や文言はREADME、変更履歴と実装で確認してから work.json の説明、機能、日付、履歴を手で更新。確認後に capture.json の revision を更新する。初回日はGitの初回記録。packageの0.0.0はリリース版数として表示しない。
- `npm run work:capture -- fitness` は新規の review.local/fitness/v日時番号 に候補を生成する。既存環境の.env、実ブラウザー、実記録、サービスワーカーを使わず、ソースからメモリー内で構築。通信を遮断し、仮想オリジンに架空のIndexedDBを作る。実データと接続しての確認は行わない。PNGは1170×2532。WebP、無音MP4、ポスター、3案、candidate.json を確認。生のWebMや候補JSONは共有しない。
- `npm run work:adopt -- fitness v日時番号` で別版にコピーし、確認後に work.json の edition だけを切り替える。紹介文や採用済み画像は上書きしない。サムネイル変更は cover.src を A.webp、B.webp、C.webp から選び、altも確認。背景は backdrops 配下。再撮影で記録方式や画面が変わったら scripts/fitness.cjs のデータ形式と操作を点検。通信制限は解除しない。
- 他作品の撮影は capture.json と専用アダプターを用意して scripts/work.cjs に登録。画面操作と架空データはアダプター、合成は scripts/compose.cjs、掲載は scripts/catalog.mjs が担当。PCソフトやゲームの自動操作は未実装。
- `npm run test:work` は本番ビルド、Fitnessの下書き除外、ブラウザー試験。レビュー対象は scripts/review-target.json で指定（ギャラリー・MP4付きの作品、filesは安全確認済みの画像・動画のみ、selected.webp は採用画像）。従来のサンプル確認だけに戻す場合は空オブジェクトにする。変更要約を更新してコミット後 `npm run review`。失敗時は画像と報告を確認し、修正後に別日時で再実行。全件成功後のみ READY.txt を作成し、Drive上の照合後に最後に送る。
- 復元時は旧 edition に戻すか、git show で過去の work.json を確認し必要な変更だけ復元する。初回の基準は backup/pre-fitness-375b69c。未コミットの作業を破棄しない。
