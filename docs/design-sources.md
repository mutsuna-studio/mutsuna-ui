# 参照監査と反映先

[デザインガイド](./design-guidance.md) · [用途別の設計手順](./design-playbooks.md)

依頼で指定された10リポジトリのREADME・スキル本文・関連資料を固定版で確認した。短縮URLの紹介文、スター数、以前の試作の出来は採用の根拠にしない。以降は各資料から移せる判断と検査をセットで示し、どのガイドで手順を実行できるかを記録する。特定のツールを動かすコマンド、テンプレート、データ集は再配布しないが、そこにある設計上の目的や検査は、移せる場合は残す。

汎用の原則、特定用途の要件、作風・ツールの選択を別に扱った。例えば、本文と操作は狭いWeb画面でも折り返せる設計にするが、固定比率で投影するスライドは一枚の構図を維持する。情報量を減らす場合も、飾りや重複を消すのと、データの意味や経路を決める条件を消すのでは結果が違う。衝突の解決順は共通ガイドの「判断が衝突したら」を参照する。

`design-*` は `pnpm exec mutsuna-ui-guide retrieve <ID>` で取得できる。

## 01 Hallmark

[README](https://github.com/Nutlope/hallmark/blob/04977e15f3dfd6ee4b74c887dac3eb52665d6c92/README.md) · [中核のスキル](https://github.com/Nutlope/hallmark/blob/04977e15f3dfd6ee4b74c887dac3eb52665d6c92/skills/hallmark/SKILL.md) · [画面の仕事と構成](https://github.com/Nutlope/hallmark/blob/04977e15f3dfd6ee4b74c887dac3eb52665d6c92/skills/hallmark/references/anatomy.md) · [構成パターン](https://github.com/Nutlope/hallmark/blob/04977e15f3dfd6ee4b74c887dac3eb52665d6c92/skills/hallmark/references/macrostructures.md) · [仕上げ](https://github.com/Nutlope/hallmark/blob/04977e15f3dfd6ee4b74c887dac3eb52665d6c92/skills/hallmark/references/craft.md) · [応答と状態](https://github.com/Nutlope/hallmark/blob/04977e15f3dfd6ee4b74c887dac3eb52665d6c92/skills/hallmark/references/interaction-and-states.md) · [対応幅](https://github.com/Nutlope/hallmark/blob/04977e15f3dfd6ee4b74c887dac3eb52665d6c92/skills/hallmark/references/responsive.md) · [検査項目](https://github.com/Nutlope/hallmark/blob/04977e15f3dfd6ee4b74c887dac3eb52665d6c92/skills/hallmark/references/gates.md)

- **ページの目的・構成** → `design-guidance`・`design-landing`。仕事内容から画面の構造を選び、ブランドに根拠を持たせ、提供された事実と未確定の内容を分ける。構成や表現の候補は目的・密度・素材で選び、定型のカード列やCTAの積み上げを既定にしない。
- **色・文字・面・余白・画像・文言** → `design-layout`・`design-polish`・`design-copy`。役割付きトークン、面の段差、装飾の除去、文字・画像の読みやすさ、架空の実績や未接続フォームの成功表示を避ける。
- **状態・フォーカス・動き・検証** → `design-interaction`・`design-review`・`design-scroll`。状態の網羅、動きを止められる静止版、致命的な問題と表現上の好みの区別、実画面と独立した視点での検査。
- **採用した検査。** `design-copy` ではゲート54・66・69の趣旨を、見出し前の小文や重複を個別に消し、必要な意味が失われるか調べる手順にした。`design-review` では冒頭と全体を別に検査し、必要な画像が入っていない場合は撮り直す。作成意図を知らないものとして画面を読み、直した結果も原条件で確かめる。 [文章と仕上げのゲート](https://github.com/Nutlope/hallmark/blob/04977e15f3dfd6ee4b74c887dac3eb52665d6c92/skills/hallmark/references/gates.md#5-finish-checks-and-judged-clauses) · [仕上げのレビュー](https://github.com/Nutlope/hallmark/blob/04977e15f3dfd6ee4b74c887dac3eb52665d6c92/skills/hallmark/references/review-finish.md)
- テーマ集固有の色相禁止、余白・文字の数値、マーケティング向けのヒーロー配置、CSSスタンプ、テンプレート・素材・検査スクリプトは共通仕様にしない。固定数値の理由を用途側の判断に置き換えた。

## 02 UI/UX Pro Max

[README](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/6bebbb93e759b849b259e86804f1b281aacd3ddc/README.md) · [中核のスキル](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/6bebbb93e759b849b259e86804f1b281aacd3ddc/.claude/skills/ui-ux-pro-max/SKILL.md) · [10分野のUX指針](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/6bebbb93e759b849b259e86804f1b281aacd3ddc/.claude/skills/ui-ux-pro-max/references/quick-reference.md) · [納品前の検査](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/6bebbb93e759b849b259e86804f1b281aacd3ddc/.claude/skills/ui-ux-pro-max/references/pro-rules.md) · [トークンと部品仕様](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/6bebbb93e759b849b259e86804f1b281aacd3ddc/.claude/skills/design-system/SKILL.md) · [制作分野の振り分け](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/6bebbb93e759b849b259e86804f1b281aacd3ddc/.claude/skills/design/SKILL.md) · [スタイル実装](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/6bebbb93e759b849b259e86804f1b281aacd3ddc/.claude/skills/ui-styling/SKILL.md)

- **Accessibility／Touch & Interaction** → `design-interaction`・`design-review`。フォーカス、状態の読み上げ、タップ範囲、入力手段とシステムのジェスチャー、ラベルと代替操作。
- **Performance／Style Selection／Layout & Responsive** → `design-performance`・`design-layout`・`design-guidance`。素材の読込、低速時の動作、用途・端末・密度に合った体系、チップの折り返し、幅・セーフエリア・固定UI。
- **Typography & Color／Animation** → `design-polish`・`design-interaction`。数値と文字階層、意味色、ダーク時の確認、操作を妨げない動きと中断・再開。
- **Forms & Feedback／Navigation／Charts & Data** → `design-form`・`design-list`・`design-interaction`・`design-data`。状態と回復、現在地や戻る・条件復元、表とチャートの選び方や代替手段。
- **Brand・Design System・UI Styling・制作分野の振り分け** → `design-system`・`design-assets`・`design-slides`。共通規則と画面例外、原始／意味／部品トークン、公開部品、用途・比率・言葉遣い・承認済み素材。
- **採用した検査。** `design-interaction`・`design-stress` で押下・キーボード・ドラッグの代替・読み上げ・該当するクライアント環境を実際に切り替える。動的な件数は対象を失わず報告する。`design-data` は条件変更と元データを突き合わせ、`design-system` で正本とページ例外を別々に照合する。a11y・操作への影響を装飾より優先する。
- 検索用のデータ集は方向を探す候補であって、現行テーマを生成済み配色で置き換えない。ネイティブの単位や特定スタックの選択、固定の件数・時間、外部生成ツールの操作はMutsuna UIの共通ルールにしない。

## 03 Taste Skill

[README](https://github.com/Leonxlnx/taste-skill/blob/952435f63acece7d2fcb4b4d3c1786c1c43603e0/README.md) · [中核のスキル](https://github.com/Leonxlnx/taste-skill/blob/952435f63acece7d2fcb4b4d3c1786c1c43603e0/skills/taste-skill/SKILL.md) · [レイアウト](https://github.com/Leonxlnx/taste-skill/blob/952435f63acece7d2fcb4b4d3c1786c1c43603e0/skills/taste-skill/references/layout-v4.md) · [色・文字・操作](https://github.com/Leonxlnx/taste-skill/blob/952435f63acece7d2fcb4b4d3c1786c1c43603e0/skills/taste-skill/references/system.md) · [文言](https://github.com/Leonxlnx/taste-skill/blob/952435f63acece7d2fcb4b4d3c1786c1c43603e0/skills/taste-skill/references/copy.md) · [画像と出典](https://github.com/Leonxlnx/taste-skill/blob/952435f63acece7d2fcb4b4d3c1786c1c43603e0/skills/taste-skill/references/photos.md) · [実画面の検査](https://github.com/Leonxlnx/taste-skill/blob/952435f63acece7d2fcb4b4d3c1786c1c43603e0/skills/taste-skill/references/gate.md) · [性能](https://github.com/Leonxlnx/taste-skill/blob/952435f63acece7d2fcb4b4d3c1786c1c43603e0/skills/taste-skill/references/perf.md)

- **業種・利用意図・構造** → `design-guidance`・`design-landing`。現場や実物が必要か、製品操作の図が必要かを判断し、見出しに内容を持たせ、必要な章を先に置く。定型の並びや装飾目的だけの演出は避ける。
- **グリッド・タイポグラフィ・コピー・写真／アイコン** → `design-layout`・`design-polish`・`design-copy`・`design-assets`。共通の左右基準線、実在する事実の扱い、実物と代替画像の区別、用途に合う素材。
- **レスポンシブ実測・性能・演出の静止版** → `design-review`・`design-performance`・`design-scroll`。幅や条件を揃えたブラウザ検査、手直し後の再確認、フォントの読込、レイアウトのずれ、低速時や描画失敗時の代替。
- **採用した検査。** `design-landing` では最初の表示だけと見出しだけでページを読み、提供物や次の行動が伝わるか、誇張や素材の不足がないか確認する。`design-review` では最新のビルドで実測・目視・操作を分け、発見→修正→再検証の結果と未確認を残す。英語用の語句リストではなく実際の文言を読む。
- 自動選定されたフォント・写真、特定の色の禁止、全セクションの固定高さ、シェーダーやヒーローの演出は作風・用途固有。受け入れ基準にせず、素材は配布しない。

## 04 Scroll World

[README](https://github.com/oso95/scroll-world/blob/71cc36d3bb150248ae36a2c552f9cbf88802a79c/README.md) · [中核のスキル](https://github.com/oso95/scroll-world/blob/71cc36d3bb150248ae36a2c552f9cbf88802a79c/skills/scroll-world/SKILL.md) · [素材から再生までの手順](https://github.com/oso95/scroll-world/blob/71cc36d3bb150248ae36a2c552f9cbf88802a79c/skills/scroll-world/references/pipeline.md) · [シーン設計](https://github.com/oso95/scroll-world/blob/71cc36d3bb150248ae36a2c552f9cbf88802a79c/skills/scroll-world/references/prompts.md)

- **企画・映像の連続性** → `design-scroll`。適用する目的と静止版を先に決める。カメラの動き・視点・前後フレームを場面間で揃え、短い継ぎ目から検証する。
- **実装と検証** → `design-scroll`・`design-performance`。ポスターを先に出す、端末サイズに合わせた構図と負荷、シークの滞留防止、全体を順・逆方向で確認する、セーフエリア・回転・動きの軽減時の静止表示。
- **採用した検査。** `design-scroll` では前後の実フレームで最小の継ぎ目を作ってから、順・逆・高速で動かす。縦横の実構図、ポスターと動画の切り替え、キーフレームのデコード負荷、読込失敗や動きを軽減する条件で残る情報を確認する。
- 映像生成サービス・モデル・料金・エンコード値・素材の一律使用は含めない。演出しない通常の画面へは適用しない。

## 05 Jakub’s Skills

[README](https://github.com/jakubkrehel/skills/blob/672ae44ace6aaed65b86cbb1e2fd6fbea0e79578/README.md) · [スキル一覧](https://github.com/jakubkrehel/skills/blob/672ae44ace6aaed65b86cbb1e2fd6fbea0e79578/README.md) · [レイアウト](https://github.com/jakubkrehel/skills/blob/672ae44ace6aaed65b86cbb1e2fd6fbea0e79578/skills/better-layout/SKILL.md) · [余白と幅への対応](https://github.com/jakubkrehel/skills/blob/672ae44ace6aaed65b86cbb1e2fd6fbea0e79578/skills/better-layout/spacing-and-adaptivity.md) · [文字](https://github.com/jakubkrehel/skills/blob/672ae44ace6aaed65b86cbb1e2fd6fbea0e79578/skills/better-typography/SKILL.md) · [レビュー](https://github.com/jakubkrehel/skills/blob/672ae44ace6aaed65b86cbb1e2fd6fbea0e79578/skills/better-interface/SKILL.md) · [耐性確認](https://github.com/jakubkrehel/skills/blob/672ae44ace6aaed65b86cbb1e2fd6fbea0e79578/skills/break/scenarios.md) · [案の違いを作る手順](https://github.com/jakubkrehel/skills/blob/672ae44ace6aaed65b86cbb1e2fd6fbea0e79578/skills/variant/SKILL.md)

- **better-layout／better-typography／better-colors／better-ui** → `design-layout`・`design-polish`。入れ子の合計余白、共通の基準線、内容で決まる幅、文字の階層と可読性、意味色と描画後の対比、光学調整・角丸・面の区別。
- **better-motion／better-accessibility／better-writing** → `design-interaction`・`design-form`・`design-copy`。動きの頻度・起点・中断、操作の代替、可視フォーカス・拡大・読み上げ、用語・動詞・エラー・空状態の文言。
- **better-interface／interface-review／break／state-machine** → `design-review`・`design-stress`・`design-interaction`。実画面での証拠、回帰と既存問題の切り分け、境界条件、状態の切り替え、指摘の優先順位、レビューだけのときは実装を変更しない。
- **build-design／explain-interface／variant** → `design-reference`・`design-guidance`。原本から測る、推定と実測を分ける、画面ごとの実質的に異なる案を比較する。
- **afk／upskill** → `design-guidance`・`design-system`。根拠のある提案、試作と採用の分離、同じ失敗が続くとき最も軽い仕組みで防ぎ、判断を引き継ぐ。無人作業、私的履歴の抽出、外部ツールの導入、個別レンダラーの指定は含めない。
- **採用した検査。** `design-copy` は用語の棚卸しと実画面確認を対にし、`design-stress` は入力・件数・コンテナ・状態・閲覧設定のうち適用される軸を選んで期待結果まで確認する。`design-review` は場所・条件・観測値・利用者への影響・最小の修正を一緒に記録する。 [文言を設計する手順](https://github.com/jakubkrehel/skills/blob/672ae44ace6aaed65b86cbb1e2fd6fbea0e79578/skills/better-writing/SKILL.md) · [状態の入口と再検査](https://github.com/jakubkrehel/skills/blob/672ae44ace6aaed65b86cbb1e2fd6fbea0e79578/skills/state-machine/SKILL.md)

## 06 Frontend Slides

[README](https://github.com/zarazhangrui/frontend-slides/blob/9906a34d640d2111f724544cbc50f7f130569ae1/README.md) · [中核のスキル](https://github.com/zarazhangrui/frontend-slides/blob/9906a34d640d2111f724544cbc50f7f130569ae1/SKILL.md) · [表現候補](https://github.com/zarazhangrui/frontend-slides/blob/9906a34d640d2111f724544cbc50f7f130569ae1/STYLE_PRESETS.md) · [動き](https://github.com/zarazhangrui/frontend-slides/blob/9906a34d640d2111f724544cbc50f7f130569ae1/animation-patterns.md) · [スライドの構造](https://github.com/zarazhangrui/frontend-slides/blob/9906a34d640d2111f724544cbc50f7f130569ae1/html-template.md)

- **要件・密度・表現の探索** → `design-slides`・`design-guidance`。話す資料と読む資料、読者と利用時の画面、素材を構成に反映し、異なる方向を小さい見本で比較する。
- **レイアウト・変換・操作・納品** → `design-slides`。投影時の比率、はみ出し時の分割、原本の順序と素材、ページ送りと動きの軽減、静止版で何が残るか。固定ステージを通常のWeb画面へ持ち込まない。
- **採用した検査。** `design-slides` では表紙だけでなく最も内容の濃いスライドを使い、同じ素材で表現案を比べる。固定ステージは違う比率にも納め、最小表示と実際の書き出しを全ページで確認する。変換時は原本の順序、メディア、必要な発表者ノートが保たれたか照合する。
- ボールドテンプレート・フォント・画像・配布や変換のスクリプトは組み込まない。実際の画像の読みやすさと納品先で判断する。

## 07 Diagram Design

[README](https://github.com/cathrynlavery/diagram-design/blob/8a6398c954b61fd98e0a7cfbd4f384ec10e1b7d6/README.md) · [中核のスキルと54種の選び方](https://github.com/cathrynlavery/diagram-design/blob/8a6398c954b61fd98e0a7cfbd4f384ec10e1b7d6/skills/diagram-design/SKILL.md) · [意味の型](https://github.com/cathrynlavery/diagram-design/blob/8a6398c954b61fd98e0a7cfbd4f384ec10e1b7d6/skills/diagram-design/references/semantic-patterns.md) · [密度と間隔](https://github.com/cathrynlavery/diagram-design/blob/8a6398c954b61fd98e0a7cfbd4f384ec10e1b7d6/skills/diagram-design/references/layout-budget.md) · [表現と役割](https://github.com/cathrynlavery/diagram-design/blob/8a6398c954b61fd98e0a7cfbd4f384ec10e1b7d6/skills/diagram-design/references/style-guide.md) · [変換・出力仕様](https://github.com/cathrynlavery/diagram-design/blob/8a6398c954b61fd98e0a7cfbd4f384ec10e1b7d6/skills/diagram-design/references/output-spec.md) · [動き](https://github.com/cathrynlavery/diagram-design/blob/8a6398c954b61fd98e0a7cfbd4f384ec10e1b7d6/skills/diagram-design/references/animation.md)

- **形を決める前の意味整理** → `design-diagrams`・`design-data`。文章・表との使い分け、図の目的、動作を表す型と配置の型、対象者・要約度・出力先。
- **図の描画と確認** → `design-diagrams`。配線とラベルが別の説明をしないこと、線と箱の混線防止、要素を減らす・分ける手順、凡例、テキスト代替、狭い幅と出力後の検査。変換時の変更点・未再現も残す。
- **採用した検査。** `design-diagrams` では読者の問いと図法を先に決め、経路を追い、ノードや線を一つ外しても同じ意味かを確認する。必要な関係は消さず、ノード・線・ラベルの密集は概要と詳細へ分ける。配置先のサイズと出力結果で同じ関係を追えるところまで検査する。
- 54種のテンプレートや専用トークン、固定の要素数・色・SVG記法は再配布しない。どの型を使うかは原典の選択表を参照し、同じ目的に表が勝るなら図にしない。

## 08 Archify

[README](https://github.com/tt-a1i/archify/blob/3dccf81688933b5a019b2487c806ccf2c54e840b/README.md) · [中核のスキル](https://github.com/tt-a1i/archify/blob/3dccf81688933b5a019b2487c806ccf2c54e840b/archify/SKILL.md) · [構成と根拠](https://github.com/tt-a1i/archify/blob/3dccf81688933b5a019b2487c806ccf2c54e840b/archify/references/authoring-defaults.md) · [説明資料](https://github.com/tt-a1i/archify/blob/3dccf81688933b5a019b2487c806ccf2c54e840b/archify/references/explainer-authoring.md) · [リポジトリの証拠](https://github.com/tt-a1i/archify/blob/3dccf81688933b5a019b2487c806ccf2c54e840b/archify/references/repository-authoring.md) · [納品と実画面検査](https://github.com/tt-a1i/archify/blob/3dccf81688933b5a019b2487c806ccf2c54e840b/archify/references/delivery-contract.md) · [変更レビュー](https://github.com/tt-a1i/archify/blob/3dccf81688933b5a019b2487c806ccf2c54e840b/archify-pr/SKILL.md)

- **読者が確認できる説明** → `design-diagrams`・`design-data`・`design-review`。結論から分解し、問いごとに図・表・文章・手順を選ぶ。単位・算出根拠・条件を近くに置く。
- **アーキテクチャ・PRの説明** → `design-diagrams`・`design-reference`。出典を対象の版に固定し、責任と関係と条件を実コードで確かめる。主経路、実際の境界、分岐と戻りを描き、変更前後は比較可能な条件で示す。
- **見える成果を検査する** → `design-review`・`design-assets`。候補の検証失敗と最後に確認済みの版を区別し、読み取れない情報や実際に動かない箇所を曖昧にしない。実際の画面で説明する映像に応用する。
- **採用した検査。** `design-diagrams` で実装や設定の根拠と実際の経路を照合し、条件や例外が適切な線・箱に付いているかを確認する。差分は同じ基準で追い、変更部分だけでなく消えてはいけない接続も検査する。`design-review` では証拠の版を固定し、自動計測と人が読めたかを別に記録する。
- HTMLビューアのスキーマ・特定クラウド・PRへの自動添付・独自CLIは取り込まない。コードの引用・添付・公開はその仕事の権限に従う。

## 09 AI Website Cloner

[README](https://github.com/JCodesMore/ai-website-cloner-template/blob/14085f8ba2a15b5e7f509c78dfc4017dbbfced6d/README.md) · [中核のスキル](https://github.com/JCodesMore/ai-website-cloner-template/blob/14085f8ba2a15b5e7f509c78dfc4017dbbfced6d/.agents/skills/clone-website/SKILL.md) · [観測手順](https://github.com/JCodesMore/ai-website-cloner-template/blob/14085f8ba2a15b5e7f509c78dfc4017dbbfced6d/.agents/skills/clone-website/references/inspection-guide.md) · [動きの比較](https://github.com/JCodesMore/ai-website-cloner-template/blob/14085f8ba2a15b5e7f509c78dfc4017dbbfced6d/.agents/skills/clone-website/references/framer-and-motion.md)

- **測定と比較** → `design-reference`・`design-review`。参照とローカルのルート対応、同一条件の撮影、デスクトップ・モバイル・広い幅、切り替わる状態、実入力での動き、実測と推定の区別、差分の修正後に再確認する順序。
- **素材と操作の照合** → `design-reference`・`design-polish`。資産の対応、文字や切り抜き、複数の層、素材の失敗、リンク先・状態・読み順を確かめ、権利と既存スタックに合わせる。
- **採用した検査。** `design-reference` で「入力→見える結果」を測ってから作り、同じ画面幅・スクロール位置・状態に揃えて比較する。ルートの対応、固有の素材、フォント、切り抜きの境界を分けて測る。ホイール・タッチ・キーの実入力と既存ルートを確認し、違いを報告する。
- 許諾のない素材や文章の複写、サイトの一括再現、テンプレートの導入、他スタックへの置き換えは既定にしない。

## 10 Google Stitch Skills

[README](https://github.com/google-labs-code/stitch-skills/blob/15545974e710467808243266def9f8e6184a3678/README.md) · [スキル一覧](https://github.com/google-labs-code/stitch-skills/blob/15545974e710467808243266def9f8e6184a3678/README.md) · [画面の生成指示](https://github.com/google-labs-code/stitch-skills/blob/15545974e710467808243266def9f8e6184a3678/plugins/stitch-design/skills/generate-design/SKILL.md) · [設計の抽出](https://github.com/google-labs-code/stitch-skills/blob/15545974e710467808243266def9f8e6184a3678/plugins/stitch-design/skills/extract-design-md/SKILL.md) · [Svelteの調査箇所](https://github.com/google-labs-code/stitch-skills/blob/15545974e710467808243266def9f8e6184a3678/plugins/stitch-design/skills/extract-design-md/references/svelte.md) · [共通設計文書](https://github.com/google-labs-code/stitch-skills/blob/15545974e710467808243266def9f8e6184a3678/plugins/stitch-utilities/skills/design-md/SKILL.md) · [サイト仕様と導線](https://github.com/google-labs-code/stitch-skills/blob/15545974e710467808243266def9f8e6184a3678/plugins/stitch-utilities/skills/site-md/SKILL.md) · [検証と引き継ぎ](https://github.com/google-labs-code/stitch-skills/blob/15545974e710467808243266def9f8e6184a3678/plugins/stitch-utilities/skills/stitch-loop/SKILL.md)

- **設計側の6系統** → `design-system`・`design-reference`・`design-guidance`。コードからの再観察、実画面ベースのスナップショット、設計抽出、前提と画面構成を明示した生成、共通テーマ適用、素材管理。可搬な部分だけを保持し、取得・外部アップロードは手順化しない。
- **実装側の5系統** → `design-system`・`design-data`・`design-assets`。画面から部品へ分解し、トークン・意味・状態を対応付ける。ダッシュボードはデータから考え、動画は操作と章を追う。React／React Native／Vite固有のコード、Web3固有の接続やRemotionの導入は入れない。
- **設計補助の5系統** → `design-system`・`design-guidance`・`design-review`。設計の意図と値の役割を記録する、曖昧な依頼を読者・動作・状態・密度の言葉にする、目的と導線を残す、検証して次に渡す、具体的なアンチパターンを定義する。StitchプロジェクトIDや生成済み見た目より、製品の正本を優先する。
- **採用した検査。** `design-system` では設計文書の意図と実装・トークン・描画結果を紐付け、共通設定を上書きせず画面差分を記録する。`design-guidance` の設計メモは目的、利用者、画面、状態、確かめ方を先に揃え、`design-review` から残る作業と証拠を次の担当へ渡す。 [設計文書の章立て](https://github.com/google-labs-code/stitch-skills/blob/15545974e710467808243266def9f8e6184a3678/plugins/stitch-utilities/skills/taste-design/SKILL.md) · [実装と引き渡し](https://github.com/google-labs-code/stitch-skills/blob/15545974e710467808243266def9f8e6184a3678/plugins/stitch-utilities/skills/stitch-loop/SKILL.md)
