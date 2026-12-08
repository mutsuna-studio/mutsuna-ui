# shadcn-svelte 1.8.2 の差分確認

追跡中の `nova` を [1.5.0 から 1.8.2](https://github.com/huntabyte/shadcn-svelte/compare/5a8a880a1813bc4a84588f29b6f5ac6c1e6fdf50...23daf0e26e65e247e49a18b9757b19c4f95437e0) まで比較し、Mutsuna UI の既存実装と照合した。旧候補32件のうち29件にソース差分があり、Collapsible と Label は依存メタデータのみの変更だった。Form は上流の `nova/form.json` がなくなっている。初回候補にない Drawer と、補助項目の `is-mobile` も確認した。

| 対象 | 判断 |
| --- | --- |
| Calendar | 選択中の年・月が候補外のときでも描画し、実在する候補をキーボードで選べるようにした。公開の年月入力のない RangeCalendar と、すでに直接 import に移行済みの循環依存修正は対象外。 |
| Input | ファイル入力に限り `FileList \| null` を許可する。 |
| Select | Item が明示ラベルを Bits UI に渡し、非検索型の Trigger に `SelectValue` を置けるようにした。SSR 時点からの選択ラベル表示や閉じた状態でのキー検索には Root に `items` も渡す。開いた状態でのキー検索は表示テキストを使う既存挙動のままにする。 |
| DropdownMenu / Popover | Bits UI の配置に合わせた拡大・縮小の基点と、長いメニューの高さ制約を反映した。サブメニューは親の Portal 設定を既定で引き継ぎ、親のスクロール領域から切り離して表示する。既存のチェック・ラジオ項目の閉じ方や、論理方向のアニメーションは維持する。 |
| Breadcrumb / Select / DropdownMenu / Sidebar | 既存の RTL 未対応箇所を補い、Sidebar のホバー表示アクションは `aria-expanded` でも開いている間は表示する。Sidebar の横幅・プレビューの挙動は変更しない。 |
| Field / Checkbox / Switch | カード型の Field ラベル全体に、キーボードフォーカスを表示する。FieldError は未定義の項目を受け入れ、エラーメッセージがなければ空の alert を出さない。各操作部品のフォーカス表示と既存の `FieldTitle` の `data-slot` は維持する。 |
| Drawer / Dialog / Sheet / Tooltip | Drawer の上下左右配置と Dialog の循環依存対策は対応済み。Sheet は既存の物理方向とアニメーションが一致している。Tooltip は矢印を表示しないため、上流の矢印修正は対象外。 |
| Alert / AlertDialog / Avatar / Badge / Button / ButtonGroup / Card / Empty / InputGroup / Separator / Skeleton / Slider / Sonner / Table / Tabs / Textarea | 上流のクラス順・デフォルトの見た目や操作は一括で置き換えない。特に ButtonGroup は非表示要素と枠線、Sonner は通知の構造と進捗表示、Table は展開ボタンの種類を問わない行着色に影響する。 |
| Collapsible / Label / Form / is-mobile | Collapsible と Label は実装差分なし。Form は Mutsuna UI の SvelteKit と汎用の境界を維持する。補助項目の `is-mobile` は実装差分なし。 |

### 追加で取り込んだ依存差分

- テーマ CSS の依存を `shadcn-svelte` 1.8.2 に更新した。既存の `MessageScroller` は、下に続きがある間だけ [下端のフェード](https://www.shadcn-svelte.com/docs/utils/scroll-fade) を使う。利用側の CSS 圧縮で `animation-timeline` が短縮記法にまとめられると Chromium で無効になるため、テーマの専用ルールで両者を分離する。スクロール駆動アニメーションに対応しない環境や、動きを減らす設定、強制カラーではフェードを省略する。ネイティブのスクロール操作は変えない。
- `svelte-sonner` 1.2.3 を採用した。通知を一度に追加してから途中の通知を閉じても並びを保ち、既存のコピー操作と残り時間表示を維持する。Reserve が独自に保証する「同じ高さの再計測で状態を書き換えない」挙動は上流版にはない。Reserve の移行では、古い位置の修正を外し、同一計測値に対するガードだけを 1.2.3 へ移植する。
- [Bits UI 2.20.0](https://github.com/huntabyte/bits-ui/releases/tag/bits-ui%402.20.0) を採用した。無効な fieldset 内の Select と DropdownMenu が開かないこと、ポインター押下を伴わない click で有効な Select が開くことを確認対象とする。通常の Select にも `combobox` ロールが付くため、支援技術やロール指定のテストからの探し方が変わる。

現在追跡していない新規コンポーネントは追加せず、1.5.0 のレビュー候補も保持する。同期スクリプトを再開するには、初回レビューの処理とは別に、1.8.2 で取得できない Form の扱いを決める必要がある。
