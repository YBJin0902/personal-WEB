# 黃書俊的個人網站

個人簡歷與技術筆記，使用 HTML 和 CSS 製作，可直接由 GitHub Pages 提供網頁。

| 檔案或目錄 | 用途 |
| --- | --- |
| `index.html` | 首頁與簡短自介 |
| `resume/index.html` | 簡歷與專案 |
| `notes/index.html` | 筆記索引 |
| `assets/css/site.css` | 共用樣式 |
| `assets/images/` | 網站共用圖片 |
| `.nojekyll` | 讓 GitHub Pages 直接發布靜態檔案 |

## 在本機預覽

直接用瀏覽器開啟根目錄的 `index.html`。如需用 HTTP 預覽，在倉庫根目錄執行以下指令，再開啟 [http://localhost:8000/](http://localhost:8000/)。

```sh
python -m http.server 8000
```

## 新增頁面

1. 在根目錄新增資料夾，例如 `projects/`，並在其中建立 `index.html`。可從 `resume/index.html` 複製頁首、導覽和頁尾，再改成新頁面的內容。
2. 從子頁使用 `../assets/css/site.css` 載入共用樣式。只在該頁使用的圖片可放進該頁自己的資料夾。
3. 在各頁的頁首導覽加入新頁面連結。首頁使用 `./projects/index.html`，其他子頁使用 `../projects/index.html`。把 `aria-current="page"` 留給該頁自己的連結。

新增筆記時，在 `notes/index.html` 的筆記列表加入一筆。站內文章可各自放在 `notes/` 底下的獨立資料夾，例如 `notes/freertos/index.html`。

## GitHub Pages

此網站可從 `main` 分支的 `/(root)` 發布。在 GitHub 倉庫的 **Settings → Pages** 設定 **Deploy from a branch**，選擇 `main` 與 `/(root)` 後儲存。網站連結一律使用相對路徑，可在 GitHub Pages 的 `/personal-WEB/` 路徑與本機使用。
