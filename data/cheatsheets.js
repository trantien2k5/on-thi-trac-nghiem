// Handbooks, Formulas, Golden Numbers & Exam Traps for all subjects
window.SUBJECT_CHEATSHEETS = {
  tttc: {
    sections: [
      {
        id: 'formulas',
        title: '🧮 Toàn bộ Công thức tính nhanh (TTTC)',
        badge: '18 công thức',
        items: [
          {
            name: 'Giá trị tài sản ròng Quỹ (NAV)',
            formula: 'NAV = Tổng tài sản − Tổng nợ phải trả',
            note: 'Ch.1 & Ch.5 • Tương đương Vốn chủ sở hữu của công ty cổ phần.'
          },
          {
            name: 'Giá trị 1 Chứng chỉ quỹ (NAV/CCQ)',
            formula: 'NAV / 1 CCQ = NAV của quỹ ÷ Tổng số CCQ đang lưu hành',
            note: 'Ch.1 & Ch.5 • Quỹ mở giao dịch trực tiếp với CTQLQ đúng theo giá NAV này.'
          },
          {
            name: 'Đấu thầu khối lượng OMO (khi đăng ký vượt mức)',
            formula: 'Lượng trúng = (Đăng ký của NH ÷ Tổng đăng ký) × Lượng NHNN chào bán',
            note: 'Ch.2 • VD: Sacombank đk 2.400 / Tổng 12.000 = 20% × 6.000 = 1.200 tỷ.'
          },
          {
            name: 'Lãi suất chiết khấu Tín phiếu (Y_discount)',
            formula: 'Y = [(F − B) ÷ F] × (360 ÷ N)',
            note: 'Ch.2 • F: Mệnh giá; B: Giá bán chiết khấu; N: Số ngày lưu hành. Suy ra B = F × [1 − Y × (N ÷ 360)].'
          },
          {
            name: 'Tổng tiền nhận khi đáo hạn Chứng chỉ tiền gửi (CDs)',
            formula: 'S_đh = F × [1 + (i ÷ 360) × n]',
            note: 'Ch.2 • i: Lãi suất danh nghĩa %/năm; n: Số ngày thực tế kỳ hạn (VD 181 ngày).'
          },
          {
            name: 'Trái tức & Lãi suất thả nổi Trái phiếu',
            formula: 'Trái tức = Mệnh giá × Lãi suất coupon\nLãi suất thả nổi = Lãi suất tham chiếu + Biên độ phụ trội cố định',
            note: 'Ch.3 • VD: Bình quân 4 NH quốc doanh 8% + phụ trội 4% = 12%/năm.'
          },
          {
            name: 'Số lượng cổ phiếu đang lưu hành & Vốn điều lệ',
            formula: 'SLCP đang lưu hành = SLCP đã phát hành − SLCP quỹ\nVốn điều lệ = 10.000đ × SLCP đã phát hành',
            note: 'Ch.4 • BẪY: Vốn điều lệ nhân với ĐÃ PHÁT HÀNH, còn Vốn hóa/BV/EPS chia cho ĐANG LƯU HÀNH!'
          },
          {
            name: 'Vốn hóa thị trường (Market Cap)',
            formula: 'Vốn hóa = Thị giá cổ phiếu × SLCP đang lưu hành',
            note: 'Ch.4 • Chỉ tính trên số cổ phiếu đang lưu hành (đã trừ cổ phiếu quỹ).'
          },
          {
            name: 'Giá trị sổ sách (BV) & Lợi nhuận trên 1 CP (EPS)',
            formula: 'BV = (VCSH − Giá trị CP ưu đãi) ÷ SLCP đang lưu hành\nEPS = (LN sau thuế − Cổ tức ưu đãi) ÷ SLCP phổ thông đang lưu hành',
            note: 'Ch.4 • VCSH = Tổng tài sản − Tổng nợ phải trả. Nhớ trừ phần ưu đãi ở tử số!'
          },
          {
            name: 'Cổ tức tiền mặt / 1 cổ phiếu & Lãi vốn',
            formula: 'Cổ tức tiền mặt = Tỷ lệ thực hiện (%) × Mệnh giá (10.000đ)\nLãi trên vốn = Giá bán − Giá mua trước đây',
            note: 'Ch.4 • BẪY: Cổ tức tiền mặt tại VN tính trên mệnh giá 10.000đ, KHÔNG tính trên thị giá!'
          },
          {
            name: 'Ký quỹ Hợp đồng tương lai (Margin Call & Rút lãi)',
            formula: 'Nộp bổ sung (khi Số dư < KQ duy trì) = KQ ban đầu − Số dư hiện tại\nRút tối đa (khi Số dư > KQ ban đầu) = Số dư hiện tại − KQ ban đầu',
            note: 'Ch.5 • BẪY: Nộp bổ sung về đúng KÝ QUỸ BAN ĐẦU (không phải về ký quỹ duy trì). Đóng hết vị thế mới rút được 100%.'
          },
          {
            name: 'Thanh toán bù trừ hàng ngày HĐTL',
            formula: 'Lãi/Lỗ ngày t = (Giá ngày t − Giá ngày t−1) × Hệ số quy mô hợp đồng',
            note: 'Ch.5 • Giá tăng → Mua LÃI, Bán LỖ; Giá giảm → Bán LÃI, Mua LỖ.'
          },
          {
            name: 'Chi phí & Thanh toán Chứng quyền có đảm bảo (CW Mua)',
            formula: 'Chi phí quyền 1 CKCS = Giá CW × Số CW theo tỷ lệ chuyển đổi\nTiền nhận đáo hạn = Giá thanh toán CKCS − Giá thực hiện (nếu > 0)',
            note: 'Ch.5 • VD CHPG2301 (2:1, giá 1.680đ, X=19k): Chi phí 3.360đ; HPG=25k → nhận 6.000đ (lãi ròng 2.640đ).'
          },
          {
            name: 'Lãi suất đơn, Lãi suất kép & Lãi suất thực (Fisher)',
            formula: 'Lãi đơn: V_n = V_0 × (1 + n × i) | Lãi kép: V_n = V_0 × (1 + i)^n\nLãi suất thực: r ≈ i − π  (chính xác: r = [(1 + i) ÷ (1 + π)] − 1)',
            note: 'Ch.1 & Ch.2 • BẪY: Lãi thực phải TRỪ lạm phát π (không cộng!). VD i=7%, π=3% → r ≈ 4%.'
          },
          {
            name: 'Lãi suất hiện hành Trái phiếu (Current Yield)',
            formula: 'Current Yield = Trái tức hàng năm ÷ Thị giá hiện tại',
            note: 'Ch.3 • Nếu Thị giá < Mệnh giá thì Current Yield > Lãi suất danh nghĩa (coupon).'
          },
          {
            name: 'Thuế TNCN chuyển nhượng chứng khoán & Giá điều chỉnh ngày GDKHQ',
            formula: 'Thuế TNCN = 0,1% × Giá chuyển nhượng từng lần (kể cả khi lỗ)\nGiá tham chiếu GDKHQ: P_tc = (P_trước − Cổ tức tiền mặt) ÷ (1 + Tỷ lệ thưởng CP)',
            note: 'Ch.4 & Ch.7 • Cổ tức bằng CP không đổi tổng VCSH và không đổi tỷ lệ sở hữu của từng cổ đông.'
          },
          {
            name: 'Điểm hòa vốn & Lợi nhuận Quyền chọn Mua (Call Option)',
            formula: 'Điểm hòa vốn Call = Giá thực hiện (X) + Phí (C)\nLợi nhuận ròng = max(0, S_T − X) − C',
            note: 'Ch.5 • Với Quyền chọn Bán (Put): Điểm hòa vốn = X − P.'
          },
          {
            name: 'Giới hạn nợ & Phân phối khi đăng ký vượt mức (Ch.6)',
            formula: 'Tổng nợ phải trả (gồm TP) ≤ 5 × Vốn chủ sở hữu\nMỗi đợt chào bán TP công chúng ≤ Vốn chủ sở hữu\nSLCP được mua = (Lượng phát hành ÷ Tổng đăng ký) × Lượng đặt mua',
            note: 'Ch.6 • Áp dụng cho phát hành TPDN; miễn trừ trần 5× nếu TCTD bảo lãnh toàn bộ gốc & lãi.'
          }
        ]
      },
      {
        id: 'numbers',
        title: '🔢 Bảng Con số vàng & Mốc Luật CK 2019',
        badge: '18 mốc số',
        items: [
          {
            name: '10.000đ / 100.000đ / 100 triệu đồng',
            formula: 'Cổ phiếu & CCQ: 10.000đ | Trái phiếu công chúng & TPCP: 100.000đ | TPDN riêng lẻ: ≥ 100 triệu đồng',
            note: 'Mệnh giá chuẩn tại Việt Nam (TPDN riêng lẻ nâng lên 100 triệu theo NĐ 65).'
          },
          {
            name: 'Tối thiểu 3 cổ đông (CTCP)',
            formula: 'Công ty cổ phần: tối thiểu 3 thành viên, tối đa không giới hạn',
            note: 'Quỹ thành viên: 2 đến 99 thành viên (đều phải là NĐT CK chuyên nghiệp).'
          },
          {
            name: '30 tỷ đồng (Ngưỡng Đại chúng / IPO / Chào bán)',
            formula: 'Vốn điều lệ đã góp ≥ 30 tỷ đồng',
            note: 'Điều kiện bắt buộc để thành CTCP đại chúng (Điều 32), IPO cổ phiếu, chào bán thêm CP và phát hành TPDN ra công chúng.'
          },
          {
            name: '100 tỷ / 2 tỷ / 1 tỷ (NĐT CK chuyên nghiệp)',
            formula: 'Tổ chức VĐL > 100 tỷ (hoặc niêm yết) | Cá nhân danh mục ≥ 2 tỷ (180 ngày) | Thu nhập chịu thuế ≥ 1 tỷ',
            note: 'BẪY: Có bằng ĐH/ThS/TS tài chính nhưng KHÔNG có chứng chỉ hành nghề CK thì KHÔNG phải NĐT chuyên nghiệp.'
          },
          {
            name: '< 100 NĐT vs. ≥ 100 NĐT',
            formula: 'Riêng lẻ: < 100 NĐT (tối đa 99, không kể NĐT chuyên nghiệp)\nCông chúng: ≥ 100 NĐT hoặc truyền thông đại chúng / NĐT không xác định',
            note: 'Nếu chỉ bán cho NĐT chuyên nghiệp (dù > 100 người) vẫn là chào bán riêng lẻ.'
          },
          {
            name: '1 năm có lãi vs. 2 năm liên tục có lãi',
            formula: '1 năm liền trước có lãi: Phát hành TPDN công chúng & Chào bán thêm CP\n2 năm liên tục có lãi: IPO cổ phiếu lần đầu ra công chúng',
            note: 'NĐT chiến lược khi CPH DNNN cũng yêu cầu 2 năm gần nhất có lãi & không lỗ lũy kế.'
          },
          {
            name: '5% / 10% / 15% / 20% (Tỷ lệ cổ phần)',
            formula: '≥ 5%: Cổ đông lớn | ≥ 10%: Đề cử HĐQT & BKS (và chuẩn đại chúng Điều 32a)\n≥ 15%: IPO bán cho ≥ 100 NĐT nhỏ | ≥ 20%: CĐ sáng lập & CĐ lớn giữ sau IPO (1 năm)',
            note: 'Học thuộc chính xác từng tỷ lệ tránh nhầm 5% với 10% hay 15% với 20%.'
          },
          {
            name: '3 năm vs. 1 năm vs. 6 tháng (Phong tỏa chuyển nhượng)',
            formula: 'Cổ đông sáng lập / Ưu đãi biểu quyết / NĐT chiến lược: ≥ 3 năm\nNĐT CK chuyên nghiệp mua CP riêng lẻ: ≥ 1 năm | Khoảng cách giữa các đợt riêng lẻ: ≥ 6 tháng',
            note: 'VPBank – SMBC cam kết giữ tới 5 năm (cao hơn sàn 3 năm của luật).'
          },
          {
            name: '≤ 2 ngày vs. ≥ 3 ngày làm việc & 365 ngày (Ngoại hối)',
            formula: '≤ 2 ngày làm việc: Giao ngay (Spot) | ≥ 3 ngày làm việc: Kỳ hạn (Forward)\nNgoại tệ – VND: tối đa 365 ngày | Ngoại tệ – Ngoại tệ: không giới hạn 365 ngày',
            note: 'Tính theo ngày làm việc (trừ thứ 7, CN, ngày lễ). Ký thứ 6 giao thứ 3 vẫn là Giao ngay!'
          },
          {
            name: '3 – 24 tháng & Trước 2 ngày (Chứng quyền CW)',
            formula: 'Thời hạn CW: tối thiểu 3 tháng, tối đa 24 tháng\nNgày giao dịch cuối cùng: trước ngày đáo hạn 2 ngày',
            note: 'VN hiện chỉ có CW Mua trên cổ phiếu và thanh toán bằng tiền mặt.'
          },
          {
            name: '65% (REIT) / 50% (Room ngoại) / 70% (Dự án)',
            formula: 'REIT: ≥ 65% doanh thu BĐS | Room ngoại tối đa: 50% | Chào bán thêm cho dự án: bán ≥ 70%',
            note: 'Nếu chào bán cho dự án bán từ 70% đến < 100% phải kèm phương án bù đắp phần thiếu.'
          },
          {
            name: '10 / 20 / 30 / 90 ngày (Phân phối & Lên sàn)',
            formula: 'Đăng ký mua ≥ 20 ngày | Hoàn tất ≤ 90 ngày | Báo cáo UBCKNN: 10 ngày | Giao CK: 30 ngày',
            note: 'Đại chúng điểm a lên UPCoM trong 30 ngày và chờ 2 năm mới được niêm yết; IPO niêm yết ngay trong 30 ngày.'
          },
          {
            name: '±7% / ±10% / ±15% & Lô 100 / T+2,5 (Giao dịch 3 sàn)',
            formula: 'Biên độ thường: HOSE ±7% | HNX ±10% | UPCoM ±15% (Ngày đầu: ±20% / ±30% / ±40%)\nLô chẵn: bội số 100 CP (lô lẻ 1–99) | Chu kỳ thanh toán: T+2 (nhận tiền/CK trưa T+2)',
            note: 'Ch.7 • HOSE & HNX là sàn NIÊM YẾT; UPCoM là sàn ĐĂNG KÝ GIAO DỊCH. VNX giữ 100% vốn HOSE & HNX.'
          },
          {
            name: 'Ưu đãi Cổ phần hóa DNNN (3% / 100 / 200 / 500 / 5 năm)',
            formula: 'Công đoàn: ≤ 3% VĐL (10.000đ, giữ 3 năm) | NLĐ thâm niên: 100 CP/năm (6.000đ)\nCam kết ≥ 3 năm: NLĐ thường 200 CP/năm (tối đa 2.000) | Chuyên gia: 500 CP/năm | Tư vấn CPH: ≥ 5 năm KN',
            note: 'Doanh nghiệp CPH phải lưu ký VSD và lên UPCoM tối đa trong 90 ngày sau chào bán.'
          }
        ]
      },
      {
        id: 'traps',
        title: '⚠️ Top Bẫy trắc nghiệm & Cặp hay nhầm',
        badge: '14 cặp bẫy',
        items: [
          {
            name: 'Kênh luân chuyển vốn vs. Hình thức huy động vốn',
            formula: '3 phương thức (2 kênh): Trực tiếp, Bán trực tiếp, Gián tiếp\n2 hình thức huy động vốn của DN: Vốn vay (Trái phiếu/Thương phiếu) & Vốn góp (Cổ phiếu)',
            note: 'Nhà nước CHỈ huy động vốn vay, tuyệt đối không huy động vốn góp.'
          },
          {
            name: 'Chọn lựa đối nghịch vs. Rủi ro đạo đức',
            formula: 'Chọn lựa đối nghịch: TẠI THỜI ĐIỂM giao dịch (chọn nhầm DN xấu)\nRủi ro đạo đức: SAU KHI giao dịch (nhận tiền rồi dùng sai mục đích)',
            note: 'Định chế TC phi ngân hàng bị cấm: nhận tiền gửi cá nhân, nhận TG không kỳ hạn, cung ứng TT qua TK.'
          },
          {
            name: 'Cổ phiếu & Trái phiếu vs. Thương phiếu & Trái phiếu',
            formula: 'CP & TP: Cùng thời hạn (TT vốn) nhưng khác nghĩa vụ TC (Vốn CP vs. Nợ)\nThương phiếu & TP: Khác thời hạn (TT tiền tệ vs. TT vốn) nhưng cùng Thị trường nợ',
            note: 'Ngân hàng/CTCK phát hành trái phiếu vẫn gọi là Trái phiếu doanh nghiệp (không có "trái phiếu ngân hàng").'
          },
          {
            name: 'Ngắn hạn TTTC vs. Ngắn hạn Trái phiếu',
            formula: 'Thị trường tiền tệ (ngắn hạn): ≤ 12 tháng (52 tuần)\nRiêng Trái phiếu ngắn hạn: 1 – 5 năm (Trung hạn: 5–10 năm; Dài hạn: > 10 năm)',
            note: 'Thời hạn trái phiếu là số năm lưu hành CÒN LẠI (VD phát hành 2020 kỳ hạn 10 năm → 2026 còn 4 năm).'
          },
          {
            name: 'TP có thể mua lại vs. TP có thể bán lại',
            formula: 'TP có thể mua lại (Callable): Lợi cho TỔ CHỨC PHÁT HÀNH (khi lãi suất giảm)\nTP có thể bán lại (Puttable): Lợi cho TRÁI CHỦ (tăng thanh khoản)',
            note: 'Thị giá TP lãi suất cố định luôn biến động NGƯỢC CHIỀU với lãi suất thị trường.'
          },
          {
            name: 'Repo vs. Cầm cố / Cầm đồ',
            formula: 'Repo: CÓ chuyển giao quyền sở hữu tạm thời (bên giữ được hưởng lãi phát sinh)\nCầm cố/Cầm đồ: KHÔNG chuyển giao quyền sở hữu',
            note: 'Giá phát hành ban đầu của Repo luôn NHỎ HƠN giá thị trường để phòng ngừa rủi ro.'
          },
          {
            name: 'TTCK Phái sinh VN vs. Thị trường Ngoại hối VN vs. MXV',
            formula: 'TTCK phái sinh VN: KHÔNG có Hoán đổi (Swap)\nNgoại hối VN: KHÔNG có Tương lai (Futures) | Hàng hóa MXV: Đủ cả 4 loại',
            note: 'Thị trường phái sinh chỉ phản ánh KỲ VỌNG về giá tương lai, KHÔNG cung cấp dự báo chắc chắn.'
          },
          {
            name: 'Hợp đồng quyền chọn (Options) vs. Chứng quyền (CW)',
            formula: 'Option là CÔNG CỤ PHÁI SINH (không có khái niệm "giá quyền chọn", chỉ có Giá thực hiện X & Phí)\nCW là một loại CHỨNG KHOÁN (chỉ CTCK phát hành)',
            note: 'CW tại VN hiện chỉ có CW Mua trên cổ phiếu, thanh toán tiền mặt.'
          },
          {
            name: 'Quỹ đóng vs. Quỹ mở',
            formula: 'Quỹ đóng: Phát hành 1 lần, không mua lại, niêm yết (thị giá ≠ NAV), thời hạn xác định\nQuỹ mở: Phát hành/mua lại liên tục theo NAV, không niêm yết, giữ tiền mặt, vô hạn',
            note: 'Quỹ mở được chào bán thêm CCQ; Quỹ đóng thì KHÔNG.'
          },
          {
            name: 'Công ty chứng khoán vs. Công ty đầu tư chứng khoán',
            formula: 'CTCK: Doanh nghiệp môi giới, tự doanh, bảo lãnh, tư vấn đầu tư (4 nghiệp vụ)\nCông ty đầu tư CK: Là Quỹ đầu tư dạng công ty (có HĐQT, được quyền đổi CTQLQ)',
            note: 'NĐT mua CCQ tức là góp vốn vào Quỹ đầu tư, KHÔNG phải góp vốn vào Công ty quản lý quỹ.'
          },
          {
            name: 'Sơ cấp vs. Thứ cấp & UPCoM vs. OTC',
            formula: 'Sơ cấp: Tạo VỐN cho DN, không liên tục, giá do TCPH ấn định\nThứ cấp: Tạo THANH KHOẢN, không tăng vốn DN/nền kinh tế | UPCoM là TẬP TRUNG; OTC là PHI TẬP TRUNG',
            note: 'VNX là công ty mẹ của HOSE và HNX (HNX quản lý sàn HNX và sàn UPCoM).'
          },
          {
            name: 'TPCP riêng lẻ vs. TPDN riêng lẻ',
            formula: 'TPDN riêng lẻ: Bán cho NĐT CK chuyên nghiệp (cá nhân cần XHTN + TSĐB/BL)\nTPCP riêng lẻ: KHÔNG xét chuẩn NĐT chuyên nghiệp (bán cho đối tượng chỉ định/đại lý NHTM)',
            note: 'TPCP cấm dùng kinh phí do ngân sách nhà nước cấp để mua.'
          },
          {
            name: 'Lưu ký tại VSD vs. Gửi tiền Ngân hàng',
            formula: 'CTCK tại VSD: CẤM dùng chứng khoán của khách hàng cho lợi ích riêng (tách biệt tuyệt đối)\nNgân hàng: ĐƯỢC dùng tiền gửi khách hàng để cho vay lại vì có trả lãi',
            note: 'Ngân hàng thanh toán TTCK VN là BIDV; thanh toán theo nguyên tắc DVP (đồng thời).'
          },
          {
            name: 'Nguyên tắc khớp lệnh đấu giá trên Sở GDCK',
            formula: 'Bên MUA: Ưu tiên giá CAO trước | Bên BÁN: Ưu tiên giá THẤP trước',
            note: 'Đặt mua đúng bằng giá chào bán thấp nhất sẽ khớp mua ngay.'
          }
        ]
      }
    ]
  },

  thue: {
    sections: [
      {
        id: 'law2026',
        title: '⚡ Điểm mới Luật Thuế 2025–2026',
        badge: '6 luật mới',
        items: [
          {
            name: 'Bãi bỏ hoàn toàn Lệ phí môn bài',
            formula: 'Chấm dứt thu, nộp lệ phí môn bài từ 01/01/2026 (NQ 198/2025/QH15)',
            note: 'Không còn nộp lệ phí môn bài theo tháng, quý hay năm.'
          },
          {
            name: 'Cơ quan cao nhất ngành Thuế',
            formula: 'Cục Thuế thuộc Bộ Tài chính (Quyết định 381/QĐ-BTC từ 01/03/2025)',
            note: 'Thay thế Tổng cục Thuế trước đây; trực thuộc có Thuế tỉnh/TP và Thuế cơ sở.'
          },
          {
            name: 'Luật Thuế GTGT 48/2024/QH15 & NĐ 181/2025',
            formula: 'Hiệu lực từ 01/07/2025 • Ngưỡng không chịu thuế hộ KD nâng lên 200 triệu/năm (từ 01/01/2026)',
            note: 'Điều kiện khấu trừ VAT đầu vào bắt buộc chứng từ thanh toán không dùng tiền mặt theo quy định mới.'
          },
          {
            name: 'Luật Thuế TNDN 67/2025/QH15 & NĐ 320/2025',
            formula: 'Thuế suất phổ thông 20% • Bổ sung thuế suất ưu đãi 15% & 17% cho DN nhỏ/siêu nhỏ',
            note: 'Hiệu lực từ 01/10/2025, áp dụng kỳ tính thuế năm 2025.'
          },
          {
            name: 'Luật Thuế TNCN 109/2025/QH15 & NĐ 141/2026',
            formula: 'Biểu thuế lũy tiến rút gọn 5 bậc (5%–35%) • Nâng mức giảm trừ gia cảnh mới',
            note: 'Chú ý phân biệt quy định cũ và mức mới áp dụng từ 2026 trong bộ lọc "Luật mới".'
          },
          {
            name: 'Luật Thuế TTĐB 66/2025/QH15 (từ 01/01/2026)',
            formula: 'Bổ sung nước giải khát có đường > 5g/100ml vào diện chịu thuế TTĐB & lộ trình tăng thuế rượu/bia/thuốc lá',
            note: 'Ôn tập kỹ 36 câu gắn tag ⚡ Luật mới ở màn hình chính để tránh nhầm đáp án cũ.'
          }
        ]
      }
    ]
  },

  cnxhkh: {
    sections: [
      {
        id: 'core',
        title: '📘 Trọng tâm ôn tập CNXHKH',
        badge: '5 chuyên đề',
        items: [
          {
            name: 'Giai cấp công nhân & Sứ mệnh lịch sử',
            formula: 'Hệ tư tưởng của GCCN: Chủ nghĩa Mác – Lênin | Gắn với nền sản xuất Đại công nghiệp',
            note: 'Con đường giải phóng: Cách mạng XHCN; nhiệm vụ cơ bản đầu tiên: giành lấy chính quyền.'
          },
          {
            name: 'Chủ nghĩa xã hội & Thời kỳ quá độ',
            formula: '2 hình thức quá độ: Trực tiếp (từ CNTB phát triển) & Gián tiếp (Việt Nam bỏ qua chế độ TBCN)',
            note: 'Đặc điểm nổi bật thời kỳ quá độ: tồn tại đan xen cái cũ và cái mới trên mọi lĩnh vực.'
          },
          {
            name: 'Dân chủ XHCN & Nhà nước XHCN',
            formula: 'Bản chất: Quyền lực thuộc về nhân dân | Nhà nước pháp quyền XHCN Việt Nam do Đảng CSVN lãnh đạo',
            note: 'Dân chủ vừa là mục tiêu, vừa là động lực của công cuộc xây dựng CNXH.'
          },
          {
            name: 'Cơ cấu xã hội – giai cấp & Liên minh',
            formula: 'Nòng cốt liên minh: Công nhân – Nông dân – Đội ngũ trí thức',
            note: 'Trong thời kỳ quá độ ở VN, cơ cấu xã hội – giai cấp biến đổi đa dạng và xích lại gần nhau.'
          },
          {
            name: 'Vấn đề Dân tộc, Tôn giáo & Gia đình',
            formula: 'Cương lĩnh dân tộc (Lênin): Bình đẳng – Tự quyết – Liên hiệp công nhân tất cả các dân tộc',
            note: 'Tôn giáo mang tính lịch sử, tính quần chúng, tính chính trị; Gia đình là tế bào của xã hội.'
          }
        ]
      }
    ]
  }
};
