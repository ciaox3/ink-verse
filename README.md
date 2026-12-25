# 墨帖 Ink & Verse
純靜態 PWA，無帳號、後端、分析追蹤、筆跡持久化或匯出。離線快取僅包含網站程式與篇章。

部署：將本資料夾的所有檔案上傳至同一個 GitHub Pages 網站根目錄，Settings > Pages > Deploy from a branch > main / (root)。取得 HTTPS 網址後，用 iPad Safari 開啟，分享 > 加入主畫面。第一次連線載入後才可離線使用。

本機測試：python -m http.server 8000，在電腦瀏覽器開啟 http://localhost:8000 。

篇章採通行文字版本，未完成全面校勘；琵琶行僅正文。念奴嬌版本參考 https://zh.wikisource.org/zh-hant/念奴嬌_(蘇軾) 。佛經參考 CBETA T0251；大悲咒通行誦本。裝置楷書可用性與 Apple Pencil 感壓、防誤觸尚需實機確認。

## v1.1 書寫修正
預設鎖定書寫區，使用「移動長卷」手動切換捲動；卷首、上一屏、下一屏、卷末也可直接移動。筆跡採 Pointer Events、立即增量繪製及按需配置畫布。橡皮擦有位置與大小提示。純本機暫存筆跡，不儲存、匯出。
內嵌字型：芫荽（Iansui 1.020，臺灣繁體學習字型）、Noto Serif CJK TC、Noto Sans CJK TC，皆為 SIL OFL 1.1。使用子集字型（常用國字及內建篇章），個別未包含字元由明體或系統字型補足。授權檔：OFL-Iansui.txt、OFL-Noto-CJK.txt。來源：https://github.com/ButTaiwan/iansui 、https://github.com/notofonts/noto-cjk 。

## v1.2 筆跡調整
新增靈敏、平衡、穩定三段微位移過濾；預設平衡、防拖尾開啟、固定筆粗。防拖尾避免以離筆座標額外作畫，並針對壓力顯著下降的短促急轉尾段作保守修整（僅觸控筆）。感壓可選擇開啟。

## v1.3 格外標點
預設顯示小型格外標點，可取消勾選以恢復原字格排列。橫式標點在字格右側、直式在字格下方，標點不計入每行字數、不占書寫格。既有標點原樣保留；未加標點的內建長詩、古詩十九首依原詩句分隔補逗號、句號及部分問號（編排提示，非校勘定本）。自訂字帖保留輸入的標點。
