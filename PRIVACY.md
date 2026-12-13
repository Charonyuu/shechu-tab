# 社畜新分頁 隱私權政策

最後更新：2026 年 12 月 14 日

社畜新分頁（以下稱「本擴充」）是 Chrome 擴充功能，把新分頁換成上班日儀表板。本擴充沒有伺服器，也沒有帳號系統。

## 我們處理哪些資料

你在設定裡填的資料：

- 月薪
- 上下班時間、午休時間
- 發薪日
- 颱風假要看的縣市
- 午餐清單

另外還會存幾項執行用的資料：帶薪上廁所計時的開始時間、行事曆資料快取、停班停課公告快取。

## 資料存在哪裡

以上資料只存在你這台電腦的 Chrome 裡（`chrome.storage.local`），不會上傳到開發者或任何第三方。移除本擴充，這些資料會一起被 Chrome 刪除。

## 本擴充會連到哪些網站

本擴充只會向下面兩個公開網址下載公開資料，請求裡不包含你的任何設定或個人資料：

| 網址 | 用途 |
| --- | --- |
| `https://www.dgpa.gov.tw/typh/daily/nds.html`（行政院人事行政總處） | 讀取全國停班停課公告，在本機比對你設定的縣市。10 分鐘內最多讀一次。 |
| `https://cdn.jsdelivr.net/gh/ruyut/TaiwanCalendar/`（jsDelivr） | 下載還沒內建的年份的辦公日曆表（國定假日、補班日）。2026、2027 年已內建，不用下載。 |

這兩個網站會跟一般瀏覽網頁一樣收到你的 IP 位址和瀏覽器資訊，請參考它們各自的隱私權政策。

## 我們不做的事

- 不收集、不傳送、不販售任何使用者資料
- 不使用分析或追蹤工具，不放廣告
- 不讀取你的瀏覽紀錄或其他網站的內容
- 不從遠端載入或執行程式碼

## 聯絡

有問題請到 GitHub 開 issue：https://github.com/Charonyuu/shechu-tab/issues

---

# Privacy Policy (English)

Last updated: December 14, 2026

Shechu New Tab ("the extension") replaces Chrome's new tab page with a workday dashboard. It has no server and no accounts.

**Data handled.** The settings you enter (monthly salary, work and lunch hours, payday, the city to watch for typhoon-day notices, your lunch list), plus a timer start time and cached calendar and notice data.

**Where it is stored.** Only in Chrome on your computer (`chrome.storage.local`). It is never sent to the developer or any third party, and Chrome deletes it when you remove the extension.

**Network requests.** The extension downloads public data from two addresses, without sending any of your settings or personal data:

- `https://www.dgpa.gov.tw/typh/daily/nds.html` (Directorate-General of Personnel Administration, Taiwan): nationwide work and school closure notices, matched against your city on your device, at most once every 10 minutes.
- `https://cdn.jsdelivr.net/gh/ruyut/TaiwanCalendar/` (jsDelivr): the official work calendar (public holidays and make-up workdays) for years not bundled with the extension.

Like any website, these two receive your IP address and browser information.

**What we don't do.** No collection, transfer or sale of user data. No analytics, tracking or ads. No access to your browsing history or other websites' content. No remote code.

**Contact.** https://github.com/Charonyuu/shechu-tab/issues
