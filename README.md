# Ôn Thi Trắc Nghiệm Đa Môn (Thuế • Thị Trường Tài Chính • CNXHKH)

Ứng dụng web tĩnh (PWA Offline) luyện thi trắc nghiệm tối ưu cho cả **Mobile** và **PC**, hỗ trợ học trọng tâm, giải thích chi tiết từng phương án đúng/sai kèm dẫn chứng pháp lý, sổ tay công thức, flashcard và trình phát nhạc nền YouTube mini.

## Các môn học hiện có
1. **Môn Thuế (231 câu • 6 chương)**: Bao gồm 36 câu cập nhật theo hệ thống luật 2025–2026 (Luật GTGT 48/2024, TNDN 67/2025, TTĐB 66/2025, TNCN 109/2025, NQ 198/2025...).
2. **Thị trường tài chính (223 câu tinh gọn • 7 chương)**: Gồm **135 câu Trọng tâm 9+**, giải thích chi tiết từng phương án `A/B/C/D`, dẫn chứng bài giảng & Luật Chứng khoán 54/2019/QH14 (sửa đổi bởi Luật 56/2024/QH15 & NĐ 245/2025/NĐ-CP), kèm 18 công thức tính nhanh & 18 mốc số vàng.
3. **CNXHKH (94 câu • 3 phần)**: Bộ câu hỏi trắc nghiệm chuẩn đề cương ôn tập.

## Cấu trúc thư mục
```text
├── index.html              # Khung giao diện chính
├── manifest.json           # Cấu hình PWA
├── sw.js                   # Service Worker lưu đệm Offline
├── version.json            # Phiên bản đồng bộ cache tự động
├── css/                    # Style tách theo chức năng
│   ├── base.css            # Tokens màu/cỡ chữ, reset, nút, form
│   ├── layout.css          # App shell, thanh đầu/đáy, sidebar PC, modal
│   ├── views.css           # Trang chủ, tra cứu, sổ tay, flashcard, máy tính, nhạc
│   └── quiz.css            # Làm bài, giải thích từng đáp án, desk 3 khối PC
├── js/                     # Logic tách module qua namespace window.QuizApp
│   ├── config.js           # Cấu hình môn học, store, bộ lọc câu hỏi
│   ├── utils.js            # Tiện ích chuỗi, trộn, bộ tính toán an toàn, parse YouTube
│   ├── views.js            # Render Trang chủ, Đề cương, Tra cứu, Sổ tay & Flashcard
│   ├── quiz.js             # Engine làm bài, chấm điểm, đồng hồ, cử chỉ vuốt
│   ├── music.js            # Trình phát nhạc YouTube mini & tắt tiếng nhanh (phím M)
│   └── main.js             # Khởi tạo app, gắn sự kiện, phím tắt & kiểm tra PWA
├── data/                   # Dữ liệu câu hỏi & sổ tay
│   ├── thue.js
│   ├── tttc.js
│   ├── cnxhkh.js
│   └── cheatsheets.js
└── docs/                   # Tài liệu gốc tham khảo (giáo trình PDF & đề cương DOCX chuẩn hóa kebab-case)
    ├── thue/
    │   └── de-cuong-on-tap-ly-thuyet.pdf
    └── tttc/
        ├── bai-giang/      # bai-giang-chep-loi.docx, tong-hop-on-thi-tttc.docx
        ├── bo-sung/        # cau-hoi-tttc.docx, on-tap-tttc.docx, trac-nghiem-tttc.docx
        └── giao-trinh/     # chuong-01..07-*.pdf
```

## Tính năng nổi bật
- **Học thông minh & Thi thử tính giờ**: Lọc `🎯 Trọng tâm 9+`, `🧮 Tính toán`, `⚠️ Bẫy & So sánh`, trộn câu/đáp án thông minh, chế độ ưu tiên câu hay sai.
- **Giải thích chi tiết từng phương án**: Nêu rõ vì sao đáp án đúng là đúng và từng phương án nhiễu sai ở đâu (kể cả khi bật trộn `A/B/C/D`), kèm dẫn chứng luật/bài giảng.
- **Tiện ích khi học**: Sổ tay tóm tắt + Flashcard lật thẻ, Máy tính bỏ túi an toàn, Trình phát nhạc nền YouTube mini (hỗ trợ phím `M` tắt tiếng nhanh), Dark Mode, Sao lưu/Khôi phục JSON.
