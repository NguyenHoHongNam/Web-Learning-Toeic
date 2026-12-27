import type { ExamSet } from '../types/toeic';

const NOW = new Date('2026-12-20T08:00:00Z').getTime();

/**
 * 2 Full-Scale Offline 800+ Reading Mastery Exams:
 * - Exam 3: Part 6 Speed Sprint (4 passages × 4 questions = 16 questions, 8-minute benchmark)
 * - Exam 4: Part 7 Multi-Passage Mastery (20 questions: Text Chain, Single w/ [1][2][3][4], Article, Double Table+Email, Triple Policy+Invoice+Email)
 */
export const OFFLINE_READING_MASTERY_EXAMS: ExamSet[] = [
  /* ============================================================================
   * EXAM 3: PART 6 SPEED SPRINT 800+ (16 QUESTIONS — 8 MINUTES)
   * ============================================================================ */
  {
    id: 'offline-part6-800-sprint',
    title: 'Part 6 Speed Sprint 800+ (4 đoạn × 4 câu = 16 câu — Mốc 8 phút)',
    description:
      'Bộ đề luyện tốc độ chuẩn 8 phút cho Part 6 gồm 4 thể loại văn bản kinh doanh (Memo, Email khách hàng, Thông báo, Bản tin báo chí). Đầy đủ câu điền câu (Sentence Insertion), chia thì, từ loại và giải thích tiếng Việt 100% Offline.',
    sourceType: 'offline',
    category: 'practice',
    createdAt: NOW + 1000,
    parts: [6],
    durationMinutes: 8,
    groups: [
      /* ----- Passage 1: Internal Memo (Q131–134) ----- */
      {
        id: 'p6s-g1',
        part: 6,
        passageTitle: 'Part 6 — Passage 1: Internal Memo (Questions 131–134)',
        passages: [
          {
            label: 'Internal Memorandum',
            content: `**MEMORANDUM**
**To:** All Headquarters Personnel
**From:** Facilities & Security Operations
**Date:** March 4
**Subject:** Mandatory Access Badge Upgrade

Beginning Monday, March 16, Meridian Tower will transition to an encrypted smart-card entry system for all elevators and office suites. This upgrade is part of our ongoing effort to strengthen building security and **[131]** after-hours access logs.

All full-time employees must visit the Ground Floor Security Desk between March 9 and March 13 to have a new photograph taken and receive their updated badge. **[132]**. Existing magnetic badges will be permanently deactivated at 6:00 P.M. on Friday, March 13.

To avoid long wait times during lunch hours, department managers are encouraged to assign staff members staggered appointment slots. Please bring a **[133]** government-issued photo ID when picking up your new card.

If you will be away on business travel during the enrollment week, please notify our office **[134]** March 10 so we can arrange temporary lobby clearance upon your return.`,
          },
        ],
        questions: [
          {
            id: 'p6s-q131',
            number: 131,
            text: 'Choose the best option for blank [131].',
            options: {
              A: 'modernization',
              B: 'modernize',
              C: 'modernized',
              D: 'modernly',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Word Form',
              trapAnalysis:
                'Cấu trúc song song với "to strengthen ... and [V-inf]" → cần động từ nguyên mẫu "modernize" để đối xứng với "strengthen".',
              formulaAndTips:
                'To V1 and (to) V2: luôn kiểm tra động từ ngay trước liên từ "and" để chốt từ loại dưới 5 giây.',
              translation:
                'Đợt nâng cấp này là một phần trong nỗ lực nhằm tăng cường an ninh tòa nhà và hiện đại hóa nhật ký ra vào ngoài giờ.',
              paraphrases: [
                { source: 'strengthen building security', target: 'enhance facility safety', meaning: 'tăng cường an ninh tòa nhà' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p6s-q132',
            number: 132,
            text: 'Choose the best sentence for blank [132].',
            options: {
              A: 'The cafeteria menu will also feature seasonal salads starting next month.',
              B: 'Temporary contractors will follow a separate registration schedule issued by HR.',
              C: 'Last year, the security desk relocated from the west lobby to the courtyard.',
              D: 'Parking permits should be displayed clearly on your vehicle dashboard.',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Suy luận (Inference)',
              trapAnalysis:
                'Câu liền trước nói về "All full-time employees" (nhân viên chính thức) → câu kế tiếp bổ sung đối tượng còn lại là "Temporary contractors" (nhà thầu tạm thời) theo lịch đăng ký riêng.',
              formulaAndTips:
                'Câu Sentence Insertion Part 6 luôn gắn chặt danh từ chủ đề câu trước ("full-time employees" ↔ "temporary contractors"). Loại ngay các câu lệch chủ đề (căng-tin, bãi xe).',
              translation:
                'Các nhà thầu tạm thời sẽ tuân theo một lịch đăng ký riêng do phòng Nhân sự ban hành.',
              paraphrases: [
                { source: 'existing badges will be deactivated', target: 'old cards will no longer function', meaning: 'thẻ cũ sẽ bị vô hiệu hóa' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p6s-q133',
            number: 133,
            text: 'Choose the best option for blank [133].',
            options: {
              A: 'valid',
              B: 'vacant',
              C: 'vague',
              D: 'vast',
            },
            correctAnswer: 'A',
            explanation: {
              errorTag: 'Từ vựng & Collocation',
              trapAnalysis:
                'Cụm cố định cực hay thi: "valid government-issued photo ID" = giấy tờ tùy thân có ảnh còn hiệu lực do chính phủ cấp. Các từ còn lại: vacant (trống), vague (mơ hồ), vast (rộng lớn) sai nghĩa.',
              formulaAndTips:
                'Ghi nhớ collocation ETS: valid ID / valid passport / valid coupon.',
              translation:
                'Vui lòng mang theo giấy tờ tùy thân có ảnh hợp lệ khi nhận thẻ mới.',
              paraphrases: [
                { source: 'valid government-issued photo ID', target: 'official identification', meaning: 'giấy tờ tùy thân hợp lệ' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p6s-q134',
            number: 134,
            text: 'Choose the best option for blank [134].',
            options: {
              A: 'while',
              B: 'no later than',
              C: 'until after',
              D: 'throughout',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Giới từ & Liên từ',
              trapAnalysis:
                'Hành động thông báo (notify) là hành động dứt điểm trước hạn chót ngày 10/3 → dùng "no later than" (= by). "Throughout" dùng cho hành động kéo dài xuyên suốt.',
              formulaAndTips:
                'Notify / submit / register + by / no later than + [Ngày/Giờ hạn chót].',
              translation:
                'Nếu bạn đi công tác trong tuần cấp thẻ, hãy thông báo cho văn phòng chậm nhất ngày 10/3 để sắp xếp quyền vào sảnh tạm thời.',
              paraphrases: [
                { source: 'no later than March 10', target: 'by the March 10 deadline', meaning: 'chậm nhất vào ngày 10/3' },
              ],
              cachedAt: NOW,
            },
          },
        ],
      },

      /* ----- Passage 2: Customer Service Email (Q135–138) ----- */
      {
        id: 'p6s-g2',
        part: 6,
        passageTitle: 'Part 6 — Passage 2: Customer Email (Questions 135–138)',
        passages: [
          {
            label: 'Customer Support Email',
            content: `**From:** Customer Care (care@nordiccraftfurniture.com)
**To:** Helen Takahashi (htakahashi@oakridgearch.com)
**Date:** July 18
**Subject:** Status Update on Order #NC-44910

Dear Ms. Takahashi,

Thank you for your recent order of twelve walnut conference chairs from NordicCraft Furniture. We are writing to inform you that your shipment has been delayed **[135]** a temporary shortage of sustainably harvested timber at our primary workshop.

At present, our production team expects to complete assembly of your chairs by July 27. Once quality inspection **[136]**, the entire set will be dispatched via white-glove freight at no extra charge to your studio.

**[137]**. To express our sincere apologies for this unexpected inconvenience, we have applied a 15 percent courtesy credit directly to your original payment method.

Should you prefer to substitute an in-stock oak finish for immediate delivery instead, please reply to this message or call our commercial desk **[138]** so we can adjust your order right away.

Warm regards,
Daniel Kowalski
Commercial Accounts Lead`,
          },
        ],
        questions: [
          {
            id: 'p6s-q135',
            number: 135,
            text: 'Choose the best option for blank [135].',
            options: {
              A: 'because',
              B: 'owing to',
              C: 'even though',
              D: 'in case of',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Giới từ & Liên từ',
              trapAnalysis:
                'Sau chỗ trống là cụm danh từ "a temporary shortage..." (không có mệnh đề S+V) → loại liên từ "because" và "even though". Về nghĩa nguyên nhân → chọn giới từ "owing to" (= due to).',
              formulaAndTips:
                'Owing to / Due to / Because of + Cụm danh từ; Because + S + V.',
              translation:
                'Chúng tôi viết thư thông báo đơn hàng bị chậm trễ do tình trạng thiếu hụt tạm thời gỗ khai thác bền vững tại xưởng chính.',
              paraphrases: [
                { source: 'owing to a temporary shortage', target: 'because materials are scarce', meaning: 'do thiếu hụt nguyên liệu tạm thời' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p6s-q136',
            number: 136,
            text: 'Choose the best option for blank [136].',
            options: {
              A: 'will conclude',
              B: 'concluding',
              C: 'has concluded',
              D: 'was concluded',
            },
            correctAnswer: 'C',
            explanation: {
              errorTag: 'Thì & Chia động từ',
              trapAnalysis:
                'Trong mệnh đề trạng ngữ chỉ thời gian bắt đầu bằng "Once / When / As soon as" mang nghĩa tương lai, KHÔNG dùng "will" (loại A) → dùng Hiện tại đơn hoặc Hiện tại hoàn thành ("has concluded").',
              formulaAndTips:
                'Mệnh đề thời gian (Once / As soon as / After / Until) + Hiện tại đơn / Hiện tại hoàn thành, S + will + V.',
              translation:
                'Ngay khi quá trình kiểm định chất lượng kết thúc, toàn bộ bộ ghế sẽ được giao bằng dịch vụ vận chuyển cao cấp miễn phí.',
              paraphrases: [
                { source: 'at no extra charge', target: 'complimentary / free of charge', meaning: 'không tính thêm phụ phí' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p6s-q137',
            number: 137,
            text: 'Choose the best sentence for blank [137].',
            options: {
              A: 'All timber shipments must be cleared through coastal customs offices.',
              B: 'We understand how critical reliable delivery dates are when preparing an office for clients.',
              C: 'Our summer catalog also introduces ergonomic standing desks in three colors.',
              D: 'You may leave a review on our website after signing the delivery receipt.',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Suy luận (Inference)',
              trapAnalysis:
                'Câu đứng ngay trước lời xin lỗi và khoản hoàn tiền 15% ("To express our sincere apologies...") cần một câu thể hiện sự thấu hiểu thiệt hại của khách hàng khi giao hàng chậm.',
              formulaAndTips:
                'Trong email xin lỗi khách hàng (Apology Email), câu nối đoạn bồi thường thường là lời đồng cảm ("We understand how critical...").',
              translation:
                'Chúng tôi hiểu ngày giao hàng đúng hẹn quan trọng ra sao khi quý vị đang chuẩn bị văn phòng đón khách.',
              paraphrases: [
                { source: 'courtesy credit', target: 'partial refund / discount adjustment', meaning: 'khoản hoàn tiền thiện chí' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p6s-q138',
            number: 138,
            text: 'Choose the best option for blank [138].',
            options: {
              A: 'prompt',
              B: 'promptness',
              C: 'promptly',
              D: 'prompted',
            },
            correctAnswer: 'C',
            explanation: {
              errorTag: 'Word Form',
              trapAnalysis:
                'Bổ nghĩa cho cụm động từ "reply ... or call our commercial desk" → cần Trạng từ "promptly" (nhanh chóng, kịp thời).',
              formulaAndTips:
                'V + O + [Adv] là cấu trúc cực phổ biến ở cuối câu Part 5 & 6 (respond promptly / act immediately).',
              translation:
                'Nếu muốn đổi sang mẫu gỗ sồi có sẵn để giao ngay, vui lòng phản hồi hoặc gọi bộ phận khách hàng doanh nghiệp sớm.',
              paraphrases: [
                { source: 'call promptly', target: 'reach out right away', meaning: 'liên hệ ngay lập tức' },
              ],
              cachedAt: NOW,
            },
          },
        ],
      },

      /* ----- Passage 3: Public Notice (Q139–142) ----- */
      {
        id: 'p6s-g3',
        part: 6,
        passageTitle: 'Part 6 — Passage 3: Public Notice (Questions 139–142)',
        passages: [
          {
            label: 'Public Notice',
            content: `**RIVERVIEW PUBLIC LIBRARY — NOTICE TO PATRONS**

The Riverview Central Library will close for interior renovations from Friday, October 2, through Sunday, October 11. During this ten-day period, crews will install acoustic ceiling panels in the quiet study wing and expand the number of **[139]** workstations on the second floor.

Although physical entry to the main branch will not be permitted, all digital resources—including e-books, audiobooks, and research databases—will remain **[140]** twenty-four hours a day through our mobile application. **[141]**.

Any print books or media originally scheduled to be returned between October 2 and October 11 have been automatically extended to October 15, so patrons will not incur overdue fines. Book-drop chutes outside the north entrance will remain locked until construction crews clear the walkway.

**[142]**, the Maple Street Neighborhood Branch will operate extended weekday hours until 9:00 P.M. to accommodate students and local residents during the closure.`,
          },
        ],
        questions: [
          {
            id: 'p6s-q139',
            number: 139,
            text: 'Choose the best option for blank [139].',
            options: {
              A: 'collaborate',
              B: 'collaborative',
              C: 'collaboration',
              D: 'collaboratively',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Word Form',
              trapAnalysis:
                'Trước danh từ số nhiều "workstations" cần Tính từ bổ nghĩa → "collaborative" (mang tính hợp tác / làm việc nhóm).',
              formulaAndTips:
                'the number of + [Adj] + N(số nhiều): nhìn 1 từ ngay sau chỗ trống ("workstations") chốt ngay tính từ -ive.',
              translation:
                'Đội thi công sẽ lắp tấm tiêu âm ở khu tự học yên tĩnh và mở rộng số lượng bàn làm việc nhóm trên tầng hai.',
              paraphrases: [
                { source: 'interior renovations', target: 'indoor remodeling', meaning: 'cải tạo nội thất' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p6s-q140',
            number: 140,
            text: 'Choose the best option for blank [140].',
            options: {
              A: 'accessible',
              B: 'accountable',
              C: 'adjustable',
              D: 'acceptable',
            },
            correctAnswer: 'A',
            explanation: {
              errorTag: 'Từ vựng & Collocation',
              trapAnalysis:
                'Động từ nối "remain" + Tính từ nói về tài nguyên số ("digital resources") dùng 24/7 qua app → "accessible" (có thể truy cập được).',
              formulaAndTips:
                'remain + accessible / available / unchanged / open: cụm siêu quen thuộc trong Thông báo Part 6/7.',
              translation:
                'Toàn bộ tài nguyên số bao gồm sách điện tử, sách nói và cơ sở dữ liệu vẫn có thể truy cập 24/24 qua ứng dụng di động.',
              paraphrases: [
                { source: 'remain accessible 24 hours a day', target: 'available online at all times', meaning: 'truy cập trực tuyến mọi lúc' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p6s-q141',
            number: 141,
            text: 'Choose the best sentence for blank [141].',
            options: {
              A: 'Library cards expire automatically after three years of inactivity.',
              B: 'Patrons who need help logging into their accounts may call our virtual help desk.',
              C: 'The new carpet tiles were manufactured using recycled marine fibers.',
              D: 'Volunteers are needed to organize the annual used-book sale in May.',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Suy luận (Inference)',
              trapAnalysis:
                'Câu liền trước nói về truy cập tài nguyên số qua ứng dụng di động ("through our mobile application") → câu tiếp theo phải hỗ trợ người dùng gặp khó khăn khi đăng nhập tài khoản ("logging into their accounts").',
              formulaAndTips:
                'Bắt mạch từ khóa liên kết: "mobile application" → "logging into their accounts / virtual help desk".',
              translation:
                'Bạn đọc cần hỗ trợ đăng nhập tài khoản có thể gọi bộ phận hỗ trợ trực tuyến của chúng tôi.',
              paraphrases: [
                { source: 'will not incur overdue fines', target: 'late fees are waived', meaning: 'không bị phạt trả trễ' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p6s-q142',
            number: 142,
            text: 'Choose the best option for blank [142].',
            options: {
              A: 'Otherwise',
              B: 'In addition',
              C: 'Nevertheless',
              D: 'Consequently',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Giới từ & Liên từ',
              trapAnalysis:
                'Đoạn trước nói thư viện gia hạn sách mượn miễn phạt, đoạn này bổ sung thêm một tiện ích nữa (chi nhánh Maple Street mở cửa kéo dài tới 9 giờ tối) → chọn liên từ bổ sung "In addition".',
              formulaAndTips:
                'Đọc ý chính đoạn trên + đoạn dưới: cùng chiều bổ sung giải pháp hỗ trợ → chọn In addition / Furthermore / Moreover.',
              translation:
                'Ngoài ra, Chi nhánh phố Maple sẽ kéo dài giờ mở cửa các ngày trong tuần đến 9 giờ tối để phục vụ sinh viên và cư dân.',
              paraphrases: [
                { source: 'operate extended weekday hours', target: 'stay open later Monday through Friday', meaning: 'mở cửa muộn hơn các ngày trong tuần' },
              ],
              cachedAt: NOW,
            },
          },
        ],
      },

      /* ----- Passage 4: Business Press Release (Q143–146) ----- */
      {
        id: 'p6s-g4',
        part: 6,
        passageTitle: 'Part 6 — Passage 4: Press Release (Questions 143–146)',
        passages: [
          {
            label: 'Press Release',
            content: `**FOR IMMEDIATE RELEASE**
**HarborTech Unveils Solar-Assisted Cold-Chain Containers**

PORTLAND (May 12) — Maritime engineering firm HarborTech Solutions today unveiled its AquaCool-9 series, a line of refrigerated shipping containers **[143]** with roof-mounted photovoltaic panels. The new units are designed to lower diesel fuel consumption by up to 40 percent on transpacific cargo routes.

According to Chief Engineer Nadia Osei, the containers automatically store excess solar energy in lithium-iron batteries during daylight hours. **[144]**, cooling systems can run silently overnight without drawing power from port generators.

Three regional produce exporters have already piloted the AquaCool-9 units across twelve voyages over the past six months. **[145]**. Based on those trial outcomes, HarborTech anticipates commercial orders will exceed 1,500 units before the end of the fiscal year.

Production will begin in July at the company's expanded Tacoma facility, which recently **[146]** $8 million in municipal clean-energy incentives.`,
          },
        ],
        questions: [
          {
            id: 'p6s-q143',
            number: 143,
            text: 'Choose the best option for blank [143].',
            options: {
              A: 'equip',
              B: 'equipping',
              C: 'equipped',
              D: 'equipment',
            },
            correctAnswer: 'C',
            explanation: {
              errorTag: 'Thì & Chia động từ',
              trapAnalysis:
                'Mệnh đề quan hệ rút gọn dạng bị động bổ nghĩa cho "refrigerated shipping containers": (which are) equipped with = được trang bị tấm pin quang điện trên mái.',
              formulaAndTips:
                'N(vật) + [V-ed] + with...: luôn rút gọn bằng quá khứ phân từ bị động (equipped with / designed to / powered by).',
              translation:
                'Hãng kỹ thuật hàng hải HarborTech ra mắt dòng container lạnh được trang bị tấm pin mặt trời gắn mái.',
              paraphrases: [
                { source: 'lower diesel fuel consumption', target: 'reduce energy usage', meaning: 'giảm tiêu thụ nhiên liệu diesel' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p6s-q144',
            number: 144,
            text: 'Choose the best option for blank [144].',
            options: {
              A: 'As a result',
              B: 'On the contrary',
              C: 'Even so',
              D: 'For instance',
            },
            correctAnswer: 'A',
            explanation: {
              errorTag: 'Giới từ & Liên từ',
              trapAnalysis:
                'Nguyên nhân (tự động tích trữ điện mặt trời dư ban ngày vào pin) → Kết quả (hệ thống làm lạnh chạy êm suốt đêm mà không cần điện từ máy phát của cảng) → chọn "As a result".',
              formulaAndTips:
                'Xác định logic 2 câu liền kề: Nguyên nhân → Kết quả chọn As a result / Therefore / Consequently.',
              translation:
                'Nhờ vậy, hệ thống làm lạnh có thể vận hành êm ái suốt đêm mà không phải lấy điện từ máy phát tại cảng.',
              paraphrases: [
                { source: 'piloted across twelve voyages', target: 'tested during twelve trips', meaning: 'được thử nghiệm qua 12 hải trình' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p6s-q145',
            number: 145,
            text: 'Choose the best sentence for blank [145].',
            options: {
              A: 'Each exporter reported zero temperature fluctuations and substantial savings on fuel.',
              B: 'Port workers must wear high-visibility vests near all loading cranes.',
              C: 'HarborTech originally started as a small boat-repair yard in 1998.',
              D: 'However, the Tacoma highway expansion remains delayed by winter storms.',
            },
            correctAnswer: 'A',
            explanation: {
              errorTag: 'Suy luận (Inference)',
              trapAnalysis:
                'Câu liền sau bắt đầu bằng "Based on those trial outcomes" (Dựa trên kết quả thử nghiệm đó) → chỗ trống [145] BẮT BUỘC phải nêu kết quả tích cực từ 3 nhà xuất khẩu vừa chạy thử ở câu trước.',
              formulaAndTips:
                'Nhìn cụm đại từ chỉ định ở câu sau ("those trial outcomes") để truy ngược nội dung câu cần điền!',
              translation:
                'Mỗi nhà xuất khẩu đều ghi nhận nhiệt độ hoàn toàn ổn định và tiết kiệm đáng kể chi phí nhiên liệu.',
              paraphrases: [
                { source: 'anticipates orders will exceed', target: 'projects sales to surpass', meaning: 'dự báo đơn hàng vượt mốc' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p6s-q146',
            number: 146,
            text: 'Choose the best option for blank [146].',
            options: {
              A: 'secured',
              B: 'secures',
              C: 'will secure',
              D: 'securing',
            },
            correctAnswer: 'A',
            explanation: {
              errorTag: 'Thì & Chia động từ',
              trapAnalysis:
                'Trạng từ "recently" (gần đây) + chủ ngữ "which" (= expanded Tacoma facility) trong mệnh đề quan hệ → cần động từ chia quá khứ đơn "secured" (đã giành được / nhận được 8 triệu đô tiền ưu đãi).',
              formulaAndTips:
                'Secure funding / a grant / incentives = giành được nguồn tài trợ/ưu đãi (động từ cực hay thi ở band 800+).',
              translation:
                'Quá trình sản xuất sẽ khởi động vào tháng 7 tại nhà máy Tacoma mở rộng, nơi gần đây đã nhận được 8 triệu USD ưu đãi năng lượng sạch của thành phố.',
              paraphrases: [
                { source: 'secured municipal incentives', target: 'received city funding', meaning: 'nhận được khoản tài trợ từ thành phố' },
              ],
              cachedAt: NOW,
            },
          },
        ],
      },
    ],
  },

  /* ============================================================================
   * EXAM 4: PART 7 MULTI-PASSAGE MASTERY 800+ (20 QUESTIONS — 20 MINUTES)
   * ============================================================================ */
  {
    id: 'offline-part7-800-mastery',
    title: 'Part 7 Thực chiến Đa đoạn 800+ (20 câu — Tin nhắn, [1][2][3][4], Kép & Ba)',
    description:
      'Gói luyện Part 7 chuẩn độ khó 800+ gồm đủ 5 dạng ăn điểm cao nhất: Chuỗi tin nhắn hàm ý, Đoạn đơn chèn câu [1][2][3][4], Bài báo suy luận, Đoạn kép (Bảng lịch + Email đối chiếu) và Đoạn ba (Chính sách + Hóa đơn + Email khiếu nại).',
    sourceType: 'offline',
    category: 'practice',
    createdAt: NOW + 2000,
    parts: [7],
    durationMinutes: 20,
    groups: [
      /* ----- Group 1: Text Message Chain (Q147–149) ----- */
      {
        id: 'p7m-g1',
        part: 7,
        passageTitle: 'Part 7 — Text Message Chain (Questions 147–149)',
        passages: [
          {
            label: 'Team Chat (May 14)',
            content: `### Internal Group Chat — Product Demo Setup

**Clara Mendez (9:12 A.M.):** Good morning everyone. I just arrived at Auditorium C to set up for the 10:30 client demonstration, and the ceiling projector isn't detecting my laptop signal.

**Kevin Cho (9:14 A.M.):** Did you try swapping the HDMI cable? The one plugged into the podium has had loose pins since last week's town hall.

**Clara Mendez (9:16 A.M.):** Just checked — I don't see a spare cable anywhere in the podium drawer, and IT support says all their technicians are busy configuring the fourth-floor boardroom until ten.

**Priya Nair (9:17 A.M.):** Wait, we keep a backup portable projector and two brand-new cables in the locked AV cabinet at the East Storage Annex.

**Kevin Cho (9:18 A.M.):** I'm five minutes away from the Storage Annex right now.

**Clara Mendez (9:19 A.M.):** Lifesaver! Could you bring the spare cables AND the portable projector just in case the ceiling unit itself is faulty? I'll finish arranging the client welcome packets in the meantime.`,
          },
        ],
        questions: [
          {
            id: 'p7m-q147',
            number: 147,
            text: 'What problem does Ms. Mendez report?',
            options: {
              A: 'Auditorium C has been double-booked for a town hall.',
              B: 'Her laptop cannot connect to the auditorium projector.',
              C: 'The client welcome packets were delivered to the wrong floor.',
              D: 'The fourth-floor boardroom lacks enough seating.',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Từ vựng & Collocation',
              trapAnalysis:
                'Tin nhắn lúc 9:12 nêu rõ "the ceiling projector isn\'t detecting my laptop signal" → paraphrase thành "Her laptop cannot connect to the auditorium projector".',
              formulaAndTips:
                'Part 7 Text Chain luôn paraphrase lỗi kỹ thuật: "not detecting signal" = "cannot connect".',
              translation: 'Máy chiếu trần không nhận tín hiệu laptop của cô Mendez.',
              paraphrases: [
                { source: 'not detecting my laptop signal', target: 'cannot connect to the projector', meaning: 'không thể kết nối với máy chiếu' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p7m-q148',
            number: 148,
            text: 'At 9:18 A.M., what does Mr. Cho most likely mean when he writes, "I\'m five minutes away from the Storage Annex right now"?',
            options: {
              A: 'He is running late for the 10:30 demonstration.',
              B: 'He can stop by the annex to pick up the backup equipment.',
              C: 'He needs Ms. Nair to meet him outside the annex.',
              D: 'He forgot to lock the AV cabinet earlier.',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Suy luận (Inference)',
              trapAnalysis:
                'Ngay trước đó Priya nói đồ dự phòng ở East Storage Annex, và ngay sau đó Clara nói "Lifesaver! Could you bring..." → Kevin hàm ý anh đang ở ngay gần đó nên có thể ghé lấy thiết bị giúp.',
              formulaAndTips:
                'Câu hỏi Hàm ý tin nhắn luôn đọc 1 tin nhắn TRƯỚC và 1 tin nhắn SAU mốc giờ được hỏi để chốt chắc 100%.',
              translation: 'Kevin hàm ý anh có thể ghé nhà kho phía Đông lấy cáp và máy chiếu dự phòng mang tới.',
              paraphrases: [
                { source: 'five minutes away from', target: 'nearby and able to pick up', meaning: 'ở ngay gần để tiện ghé lấy' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p7m-q149',
            number: 149,
            text: 'What will Ms. Mendez do while waiting for Mr. Cho?',
            options: {
              A: 'Call IT support on the fourth floor',
              B: 'Replace the loose pins in the podium',
              C: 'Prepare materials for the visiting clients',
              D: 'Test the portable projector in the Storage Annex',
            },
            correctAnswer: 'C',
            explanation: {
              errorTag: 'Từ vựng & Collocation',
              trapAnalysis:
                'Tin nhắn cuối (9:19): "I\'ll finish arranging the client welcome packets in the meantime" → paraphrase thành "Prepare materials for the visiting clients".',
              formulaAndTips:
                'Cụm "in the meantime" = "while waiting" (trong lúc chờ đợi).',
              translation: 'Trong lúc chờ anh Cho, cô Mendez sẽ chuẩn bị xong các bộ tài liệu chào mừng khách hàng.',
              paraphrases: [
                { source: 'arranging the client welcome packets', target: 'prepare materials for visiting clients', meaning: 'chuẩn bị tài liệu cho khách' },
              ],
              cachedAt: NOW,
            },
          },
        ],
      },

      /* ----- Group 2: Single Passage w/ [1][2][3][4] Insertion (Q150–153) ----- */
      {
        id: 'p7m-g2',
        part: 7,
        passageTitle: 'Part 7 — Policy Memo with Sentence Insertion (Questions 150–153)',
        passages: [
          {
            label: 'HR Policy Update',
            content: `### VERIDIAN ANALYTICS — HYBRID WORK STIPEND POLICY

Effective April 1, Veridian Analytics is introducing a one-time **$600 Home-Office Equipment Stipend** to support employees enrolled in our hybrid work program. — [1] —. Eligible staff members may use these funds to purchase ergonomic chairs, external monitors, desk lamps, noise-canceling headsets, or surge protectors for their primary home workspace.

**Eligibility & Approval**
To qualify, employees must have completed their initial 90-day probationary period and hold an approved hybrid schedule averaging at least two remote days per week. — [2] —. Equipment orders do not require advance manager sign-off provided each individual item costs under $350; however, any single purchase exceeding $350 must be pre-authorized through the IT Procurement Portal.

**Reimbursement Procedure**
Employees should pay for approved items upfront and upload itemized digital receipts via the ExpenseHub platform within 30 calendar days of purchase. — [3] —. Reimbursements are processed during the next biweekly payroll cycle and appear as a separate non-taxable line item. Please note that monthly internet bills, software subscriptions, and office renovations are **excluded** from this allowance. — [4] —.

Any hardware purchased with the stipend remains the employee's personal property even if they later depart the company, with the exception of company-issued laptops and docking stations provided separately by IT.`,
          },
        ],
        questions: [
          {
            id: 'p7m-q150',
            number: 150,
            text: 'Who is eligible to receive the $600 equipment stipend?',
            options: {
              A: 'Newly hired interns during their first month',
              B: 'Employees who work remotely at least two days a week past probation',
              C: 'Contractors who supply their own laptops',
              D: 'Full-time on-site staff wishing to renovate their home office',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Từ vựng & Collocation',
              trapAnalysis:
                'Mục Eligibility nêu 2 điều kiện: đã hoàn tất 90 ngày thử việc ("completed their initial 90-day probationary period") VÀ làm từ xa tối thiểu 2 ngày/tuần ("at least two remote days per week").',
              formulaAndTips:
                'Gặp mục Eligibility luôn kiểm tra đủ cả 2 vế nối bằng "and" để không dính bẫy thiếu điều kiện.',
              translation: 'Nhân viên đã qua giai đoạn thử việc và làm việc từ xa ít nhất 2 ngày mỗi tuần mới đủ điều kiện.',
              paraphrases: [
                { source: 'completed initial 90-day probationary period', target: 'past probation', meaning: 'đã qua thời gian thử việc' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p7m-q151',
            number: 151,
            text: 'Which expense is NOT covered by the Home-Office Equipment Stipend?',
            options: {
              A: 'An ergonomic desk chair priced at $380 with prior IT approval',
              B: 'A noise-canceling headset bought for $140',
              C: 'A monthly home broadband internet fee',
              D: 'An external monitor and desk lamp purchased together',
            },
            correctAnswer: 'C',
            explanation: {
              errorTag: 'Câu hỏi NOT/TRUE',
              trapAnalysis:
                'Đoạn 3 nêu rõ: "monthly internet bills, software subscriptions, and office renovations are excluded from this allowance" → cước internet hằng tháng KHÔNG được chi trả. Lưu ý (A) ĐƯỢC chi trả vì đã có "prior IT approval" (> $350).',
              formulaAndTips:
                'Câu hỏi NOT trong Part 7 hay cài từ "excluded / exempt / not eligible" ở cuối đoạn — scan ngay từ in đậm hoặc cụm "Please note".',
              translation: 'Hóa đơn cước internet băng thông rộng hằng tháng bị loại trừ khỏi khoản trợ cấp này.',
              paraphrases: [
                { source: 'are excluded from this allowance', target: 'is not covered by the stipend', meaning: 'không nằm trong diện trợ cấp' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p7m-q152',
            number: 152,
            text: 'In paragraph 4, the word "depart" is closest in meaning to:',
            options: {
              A: 'leave',
              B: 'board',
              C: 'contact',
              D: 'promote',
            },
            correctAnswer: 'A',
            explanation: {
              errorTag: 'Từ vựng & Collocation',
              trapAnalysis:
                '"even if they later depart the company" = ngay cả khi sau này họ rời khỏi / nghỉ việc tại công ty → đồng nghĩa "leave". (B) "board" là nghĩa trái ngược.',
              formulaAndTips:
                'Câu hỏi Từ vựng trong ngữ cảnh (closest in meaning): luôn lắp thử 4 đáp án ngược vào câu gốc để kiểm tra ngữ nghĩa.',
              translation: 'Thiết bị mua bằng trợ cấp vẫn thuộc sở hữu cá nhân ngay cả khi nhân viên rời công ty sau này.',
              paraphrases: [
                { source: 'depart the company', target: 'leave the organization', meaning: 'rời khỏi công ty' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p7m-q153',
            number: 153,
            text: 'In which of the positions marked [1], [2], [3], and [4] does the following sentence best belong?\n"Credit card statements without a breakdown of individual items will not be accepted."',
            options: {
              A: '[1]',
              B: '[2]',
              C: '[3]',
              D: '[4]',
            },
            correctAnswer: 'C',
            explanation: {
              errorTag: 'Suy luận (Inference)',
              trapAnalysis:
                'Câu ngay trước [3] yêu cầu tải lên "itemized digital receipts" (hóa đơn chi tiết từng món) → câu chèn vào giải thích tiếp ngay sau đó: sao kê thẻ tín dụng KHÔNG có chi tiết từng món ("without a breakdown of individual items") sẽ không được chấp nhận!',
              formulaAndTips:
                'Mẹo câu chèn [1][2][3][4]: tìm cặp từ khóa liên kết cực chặt ("itemized receipts" ↔ "without a breakdown of individual items").',
              translation: 'Vị trí [3] nối trực tiếp yêu cầu nộp hóa đơn chi tiết từng mục với quy định từ chối sao kê thẻ chung chung.',
              paraphrases: [
                { source: 'itemized receipts', target: 'breakdown of individual items', meaning: 'hóa đơn liệt kê chi tiết từng món' },
              ],
              cachedAt: NOW,
            },
          },
        ],
      },

      /* ----- Group 3: Business Article (Q154–156) ----- */
      {
        id: 'p7m-g3',
        part: 7,
        passageTitle: 'Part 7 — Business News Article (Questions 154–156)',
        passages: [
          {
            label: 'Metro Transit Weekly',
            content: `### Regional Rail Authority Rolls Out Whisper-Quiet Electric Fleet

**BRISTOL** — Commuters along the busy Harbor–Midtown corridor will experience noticeably quieter rides starting next Monday as the Bristol Rail Authority places twelve all-electric trainsets into daily service. Manufactured by EuroTraction GmbH, the new trains replace diesel locomotives that had operated on the line since 2001.

According to Authority Director Marcus Bell, the fleet transition reduces carbon emissions along the corridor by 68 percent while cutting acceleration time between suburban stops. "Passengers won't just notice cleaner air at station platforms," Bell remarked at Tuesday's ribbon-cutting ceremony. "Express trips from Harbor Central to Midtown will shrink from 44 minutes to 36 minutes during morning rush hour."

Each six-car trainset features wider luggage alcoves, USB-C charging ports at every seat, and a dedicated "Quiet Coach" in Car 1 where voice calls and unmuted media are prohibited. Ticket fares will remain unchanged through December, although officials indicated that peak-hour pricing will be reviewed next spring once ridership data is evaluated.`,
          },
        ],
        questions: [
          {
            id: 'p7m-q154',
            number: 154,
            text: 'What is the main topic of the article?',
            options: {
              A: 'A proposed increase in suburban rail ticket fares',
              B: 'The introduction of new electric commuter trains',
              C: 'Safety complaints regarding aging diesel platforms',
              D: 'The opening of a manufacturing plant by EuroTraction GmbH',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Suy luận (Inference)',
              trapAnalysis:
                'Tiêu đề và đoạn mở đầu nói về việc Cơ quan Đường sắt Bristol đưa 12 đoàn tàu điện mới vào vận hành ("Rolls Out Whisper-Quiet Electric Fleet / places twelve all-electric trainsets into daily service").',
              formulaAndTips:
                'Câu hỏi Main Topic luôn nằm ở Tiêu đề + 2 câu đầu tiên của bài báo.',
              translation: 'Bài báo chủ yếu đưa tin về việc đưa đội tàu điện ngoại ô mới vào hoạt động.',
              paraphrases: [
                { source: 'rolls out electric fleet', target: 'introduction of new electric trains', meaning: 'triển khai đội tàu điện mới' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p7m-q155',
            number: 155,
            text: 'What benefit of the new trains does Mr. Bell highlight?',
            options: {
              A: 'Reduced travel time on morning express routes',
              B: 'Free Wi-Fi access across underground tunnels',
              C: 'Lower maintenance expenses for EuroTraction GmbH',
              D: 'Expanded parking lots at Harbor Central Station',
            },
            correctAnswer: 'A',
            explanation: {
              errorTag: 'Từ vựng & Collocation',
              trapAnalysis:
                'Trích lời ông Bell ở đoạn 2: "Express trips from Harbor Central to Midtown will shrink from 44 minutes to 36 minutes during morning rush hour" → rút ngắn thời gian di chuyển (reduced travel time).',
              formulaAndTips:
                'Scan tên riêng "Marcus Bell" → đọc câu trong ngoặc kép ngay cạnh tên ông ấy.',
              translation: 'Ông Bell nhấn mạnh chuyến tàu tốc hành buổi sáng giảm từ 44 phút xuống còn 36 phút.',
              paraphrases: [
                { source: 'trips will shrink from 44 to 36 minutes', target: 'reduced travel time', meaning: 'rút ngắn thời gian hành trình' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p7m-q156',
            number: 156,
            text: 'What is indicated about ticket fares?',
            options: {
              A: 'They will drop by 15 percent during non-peak hours.',
              B: 'Passengers in Car 1 must pay an extra quiet-zone surcharge.',
              C: 'They could potentially be adjusted next spring.',
              D: 'Monthly passes have been discontinued until December.',
            },
            correctAnswer: 'C',
            explanation: {
              errorTag: 'Suy luận (Inference)',
              trapAnalysis:
                'Câu cuối bài báo: "Ticket fares will remain unchanged through December, although officials indicated that peak-hour pricing will be reviewed next spring" → giá vé có thể được xem xét điều chỉnh vào mùa xuân tới.',
              formulaAndTips:
                'Để ý các động từ mềm ở câu suy luận 800+: "will be reviewed" ↔ "could potentially be adjusted".',
              translation: 'Giá vé giữ nguyên hết tháng 12 nhưng giá giờ cao điểm sẽ được rà soát lại vào mùa xuân năm sau.',
              paraphrases: [
                { source: 'pricing will be reviewed next spring', target: 'could potentially be adjusted next spring', meaning: 'có khả năng điều chỉnh vào mùa xuân tới' },
              ],
              cachedAt: NOW,
            },
          },
        ],
      },

      /* ----- Group 4: Double Passage — Schedule Table + Registration Email (Q157–161) ----- */
      {
        id: 'p7m-g4',
        part: 7,
        passageTitle: 'Part 7 — Double Passage: Summit Schedule & Email (Questions 157–161)',
        passages: [
          {
            label: 'Passage 1: Workshop Schedule',
            content: `### PACIFIC LOGISTICS SUMMIT — HANDS-ON WORKSHOPS (SATURDAY, SEPTEMBER 19)

*Note: Registered summit delegates receive a **$25 discount** when enrolling in any afternoon workshop.*

| Code | Workshop Title | Time | Room | Instructor | Standard Fee |
| :--- | :--- | :---: | :---: | :--- | :---: |
| **W-101** | Cold-Chain Compliance Audits | 9:00 A.M. – 11:30 A.M. | Oak Hall A | Dr. Leonard Park | $160 |
| **W-102** | Customs Automation Software Lab | 9:30 A.M. – 12:00 P.M. | Tech Lab 2 | Sofia Alvarez | $140 |
| **W-201** | AI Route Optimization Clinic | 1:30 P.M. – 4:00 P.M. | Tech Lab 2 | David Okafor | $170 |
| **W-202** | Cross-Border Freight Negotiation | 2:00 P.M. – 4:30 P.M. | Harbor Room B | Mei-Ling Wu | $130 |

*Laptops are provided in Tech Lab 2. Cancellations or workshop switches must be requested by September 14 for a full fee adjustment.*`,
          },
          {
            label: 'Passage 2: Delegate Email',
            content: `**From:** Raymond Patel (rpatel@swiftcargo.io)
**To:** Summit Registration Desk (register@pacificlogistics.org)
**Date:** September 11
**Subject:** Workshop Change Request — Delegate Badge #PL-774

Hello Registration Team,

I am a registered summit delegate currently signed up for **Workshop W-102** next Saturday morning. Unfortunately, my flight from Denver was just rescheduled by the airline and will not land until 11:45 A.M. on September 19.

Since I can no longer attend any morning sessions, I would like to transfer my enrollment to an afternoon workshop instead. Because I specifically want practical experience using logistics software tools—and won't be carrying my company laptop on this trip—please move me to the afternoon session held in **Tech Lab 2**.

Please let me know the net price difference I owe after applying my delegate afternoon discount so I can settle the balance before the switch deadline.

Thank you for your help,
Raymond Patel
Operations Analyst, SwiftCargo`,
          },
        ],
        questions: [
          {
            id: 'p7m-q157',
            number: 157,
            text: 'Why did Mr. Patel write the e-mail?',
            options: {
              A: 'To request a refund for his summit registration badge',
              B: 'To switch from a morning workshop to an afternoon workshop',
              C: 'To ask if he can borrow a company laptop from SwiftCargo',
              D: 'To volunteer as a co-instructor in Harbor Room B',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Suy luận (Inference)',
              trapAnalysis:
                'Dòng Subject "Workshop Change Request" + đoạn 2 "transfer my enrollment to an afternoon workshop instead" nêu rõ mục đích đổi từ buổi sáng sang buổi chiều.',
              formulaAndTips:
                'Câu hỏi mục đích Email luôn đối chiếu Subject + câu mở đầu đoạn 2.',
              translation: 'Ông Patel viết thư để xin chuyển từ hội thảo buổi sáng (W-102) sang buổi chiều vì chuyến bay bị đổi giờ.',
              paraphrases: [
                { source: 'transfer my enrollment', target: 'switch workshops', meaning: 'chuyển đổi khóa hội thảo' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p7m-q158',
            number: 158,
            text: 'Whose workshop will Mr. Patel most likely attend?',
            options: {
              A: 'Dr. Leonard Park',
              B: 'Sofia Alvarez',
              C: 'David Okafor',
              D: 'Mei-Ling Wu',
            },
            correctAnswer: 'C',
            explanation: {
              errorTag: 'Liên kết đa đoạn',
              trapAnalysis:
                'Câu liên kết chéo (Cross-Reference) kinh điển! Passage 2: ông Patel muốn chuyển sang buổi chiều tổ chức ở **Tech Lab 2**. Tra bảng Passage 1 → buổi chiều ở Tech Lab 2 là **W-201 (AI Route Optimization Clinic)** do **David Okafor** giảng dạy!',
              formulaAndTips:
                'Đoạn kép có Bảng + Email: lấy tiêu chí lọc ở Email ("afternoon + Tech Lab 2") dóng ngang vào Bảng để lấy cột Instructor.',
              translation: 'Khóa buổi chiều tại Tech Lab 2 là W-201 do giảng viên David Okafor phụ trách.',
              paraphrases: [
                { source: 'afternoon session in Tech Lab 2', target: 'W-201 taught by David Okafor', meaning: 'lớp W-201 buổi chiều tại Tech Lab 2' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p7m-q159',
            number: 159,
            text: 'How much additional money will Mr. Patel need to pay after switching workshops?',
            options: {
              A: '$5',
              B: '$25',
              C: '$30',
              D: '$145',
            },
            correctAnswer: 'A',
            explanation: {
              errorTag: 'Liên kết đa đoạn',
              trapAnalysis:
                'Bẫy tính toán liên kết đa đoạn cực hay ở mức 850+! Ông đã đóng **$140** cho W-102. Khóa mới W-201 có giá gốc **$170**, nhưng Passage 1 ghi chú *Registered summit delegates receive a $25 discount for any afternoon workshop* → giá sau giảm là `$170 - $25 = $145`. Phần chênh lệch ông cần bù thêm là `$145 - $140 = $5`!',
              formulaAndTips:
                'Đừng bao giờ bỏ qua dòng *Note* in nghiêng phía trên/dưới bảng trong Part 7! Chú ý câu hỏi hỏi "additional money" (tiền bù thêm), không phải tổng giá ($145)!',
              translation: 'Giá khóa mới W-201 sau giảm $25 cho đại biểu là $145; trừ $140 đã đóng ở W-102 nên ông chỉ cần bù thêm $5.',
              paraphrases: [
                { source: 'net price difference I owe', target: 'additional money needed to pay', meaning: 'khoản tiền chênh lệch cần đóng thêm' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p7m-q160',
            number: 160,
            text: 'Why is Mr. Patel relieved to attend a session in Tech Lab 2?',
            options: {
              A: 'It is located right next to the airport shuttle stop.',
              B: 'Computers are already supplied in that room.',
              C: 'It finishes earlier than the Harbor Room B workshop.',
              D: 'It has the lowest standard fee on the schedule.',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Liên kết đa đoạn',
              trapAnalysis:
                'Passage 2 nói ông không mang theo laptop công ty ("won\'t be carrying my company laptop"), kết hợp dòng ghi chú cuối Passage 1 ("Laptops are provided in Tech Lab 2") → máy tính đã được trang bị sẵn tại phòng đó.',
              formulaAndTips:
                'Nối từ khóa "won\'t be carrying my laptop" (Passage 2) ↔ "Laptops are provided in Tech Lab 2" (Passage 1).',
              translation: 'Ông Patel không mang theo laptop nên rất cần phòng Tech Lab 2 vì tại đây có sẵn máy tính.',
              paraphrases: [
                { source: 'laptops are provided', target: 'computers are already supplied', meaning: 'máy tính được trang bị sẵn' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p7m-q161',
            number: 161,
            text: 'What is true about Mr. Patel\'s change request?',
            options: {
              A: 'It was submitted after the September 14 deadline.',
              B: 'It qualifies for a full fee adjustment without penalty.',
              C: 'It cannot be approved until he lands in Denver.',
              D: 'It requires approval from Sofia Alvarez first.',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Liên kết đa đoạn',
              trapAnalysis:
                'Passage 2 ghi ngày gửi email là **September 11**, trước hạn chót **September 14** nêu ở cuối Passage 1 ("requested by September 14 for a full fee adjustment") → hợp lệ được điều chỉnh phí đầy đủ.',
              formulaAndTips:
                'Luôn đối chiếu dòng **Date** trên đầu Email với hạn chót (**deadline / by [Date]**) ở văn bản còn lại!',
              translation: 'Yêu cầu gửi ngày 11/9 (trước hạn 14/9) nên đủ điều kiện điều chỉnh phí đầy đủ.',
              paraphrases: [
                { source: 'by September 14', target: 'submitted on September 11 before deadline', meaning: 'nộp trước hạn chót ngày 14/9' },
              ],
              cachedAt: NOW,
            },
          },
        ],
      },

      /* ----- Group 5: Triple Passage — Policy + Invoice + Email (Q162–166) ----- */
      {
        id: 'p7m-g5',
        part: 7,
        passageTitle: 'Part 7 — Triple Passage: Policy, Invoice & Customer Email (Questions 162–166)',
        passages: [
          {
            label: 'Passage 1: Return & Warranty Policy',
            content: `### ALPINEGEAR OUTDOOR CO. — RETURNS & DEFECT REPLACEMENT POLICY

- **Standard Returns (Unused Items):** Unopened or unused merchandise returned within **30 days of delivery** receives a refund to the original card, minus a **$12 return shipping fee** (waived for AlpinePlus Loyalty Members).
- **Defective or Damaged Items:** Products with manufacturing defects reported within **60 days of delivery** qualify for a **free replacement** via our Express 2-Day Courier at zero shipping cost—provided the customer emails clear photos of the defect.
- **Clearance & Final Sale Items:** Products marked with item codes ending in **"-CL"** are final sale and **cannot be returned for a refund** unless received in defective condition.

| Shipping Upgrade | Transit Time | Standard Rate | Defective Replacement Rate |
| :--- | :---: | :---: | :---: |
| Ground | 5–7 business days | Free over $100 | Free |
| Express 2-Day | 2 business days | $18 | **Free** |
| Overnight Air | Next business day | $35 | $15 |`,
          },
          {
            label: 'Passage 2: Order Invoice',
            content: `### ORDER INVOICE #AG-88412
**Customer:** Hannah Brooks *(Standard Account — Non-Member)*
**Order Date:** April 22 | **Delivered:** April 28

| Item Code | Product Name | Qty | Price |
| :--- | :--- | :---: | :---: |
| **AG-204** | Summit 2-Person Waterproof Tent | 1 | $240.00 |
| **AG-519** | TrailPro Carbon Trekking Poles | 1 | $85.00 |
| **AG-730-CL** | FeatherLite Compact Camp Stove | 1 | $60.00 |

**Subtotal:** $385.00 | **Ground Shipping:** $0.00 | **Total Paid:** $385.00`,
          },
          {
            label: 'Passage 3: Customer Email',
            content: `**From:** Hannah Brooks (hbrooks@mailhub.net)
**To:** Support (support@alpinegear.com)
**Date:** May 12
**Subject:** Damaged Tent & Return Question — Order #AG-88412

Hi AlpineGear Support,

I set up my new Summit 2-Person Tent in the backyard yesterday to test it before my mountain trip starting **May 18**, and discovered a four-inch tear along the zipper seam. I have attached three close-up photos of the torn stitching. Could you send a replacement tent via Express 2-Day shipping so it arrives before my trip?

Also, my hiking partner already owns an identical stove and trekking poles, so I haven't even opened the boxes for the poles or the camp stove. I would like to return both unopened items for a refund to my credit card.

Please confirm how much I will be refunded once you receive the returned items.

Best regards,
Hannah Brooks`,
          },
        ],
        questions: [
          {
            id: 'p7m-q162',
            number: 162,
            text: 'What did Ms. Brooks include with her e-mail?',
            options: {
              A: 'A signed AlpinePlus membership application',
              B: 'Photographs showing damage to the tent',
              C: 'A tracking number for the returned trekking poles',
              D: 'Her mountain trip itinerary for May 18',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Từ vựng & Collocation',
              trapAnalysis:
                'Passage 3: "I have attached three close-up photos of the torn stitching" → cô đã đính kèm ảnh chụp vết rách trên lều.',
              formulaAndTips:
                'Attached = included with an e-mail (cặp Paraphrase cực phổ biến Part 7).',
              translation: 'Cô Brooks đính kèm 3 tấm ảnh cận cảnh đường may bị rách ở khóa kéo lều.',
              paraphrases: [
                { source: 'attached three close-up photos', target: 'included photographs showing damage', meaning: 'đính kèm ảnh chụp phần hư hại' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p7m-q163',
            number: 163,
            text: 'How much will Ms. Brooks be charged to have a replacement tent sent by Express 2-Day shipping?',
            options: {
              A: '$0',
              B: '$12',
              C: '$15',
              D: '$18',
            },
            correctAnswer: 'A',
            explanation: {
              errorTag: 'Liên kết đa đoạn',
              trapAnalysis:
                'Ghép 3 đoạn: (1) Đơn giao ngày April 28 → báo lỗi ngày May 12 (trong vòng 60 ngày). (2) Cô đã gửi ảnh chụp lỗi sản xuất (đủ điều kiện Defective Replacement). (3) Bảng Passage 1: Express 2-Day cho hàng lỗi có giá **Free ($0)**! ($18 là bẫy giá thường, $15 là Overnight Air).',
              formulaAndTips:
                'Kiểm tra đủ 3 điều kiện chính sách (thời hạn + bằng chứng ảnh + cột đúng trên bảng) trước khi chốt số tiền!',
              translation: 'Hàng lỗi báo trong vòng 60 ngày kèm ảnh chụp được đổi mới miễn phí qua Express 2-Day ($0).',
              paraphrases: [
                { source: 'at zero shipping cost', target: 'charged $0', meaning: 'miễn phí vận chuyển' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p7m-q164',
            number: 164,
            text: 'Which item in Order #AG-88412 is NOT eligible for a return refund?',
            options: {
              A: 'The Summit 2-Person Waterproof Tent',
              B: 'The TrailPro Carbon Trekking Poles',
              C: 'The FeatherLite Compact Camp Stove',
              D: 'All three items qualify for a full refund',
            },
            correctAnswer: 'C',
            explanation: {
              errorTag: 'Liên kết đa đoạn',
              trapAnalysis:
                'Bẫy kinh điển đoạn ba 850+! Passage 1 quy định: mã hàng kết thúc bằng **"-CL"** là hàng Clearance Final Sale, KHÔNG được trả hàng hoàn tiền (trừ khi lỗi). Tra hóa đơn Passage 2: **AG-730-CL** chính là **FeatherLite Compact Camp Stove** (bếp dã ngoại, còn nguyên hộp không bị lỗi)!',
              formulaAndTips:
                'Gặp mã sản phẩm / hậu tố đặc biệt (như `-CL`, `*`, `#`) trong Chính sách → lập tức quét cột Item Code ở Hóa đơn!',
              translation: 'Bếp dã ngoại có mã AG-730-CL thuộc nhóm thanh lý Final Sale nên không được hoàn tiền khi đổi ý.',
              paraphrases: [
                { source: 'codes ending in -CL are final sale', target: 'AG-730-CL is not eligible for return refund', meaning: 'mã -CL không được hoàn tiền' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p7m-q165',
            number: 165,
            text: 'Based on company policy, how much will Ms. Brooks actually receive back on her credit card for her eligible return?',
            options: {
              A: '$73.00',
              B: '$85.00',
              C: '$133.00',
              D: '$145.00',
            },
            correctAnswer: 'A',
            explanation: {
              errorTag: 'Liên kết đa đoạn',
              trapAnalysis:
                'Câu hỏi tổng hợp ĐỈNH CAO 3 đoạn (900-level): (1) Chỉ có gậy leo núi **AG-519 ($85.00)** đủ điều kiện trả (vì bếp AG-730-CL là Final Sale). (2) Passage 2 ghi cô là **Standard Account — Non-Member** → không được miễn phí ship hoàn trả. (3) Passage 1 quy định trừ **$12 return shipping fee** → Số tiền hoàn thực tế = `$85.00 - $12.00 = $73.00`!',
              formulaAndTips:
                'Trong Triple Passage, mọi dòng chữ nhỏ trong ngoặc đơn như *(Standard Account — Non-Member)* đều có mục đích làm dữ kiện tính toán!',
              translation: 'Chỉ gậy leo núi ($85) được hoàn trả; trừ $12 phí vận chuyển hoàn hàng (do chưa là hội viên AlpinePlus) → hoàn lại $73.00.',
              paraphrases: [
                { source: 'minus a $12 return shipping fee', target: '$85 minus $12 equals $73', meaning: 'trừ 12 đô phí vận chuyển trả hàng' },
              ],
              cachedAt: NOW,
            },
          },
          {
            id: 'p7m-q166',
            number: 166,
            text: 'What can be inferred about Ms. Brooks?',
            options: {
              A: 'She paid $18 for her original April shipment.',
              B: 'She has not used the trekking poles since receiving them.',
              C: 'She plans to cancel her May 18 mountain trip.',
              D: 'She joined the AlpinePlus Loyalty Program in April.',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Suy luận (Inference)',
              trapAnalysis:
                'Passage 3: "I haven\'t even opened the boxes for the poles or the camp stove" → cô chưa từng mở hộp hay sử dụng gậy leo núi. (A) sai vì Ground Shipping = $0.00; (D) sai vì hóa đơn ghi Non-Member.',
              formulaAndTips:
                'Loại trừ 3 đáp án sai dữ kiện đối chiếu với Hóa đơn (A, D) và Email (C) là ra ngay đáp án đúng (B).',
              translation: 'Cô Brooks chưa mở hộp và chưa sử dụng bộ gậy leo núi kể từ lúc nhận hàng.',
              paraphrases: [
                { source: "haven't even opened the boxes", target: 'has not used the trekking poles', meaning: 'chưa hề sử dụng gậy leo núi' },
              ],
              cachedAt: NOW,
            },
          },
        ],
      },
    ],
  },
];
