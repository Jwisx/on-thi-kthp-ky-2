# 🎓 Ôn Thi Hub — Web Quiz Ôn Thi Kết Thúc Học Phần (Đa Môn Học)

Web trắc nghiệm tĩnh (Pure HTML/CSS/JS — **không cần server, không cần build, chạy được cả offline lẫn GitHub Pages**), thiết kế dạng **module dữ liệu tách biệt** giúp dễ dàng gom nhiều môn học vào chung 1 trang web để chia sẻ cho bạn bè ôn thi.

## ✨ Tính năng chính
- **Đa môn học tự động:** Mỗi môn là 1 file `.js` riêng trong `data/`. Thêm môn mới chỉ cần thả file vào và đăng ký 1 dòng.
- **4 chế độ học tập:**
  - ⚡ **Luyện tập tức thì:** Chọn là hiện đúng/sai + lời giải thích chi tiết theo giáo trình, hỗ trợ cả câu **chọn 1 đáp án** và **chọn nhiều đáp án**.
  - ⏱️ **Thi thử bấm giờ:** Tùy chọn số câu (10 / 20 / 40 / Tất cả), đồng hồ đếm ngược, bảng nhảy câu & đánh dấu xem lại giống hệ thống thi thật.
  - 🔥 **Sổ câu hay sai:** Tự động lưu các câu bạn làm sai vào trình duyệt (`localStorage`) để luyện lại riêng.
  - 🔍 **Tra cứu nhanh:** Tìm kiếm câu hỏi & đáp án theo từ khóa để ôn cấp tốc trước giờ thi.
- **Tiện ích:** Trộn câu hỏi & trộn đáp án, Chế độ Sáng/Tối, Âm thanh phản hồi offline, phím tắt bàn phím (`1-4` chọn đáp án, `→` chuyển câu).

## 📁 Cấu trúc thư mục
```text
quiz-on-thi-hub/
├── index.html               # Trang chính
├── css/
│   └── style.css            # Giao diện responsive (PC & Mobile)
├── js/
│   └── app.js               # Lõi ứng dụng Quiz đa môn
├── data/
│   ├── subjects-index.js    # File đăng ký danh sách môn học
│   ├── cnxhkh.js            # Ngân hàng 147 câu Chủ nghĩa xã hội khoa học (Bài 1 - Bài 6)
│   └── _template.js         # File mẫu cấu trúc dữ liệu môn mới
├── PROMPT_THEM_MON.md       # Prompt copy-paste sang đoạn chat môn khác để xuất thêm môn
└── README.md
```

## 🚀 Cách đưa lên GitHub Pages để share link cho cả lớp (Miễn phí 100%)
1. Tạo một Repository mới trên GitHub (để chế độ **Public**), ví dụ: `on-thi-cuoi-ky`.
2. Giải nén toàn bộ thư mục này và đẩy (upload hoặc `git push`) tất cả các file bên trong lên nhánh `main` của repo.
3. Trong repo GitHub, vào **Settings** → **Pages** (cột bên trái):
   - Mục **Source**: chọn `Deploy from a branch`.
   - Mục **Branch**: chọn `main` và thư mục `/ (root)` → bấm **Save**.
4. Chờ khoảng 1 phút, GitHub sẽ cấp link dạng:
   `https://<tên-github-của-bạn>.github.io/<tên-repo>/`
5. Gửi link đó vào nhóm lớp là ai cũng mở học trên điện thoại/laptop được ngay!

## ➕ Cách thêm môn học khác từ đoạn chat khác
Xem hướng dẫn chi tiết và copy prompt sẵn trong file **`PROMPT_THEM_MON.md`**.
