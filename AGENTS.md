# Agent Instructions

`@mutsuna/ui`のsource repository。回答は日本語。

## 優先順位

ユーザー指示 → `AGENTS.md` → `RELEASING.md` → `README.md` → sourceとtest。

- 既存の未コミット変更はユーザー作業。明示指示なしに戻さない。
- public npm packageであることを前提に、公開contractと後方互換性を確認する。
- release、npm publish、破壊的変更はユーザー指示または明示されたタスクscopeなしに実行しない。

## Scope

置くもの:

- 汎用primitive。
- theme、design token、scrollbarなど横断的な見た目の仕組み。
- 汎用form部品、toast、dialog、layout primitive。
- 複数productで再利用可能、または再利用を意図した管理画面向け複合component。
- component単体で成立する公開型、test、Storybook story。

置かないもの:

- `mutsuna-reserve`など特定productのConcept、業務ルール、権限、API、永続化。
- 特定routeやapp shellだけで成立するpage composition。
- consumer固有のvalidation、選択肢、保存処理、runtime wiring。
- secret、環境固有設定、本番データ。

単一画面でしか使わないという理由だけで共有対象から除外しない。product固有の業務知識なしで成立し、他productでも同じ意味を持つかで判断する。

## 状態と配色

- 状態の色はテーマの意味付きトークンから選ぶ。完了・成功・利用中に独自の緑、保留に黄色などを割り当てない。完了は通常の文字色とチェック、状態は文言や既存の Badge の variant で示す。
- 画面固有のパレット、色コード、ライト・ダーク別の固定色を禁止する。追加が必要な色はテーマの正本で設計する。利用側では mutsuna-ui-lint を実行する。
- 一覧の空表示は共通の Empty を使い、初期状態と絞り込み結果を区別する。

## Public contract

- `package.json`の`exports`、subpath、公開型、component props、events、snippets、CSS変数、theme contractを公開APIとして扱う。
- consumerは公開subpathからimportできる状態にする。未宣言deep importを前提にしない。
- source fileの配置変更だけでも、export pathや生成される型定義が変わらないか確認する。
- peer dependencyとruntime dependencyを区別し、consumerへ不要なframework依存を強制しない。
- SvelteKit固有機能は専用subpathへ隔離する。
- accessibility、keyboard操作、focus、disabled、loading、error状態をcomponent contractの一部として扱う。

## Modern Web Guidance

公開コンポーネント、テーマCSS、クライアント側の操作を実装・変更する際は Modern Web Guidance を適用する。

- 実装前に [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) の `modern-web-guidance` スキルで、対象のWeb標準機能を調べる。CLIで `DISABLE_TELEMETRY=1 npx -y modern-web-guidance@latest search "autosize textarea"` のように一般的な英語の検索語を使い、該当ガイドを `DISABLE_TELEMETRY=1 npx -y modern-web-guidance@latest retrieve "<guide-id>"` で読む。スキル未導入の環境でも同じCLIを使える。検索語に製品固有の情報や実データを含めない。
- 採用前に対象ブラウザの対応状況とガイドのフォールバックを確認する。未対応環境でも主要な操作が成立する設計にし、変更に応じてキーボード操作、フォーカス、動きの軽減設定、SSR・hydrationを確認する。
- 公開API、アクセシビリティ、既存の操作を優先する。変更した部品は既存のStorybook・Astro互換性の検証手順で確認する。

## Implementation

1. `git status --short --branch`でbranchと既存差分を確認する。
2. 対象component、公開export、近傍test、Storybook storyを読む。
3. component変更と同じ単位で公開型、test、storyを更新する。
4. consumer integrationへ影響する場合、`pnpm pack`したtarballで対象consumerを公開前に検証する。tarball依存やlocal pathをcommitしない。
5. 変更後は検証とdiffを確認する。

## Storybook

- 人物の表示にはMutsuna UIの特徴であるグラデーションの`CustomerAvatar`を優先する。同じ人物には安定した同じidを使う。画像・イニシャル・エラーなどの挙動を確認する専用例は必要に応じて維持する。

- 共有componentのcatalogはこのrepositoryの`stories/*`を正本にする。
- primitiveと複合componentの代表状態、disabled、loading、error、長文、狭いviewportを必要に応じて持たせる。
- 同じcomponentの状態差だけでstoryを細分化しない。代表状態は比較できる1つのstoryへまとめ、独立storyは異なる操作フローや検証目的がある場合に限定する。
- product固有のroute、API、権限、永続化をstoryへ持ち込まない。
- 視覚確認用storyには、表示直後の入力・click・状態変更など見た目を自動で変える`play`を付けない。操作検証が必要な場合は、同じrenderを使う`!dev`・`!autodocs`付きのtest専用storyへ`play`を分離する。
- storyとStorybook設定はnpm packageへ含めない。
- Storybookのsourceをconsumer repositoryへ複製しない。

## リモートでのUI確認

- ユーザーがリモートOrcaから見た目を確認する場合、利用可能なTailscale Serve経由のStorybook URLを優先する。接続・起動・停止の手順は`docs/storybook.md`の「リモートOrcaから見た目を確認する」を参照する。
- サーバー側で作成したOrcaブラウザタブがユーザー側にも表示されるとは断定しない。案内するURLで実際のstoryの描画を確認し、手元からの到達性とは区別する。
- 接続先固有のホスト名・IPは都度確認し、repository設定へ固定しない。既存のServe設定を保持し、プレビューにはFunnelを使わない。

## Verification

変更範囲に応じて次を実行する。

```sh
pnpm test
pnpm build-storybook
pnpm test:consumer
git diff --check
```

- `pnpm test`はSvelte check、package build、unit／contract testを含む。
- 公開exportを変更した場合は`pnpm test:consumer`を必須にする。
- Storybookを変更した場合は`pnpm build-storybook`を必須にする。
- consumerへ影響する変更は、consumer側のcheck、test、buildも完了条件に含める。

## Astro互換性

- 新規コンポーネント、既存コンポーネントの改善、公開export・依存・テーマCSSの変更ではAstro互換性を確認し、`pnpm test:consumer:astro`を完了条件に含める。必要なChromiumは`pnpm exec playwright install chromium`で用意する。
- 汎用部品にSvelteKitの`$app/*`やroute固有機能を持ち込まない。SSR時のmodule評価で`window`・`document`などのブラウザ専用APIを実行しない。
- 公開入口の検証登録は`test/astro-coverage.json`を正本にする。exportを追加・削除したら同じ変更で更新する。`pnpm test`が未登録・削除漏れ・重複を検出する。
- 新しい部品は対応する公開indexからexportする。wildcardのdeep importだけで公開しない。wildcardは登録済みindexと同じディレクトリに限定する。
- 登録表から一時consumerのimport検証を生成する。汎用の全公開indexとCSS入口を実際のtarballから読み込み、Astro/Svelte check、SSR・client build、hydrationを検証する。除外は専用境界`./sveltekit-form`のみで、理由を必須にする。
- import検証は部品を個別に描画・操作する検証とは区別する。既存のButton・Input・Dialogの操作検証を維持し、変更が操作・focus・hydrationへ影響する場合は対象のAstro fixtureとブラウザ検証も更新する。未検証の部品を操作検証済みとは扱わない。

## GitHub PR

- 対応するGitHub Issueがある場合は、PR本文の`関連Issue`へ`#<番号>`を記載する。
- 小さなdocs修正などIssueが不要な場合は`なし`と記載できる。

## Version and release

release手順の正本は`RELEASING.md`。

`1.0.0`未満:

- `patch`: 後方互換なbug fix、見た目の修正、公開contractを変えない改善。
- `minor`: 新しい公開API、重要な機能追加、破壊的変更。破壊的変更はconsumer移行を同じタスクで行う。
- `major`: `1.0.0`として公開contractの安定運用を開始するとき。

- 公開packageへ影響するPRでは`pnpm changeset`でrelease種別と変更概要を追加する。docs、Storybook、CIだけの変更はchangeset不要。
- `package.json`のversionを手動変更しない。Release workflowがchangesetからversionとCHANGELOGを更新する。
- 長期npm tokenを追加しない。Trusted Publisherとprovenanceを維持する。
- changesetを含む変更PRのmain merge後にTrusted Publisherで自動publishする。publish後はnpm registryの公開versionを確認してからconsumerを更新する。
- release失敗時に同じversionを再利用しない。registry状態を確認して次の操作を決める。

## Consumer integration

- 新しい利用側では `pnpm exec mutsuna-ui-init` で `AGENTS.md` に、インストール済みの版の Mutsuna UI Guidance と Modern Web Guidance の実装前参照を設定する。利用側では公開コンポーネントとテーマを優先する。使用例とガイドの追加方法は `docs/guidance.md` を参照する。
- consumerはnpmで公開されたversionを利用する。
- local alias、local path、git dependency、`workspace:`依存をcommitしない。
- consumerのmanifestとlockfileを同じ変更で更新する。
- `^0.x.y`は次のminorを自動採用しない。minor releaseではconsumer manifestを明示更新する。
- consumerは自社管理・Trusted Publisher・provenance付きの`@mutsuna/ui`だけをrelease-age policyからpackage単位で除外できる。推移依存関係と他packageの検査は維持する。

## License

- MIT Licenseを維持する。
- upstreamの著作権表示とライセンス本文を削除しない。
- 新しいasset、font、icon、移植codeを追加するときは再配布条件を確認する。

## 連結コントロールの枠線

- 複数の入力・ボタンを隙間なく連結する部品は `ButtonGroup` を使い、角丸・境界の重なり・focus時の重なり順を個別実装しない。
- 独自の操作要素を直接入れる場合は `data-slot` を付け、四辺の1px枠線を保持する。非表示フォーム入力や補助テキストには連結用の `data-slot` を付けない。
- `border-l-0` / `border-r-0` / `border-t-0` / `border-b-0` で操作要素の枠線を削除しない。全体で1つの枠を持つ `InputGroup` の内側入力は別の構造として扱う。
- 新しい連結部品のブラウザテストでは、非表示フォーム要素を含む構成で通常時の境界が1pxだけ重なることと、キーボードfocus時の四辺・重なり順を確認する。
