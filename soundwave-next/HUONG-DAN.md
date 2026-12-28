# SoundWave Next

Gói này thêm phần mới vào SoundWave V3 mà không sửa file JS/CSS nào đang có. Sáu file mới nằm trong `static/`, và `index.html` có thêm vài dòng để nạp chúng.

## Cài vào dự án

**Cách 1: dùng Python (nhanh nhất)**

1. Chép cả thư mục `soundwave-next` vào thư mục dự án SoundWave-V3 trên máy.
2. Mở terminal tại thư mục dự án, chạy:

   ```
   python soundwave-next/cai_dat.py
   ```

3. Chạy thử app trên máy. Ổn rồi thì xoá thư mục `soundwave-next`, sau đó:

   ```
   git add -A
   git commit -m "Thêm SoundWave Next"
   git push
   ```

Render tự cập nhật nếu Auto-Deploy đang bật.

**Cách 2: làm trên trang GitHub**

1. Tải 6 file trong `static/` lên thư mục `static` của repo.
2. Sửa `index.html`, thêm dòng này ngay trước `</head>`:

   ```html
   <link rel="stylesheet" href="/static/next.css">
   ```

3. Thêm các dòng này ngay sau dòng nạp `mvmaker.js`, giữ đúng thứ tự:

   ```html
   <script src="/static/next-core.js"></script>
   <script src="/static/next-skins.js"></script>
   <script src="/static/next-links.js"></script>
   <script src="/static/next-ai.js"></script>
   <script src="/static/next-mv.js"></script>
   ```

**Gỡ ra** (khi thư mục `soundwave-next` còn trong dự án): `python soundwave-next/cai_dat.py --go`

## File nào làm gì

| File | Phần |
|---|---|
| `next-core.js` | Mục menu mới, kéo thả, khung kéo ra vào, giao diện Pixel cho toàn app |
| `next-skins.js` | Ba màn hình nghe nhạc: đĩa CD, Pixel, máy cổ điển |
| `next-links.js` | Nối Spotify, SoundCloud, YouTube, Zing MP3, Apple Music, Deezer, Audius, link file nhạc |
| `next-ai.js` | Bộ não mới của Sóng, nói và nghe bằng giọng |
| `next-mv.js` | Cảnh, hiệu ứng, phong cách, ra lệnh bằng chữ trong Làm Music Video |
| `next.css` | Kiểu dáng của tất cả phần trên |

## Claude AI trên máy chủ đang không chạy

Kiểm tra ngày 28/12/2026: `/api/ai/status` báo đã có khoá, nhưng `/api/ai/chat` luôn trả về `engine: basic` và `/api/ai/storyboard` trả về `ai: false`. Nghĩa là lệnh gọi Claude bị lỗi rồi app lặng lẽ dùng câu trả lời có sẵn.

Cách tìm lỗi: vào Render, mở **Logs**, nhắn Sóng một câu rồi xem dòng lỗi vừa hiện. Ba nguyên nhân hay gặp:

- `authentication_error`: khoá sai hoặc đã bị xoá.
- `credit balance is too low`: tài khoản API hết tiền.
- `not_found_error` kèm tên model: tên model trong mã đã ngừng.

Nếu Logs không có gì, tìm đoạn `except` quanh lệnh gọi AI trong mã Python và in lỗi ra. Khi máy chủ gọi được Claude trở lại, Sóng tự dùng Claude, không cần sửa gì thêm.

## Giới hạn từ các dịch vụ

- **Spotify**: chưa đăng nhập Spotify trên trình duyệt thì chỉ nghe được bản thử khoảng 30 giây. Âm lượng chỉnh trong khung Spotify.
- **Zing MP3, Apple Music**: không cho trang khác điều khiển, nên tua và chỉnh trong khung của họ. Lời không chạy theo nhạc được.
- **NhacCuaTui**: không nhúng được, SoundWave tìm bài cùng tên để phát.
- **YouTube**: khung video phải luôn hiện, nên mỗi giao diện mới đều có chỗ dành cho video.
