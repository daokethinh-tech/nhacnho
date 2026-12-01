# ⏰ Nhắc Hạn

Web-app ghi lời nhắc + deadline, báo khi sắp tới hạn. Chạy trên điện thoại và máy tính, cài được như app thật (PWA), không cần server, không cần đăng nhập.

## Tính năng

- **🤖 AI đọc ảnh**: bấm 📷 chọn ảnh chụp tin nhắn, hoặc dán ảnh (Ctrl+V), kéo thả ảnh, hay trên Android bấm **Chia sẻ → Nhắc Hạn**. AI đọc deadline, tóm gọn nội dung, lấy link rồi **tự đặt nhắc**. Dùng Google Gemini (key miễn phí tại https://aistudio.google.com/apikey) hoặc Claude. Chưa có key thì app nhận dạng chữ ngay trên máy (Tesseract), kém chính xác hơn.
- **Dán tin nhắn, tự điền**: dán nguyên tin thông báo (Zalo, mail…), app tự lấy tiêu đề, deadline (`17h00 ngày 05/12/2026`, `23h59 ngày 5 tháng 12 2026`, `9h sáng mai`…) và link.
- **Chọn hạn nhanh**: 17h hôm nay, +1 giờ, 17h mai, 9h sáng mai, 17h thứ 6, cuối tháng.
- **Nhắc nhiều mốc**: đúng hạn, 15 phút, 30 phút, 1 giờ, 3 giờ, 1 ngày, 2 ngày, 1 tuần (chọn bao nhiêu mốc cũng được).
- **Lặp lại** hằng ngày / tuần / tháng — bấm xong là tự chuyển sang lần tới.
- **Thông báo** của hệ thống + chuông và rung khi app đang mở; nút **Hoãn 10 phút**.
- **📅 Đưa vào Lịch điện thoại** (.ics hoặc Google Calendar) để Lịch tự báo đúng các mốc **kể cả khi tắt app**.
- Màu theo độ gấp (quá hạn / dưới 3 giờ / trong ngày / 3 ngày tới), đếm ngược, thanh tiến độ, nhóm theo Hôm nay / Ngày mai / 7 ngày tới.
- **Gửi sang máy khác** bằng link (gửi qua Zalo, mở trên máy kia là nhập). Sao lưu / khôi phục bằng file .json.
- Chạy offline, tự đổi giao diện sáng/tối. Phím tắt trên máy tính: `N` để thêm nhắc.

## Cài lên máy

| Thiết bị | Cách cài |
|---|---|
| iPhone (iOS 16.4+) | Mở bằng **Safari** → **Chia sẻ** → **Thêm vào MH chính** → mở app → Menu ⋯ → **Bật thông báo** |
| Android | **Chrome** → menu ⋮ → **Cài đặt ứng dụng** → mở app → **Bật thông báo** |
| Máy tính | Chrome/Edge → biểu tượng **Cài đặt** cuối thanh địa chỉ |

## Giới hạn cần biết

- Web-app chỉ báo chắc chắn khi app đang mở hoặc chạy nền. Việc **không được quên** thì bấm **📅 Lịch** trên lời nhắc.
- Dữ liệu lưu trong trình duyệt của từng máy (localStorage). Dùng **Gửi sang máy khác** hoặc **Sao lưu** để chuyển dữ liệu.

## Tự host

Đây là trang tĩnh (`index.html` + `sw.js` + `manifest.webmanifest` + `icons/`). Bật **GitHub Pages**: Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)`.
