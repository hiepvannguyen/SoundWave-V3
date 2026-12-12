# SoundWave Desktop (.exe)

Bọc SoundWave V3 thành ứng dụng Windows bằng Electron.
Ứng dụng mở địa chỉ V3 được cấu hình trong `main.js`. Không sử dụng URL Render V2 làm địa chỉ mặc định.


## Chạy thử
1. Cài **Node.js LTS** (https://nodejs.org).
2. Mở terminal trong thư mục `desktop/`:
   ```
   npm install
   npm start
   ```

## Đóng gói thành file .exe
```
npm run dist
```
Bộ cài nằm ở `desktop/dist/SoundWave Setup 1.0.0.exe` (chạy lệnh này trên máy Windows).
Windows có thể hiện cảnh báo SmartScreen vì file chưa được ký số — chọn *More info → Run anyway*.

## Tính năng riêng của bản .exe
- Cửa sổ không viền kiểu Spotify, nút **thu nhỏ / phóng to / đóng** nằm ở góc phải trên cùng.
- **Mini player**: nút ⧉ ở thanh phát nhạc (hoặc menu “···”) thu cửa sổ thành bảng nhỏ luôn nằm trên cùng; bấm lại để mở rộng.
- **Đóng cửa sổ = thu xuống khay hệ thống**, nhạc vẫn phát. Thoát hẳn bằng menu “···” hoặc chuột phải vào biểu tượng ở khay.
- **Phím media** (Play/Pause, Next, Previous) trên bàn phím điều khiển nhạc ngay cả khi app thu nhỏ.
- Nút **Mở cài đặt Bluetooth của Windows** trong bảng “Kết nối thiết bị”.
- Dùng địa chỉ khác (ví dụ khi chạy thử local): đặt biến môi trường `SOUNDWAVE_URL=http://localhost:5000` trước khi `npm start`.

## Lưu ý
- Đăng nhập Google/Facebook trong app có thể bị Google chặn (“trình duyệt không an toàn”); đăng nhập bằng email vẫn dùng bình thường.
- Khi phát qua YouTube, video phải luôn hiển thị theo quy định của YouTube (nó nằm trong bảng **Đang phát** bên phải; ở chế độ mini thì nằm phía trên bảng điều khiển).
