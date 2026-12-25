# Mutsuna UI Guidance

[ガイド一覧](./README.md)

Mutsuna UI Guidanceは、手元の `@mutsuna/ui` に対応する部品・公開入口・画面の組み方を探すためのガイドです。画面全体の設計と見直しは[デザインガイド](./design-guidance.md)、Web標準やブラウザ互換性は Modern Web Guidance で確認します。

## 利用プロジェクトで設定する

対象プロジェクトで `@mutsuna/ui` をインストールし、そのプロジェクトのルートで実行します。すでに依存に入っていれば、追加コマンドは不要です。

```sh
pnpm add @mutsuna/ui
pnpm exec mutsuna-ui-init
```

npmを使う場合は次のとおりです。

```sh
npm install @mutsuna/ui
npm exec --no -- mutsuna-ui-init
```

変更するのは `AGENTS.md` だけです。なければ作成し、既存の指示は書き換えません。以前の `init` でガイドが入っている場合も、再実行すると未登録のセクションだけが加わります。Mutsuna UI Guidanceまで登録済みなら、Mutsuna UI Design Guidanceだけが加わります。登録結果をコミットすれば、同じリポジトリを使う開発エージェントも参照できます。

モノレポでライブラリをアプリのサブパッケージに入れている場合は、依存を解決できる場所から設定対象のディレクトリを指定します。

```sh
cd apps/web
pnpm exec mutsuna-ui-init ../..
```

ガイドの検索と取得は、実装対象のアプリのディレクトリで実行します。アプリごとに異なるバージョンを使っていても、対象アプリの依存に同梱されたガイドを参照できます。

## 部品や使い方を探す

```sh
pnpm exec mutsuna-ui-guide search "保存中のボタン"
pnpm exec mutsuna-ui-guide retrieve button-loading
pnpm exec mutsuna-ui-guide search "アップロードの進捗"
```

- `search` は用途や部品名に合う候補をJSONで返します。候補の `id` を `retrieve` に渡すと、同梱のMarkdownガイドが表示されます。
- `list` は全ガイドと公開入口を一覧表示します。専用ガイドがまだない部品も、`public-api` としてパッケージに含まれる宣言ファイルの場所を確認できます。
- `--version` でガイドが対応する `@mutsuna/ui` の版を確認できます。検索と取得にネットワーク接続は不要です。
- npmでは `npm exec --no -- mutsuna-ui-guide search "保存中のボタン"` のように同じ引数を指定します。

このCLIは実装を自動変更しません。コードで確定できる誤用の検出は既存の `mutsuna-ui-lint` を使います。

## デザインガイドを適用する

```sh
pnpm exec mutsuna-ui-guide retrieve design-guidance
pnpm exec mutsuna-ui-guide search "画面の文言"
pnpm exec mutsuna-ui-guide retrieve design-copy
pnpm exec mutsuna-ui-guide retrieve design-review
```

実装前に `design-guidance` で利用者の仕事と合格条件を決め、用途ごとに `search` します。候補の説明からIDを選び、`retrieve` した手順を今回の画面に適用します。上の例では `design-copy` で表示文言を見直します。操作や状態なら `design-interaction`、実データや入力の境界なら `design-stress` も参照します。

提出前に `design-review` で、実物の最新版を適用した指針と依頼の条件に照らします。ガイドが判断を変えた場合は、何を変え何を確かめたかを結果の要約に短く含めます。読んだガイドの一覧や独立した報告欄は不要です。

公開サイト、スライド、図解、参照デザインからの実装などは[用途別の設計手順](./design-playbooks.md)で、10件の原典と反映先は `design-sources` で確認できます。

リポジトリのStorybookで `Guides / Design Guidance` を開くと、詳細画面・フォーム・一覧の比較例を確認できます。公開Storybookには比較例がまだ反映されていない場合があります。

## ガイドを保守する

説明と利用例は `docs/` の既存Markdownを正本とし、`tooling/guidance-index.mjs` には検索用の別名、対応する公開入口、参照する章だけを置きます。使い方を変更するときは、公開型・利用例・テストとあわせてガイドを更新します。見た目や操作を確かめる例は引き続きStorybookが正本です。

## 状態色の検査

`pnpm exec mutsuna-ui-lint src` は `mutsuna/theme-color` の違反にファイル名・行・列を出して終了コード1を返す。完了や成功に緑を直接使わず、テーマの通常文字色とチェック、状態名を使う。テーマ定義・ブランド素材は利用側の画面とは別に管理する。

- Svelte の class、class ディレクティブ、条件式・配列・スクリプト中の文字列にある Tailwind パレット（`dark:text-emerald-300`、`bg-amber-500/20` など）と色の任意値を検査する。
- インラインスタイル、SVG の fill・stroke、style ブロックと CSS ファイルの色指定・@apply も検査する。テーマ変数、currentColor、transparent は使える。
- 文字列の動的な結合、外部モジュールから渡される値、独自変数の参照先は評価しない。意味に合うトークンを選んだかはレビューで確認する。
