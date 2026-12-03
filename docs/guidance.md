# Mutsuna UI Guidance

[ガイド一覧](./README.md)

Mutsuna UI Guidanceは、手元の `@mutsuna/ui` に対応する部品・公開入口・組み方を探すためのガイドです。部品の選択と利用方法はこのガイド、Web標準やブラウザ互換性は Modern Web Guidance で確認します。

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

変更するのは `AGENTS.md` だけです。なければ作成し、既存の指示は書き換えません。以前の `init` で Modern Web Guidance が入っている場合も、もう一度実行すると Mutsuna UI Guidance だけが加わります。登録結果をコミットすれば、同じリポジトリを使う開発エージェントも参照できます。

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

## ガイドを保守する

説明と利用例は `docs/` の既存Markdownを正本とし、`tooling/guidance-index.mjs` には検索用の別名、対応する公開入口、参照する章だけを置きます。使い方を変更するときは、公開型・利用例・テストとあわせてガイドを更新します。見た目や操作を確かめる例は引き続きStorybookが正本です。
