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
