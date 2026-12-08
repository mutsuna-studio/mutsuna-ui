# Storybook 日本郵便番号データ

[日本郵便の町域別郵便番号データ（UTF-8）](https://www.post.japanpost.jp/service/search/zipcode/download/utf-zip.html) から、郵便番号・都道府県・市区町村・町域のみを抽出しています。収録元は `utf_ken_all.zip`（CSV の ZIP 内更新日 2026-11-24、SHA-256 `a091fca4727f031abdf17235f6835984de6e4a8f14b053e9c5424d6aa1108cf4`）です。[日本郵便は郵便番号データについて著作権を主張していません。](https://www.post.japanpost.jp/service/search/zipcode/download/utf-readme.html)

Storybook のみで使用し、npm パッケージには含めません。先頭1桁で分割した同一オリジンのデータを読み込み、7桁の照会と候補の絞り込みはブラウザ内で行います。大口事業所の個別番号はこの町域別データの対象外です。

更新時は日本郵便の公式ページから ZIP を取得し、リポジトリのルートで `python3 scripts/generate-storybook-postal-data.py /path/to/utf_ken_all.zip` を実行してください。上記の版情報も更新してください。
