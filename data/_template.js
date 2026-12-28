/**
 * FILE MẪU DỮ LIỆU MÔN HỌC MỚI
 * Copy cấu trúc này hoặc dùng prompt trong file PROMPT_THEM_MON.md
 * để nhờ AI ở đoạn chat môn khác tự tạo file này cho bạn.
 */
window.registerQuizSubject({
  id: "ma-mon-khong-dau",          // Ví dụ: "kinh-te-du-lich" (duy nhất, không dấu, gạch ngang)
  code: "KTDL",                    // Mã viết tắt ngắn hiển thị trên thẻ
  title: "Tên môn học đầy đủ",      // Ví dụ: "Kinh tế du lịch 1"
  subtitle: "Mô tả ngắn gọn phạm vi ôn tập (Chương 1 - Chương 5)",
  icon: "✈️",                      // 1 emoji đại diện cho môn học
  color: "#0ea5e9",                // Mã màu HEX chủ đạo cho thẻ môn học
  updatedAt: "2026-12-28",
  author: "Tên người soạn",
  questions: [
    {
      id: "ktdl-c1-01",            // ID duy nhất cho từng câu hỏi
      chapter: "Chương 1: Tổng quan",
      type: "single",              // "single" (chọn 1) hoặc "multi" (chọn nhiều đáp án)
      question: "Nội dung câu hỏi mẫu chọn 1 đáp án?",
      options: [
        "Đáp án A",
        "Đáp án B",
        "Đáp án C",
        "Đáp án D"
      ],
      answer: [1],                 // Mảng chỉ số bắt đầu từ 0 (0=A, 1=B, 2=C, 3=D)
      explanation: "Giải thích ngắn gọn bám sát slide/giáo trình."
    },
    {
      id: "ktdl-c1-02",
      chapter: "Chương 1: Tổng quan",
      type: "multi",               // Câu hỏi chọn nhiều đáp án
      question: "Câu hỏi chọn 2 đáp án đúng nhất?",
      options: [
        "Ý đúng 1",
        "Ý sai 1",
        "Ý đúng 2",
        "Ý sai 2"
      ],
      answer: [0, 2],              // Đáp án A và C
      explanation: "Giải thích lý do chọn cả A và C."
    }
  ]
});
