# Ôn Thi Trắc Nghiệm Đa Môn (PWA Offline)

**Link truy cập trực tiếp (GitHub Pages):** https://trantien2k5.github.io/on-thi-trac-nghiem/  
**Kho mã nguồn GitHub:** https://github.com/trantien2k5/on-thi-trac-nghiem  
**Phiên bản hiện tại:** `20261215-80`

Ứng dụng web tĩnh (**PWA Offline**) ôn thi trắc nghiệm đa môn tối ưu cho cả **Mobile** và **PC**, hỗ trợ **Luyện tập thông minh 1 chạm**, **Học kiến thức trước khi làm bài**, giải thích chi tiết từng phương án `A/B/C/D` kèm dẫn chứng pháp lý/bài giảng, thi thử bấm giờ, sổ tay công thức, flashcard và lưu tiến độ bền vững bằng `IndexedDB`.

---

## Các môn học hiện có (Tổng cộng 1.345 câu)

| STT | Môn học | Số câu | Phạm vi & Tài liệu đối chiếu |
| --- | --- | --- | --- |
| 1 | **Thanh toán quốc tế (`ttqt`)** | **266 câu** (`107` câu trọng tâm) • 6 chương | Bám sát 11 buổi giảng cô Phan Thị Phương Linh, đề cương FIN424 (VHU), giáo trình PGS.TS Trần Hoàng Ngân, ULB 1930, BEA 1882, Công ước Geneva 1931, Luật CCCN 2005, UCP 600, ISBP 821 (07/2023), eUCP 2.1, URR 725, URC 522, ISP 98, Incoterms® 2020, Luật Các TCTD 2024 & TT 21/2024/TT-NHNN. Kèm **40 bài giảng kiến thức (`preStudy`)** phủ 100% câu hỏi, **9 đề thi chuẩn cấu trúc VHU (50 câu / 75 phút, 3 tầng Biết → Hiểu → Vận dụng)** và tài liệu Word/Markdown. |
| 2 | **Môn Thuế (`thue`)** | **231 câu** • 6 chương | Bao gồm các câu cập nhật theo hệ thống luật 2025–2026 (Luật GTGT 48/2024, TNDN 67/2025, TTĐB 66/2025, TNCN 109/2025, NQ 198/2025...), giải thích & căn cứ pháp lý kèm Sổ tay `6` chuyên đề luật 2026. |
| 3 | **Thị trường tài chính (`tttc`)** | **223 câu** (`135` câu Trọng tâm 9+) • 7 chương | Giải thích chi tiết từng phương án `A/B/C/D`, dẫn chứng bài giảng & Luật Chứng khoán 54/2019/QH14 (sửa đổi bởi Luật 56/2024/QH15 & NĐ 245/2025/NĐ-CP), kèm Sổ tay `18` công thức, `14` mốc số và `14` bẫy hay sai. |
| 4 | **Chủ nghĩa xã hội khoa học (`cnxhkh`)** | **94 câu** • 3 phần | Bộ câu hỏi trắc nghiệm chuẩn đề cương ôn tập kèm đáp án và `5` nhóm kiến thức cốt lõi trong Sổ tay. |
| 5 | **Quản trị ngân hàng thương mại (`qtnhtm`)** | **81 câu** • 9 chương | Chắt lọc Slide HK1 2026–2027 (Ch.1–Ch.9): câu hỏi bản chất đánh đổi, `8` chuyên đề bản chất, `7` công thức bài tập, `5` dàn ý tự luận và tài liệu ôn tự luận. |
| 6 | **Quan hệ Quốc tế (`qhqt`)** | **450 câu** (`252` câu độc bản) • 9 đề gốc (50 câu/đề) | Biên soạn đáp án & giải thích chi tiết từng phương án `A/B/C/D` cho trọn bộ 9 đề HK3 2025–2026 (giữ nguyên cấu trúc 50 câu/đề, hỗ trợ cả Luyện tập & Thi thử 75 phút), đối chiếu giáo trình Nhập môn QHQT, Công ước Montevideo 1933, Công ước Viên 1961, UNCLOS 1982, Công ước Hà Nội 10/2025 & các điểm nóng 2025–2026. |

---

## Tính năng nổi bật

- **Luyện tập thông minh 1 chạm (`mode: 'smart'`)**: Tự động sắp xếp và chọn câu hỏi kế tiếp theo độ ưu tiên (câu làm sai cần ôn → câu chưa làm → ôn củng cố) mà không cần lọc thủ công.
- **Học kiến thức trước khi làm bài (`preStudy`)**: Môn Thanh toán quốc tế cung cấp 40 bài giảng cô đọng (định nghĩa, giải thích, công thức, ví dụ) gắn trực tiếp với từng chương câu hỏi.
- **Làm bài rõ nét & Đáp án Xanh / Đỏ**: Khung câu hỏi và 4 ô đáp án `A/B/C/D` tách khối dễ đọc trên màn hình dọc; chọn đúng hiển thị xanh lá, chọn sai hiển thị đỏ, giải thích chi tiết từng phương án (vẫn khớp chính xác khi bật trộn `A/B/C/D`) kèm dẫn chứng.
- **Thi thử tính giờ & Chế độ đề A4**: Hỗ trợ cấu hình đề thi chuẩn (`50 câu / 75 phút` với TTQT; `40 câu / 30 phút` với các môn còn lại), trộn câu/đáp án và chế độ xem kiểu giấy thi A4.
- **Lưu trữ hai lớp (`IndexedDB` + `localStorage`)**: Đồng bộ tiến độ học bền vững trên Mobile/PC qua `IndexedDB`, tự động dự phòng `localStorage` an toàn (không xóa dữ liệu cũ khi đầy bộ nhớ) và hỗ trợ Xuất/Nhập file JSON sao lưu.
- **Tiện ích học tập tích hợp**: Môn vừa học tự động lên đầu danh sách, Sổ tay công thức & Flashcard lật thẻ, Tra cứu nhanh toàn bộ câu hỏi, Máy tính bỏ túi, Dark Mode, và trình phát nhạc nền (hỗ trợ cả file MP3 sẵn trong `music/` lẫn link/video YouTube, phím `M` tắt tiếng nhanh).

---

## Cấu trúc thư mục

```text
├── index.html                    # Giao diện chính & nạp tài nguyên ứng dụng
├── manifest.json                 # Cấu hình cài đặt PWA
├── sw.js                         # Service Worker phục vụ ngoại tuyến (Offline cache)
├── version.json                  # Phiên bản ứng dụng phục vụ làm mới cache
├── icon.svg                      # Biểu tượng ứng dụng
├── README.md                     # Tài liệu mô tả dự án
├── tests/
│   └── app.test.js               # Bộ test kiểm tra dữ liệu, lưu trữ, Smart Loop & PWA (`node tests/app.test.js`)
├── css/
│   ├── base.css                  # Tokens màu sắc, cỡ chữ, reset, nút và điều khiển
│   ├── layout.css                # App shell, header/bottom nav, sidebar PC, modal
│   ├── views.css                 # Màn hình chọn môn, trang chủ môn học, tra cứu, sổ tay, nhạc
│   └── quiz.css                  # Giao diện làm bài, đáp án xanh/đỏ, giải thích và chế độ A4
├── js/
│   ├── storage.js                # Kho lưu trữ IndexedDB + localStorage an toàn & chuẩn hoá dữ liệu
│   ├── config.js                 # Đăng ký 5 môn học, DOM refs & trạng thái runtime toàn cục
│   ├── utils.js                  # Tiện ích định dạng chuỗi, trộn mảng, tính toán an toàn, YouTube
│   ├── subject-bank.js           # Lập chỉ mục câu hỏi, lọc chương/từ khoá & chia đề thi thử chuẩn
│   ├── smart-ai.js               # Thuật toán AI Luyện tập thông minh (Ebbinghaus, thời gian phản xạ & vá lỗ hổng)
│   ├── quiz.js                   # Engine làm bài, thi thử A4, giải thích, thống kê kết quả & điều hướng
│   ├── views.js                  # Render màn hình chọn môn, trang chủ môn học, bài giảng & điều hướng view
│   ├── study-tools.js            # Tra cứu ngân hàng câu hỏi, Sổ tay công thức & Flashcard lật thẻ
│   ├── music.js                  # Trình phát nhạc nền MP3 nội bộ & YouTube mini
│   └── main.js                   # Khởi tạo ứng dụng, nạp lại lưu trữ, sự kiện, phím tắt & PWA
├── data/
│   ├── ttqt.js                   # Dữ liệu Thanh toán quốc tế (266 câu, 40 bài giảng, 6 bộ đề)
│   ├── thue.js                   # Dữ liệu Môn Thuế (231 câu)
│   ├── tttc.js                   # Dữ liệu Thị trường tài chính (223 câu)
│   ├── cnxhkh.js                 # Dữ liệu CNXHKH (94 câu)
│   ├── qtnhtm.js                 # Dữ liệu Quản trị NHTM (81 câu)
│   ├── qhqt.js                   # Dữ liệu Quan hệ Quốc tế (9 đề gốc × 50 câu = 450 câu)
│   └── cheatsheets.js            # Sổ tay tóm tắt, công thức & bẫy thi cho cả 6 môn
├── music/                        # Nhạc nền MP3 offline tích hợp sẵn
└── docs/                         # Tài liệu học tập & đề cương tham khảo
    ├── quan-he-quoc-te/
    │   ├── 01..09. ĐỀ.docx       # 9 đề gốc Quan hệ Quốc tế (50 câu/đề)
    │   └── dap-an-quan-he-quoc-te.md # Đáp án & giải thích chi tiết toàn bộ 9 đề
    ├── thue/
    │   └── de-cuong-on-tap-ly-thuyet.pdf
    ├── quan-tri-ngan-hang-thuong-mai/
    │   └── tai-lieu-on-tu-luan-qtnhtm.md
    ├── thanh-toan-quoc-te/
    │   ├── thanh-toan-quoc-te-phan-1.md
    │   ├── thanh-toan-quoc-te-phan-2.md
    │   └── tong-hop-kien-thuc-thanh-toan-quoc-te.docx
    └── thi-truong-tai-chinh/
        ├── bai-giang/            # bai-giang-chep-loi.docx, tong-hop-day-du-bai-giang-tttc-mobile.docx, tong-hop-on-thi-tttc.docx
        ├── bo-sung/              # cau-hoi-tttc.docx, on-tap-tttc.docx, trac-nghiem-tttc.docx
        └── giao-trinh/           # chuong-01..07-*.pdf
```

---

## Chạy cục bộ (Local)

Mở trực tiếp qua HTTP server tĩnh bất kỳ trong thư mục dự án (ví dụ Python):

```bash
python -m http.server 8080
```

Sau đó truy cập `http://localhost:8080` trên trình duyệt.
