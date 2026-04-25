# リリース手順

GitHub Releases にビルド済みバイナリを配布する手順。`electron-builder` の publish 機能で、下書き Release を自動作成する。

## 初回セットアップ

### 1. `package.json` のプレースホルダを埋める

`build.publish` を実際の GitHub リポジトリ情報に書き換える:

```json
"publish": {
  "provider": "github",
  "owner": "<GITHUB_OWNER>",   // GitHub のユーザー名 or organization 名
  "repo": "<GITHUB_REPO>"      // リポジトリ名（例: mdb-viewer）
}
```

### 2. GitHub Personal Access Token (PAT) を発行

1. https://github.com/settings/tokens → 「Generate new token (classic)」
2. スコープに **`repo`** を付与（プライベートリポジトリでないなら `public_repo` だけで可）
3. 発行されたトークンを安全な場所に控える

### 3. シェル環境にトークンを登録

`~/.zshrc` に以下を追記し `source ~/.zshrc`（毎回 `export` するなら不要）:

```bash
export GH_TOKEN="ghp_xxxxxxxxxxxxxxxxxxxxxxxx"
```

> `GITHUB_TOKEN` ではなく `GH_TOKEN` を使うこと（`electron-builder` の規約）。

## リリース手順

### 1. バージョンを上げる

```bash
npm version patch     # 0.1.0 → 0.1.1（バグ修正）
npm version minor     # 0.1.0 → 0.2.0（機能追加）
npm version major     # 0.1.0 → 1.0.0（破壊的変更）
```

`npm version` は `package.json` を書き換えた上で `git commit` と `git tag` も自動作成する。

### 2. ビルド & アップロード

OS ごとにバイナリを作る必要があるため、各 OS 上で対応するコマンドを実行する。

| OS | コマンド | 生成物 |
|----|---------|--------|
| macOS | `npm run release` | `.dmg`, `.zip` |
| Windows | `npm run release:win` | `.exe` (NSIS インストーラ) |
| Linux | `npm run release:linux` | `.AppImage`, `.deb` |

→ 同じバージョンタグの **下書き Release** に自動で添付される（複数 OS で実行しても同じ Release にまとまる）。

### 3. GitHub で Release を確認・公開

1. https://github.com/<GITHUB_OWNER>/<GITHUB_REPO>/releases を開く
2. 該当バージョンの下書き Release を編集
3. リリースノート（変更点）を記入
4. 「Publish release」ボタンで公開

### 4. タグを push

`npm version` で作られたタグをリモートに送る:

```bash
git push origin master
git push origin --tags
```

## トラブルシューティング

### `Error: GitHub Personal Access Token is not set`

`GH_TOKEN` が環境変数にセットされていない。`echo $GH_TOKEN` で確認。

### `HttpError: 404 Not Found`

`build.publish.owner` / `repo` がリポジトリ名と一致していない、または PAT のスコープ不足。

### macOS で「開発元を確認できません」警告が出る

コード署名・公証していないため。配布先のユーザーには **右クリック → 開く** で起動するよう案内する。正式に解消したい場合は Apple Developer Program 加入が必要。

## 参考

- electron-builder publish: https://www.electron.build/configuration/publish
- GitHub Releases: https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases
