# 🧾 Split Bill

[![CI](https://github.com/shunichi19990314-oss/split-bill/actions/workflows/ci.yml/badge.svg)](https://github.com/shunichi19990314-oss/split-bill/actions/workflows/ci.yml)
[![Live demo](https://img.shields.io/badge/demo-live-brightgreen)](https://shunichi19990314-oss.github.io/split-bill/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**Split group expenses fairly in your browser — no sign-up, no install, no server.**

Open the page, add the people in your group, add each expense with who paid, and Split Bill works out the simplest **who-pays-whom** plan. Perfect for trips with friends, shared dinners, flatmates, and group gifts.

🔗 **Live demo:** https://shunichi19990314-oss.github.io/split-bill/

## Features

- 👥 Add people, add expenses (title, amount, payer, who shares it)
- ⚖️ Automatic balances — see at a glance who gets money back and who owes
- 🔀 Minimal settlement plan — the fewest possible transfers to settle everyone
- 💱 Currency switch (USD / EUR / GBP / JPY / KRW)
- 🌐 English UI with a 日本語 toggle
- 📱 Mobile-friendly layout — works from a phone browser in seconds
- 💾 Data saved on your device (localStorage) — it survives reloads
- 📤 Export your data as JSON or CSV
- 🔒 **Privacy first:** no account, no tracking, no network requests. Your data never leaves your device.

## How it works

1. Add the people in your group.
2. Add an expense: what it was, how much, who paid, and who shares it.
3. Balances and the settlement plan update instantly.

Splitting is exact: amounts are handled in integer cents, and any remainder cents are distributed one each so the shares always add up to the total.

## Run locally

Just open `index.html` in a browser — there are no dependencies and no build step.

```sh
node --test tests/*.test.js   # run the unit tests
```

## Tech

- Zero dependencies, plain HTML + CSS + JavaScript
- `split.js` — pure settlement logic (balances + minimal transfer plan), shared by the app and the tests
- `app.js` — UI + localStorage persistence
- Tests: Node's built-in `node:test`

## License

MIT — see [LICENSE](LICENSE).

---

## 日本語の説明

**グループの出費をブラウザだけで公平に割り勘できるツールです。登録不要・インストール不要・サーバー不要。**

旅行・飲み会・ルームシェア・グループギフトなどで「誰が誰にいくら払えば全員精算できるか」を自動で計算します。

### 使い方

1. メンバーを追加する
2. 出費を追加する（内容・金額・支払った人・割り勘する人）
3. 残高と「誰が誰に払うか」のプランが自動で表示される

### 特徴

- 金額は整数セントで扱うため、割り勘の端数も正確（余りは1セントずつ配分）
- データはブラウザ内（localStorage）にだけ保存され、外部送信されません
- 通貨切替（USD / EUR / GBP / JPY / KRW）、日本語UIへの切替あり
- JSON / CSV エクスポート対応
- スマホのブラウザでそのまま使えます

### ローカルでの実行

`index.html` をブラウザで開くだけで動きます。依存関係もビルドも不要です。

```sh
node --test tests/*.test.js   # ユニットテストの実行
```
