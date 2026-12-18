# 黃書俊的個人網站

個人簡歷、作品集與技術筆記，使用 HTML、CSS 與 JavaScript 製作，可直接由 GitHub Pages 提供網頁。

| 檔案或目錄 | 用途 |
| --- | --- |
| `index.html`、`index.en.html` | 中英文首頁 |
| `resume/index.html`、`resume/index.en.html` | 中英文簡歷 |
| `portfolio/index.html`、`portfolio/index.en.html` | 中英文作品集 |
| `notes/index.html`、`notes/index.en.html` | 中英文筆記索引 |
| `assets/css/site.css` | 共用樣式 |
| `assets/js/site-menu.js` | 浮動選單的拖移、位置保存與關閉操作 |
| `assets/js/site-motion.js` | 簡歷、作品集和筆記的捲動進場動畫 |
| `assets/data/site-qa-index.json` | 網站問答的來源段落與語意索引 |
| `assets/js/home-animation.js` | 首頁的 3D 晶片動畫 |
| `assets/js/vendor/three-r187.js` | 已打包的 Three.js r187 與同資料夾的 MIT 授權檔 |
| `assets/images/` | 網站共用圖片 |
| `.nojekyll` | 讓 GitHub Pages 直接發布靜態檔案 |

## 在本機預覽

基本頁面可直接用瀏覽器開啟根目錄的 `index.html`。要預覽首頁的 3D 動畫，請在倉庫根目錄執行以下指令，再用支援 WebGL 2 的瀏覽器開啟 [http://localhost:8000/](http://localhost:8000/)。

```sh
python -m http.server 8000
```

## 新增頁面

1. 在根目錄新增資料夾，例如 `projects/`，並在其中建立中文版 `index.html` 與英文版 `index.en.html`。可從簡歷的中英文頁面複製頁首、浮動選單和頁尾。
2. 從子頁載入與其他頁面相同版本的 `../assets/css/site.css` 與 `../assets/js/site-menu.js`。修改這兩個共用檔案後，請同步更新各頁資源連結中的 `v`，讓瀏覽器下載新版。
3. 在各頁的浮動選單加入對應語言的連結，例如從英文首頁連到 `./projects/index.en.html`。將 `aria-current="page"` 留給目前頁面的連結，並在兩個版本的語言選項和 `rel="alternate"` 各自連回同一頁的另一種語言。

新增筆記時，在 `notes/index.html` 的筆記列表加入一筆。站內文章可各自放在 `notes/` 底下的獨立資料夾，例如 `notes/freertos/index.html`。

## 更新問答索引

修改簡歷、作品集或外連筆記後，可從倉庫根目錄重新產生索引。腳本讀取中英文站內頁面，以及筆記頁所連結的公開 GitHub Markdown 和 HackMD 文章。

```sh
npm --prefix scripts ci
npm --prefix scripts run build:qa
```

瀏覽器在開啟問答時載入 [Transformers.js](https://huggingface.co/docs/transformers.js) 與 [中英文 MiniLM 句向量模型](https://huggingface.co/CheezOne/paraphrase-multilingual-MiniLM-L12-v2-zh-ja-ko-en)，在裝置上比對問題並顯示原文與來源連結。

## GitHub Pages

此網站可從 `main` 分支的 `/(root)` 發布。在 GitHub 倉庫的 **Settings → Pages** 設定 **Deploy from a branch**，選擇 `main` 與 `/(root)` 後儲存。網站連結一律使用相對路徑，可在 GitHub Pages 的 `/personal-WEB/` 路徑與本機使用。
