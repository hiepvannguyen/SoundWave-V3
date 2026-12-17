# SoundWave 🎧🎤

Ứng dụng nghe nhạc online kiểu SoundCloud + giao diện kiểu Spotify, có **chế độ tách beat karaoke**.
Chạy như web app (PWA): mở trên máy tính hoặc điện thoại cùng wifi, có thể "Thêm vào màn hình chính" để dùng như app.

## Chạy nhanh

```bash
pip install -r requirements-render.txt
python app.py
```

- Máy tính: http://localhost:5000
- Điện thoại cùng wifi: địa chỉ `http://<IP-máy-tính>:5000` (server in ra khi khởi động).
  *(Micro và cài PWA trên điện thoại cần HTTPS — dùng `ngrok http 5000` hoặc Cloudflare Tunnel nếu muốn.)*

Cần cài sẵn **ffmpeg** (`sudo apt install ffmpeg` / `brew install ffmpeg` / winget install ffmpeg).

## Tính năng

| Tính năng | Cách hoạt động |
|---|---|
| Nghe nhạc online | **Audius** (nghe TRỌN bài, nhạc độc lập, giống SoundCloud) + **Deezer** (bản nghe thử 30s, BXH, hàng triệu bài) |
| Thông tin nghệ sĩ | Deezer/Audius (ảnh, fan, top bài, album, nghệ sĩ tương tự) + tiểu sử Wikipedia + link mạng xã hội |
| Lời bài hát chạy theo nhạc | LRCLIB (miễn phí, không cần key) |
| Video MV | YouTube (cần `YOUTUBE_API_KEY`, miễn phí) |
| Video MXH dùng bài nhạc | Link tìm kiếm TikTok / Instagram / Facebook / YouTube Shorts cho đúng bài; nhúng Shorts nếu có YouTube key |
| Tài khoản | Email + mật khẩu, Google, Facebook |
| Cá nhân hóa | Thể loại + nghệ sĩ yêu thích → mục "Dành cho bạn"; bài yêu thích; lịch sử đã nghe |
| **Karaoke** | Tách beat (bỏ giọng) từ bài đang nghe hoặc từ file bạn tải lên; lời chạy theo; bật micro, hiệu ứng vang |

## Bật các tính năng tuỳ chọn (biến môi trường)

```bash
export YOUTUBE_API_KEY=...          # xem MV + Shorts trong app (Google Cloud → YouTube Data API v3)
export GOOGLE_CLIENT_ID=... GOOGLE_CLIENT_SECRET=...
export FACEBOOK_APP_ID=... FACEBOOK_APP_SECRET=...
export BASE_URL=https://ten-mien-cua-ban.com   # khi chạy sau domain/HTTPS
```

**Redirect URI** cần khai báo trong Google/Facebook console:
`<BASE_URL>/auth/google/callback` và `<BASE_URL>/auth/facebook/callback`
(chạy thử local: `http://localhost:5000/auth/google/callback`).
Chưa cấu hình thì nút Google/Facebook sẽ báo "chưa cấu hình", đăng nhập email vẫn dùng bình thường.

## Tách beat chất lượng cao (AI)

Mặc định app dùng ffmpeg (loại giọng ở kênh giữa — nhanh nhưng còn sót tiếng). Để tách sạch bằng AI:

```bash
pip install demucs        # kéo theo PyTorch, ~2GB; chạy GPU nhanh, CPU khoảng 1–3 phút/bài
```

Khởi động lại `python app.py` — app tự phát hiện Demucs và dùng nó (có thêm nút "Chỉ giọng").

## Lưu ý

- Dữ liệu người dùng lưu ở `data/soundwave.db` (SQLite), mật khẩu băm bằng PBKDF2.
- Tính năng tách beat dành cho nhạc bạn có quyền sử dụng, mục đích cá nhân.
- Nhạc, lời, ảnh thuộc về chủ sở hữu và các dịch vụ nguồn (Deezer, Audius, LRCLIB, Wikipedia); app chỉ phát qua API công khai của họ.
- Muốn đưa lên mạng cho nhiều người dùng: chạy bằng `gunicorn -w 2 -k gthread app:app` sau nginx + HTTPS.

---

## Bản cập nhật mới

| Tính năng | Cách hoạt động |
|---|---|
| **Nghe đủ bài** | Bài Deezer chỉ có 30s → app tự tìm bản đủ: (1) bản trùng tên + nghệ sĩ trên Audius, (2) video YouTube nhúng chính thức (cần `YOUTUBE_API_KEY`). Kết quả được lưu DB nên mỗi bài chỉ tìm một lần. Không có nguồn nào → phát 30s như cũ. |
| **Thống kê admin** | Trang `#/admin` (chỉ tài khoản admin): người đang nghe, DAU/WAU/MAU, lượt nghe theo ngày/giờ, thể loại, bài & nghệ sĩ hot, bảng từng người dùng + chi tiết lịch sử nghe. |
| **Hiệu ứng theo thể loại** | 16 theme (màu + hạt chuyển động trên màn hình nghe lớn), bìa lật như trang sách khi đổi bài (vuốt trái/phải trên bìa), đĩa than xoay với hip-hop/jazz/lo-fi/R&B. |
| **Phong cách bài hát** | Tab ✨ Phong cách: tinh thần, cảm xúc, hợp khi nào. |
| **Gu thời trang** | Tab 👗 Thời trang và mục trên trang nghệ sĩ: phong cách, outfit, thương hiệu (cao cấp / dễ mua / Việt), thời điểm diện. |
| **Phim hợp tâm trạng** | Tab 🎬 và trang `#/mood`: 8 tâm trạng × 5 phim, gợi ý theo giờ trong ngày. |

### Biến môi trường trên Render
```
ADMIN_EMAILS=email-cua-ban@gmail.com    # nhiều email ngăn cách bằng dấu phẩy
YOUTUBE_API_KEY=...                      # để nghe đủ bài
SECRET_KEY=chuoi-ngau-nhien-dai          # giữ đăng nhập sau mỗi lần deploy
YT_DAILY_CAP=90                          # (tuỳ chọn) số lần tìm YouTube tối đa/ngày
```
**Quan trọng:** ổ đĩa mặc định của Render (gói free) bị xoá mỗi lần deploy/khởi động lại, nên `data/soundwave.db` (tài khoản, lượt nghe) sẽ mất. Gắn *Persistent Disk* mount vào `/opt/render/project/src/data` (gói trả phí) hoặc chuyển sang PostgreSQL.

### Ghi chú
- Giới hạn YouTube: tìm 1 bài tốn 100/10.000 đơn vị quota mỗi ngày (~90 bài mới/ngày); bài đã tìm được lưu lại nên không tốn thêm.
- Player YouTube phải luôn hiển thị (chính sách của YouTube) nên nó hiện ở góc màn hình; trên điện thoại sẽ dừng khi khoá màn hình. Với Audius thì phát nền bình thường.
- Gu thời trang: hồ sơ riêng cho ~25 nghệ sĩ, còn lại gợi ý theo thể loại. Sửa/ thêm trong `insights.py` (`ARTISTS`, `ARCH`, `MOODS`).

---

## Bản cập nhật: tìm kiếm thông minh, Studio làm nhạc, Vẽ bìa

| Tính năng | Cách dùng |
|---|---|
| **Gợi ý khi tìm kiếm** | Bấm vào ô tìm kiếm: hiện *tìm gần đây* và *thịnh hành*. Gõ chữ: gợi ý từ khoá, nghệ sĩ, bài hát (bấm là phát), album, thể loại; không phân biệt dấu tiếng Việt; dùng ↑ ↓ Enter Esc. Dữ liệu: Deezer + Audius (`/api/suggest`). |
| **Studio làm nhạc** `#/studio` | Channel Rack (step sequencer 32 bước), Piano Roll, Playlist, Mixer (pan/reverb/delay), BPM/swing/giọng. Nút **✨ Tạo beat theo chủ đề** dựng sẵn beat mới theo thể loại + tâm trạng bài đang nghe (không sao chép bài gốc). Xuất **WAV / MP3 / MIDI**, lưu & mở dự án `.swproj.json` (tự lưu trong trình duyệt). Phím Space = phát/dừng. |
| **Vẽ bìa & Visual art** `#/cover` | Khổ vuông (Single/EP/Album), ngang, dọc, poster. Nhiều lớp, cọ (mềm, bút mực, neon, chì, phun sơn), đối xứng mandala, đổ màu, gradient, hình khối, chữ (font có dấu tiếng Việt), chèn ảnh, chỉnh màu/hạt nhiễu/tối viền. **Nền tự tạo theo thể loại** (16 kiểu + Mandala + Dòng chảy). Xuất **PNG / JPG** tới 3000×3000. Ctrl+Z / Ctrl+Y. |
| **Trung tâm Sáng tạo** `#/create` | Lối tắt tới Studio, Vẽ bìa, Karaoke, Phim (thay mục Karaoke ở thanh dưới điện thoại). |

Ghi chú: xuất MP3 tải bộ mã hoá lamejs từ cdnjs (cần mạng; nếu lỗi sẽ tự xuất WAV). Font chữ bìa tải từ Google Fonts. Bản vẽ làm việc ở 1200 px (vuông) rồi phóng khi xuất; chữ được vẽ lại nét căn ở kích thước lớn. Bản vẽ chưa tự lưu — hãy xuất ảnh để giữ.

---

## Bản cập nhật: giao diện kiểu Spotify, hàng chờ, thiết bị, app .exe, chỉnh sửa nhạc, vẽ trên ảnh

| Tính năng | Cách dùng |
|---|---|
| **Giao diện kiểu Spotify** | Thanh trên (quay lại / tiến tới / Trang chủ / tìm kiếm), cột **Thư viện** bên trái (lọc Tất cả / Bài hát / Nghệ sĩ, tìm kiếm, sắp xếp), bảng **Đang phát** bên phải (ảnh bìa hoặc video, lời bài hát, giới thiệu nghệ sĩ), thanh phát nhạc phía dưới. Phông chữ Plus Jakarta Sans (hỗ trợ tiếng Việt, gần với Circular của Spotify). |
| **Hàng chờ** | Biểu tượng ☰ ở thanh phát nhạc. Kéo ⋮⋮ để đổi thứ tự, ✕ để bỏ, sắp xếp theo tên / nghệ sĩ / thời lượng, trộn, xoá. Nút ⋯ hoặc chuột phải trên bài hát: *Phát tiếp theo*, *Thêm vào hàng chờ*, yêu thích, làm bìa… |
| **Thiết bị & Bluetooth** | Biểu tượng máy tính/loa: chọn thiết bị âm thanh (loa, tai nghe, Bluetooth đã ghép đôi), Cast / AirPlay, nút mở cài đặt Bluetooth. Cần Chrome / Edge hoặc bản .exe. |
| **Mini player** | Biểu tượng ⧉. Trên Chrome/Edge mở cửa sổ nổi nhỏ (Picture-in-Picture); trong bản .exe thu cửa sổ thành bảng nhỏ luôn trên cùng. |
| **Video YouTube** | Không còn hộp nổi che giao diện: video nằm trong bảng *Đang phát*. Vì chính sách YouTube bắt buộc video phải hiển thị, không thể ẩn hẳn; có thể tắt YouTube trong bảng thiết bị (chỉ nghe Audius đủ bài / 30s), hoặc dùng **Nghe file nhạc từ máy** (menu ＋ ở Thư viện) để phát đủ bài không video. |
| **App .exe** | Thư mục `desktop/` (Electron). Xem `desktop/README.md` để chạy thử và đóng gói. |
| **Studio: chỉnh sửa file nhạc** | Nút *📥 Nhập file* (hoặc kéo thả vào Studio): file âm thanh → tab *Audio* (sóng nhạc, chọn vùng, cắt / xoá / im lặng / nhân bản / đảo ngược, fade, chuẩn hoá, đổi tempo & cao độ giữ nguyên độ dài, dò BPM + khớp BPM dự án, bass / treble / lọc, hoàn tác, xuất WAV / MP3); đặt thành **clip** trên Playlist hoặc **kênh Sample** chạy theo nhịp. File **MIDI** được chuyển thành nốt trong Channel Rack / Piano Roll. File âm thanh được lưu trong trình duyệt (IndexedDB), không lưu trong file dự án. |
| **Vẽ bìa trên ảnh của bạn** | Mở `#/cover`: thả / chọn / dán (Ctrl+V) ảnh → vẽ, thêm chữ, thêm ảnh khác, kéo – phóng to – xoay ảnh bằng công cụ Di chuyển ✥, chỉnh sáng / tương phản / bão hoà / mờ cho từng ảnh, rồi xuất PNG / JPG. Nền tự động theo thể loại giờ chỉ là tuỳ chọn. |


## Bản cập nhật: Bạn AI, rạp phim, Studio mới, nghe offline, Music Video
- **Bạn AI "Sóng"**: nút 🌊 góc phải. Hỏi tâm trạng, gợi ý nhạc phát được ngay và phim có trailer. Chưa có khoá thì chạy "chế độ cơ bản" (trả lời theo luật).
- **Tâm trạng & Phim**: phim theo tâm trạng, trailer mới từ KinoCheck, phim xem trọn bộ (Blender Studio, Internet Archive). Trailer phát ngay trong web.
- **Phong cách nghệ sĩ**: ảnh (Wikimedia Commons, có ghi tác giả), đoạn MV 30 giây (iTunes), video thời trang (YouTube), bìa album (Deezer).
- **Studio**: Playlist 24 track, 16 pattern, 24 kênh, Browser, Piano Roll (hợp âm, lực đánh), Mixer (EQ, Drive, Sidechain), ghi nốt bằng bàn phím hoặc đàn MIDI, hoàn tác. Dự án cũ tự chuyển sang định dạng mới khi mở; bản web cũ không đọc được Playlist của dự án mới.
- **Nghe offline** (`#/offline`): lưu nhạc trong trình duyệt. Chỉ lưu được bài FULL từ Audius, file của bạn và nhạc làm trong Studio.
- **Làm Music Video** (`#/mv`): dựng cảnh theo nhịp, thêm ảnh / video / lời, xuất MP4 hoặc WebM (Chrome, Edge).

| Biến môi trường | Ý nghĩa | Mặc định |
|---|---|---|
| `ANTHROPIC_API_KEY` | Bật Claude cho Bạn AI và đạo diễn MV (trả phí theo lượng dùng) | không có |
| `CLAUDE_MODEL` | Model dùng; `claude-haiku-5-5` rẻ hơn nhiều | `claude-opus-5-5` |
| `AI_DAILY_CAP` | Số lượt gọi AI tối đa mỗi ngày | 300 |
| `AI_USER_CAP` | Số lượt mỗi người trong 10 phút | 20 |
