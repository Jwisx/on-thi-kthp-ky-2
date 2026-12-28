# 📋 Prompt mẫu để xuất thêm môn học mới từ đoạn chat khác

Khi bạn đã học xong và giải bài tập ở một đoạn chat khác (ví dụ: *Kinh tế du lịch 1*, *Pháp luật đại cương*, *Tư tưởng Hồ Chí Minh*...), bạn chỉ cần **copy nguyên khung prompt bên dưới** và dán vào cuối đoạn chat đó.

---

## 👉 Copy đoạn này dán sang đoạn chat môn khác:

```text
Hãy tổng hợp TOÀN BỘ các câu hỏi trắc nghiệm từ các tài liệu bài giảng và các ảnh bài tập/kiểm tra mà chúng ta đã giải và đối chiếu xuyên suốt đoạn chat này thành ĐÚNG 1 file JavaScript duy nhất để tôi ghép vào repo web Quiz ôn thi của mình.

YÊU CẦU BẮT BUỘC:
1. Chỉ dùng đáp án CHUẨN XÁC đã đối chiếu/sửa lỗi trong đoạn chat (tuyệt đối không lấy lại đáp án chọn sai ban đầu).
2. Lọc bỏ các câu trùng lặp hoàn toàn, giữ lại đầy đủ mọi câu hỏi khác nhau từ tất cả các bài/chương.
3. Xuất ra đúng cấu trúc lệnh `window.registerQuizSubject({...});` theo đúng schema sau (chỉ xuất code JS sạch, không chèn ký tự lạ hay chú thích trích dẫn):

window.registerQuizSubject({
  id: "<ma-mon-khong-dau-gach-ngang>",
  code: "<MA_VIET_TAT>",
  title: "<Tên môn học đầy đủ>",
  subtitle: "Tổng hợp đầy đủ câu hỏi ôn thi kết thúc học phần",
  icon: "<1 emoji phù hợp>",
  color: "<mã màu HEX đẹp, ví dụ #0ea5e9 hoặc #10b981 hoặc #f59e0b>",
  updatedAt: "<YYYY-MM-DD>",
  author: "Trần Minh Quân",
  questions: [
    {
      id: "<ma-mon>-c1-01",
      chapter: "Chương 1: <Tên chương/bài>",
      type: "single", // dùng "multi" nếu câu hỏi yêu cầu chọn nhiều đáp án
      question: "<Nội dung câu hỏi đầy đủ>",
      options: ["<Đáp án A>", "<Đáp án B>", "<Đáp án C>", "<Đáp án D>"],
      answer: [0], // mảng chỉ số đáp án đúng bắt đầu từ 0 (A=0, B=1, C=2, D=3). Nếu câu "multi" thì ghi ví dụ [0, 2]
      explanation: "<Giải thích ngắn gọn bám sát tài liệu bài giảng>"
    }
  ]
});

Hãy xuất trực tiếp file `<ma-mon>.js` để tôi tải về (hoặc xuất trọn bộ code trong 1 code block đầy đủ, không cắt bớt).
```

---

## ✅ Sau khi đoạn chat kia xuất file xong, làm 2 bước là xong:

1. Đặt file vừa tải (ví dụ `kinh-te-du-lich.js`) vào thư mục **`data/`** trong repo.
2. Mở file **`data/subjects-index.js`** và thêm 1 dòng đường dẫn vào danh sách:

```js
window.QUIZ_SUBJECT_FILES = [
  "data/cnxhkh.js",
  "data/kinh-te-du-lich.js", // <-- Thêm dòng này
];
```

3. Mở `index.html` kiểm tra (hoặc `git push` lên GitHub) → Thẻ môn học mới sẽ tự động xuất hiện trên trang chủ cùng toàn bộ chế độ Luyện tập, Thi thử, Sổ câu sai và Tra cứu nhanh!
