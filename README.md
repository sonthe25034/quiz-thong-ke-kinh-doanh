# 📊 Quiz Thống Kê Trong Kinh Doanh (Business Statistics Quiz)

Ứng dụng web trắc nghiệm tương tác môn **Thống Kê Trong Kinh Doanh**, được xây dựng dựa trên ngân hàng câu hỏi ôn tập theo chuẩn đề thi.

🌐 **Trải nghiệm trực tuyến (Production URL):**  
👉 [https://sonthe25034.github.io/quiz-thong-ke-kinh-doanh/](https://sonthe25034.github.io/quiz-thong-ke-kinh-doanh/)

---

## ✨ Tính Năng Nổi Bật

- 🎯 **Chế độ Luyện tập (Practice Mode):** Chọn đáp án nhận phản hồi đúng/sai tức thì kèm lời giải thích và các bước tính toán chi tiết.
- ⏱️ **Chế độ Thi thử (Exam Mode):** Đồng hồ đếm ngược 45 phút, nộp bài tính điểm trên thang 10, hiển thị xếp loại và xem lại danh sách các câu làm sai.
- 📖 **Chế độ Ôn tập toàn diện (Study Guide):** Hiển thị toàn bộ câu hỏi, đáp án đúng và lời giải thích chi tiết trong một trang, hỗ trợ in ấn (Print / PDF).
- 🔍 **Bộ lọc theo từng Chương:**
  - **Chương 1:** Giới thiệu về thống kê (Thang đo, Biến, Phần tử, Dữ liệu).
  - **Chương 2:** Thống kê mô tả: Trình bày bảng và biểu đồ (Tần số, Tần suất, Histogram, Bảng chéo...).
  - **Chương 3:** Thống kê mô tả: Các đại lượng số (Trung bình, Trung vị, Mode, Phương sai, Độ lệch chuẩn, Hệ số biến thiên, Hiệp phương sai).
  - **Chương 4:** Các hàm phân phối xác suất (Đều, Nhị thức, Poisson, Mũ, Chuẩn Z).
  - **Chương 6:** Ước lượng khoảng (Khoảng tin cậy, Sai số biên, Phân phối Student t).
- 💾 **Tự lưu tiến độ luyện tập** trên trình duyệt; đổi chương hoặc tắt trang không mất bài.
- ❗ **Câu từng sai:** gom các câu đã làm sai để luyện lại, làm đúng thì tự gỡ khỏi danh sách.
- ⌨️ **Phím tắt:** 1–4 hoặc A–D chọn đáp án, ← → chuyển câu.
- 🌓 **Giao diện hiện đại & Tối ưu:**
  - Hỗ trợ Dark Mode / Light Mode.
  - Hiệu ứng âm thanh sinh động (có thể bật/tắt).
  - Bảng điều hướng câu hỏi (Question Grid Palette) giúp chuyển nhanh đến câu bất kỳ.
  - Tương thích 100% trên PC, máy tính bảng và điện thoại di động.

---

## 📈 Quiz Kinh Tế Vĩ Mô

Trang [kinh-te-vi-mo.html](kinh-te-vi-mo.html) gồm 28 câu theo 4 chủ đề, có đủ ba chế độ như trên. Bấm 📚 ở góc phải để chuyển giữa hai môn.

---

## 🚀 Chạy Cục Bộ (Local Setup)

Không cần cài đặt thêm bất kỳ thư viện hay server nào:
1. Clone repository:
   ```bash
   git clone https://github.com/sonthe25034/quiz-thong-ke-kinh-doanh.git
   ```
2. Mở tệp `index.html` trực tiếp bằng trình duyệt của bạn (Chrome, Edge, Firefox, Cốc Cốc).

---

## 🛠️ Công Nghệ Sử Dụng
- **HTML5 & CSS3:** Thiết kế Vanilla hiện đại, Glassmorphism, CSS Custom Properties (Theming).
- **JavaScript (ES6+):** Xử lý logic câu hỏi, trạng thái làm bài, bộ đếm thời gian, âm thanh Web Audio API.
- **GitHub Actions & GitHub Pages:** Tự động hóa CI/CD deploy trực tiếp lên môi trường Production.
