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
  },

  qtnhtm: {
    sections: [
      {
        id: 'essence',
        title: '🧠 Bản chất cốt lõi 9 Chương (Tự luận)',
        badge: '9 chương',
        items: [
          {
            name: 'Ch.1: Bản chất NHTM & Khác biệt với DN thường',
            formula: 'Đòn bẩy cực cao (VTC 8–10%, nợ huy động ~90%) • TS tài chính • Rủi ro dây chuyền hệ thống',
            note: 'NHTM làm đủ 3 nghiệp vụ NH (nhận TG, cấp TD, TT qua TK) vì lợi nhuận. Quản trị xoay quanh 4 trụ cột: Thanh khoản, TS Có, TS Nợ, VCSH.'
          },
          {
            name: 'Ch.2 & Ch.9: Bản chất Vốn tự có (VTC)',
            formula: 'VTC = VTC Cấp 1 + VTC Cấp 2 − Khoản phải trừ (Lợi thế TM, lỗ KD, CP quỹ, góp vốn chéo TCTD)',
            note: 'Tuy nhỏ (8–10%) nhưng là tấm đệm chịu lỗ trước để bảo vệ người gửi tiền, kích hoạt niềm tin & quyết định trần huy động/cấp TD.'
          },
          {
            name: 'Ch.3: Quản trị TS Nợ & Đánh đổi Rủi ro ↔ Chi phí',
            formula: 'Vốn rẻ (TG KKH, vay qua đêm) → RRTK & RRLS cao | Vốn đắt (kỳ hạn dài) → Ổn định, rủi ro thấp',
            note: 'Lập KH nguồn vốn phải xuất phát từ quy mô & cơ cấu TS Có. Trần dùng vốn ngắn hạn cho vay TDH: NHTM ≤ 40%, TCTD khác ≤ 30%.'
          },
          {
            name: 'Ch.4: Phân tầng TS Có theo thanh khoản & ghép nguồn',
            formula: 'Dự trữ sơ cấp (lỏng 100%, lãi ~0) → Thứ cấp → Tín dụng (lãi chính) → Đầu tư dài hạn → TSCĐ',
            note: 'Ghép nguồn: KKH → ngắn hạn; Có kỳ hạn → dài hạn; Vốn tự có → TSCĐ (≤ 50% VĐL), liên doanh, đầu tư TC.'
          },
          {
            name: 'Ch.5: Quản trị RRTD & Basel I–II–III',
            formula: 'Basel II (3 trụ cột): Vốn tối thiểu (RRTD + RRHĐ + RRTT) • Thanh tra giám sát • Kỷ luật thị trường',
            note: 'Không triệt tiêu RR về 0 mà giữ trong phạm vi chấp nhận được để tối đa hóa lợi nhuận điều chỉnh rủi ro. Nợ có vấn đề (phục hồi) vs Nợ xấu (xử lý TSĐB).'
          },
          {
            name: 'Ch.6: RRTK (Hệ quả tổng hợp) & Rủi ro tỷ giá',
            formula: 'RRTK = Thiếu tiền mặt ngay HOẶC phải vay/bán TS chi phí quá cao\nFEP > 0: sợ tỷ giá GIẢM | FEP < 0: sợ tỷ giá TĂNG',
            note: 'RRTD, RRLS, tin đồn đều dồn về RRTK (NLPt < 0). Phòng RRTG bằng phái sinh (Forward/Swap/Option), đa dạng rổ ngoại tệ, dự báo & bảo hiểm.'
          },
          {
            name: 'Ch.7: Rủi ro Lãi suất & 3 Mô hình đo lường',
            formula: 'Huy động Thả nổi – Cho vay Cố định → Rủi ro khi LS TĂNG\nHuy động Cố định – Cho vay Thả nổi → Rủi ro khi LS GIẢM',
            note: '3 mô hình đo: Định giá lại (Repricing GAP), Kỳ hạn đến hạn (Maturity), Thời lượng (Duration). Che chắn bằng Swap, FRA, Option, Futures.'
          },
          {
            name: 'Ch.8: Hệ thống 2 cấp & Khung pháp lý NHTM',
            formula: 'Cấp 1: NHNN | Cấp 2: Các TCTD • Chịu 3 luật: Luật NHNN, Luật TCTD, Luật DN',
            note: 'Kiểm soát mạng lưới theo VĐL/chất lượng TS; cấm cho vay ưu đãi/tín chấp người nội bộ & người liên quan; Bảo hiểm TG bảo vệ cá nhân chống rút ồ ạt.'
          }
        ]
      },
      {
        id: 'formulas',
        title: '🧮 Công thức & Bài tập mẫu Tự luận',
        badge: '9 công thức',
        items: [
          {
            name: 'ROA, ROE & Tỷ suất doanh lợi P\' (Ch.1)',
            formula: 'ROA = LN thuần ÷ Tổng TS Có BQ | ROE = LN thuần ÷ VTC BQ\nP\' = LN thuần ÷ TS Có sinh lời (càng gần ROA → TS không sinh lời càng ít)',
            note: 'Mẹo nhận xét: ROE = ROA × (Tổng TS / VCSH). ROA thấp mà ROE cao là dấu hiệu đòn bẩy nợ quá cao (vốn mỏng, rủi ro).'
          },
          {
            name: 'CAR & Hệ số H1, H2 (Ch.2 & Ch.9)',
            formula: 'CAR = (Vốn Cấp 1 + Vốn Cấp 2) ÷ ∑RWA ≥ 8% (Cấp 1 ≥ 4%; Cấp 2 ≤ Cấp 1)\nH1 = VTC ÷ Tổng vốn huy động | H2 = VTC ÷ Tổng TS',
            note: 'VD Slide 21: TS sổ sách 200tr quy đổi RWA = 108tr; VTC = 20tr → CAR = 20/108 = 18,52% > 8% (Đạt).'
          },
          {
            name: 'Chi phí huy động bình quân & TSSLTT (Ch.3)',
            formula: 'LS đầu vào = (∑CP lãi + ∑CP phi lãi) ÷ Vốn khả dụng\nTSSLTT = LS đầu vào + [ROE_sau thuế ÷ (1 − t)] × (VCSH ÷ TS sinh lời)',
            note: 'VD Slide 26–27: (72 + 18) ÷ (80% × 1.700) = 6,62%; TSSLTT = 6,62% + [15% ÷ (1−28%)] × (300 ÷ 1.300) = 11,43%.'
          },
          {
            name: 'Chi phí vốn cận biên & Hỗn hợp (Ch.3)',
            formula: '%CP cận biên = (LS_mới × Vốn_mới − LS_cũ × Vốn_cũ) ÷ Vốn tăng thêm\nLS hòa vốn hỗn hợp = %CP chung ÷ %Vốn khả dụng',
            note: 'VD cận biên Slide 27: (50×7,5% − 25×7%) ÷ 25 = 8,0% (> 7,5%). Hỗn hợp Slide 28: 8,77% ÷ 69,66% = 12,58%/năm.'
          },
          {
            name: 'Tỷ lệ khả năng chi trả & Trạng thái TK ròng (Ch.3 & Ch.6)',
            formula: 'Tỷ lệ KNCT = TS Có thanh toán ngay ÷ TS Nợ phải thanh toán ngay\nNLPt = (S1+S2+S3+S4+S5) − (D1+D2+D3+D4+D5)',
            note: 'NLPt > 0: Thặng dư (đem đầu tư ngắn hạn); NLPt < 0: Thâm hụt (bán dự trữ thứ cấp S4 hoặc vay TTTT S5).'
          },
          {
            name: 'Nợ quá hạn, Nợ xấu (NPL) & Trích lập dự phòng (Ch.5)',
            formula: '% Nợ xấu = (Dư nợ Nhóm 3 + Nhóm 4 + Nhóm 5) ÷ ∑Dư nợ × 100%\nDự phòng 5 nhóm: N1(<10d)=0% | N2(10-90d)=5% | N3(90-180d)=20% | N4(180-360d)=50% | N5(>360d)=100%',
            note: 'Nợ quá hạn tính từ Nhóm 2 trở đi; Nợ xấu chỉ tính Nhóm 3, 4, 5.'
          },
          {
            name: 'Trạng thái ngoại hối (FEP & NFEP) + Bài NH X (Ch.6)',
            formula: 'FEP = TS Có ngoại tệ − TS Nợ ngoại tệ | NFEP = ∑TTNH dương − |∑TTNH âm|',
            note: 'Slide 56 NH X: Vào (Cho vay 70k + Mua 120k = 190k) − Ra (Nhận gửi 50k + Bán 250k = 300k) = −110.000 USD (Âm → Lỗ nếu tỷ giá USD TĂNG).'
          }
        ]
      },
      {
        id: 'essays',
        title: '✍️ Dàn ý Tự luận khó & BTVN Slide 66',
        badge: '5 đề tủ',
        items: [
          {
            name: 'BTVN Slide 66: LS bình quân liên NH tăng → TPCP & USD thế nào?',
            formula: '① LS TPCP TĂNG (chi phí vốn NHTM tăng → đòi lợi suất đấu thầu TPCP cao hơn)\n② Tỷ giá USD/VND GIẢM (chênh lệch i_VND − i_USD nới rộng → hút vốn giữ VND, giảm găm USD)',
            note: 'Điểm cộng 10đ: Nêu thêm điều kiện ceteris paribus (nếu LS tăng do lạm phát mất kiểm soát/kỳ vọng phá giá quá mạnh thì tỷ giá vẫn có thể chịu áp lực tăng).'
          },
          {
            name: 'Tình huống: Tăng trưởng nóng + hạ chuẩn + cho vay tập trung BĐS',
            formula: 'Vi phạm 25% nhóm KH & 40% vốn NH→TDH → Nợ xấu (Ch.5) → Mất dòng thu nợ S3 + rút gửi D1 → RRTK (Ch.6) → Ăn mòn VTC → CAR < 8%',
            note: 'Cách viết ăn điểm: Kết nối chuỗi rủi ro dây chuyền qua đủ Chương 2–3–5–6–7–8.'
          },
          {
            name: 'Vì sao phải chia cho Vốn khả dụng khi tính chi phí đầu vào?',
            formula: 'Phần dự trữ bắt buộc & thanh toán không sinh lời → Phần vốn thực sự cho vay phải gánh đủ chi phí lãi + chi phí hoạt động',
            note: 'Nhờ đó định giá lãi suất cho vay đầu ra mới chính xác điểm hòa vốn, tránh lỗ thực tế.'
          },
          {
            name: 'VTC Cấp 1 vs Cấp 2 & Giới hạn cấp tín dụng tập trung',
            formula: 'Cấp 1 (VĐL, quỹ, LN để lại − lợi thế TM/góp vốn chéo) | Cấp 2 (50% ΔTSCĐ, 40% ΔCK, TP chuyển đổi, DP chung ≤ 100% Cấp 1)',
            note: 'Giới hạn Ch.2/Ch.4: 1 KH ≤ 15% VTC (gồm BL ≤ 25%; cho thuê TC ≤ 30%); Nhóm KH liên quan ≤ 25% VTC (NHTM) / ≤ 50% (TCTD phi NH).'
          },
          {
            name: 'Khung viết mọi câu Tự luận QTr NHTM (4 bước)',
            formula: '1. Định nghĩa & Công thức (25%) → 2. Cơ chế đánh đổi/truyền dẫn (45%) → 3. Ý nghĩa hệ thống → 4. Giải pháp quản trị & Giới hạn pháp lý (30%)',
            note: 'Đọc kỹ file tài liệu tóm tắt đầy đủ tại docs/quan-tri-ngan-hang-thuong-mai/tai-lieu-on-tu-luan-qtnhtm.md để ôn trước khi thi.'
          }
        ]
      }
    ]
  },
  ttqt: {
    sections: [
      {
        id: 'exam_tips',
        title: '🎯 Cô dặn thi cuối kỳ & Bẫy hay sai (TTQT)',
        badge: '10 điểm chốt',
        items: [
          {
            name: 'Cấu trúc đề thi & 5 Dạng câu hỏi trọng tâm (Ch.1–Ch.6)',
            formula: 'Đề đóng 50 câu / 75 phút (60% Cuối kỳ) • Ch.2: Bài tập tỷ giá • Ch.4: Hối phiếu chiếm tỷ trọng lớn',
            note: '5 dạng hay ra: (1) Tính tỷ giá chéo, đọc rút gọn & suy luận cung–cầu (Ch.2); (2) Điền khuyết, diễn giải & quy tắc Hối phiếu tiếng Anh (Ch.4); (3) Thứ tự quy trình CAD, D/P–D/A, T/T, L/C (Ch.5); (4) Tình huống MT700, đếm ngày đáo hạn, bảo hiểm 110% & bắt sai biệt chứng từ (Ch.5–6); (5) Thứ tự nguồn luật, Trọng tài/Tòa án & kiểm soát ngoại hối VN (Ch.1, Ch.3).'
          },
          {
            name: 'Bẫy Ch.1: Biên giới hải quan, Phạm vi môn học & Tiền tệ TTQT',
            formula: 'XNK = Biên giới lãnh thổ HOẶC biên giới hải quan (Khu chế xuất, Đặc khu KT)\nĐồng tiền TTQT = Ngoại tệ với ÍT NHẤT 1 bên (trừ đồng tiền chung như Euro)',
            note: 'TTQT gồm Ngoại thương & Phi ngoại thương, nhưng môn học chỉ tập trung vào Ngoại thương. Khi hỏi rủi ro chính trị: cấu trúc "1 đảng hay 2 đảng" KHÔNG phải rủi ro chính trị.'
          },
          {
            name: 'Bẫy Ch.1: Thứ tự ưu tiên nguồn luật & VBPL tùy ý',
            formula: 'Ưu tiên: Công ước QT > Hiệp định đa/song biên > Luật QG > VBPL tùy ý (tập quán QT)',
            note: 'Luật mới ra → luật cũ mất hiệu lực; VBPL tùy ý (UCP, URC, Incoterms) thì CÁC PHIÊN BẢN TRƯỚC SAU ĐỀU CÒN HIỆU LỰC, chỉ ràng buộc khi dẫn chiếu vào hợp đồng và không trái luật.'
          },
          {
            name: 'Bẫy Ch.2: Ký hiệu VND/USD vs USD/VND & Rút gọn tỷ giá',
            formula: 'VND/USD tăng = VND TĂNG giá (NHNN KHÔNG bán USD ra kẻo tăng tiếp!)\nNiêm yết rút gọn 23.407/05 ⇒ Mua = 23.407 | Bán = 23.505 (Mua luôn < Bán)',
            note: 'Cung ngoại tệ giảm → tỷ giá tăng; Tăng trưởng KT tăng → nhập khẩu tăng → cầu ngoại tệ tăng → tỷ giá tăng. Tỷ giá trung tâm VN hiện theo biên độ ±5%.'
          },
          {
            name: 'Bẫy Ch.3: Forex, OTC tại VN & Thành viên tham gia',
            formula: 'Forex thực tế = Thị trường liên NH (~85%) | VN rất ít OTC do kiểm soát ngoại hối chặt',
            note: 'Cấm nộp USD tiền mặt vào TK thanh toán USD (chỉ nhận CK). SSI là CTCK (không phải môi giới Forex), quầy đổi tiền sân bay là đại lý (không phải môi giới). NHTW can thiệp Forex bằng mua/bán ngoại tệ, không gộp điều chỉnh lãi suất vào giao dịch trực tiếp Forex.'
          },
          {
            name: 'Bẫy Ch.4 (TRỌNG TÂM THI): Đọc hiểu & Lập Hối phiếu tiếng Anh',
            formula: 'The sum of SAY TOTAL ... ONLY | Thiếu ngày & nơi ký phát → Vô hiệu\nLệch số & chữ → Theo CHỮ | Lệch cùng loại → Theo SỐ NHỎ HƠN',
            note: 'KHÔNG dùng thuật ngữ "người bị kéo" (đúng là Người bị ký phát - Drawee). KHÔNG viết "90 days after acceptance" (phải viết "90 days after sight"). Pay to the order of Chiba Bank (không nhảy cóc ghi Yamaha Motor).'
          },
          {
            name: 'Bẫy Ch.4: Phân biệt kỳ hạn, xuất trình & bảo lãnh Hối phiếu',
            formula: 'Xuất trình At sight: ULB 1930 = 1 năm | Luật CCCN VN 2005 = 90 ngày\nHối phiếu trả ngay KHÔNG cần ký chấp nhận | Bảo lãnh không ghi tên → Cho Người ký phát',
            note: 'Hối phiếu (2 tầng đảm bảo) vs Lệnh phiếu (1 tầng đảm bảo). Ký hậu phải vô điều kiện, toàn bộ (một phần là vô giá trị). Séc: xuất trình trong 30 ngày kể từ ngày ký phát.'
          },
          {
            name: 'Bẫy Ch.5: Nostro/Vostro, SWIFT, Chuyển tiền & CAD',
            formula: 'VCB mở GBP tại HSBC London → VCB gọi Nostro, HSBC gọi Vostro\nTrả trước không giao hàng → NH KHÔNG tự hoàn tiền | Sai điện → Tra soát, không trả ngay',
            note: 'Chuyển tiền trả ngay nhưng bên mua im lặng → NH KHÔNG tự trích tiền TK. Chi phí vốn trả sau (VD 1.000 USD) bên bán tự chịu, bên mua không trả. CAD mở TK ký thác tại NH phục vụ nhà XK (bất lợi cho nhà NK).'
          },
          {
            name: 'Bẫy Ch.5: 4 quy tắc L/C, 3 tuyến & Lỗi trên mặt chứng từ',
            formula: 'UCP 600 • ISBP 821 (2023) • eUCP 2.1 • URR 725\nMỗi NH có tối đa 5 ngày làm việc NH kiểm tra chứng từ (Điều 14b UCP 600)',
            note: '3 tuyến phát hành KHÔNG phải 3 mức bảo đảm tăng dần. Gửi PDF qua email ≠ tự áp dụng eUCP. Sai số học trên L/C (2.000m × 3,4 USD = 6.800 ≠ 9.800 USD) → từ chối ngay. Ký quỹ 20% vẫn phải thanh toán 100% khi chứng từ phù hợp.'
          },
          {
            name: 'Bẫy Ch.6: Vận đơn (B/L), Bảo hiểm & Giao hàng trễ',
            formula: 'Giao trễ dù đã giao vẫn là SAI BIỆT | Sea Waybill / AWB ≠ chứng từ sở hữu\nIncoterms 2020: CIP = ICC A (110%), CIF = ICC C (110%); DAT đổi thành DPU',
            note: 'Shipped on board ≠ Received for shipment. To order of Shipper ≠ To order of Issuing Bank. Gặp gian lận L/C trước khi giải ngân: dùng ngoại lệ gian lận xin lệnh tòa phong tỏa hoặc soi sai biệt nhỏ từ chối.'
          }
        ]
      },
      {
        id: 'formulas',
        title: '🧮 Công thức & Bài tập mẫu (Ch.2, Ch.3, Ch.4, Ch.5)',
        badge: '10 công thức',
        items: [
          {
            name: 'Tỷ giá chéo giản đơn (Phương pháp phân số cô dạy)',
            formula: 'GBP/USD = (GBP/VND) ÷ (USD/VND) = GBP/VND × VND/USD\nSGD/VND = (USD/VND) ÷ (USD/SGD)',
            note: 'Đặt cặp A/B như phân số, nhân/chia sao cho đồng tiền chung triệt tiêu tử–mẫu.'
          },
          {
            name: 'Tỷ giá chéo phức hợp (Có Mua & Bán — Hành vi Ngân hàng)',
            formula: 'A/B_Mua (NH mua A, bán B) = A/C_Mua ÷ B/C_Bán  (hoặc C/B_Mua ÷ C/A_Bán)\nA/B_Bán (NH bán A, mua B) = A/C_Bán ÷ B/C_Mua  (hoặc C/B_Bán ÷ C/A_Mua)',
            note: 'VD Buổi 4: USD/CHF = 1,1807/74; USD/HKD = 7,7515/85 → HKD/CHF_Mua = 1,1807 ÷ 7,7585 = 0,1521; HKD/CHF_Bán = 1,1874 ÷ 7,7515 = 0,1531. Luôn kiểm tra Mua < Bán!'
          },
          {
            name: 'Đọc niêm yết tỷ giá rút gọn & Biên độ tỷ giá trung tâm',
            formula: 'USD/VND 23.401/05 → Mua = 23.401 | Bán = 23.405\nUSD/VND 23.407/05 → Mua = 23.407 | Bán = 23.505\nTrần = TGTT × (1 + 5%) | Sàn = TGTT × (1 − 5%)',
            note: 'Từ 2016 VN công bố Tỷ giá trung tâm hàng ngày; biên độ hiện hành ±5% (trước đây ±3%).'
          },
          {
            name: 'Chi phí vốn tăng thêm khi bán trả sau (Ch.5)',
            formula: 'Chi phí vốn tăng thêm = Giá trị HĐ × (Lãi suất năm ÷ 360) × Số ngày chậm thêm',
            note: 'VD Buổi 9: HĐ 100.000 USD trả sau 60 ngày (chậm thêm 30 ngày so với thông lệ 30 ngày), LS 12%/năm → 100.000 × 12%/360 × 30 = 1.000 USD (bên bán tự chịu, bên mua không trả).'
          },
          {
            name: 'Dung sai số tiền & Giá trị hợp lệ trong L/C (Trường 32B)',
            formula: 'Giới hạn L/C = Giá trị gốc × (1 ± Dung sai %)\nKiểm tra hóa đơn = Số lượng × Đơn giá (phải khớp tổng tiền!)',
            note: 'VD Buổi 10: L/C 9.800 USD ±5% → 9.310 đến 10.290 USD. Nhưng 2.000m × 3,4 USD = 6.800 USD ≠ 9.800 USD → Lỗi số học từ chối ngay!'
          },
          {
            name: 'Kiểm tra ngày đáo hạn Hối phiếu & L/C (SWIFT YYMMDD)',
            formula: 'Ngày SWIFT: YYMMDD (VD 070130 = 30/01/2007)\nHối phiếu kỳ hạn: At X days after sight / after B/L date / after signed',
            note: 'Phúc Sinh D/A 60 ngày (quy ước không tính ngày chấp nhận 10/11/2026): 20 ngày T11 + 31 ngày T12 + 9 ngày T1 = 09/01/2027. Thời hạn chấp nhận/kháng nghị HP: tối đa 2 ngày làm việc.'
          },
          {
            name: 'Cấu trúc mã SWIFT / BIC (8 hoặc 11 ký tự)',
            formula: '[4 ký tự: Tên NH] + [2 ký tự: Quốc gia] + [2 ký tự: Địa điểm] + [3 ký tự: Chi nhánh]',
            note: 'Mã 8 ký tự (bỏ 3 ký tự cuối) = Hội sở chính của ngân hàng.'
          },
          {
            name: 'Tỷ lệ bảo hiểm tối thiểu trong CIF và CIP (Incoterms 2020)',
            formula: 'Giá trị bảo hiểm tối thiểu = 110% Giá trị CIF/CIP\nCIF → Tối thiểu mức C (ICC C) | CIP → Nâng lên mức A (ICC A)',
            note: 'Incoterms 2020 gồm 11 điều kiện: 4 điều kiện chỉ dùng đường biển/thủy nội địa (FAS, FOB, CFR, CIF) và 7 điều kiện dùng cho mọi phương thức (EXW, FCA, CPT, CIP, DAP, DPU, DDP).'
          },
          {
            name: 'Tỷ giá kỳ hạn (Forward) theo Lãi suất (CIP) & Swap points (VHU / UEH)',
            formula: 'Swap points: Điểm mua < Điểm bán → CỘNG | Điểm mua > Điểm bán → TRỪ\nF_Bid = S_Bid × (1 + r_Đ,min·t/360) ÷ (1 + r_Y,max·t/360) | F_Ask = S_Ask × (1 + r_Đ,max·t/360) ÷ (1 + r_Y,min·t/360)',
            note: 'Đồng tiền có lãi suất cao hơn sẽ có điểm kỳ hạn chiết khấu (Forward < Spot). Luôn kiểm tra F_Bid < F_Ask.'
          },
          {
            name: 'Quyền chọn Call / Put Option & Ngày giá trị Spot (Chuẩn VHU)',
            formula: 'Spot: T+2 (USD/CAD là T+1) | Call: Hòa vốn = K + p, thực hiện khi S > K\nPut: Hòa vốn = K − p, thực hiện khi S < K (Nếu S > K thì HỦY quyền để bán ngoài Spot!)',
            note: 'Người mua quyền lỗ tối đa bằng phí p; Người bán quyền lời tối đa bằng phí p nhưng chịu nghĩa vụ bắt buộc.'
          }
        ]
      },
      {
        id: 'rules_laws',
        title: '📜 Luật & Tập quán Quốc tế chuẩn (Ch.1–Ch.6)',
        badge: '8 nhóm văn bản',
        items: [
          {
            name: 'ULB 1930 & Luật Hối phiếu Anh 1882 (BEA 1882)',
            formula: 'Luật Thống nhất về Hối phiếu (Geneva 1930) & BEA 1882',
            note: 'Điều chỉnh hối phiếu & lệnh phiếu quốc tế. ULB 1930 quy định xuất trình HP trả ngay trong 1 năm. Công ước LHQ 1988 về hối phiếu/lệnh phiếu QT hiện chưa có hiệu lực.'
          },
          {
            name: 'Công ước Geneva 1931 & Luật CCCN Việt Nam 2005 (49/2005/QH11)',
            formula: 'Séc QT: Công ước Geneva 1931 | VN: Luật Các công cụ chuyển nhượng 2005',
            note: 'Tại VN: HP trả ngay xuất trình trong 90 ngày kể từ ngày ký phát (Điều 43/Luật CCCN); Séc xuất trình trong 30 ngày kể từ ngày ký phát (Điều 69).'
          },
          {
            name: 'UCP 600, ISBP 821 (745), eUCP 2.1 & URR 725 (ICC)',
            formula: 'UCP 600 (L/C) • ISBP 821 (2023, thay 745) • eUCP 2.1 (điện tử) • URR 725 (hoàn trả liên NH)',
            note: 'UCP 600: L/C mặc nhiên không hủy ngang; Điều 4 (độc lập HĐ), Điều 5 (giao dịch chứng từ), Điều 14b (5 ngày làm việc NH kiểm tra), Điều 16 (từ chối sai biệt), Điều 34 (miễn trách tính xác thực).'
          },
          {
            name: 'URC 522 (ICC — Nhờ thu)',
            formula: 'Quy tắc thống nhất về Nhờ thu (Uniform Rules for Collections, ấn phẩm 522)',
            note: 'Nhờ thu trơn (Clean Collection) vs Nhờ thu kèm chứng từ (D/P trả tiền trao CT, D/A chấp nhận trả chậm trao CT). Ngân hàng thu hộ chỉ làm đúng chỉ thị, KHÔNG bảo đảm thanh toán.'
          },
          {
            name: 'Luật Các TCTD 2024 & Thông tư 21/2024/TT-NHNN',
            formula: 'Từ 01/07/2024: Nghiệp vụ Thư tín dụng (L/C) tại VN là một hình thức CẤP TÍN DỤNG',
            note: 'Chịu giới hạn và điều kiện cấp tín dụng theo quy định ngân hàng.'
          },
          {
            name: 'Công ước New York 1958 & Incoterms® 2020',
            formula: 'NY 1958: Công nhận & thi hành phán quyết Trọng tài nước ngoài | Incoterms 2020: 11 điều kiện',
            note: 'Incoterms 2020 đổi DAT → DPU, nâng bảo hiểm CIP lên mức A; nhóm biển gồm FAS, FOB, CFR, CIF (EXW tối thiểu, DDP tối đa).'
          },
          {
            name: 'ISP 98 (Standby L/C) & L/C Chuyển nhượng / Giáp lưng / Điều khoản đỏ',
            formula: 'Standby L/C → ISP 98 (bảo đảm nghĩa vụ, ngoài TT 21/2024) | Transferable (Đ.38 UCP 600): 1 L/C, chuyển 1 lần',
            note: 'Back-to-back dùng 2 L/C độc lập. Red Clause cho ứng tiền trước giao hàng. Revolving L/C tự khôi phục theo chu kỳ. Đ.29 UCP 600: ngày hết hạn lùi sang ngày làm việc NH nhưng ngày giao hàng KHÔNG gia hạn.'
          },
          {
            name: 'Cập nhật ISBP 821 (07/2023) & Dung sai Điều 30 UCP 600',
            formula: 'Đ.30a ("about"): ±10% | Đ.30b mặc định: ±5% (KHÔNG áp dụng cho hàng đếm bao kiện / chiếc)\nISBP 821: Thiếu/nhầm số L/C ≠ từ chối; Bản sao không cần ký/ngày; "$" = USD trên Invoice',
            note: 'Đ.18b UCP 600: Có thể nhận Invoice vượt trị giá L/C nhưng trả tối đa bằng L/C. Đ.20c: Hàng container 1 B/L được chuyển tải dù cấm. Đ.28c: Không nhận Cover Note.'
          }
        ]
      }
    ]
  },
  qhqt: {
    sections: [
      {
        id: 'actors_law',
        title: '🏛️ Chủ thể QHQT & Công ước Montevideo 1933',
        badge: '5 trọng tâm',
        items: [
          {
            name: 'Quốc gia có chủ quyền (Chủ thể cơ bản & quan trọng nhất)',
            formula: '4 tiêu chí Công ước Montevideo 1933: (1) Lãnh thổ xác định + (2) Dân cư ổn định + (3) Chính quyền hiệu quả + (4) Năng lực quan hệ quốc tế',
            note: 'Điểm khác biệt cốt lõi so với chủ thể phi quốc gia là CHỦ QUYỀN tối cao (đối nội & đối ngoại). Tôn giáo, quân đội hay gia nhập LHQ KHÔNG phải điều kiện cấu thành Quốc gia.'
          },
          {
            name: 'Các chủ thể đặc biệt & Chủ thể phi Quốc gia (Non-state Actors)',
            formula: 'IGO (LHQ, IMF, ASEAN, ADB, OPEC, AIIB) | INGO (Greenpeace, CARE, Amnesty) | TNCs (Samsung, Sony, Microsoft)',
            note: 'Vatican (Tòa Thánh) = thực thể chính trị – tôn giáo đặc thù; Greenland = lãnh thổ tự trị của Đan Mạch. Chủ thể phi quốc gia KHÔNG có chủ quyền lãnh thổ, giữ vai trò bổ trợ & tác động gián tiếp (ngoại trừ TNCs tuân thủ luật nước sở tại).'
          },
          {
            name: 'Công nhận Quốc gia & Phân loại Quốc gia',
            formula: 'Công nhận Quốc gia = Tính Chính trị – Pháp lý | Phân loại chuẩn: Địa lý • Chế độ chính trị • Quyền lực • Kinh tế',
            note: 'Theo quy mô quyền lực (4 tầng): Siêu cường → Cường quốc chủ yếu → Cường quốc hạng trung → Quốc gia khác (nước nhỏ). Phân loại luôn mang tính tương đối và biến đổi theo thời gian.'
          },
          {
            name: 'Môi trường Quốc tế: Tình trạng Vô chính phủ (Anarchy)',
            formula: 'Vô chính phủ ≠ Hỗn loạn; Vô chính phủ = Không có chính quyền tối cao đứng trên các Quốc gia → Hệ quả: Tự trợ (Self-help) & Thế lưỡng nan an ninh',
            note: 'Cân bằng quyền lực (Balance of Power) giúp phân bổ lực lượng ngăn ngừa bá quyền tuyệt đối, nhưng mang nghịch lý buộc các nước chạy đua vũ trang.'
          },
          {
            name: '3 Lý thuyết & Khái niệm Nền tảng',
            formula: 'Hiện thực (Quyền lực, lợi ích QG) | Tự do (Thể chế, luật lệ, phụ thuộc lẫn nhau) | Kiến tạo (Ý tưởng, bản sắc, chuẩn mực) | Mác – Lênin (Kinh tế – giai cấp)',
            note: 'Hiện thực cổ điển nhấn mạnh bản chất con người (Morgenthau); Hiện thực mới nhấn mạnh cấu trúc hệ thống (Waltz). Kiến tạo (Wendt): "Vô chính phủ là cái mà Quốc gia tạo ra từ nó".'
          }
        ]
      },
      {
        id: 'power_diplomacy',
        title: '⚖️ Quyền lực, Hội nhập & Lễ tân Ngoại giao',
        badge: '6 quy tắc vàng',
        items: [
          {
            name: '3 Cách Phân loại Quyền lực (Hoàng Khắc Nam & Joseph Nye)',
            formula: 'Phương thức: Cứng vs Mềm | Biểu hiện: Hữu hình vs Vô hình | Thời gian: Thực tại vs Tiềm năng\nSmart Power = Quyền lực cứng + Quyền lực mềm',
            note: 'Địa lý là thành tố ít biến đổi nhất; KHCN là "nguồn của nguồn lực"; Kinh tế là nền tảng vật chất. CBAM của EU = Quyền lực chuẩn mực.'
          },
          {
            name: '5 Giai đoạn Hội nhập Kinh tế Quốc tế (từ thấp → cao)',
            formula: '1. Khu vực mậu dịch tự do (NAFTA) → 2. Liên hiệp thuế quan → 3. Thị trường chung (AEC 2015) → 4. Liên minh kinh tế (đồng tiền chung) → 5. Hội nhập toàn bộ (EU)',
            note: 'Hội nhập kinh tế luôn diễn ra trước hội nhập chính trị vì lợi ích đo lường được và ít đụng chạm trực tiếp chủ quyền.'
          },
          {
            name: 'Ngoại giao & 7 Chức năng theo Công ước Viên 1961',
            formula: 'Chính sách đối ngoại (Mục tiêu/Đường lối) → Ngoại giao (Công cụ hòa bình thực hiện)\nKênh I (Nhà nước) • Kênh II (Phi nhà nước) • Thượng đỉnh (Nguyên thủ) • Con thoi (Trung gian)',
            note: 'Ngoại giao KHÔNG dùng cưỡng chế vũ trang. Ngoại giao công chúng khác truyền thống ở đối tượng hướng tới (công chúng nước ngoài).'
          },
          {
            name: 'Quy tắc Lễ tân Ngoại giao Bắt buộc nhớ khi thi',
            formula: 'Nguyên tắc số 1: Tôn trọng chủ quyền & Bình đẳng | Sắp xếp vị trí: Bên phải trước, bên trái sau; gần trước, xa sau\nTreo cờ đa phương: Thứ tự ABC ngôn ngữ thống nhất',
            note: 'Khách chính đứng/ngồi BÊN PHẢI chủ nhà (cả hàng đứng, bàn hội đàm, chụp ảnh). Trên xe ô tô: khách chính ngồi GHẾ SAU BÊN PHẢI; chủ nhà ghế sau bên trái; phiên dịch ngồi ghế trước cạnh lái xe (họp song phương ngồi cạnh trưởng đoàn hơi lùi sau).'
          },
          {
            name: 'Xung đột, Chiến tranh & Điểm nóng 2025–2026',
            formula: 'Xung đột = Mâu thuẫn lợi ích (tình trạng xã hội) | Chiến tranh = Bạo lực vũ trang có tổ chức giữa các đơn vị chính trị đối kháng\nĐiểm nóng lãnh thổ: Biển Đông, Kuril, Senkaku, biên giới Thái Lan – Campuchia (2025)',
            note: 'Bẫy Thucydides = Cường quốc mới nổi thách thức cường quốc thống trị (Mỹ–Trung). Vừa đánh vừa đàm / Paris 1973 = Phối hợp chặt quân sự & ngoại giao. Công ước Hà Nội (10/2025) = Hợp tác đa phương chống tội phạm mạng.'
          },
          {
            name: 'Cơ chế An ninh Tập thể & Hệ thống Thế giới',
            formula: 'An ninh tập thể: Tấn công 1 thành viên = Chống lại cả tổ chức (khác Liên minh chỉ bảo vệ một nhóm nước)\nWallerstein: Trung tâm ↔ Bán ngoại vi (Vùng đệm ổn định) ↔ Ngoại vi',
            note: 'LHQ đôi khi bế tắc trước nước lớn do quyền phủ quyết (Veto) của 5 ủy viên thường trực P5 (Mỹ, Anh, Pháp, Nga, Trung Quốc).'
          }
        ]
      }
    ]
  }
};
