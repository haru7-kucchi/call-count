# Call-Count

テレアポ営業専用のワンタッチ記録・集計アプリ（React + TypeScript + Vite / PWA）。

電話を切った直後に結果ボタンを1回押すだけで記録が完了します。データは端末のLocalStorageに保存され、オフラインでも動作します。

## 起動方法

```bash
npm install
npm run dev        # 開発サーバー（http://localhost:5173、同一LANの端末からもアクセス可）
npm run build      # 本番ビルド（dist/ に出力。Service Worker も生成）
npm run preview    # ビルド結果の確認（http://localhost:4173）
npm test           # ユニットテスト（集計・保存・日付・CSV）
```

## 機能

- 6種類の結果ボタン（不在 / 話を聞いてくれた / 即断り / 担当者不在 / 資料送付 / アポイント獲得）
- 本日の架電数・接続率・アポ数・接続数・アポ率を自動計算
  - 接続数 = 話を聞いてくれた + 即断り + 資料送付 + アポイント獲得
- 取り消し（当日の操作を新しい順に何度でも）
- 日付が変わると自動で当日の集計へ切替（0:00 / アプリ復帰時に判定）
- 履歴：日別（月ごと）・月別の集計、各日の内訳
- CSV出力（日別 / 月別、Excel対応のBOM付きUTF-8）
- CSV取り込み（日別CSV。同じ日付は上書き、他の日付は保持。端末間のデータ移行に使用）
- 記録の削除（履歴の日別で各日を開いて「この日の記録を削除」、または「すべての記録を削除」。確認あり・元に戻せない）

## データ

- LocalStorage キー `call-count:v1` に日付ごとの件数を保存
- データは端末・ブラウザごとに保存されます。Safariの「履歴とWebサイトデータを消去」で消えるため、定期的なCSV出力を推奨します

## ディレクトリ

```
src/
  lib/        集計・保存・日付・CSV（純粋関数とテスト）
  hooks/      useToday（日付切替）, useCallData（保存・Undo）
  components/ MainScreen, RecordButton, HistoryScreen
public/       アイコン（`npm run icons` で logo.svg から再生成）
```
