import type { ToeicPart } from '../types/toeic';

export type TriggerBadge = 'chot_ngay' | 'loai_ngay' | 'meo_800';

export interface InstantTriggerRule {
  id: string;
  badge: TriggerBadge;
  badgeLabel: string;
  /** What you literally see or hear in the exam room */
  signal: string;
  /** Exact immediate action — zero hesitation */
  action: string;
  /** Short realistic ETS example */
  example: string;
}

export interface PartCombatPlaybook {
  part: ToeicPart;
  questionRange: string;
  questionCount: number;
  roomTimeBudget: string;
  target800ScoreGoal: string;
  /** Step-by-step exact execution flow in seconds */
  executionFlow: { step: string; duration: string; detail: string }[];
  /** Ultra-specific "See/Hear X -> Pick/Eliminate Y immediately" rules */
  instantTriggers: InstantTriggerRule[];
  /** Specific mental mantra for this Part in a 200-question marathon */
  mindsetMantra: string;
}

export interface TimelineBlock {
  phase: string;
  clockRange: string;
  partLabel: string;
  questions: string;
  targetCorrect800: string;
  keyAction: string;
}

export interface PsychologyProtocol {
  id: string;
  title: string;
  triggerSituation: string;
  immediateFix: string;
  whyItSavesPoints: string;
}

export interface PreExamChecklistItem {
  timing: string;
  task: string;
  reason: string;
}

/* ============================================================================
 * PART 1 – PART 7 ULTRA-DETAILED INSTANT-TRIGGER COMBAT PLAYBOOK (65+ RULES)
 * ============================================================================ */

export const PART_COMBAT_PLAYBOOK: Record<ToeicPart, PartCombatPlaybook> = {
  1: {
    part: 1,
    questionRange: 'Câu 1 – 6',
    questionCount: 6,
    roomTimeBudget: '~4 phút (gồm 1p25s đọc Directions + 5s nghỉ mỗi câu)',
    target800ScoreGoal: 'Đúng tối thiểu 5/6 hoặc 6/6 câu',
    mindsetMantra:
      'Đừng dịch sang tiếng Việt dài dòng — chỉ đối chiếu CHỦ THỂ + ĐỘNG TỪ + VỊ TRÍ trực tiếp trên ảnh. Tranh không có người → gạch thẳng mọi câu chứa "being".',
    executionFlow: [
      {
        step: 'Tận dụng 1p25s Directions Part 1',
        duration: '85 giây đầu',
        detail:
          'Không cần ngồi nghe ví dụ mẫu — lật xem trước nhanh cả 6 bức ảnh! Phân loại ngay trong đầu tranh nào CÓ NGƯỜI, tranh nào KHÔNG NGƯỜI và đồ vật nổi bật nhất.',
      },
      {
        step: 'Quét 4 vùng cơ thể (nếu tranh có người)',
        duration: '3 giây trước câu',
        detail:
          'Quét nhanh theo thứ tự: MẮT đang nhìn đâu → TAY đang cầm/đẩy/chạm gì → CHÂN đang đứng/ngồi/bước → TRANG PHỤC & ĐỒ VẬT xung quanh.',
      },
      {
        step: 'Kỹ thuật đầu bút chì 3 trạng thái',
        duration: 'Trong khi nghe A–D',
        detail:
          'Nghe câu nào chắc chắn sai → bỏ qua; nghe câu có khả năng đúng → đặt mũi bút (hoặc rê chuột) vào chữ đó; nếu câu sau đúng hơn mới chuyển bút. Dứt câu D là tô ngay trong 0.5 giây!',
      },
    ],
    instantTriggers: [
      {
        id: 'p1-t1',
        badge: 'loai_ngay',
        badgeLabel: '🚫 Loại ngay 100%',
        signal: 'Tranh KHÔNG CÓ NGƯỜI nhưng nghe thấy "is/are BEING + V3"',
        action:
          'LOẠI THẲNG TAY trong 0.2 giây! Cấu trúc "being + V3" bắt buộc phải thấy rõ người đang trực tiếp thực hiện hành động ngay lúc chụp ảnh.',
        example:
          'Phòng họp trống: "Chairs are BEING arranged" (SAI ❌) → Chọn "Chairs have been arranged / are lined up" (ĐÚNG ✅).',
      },
      {
        id: 'p1-t2',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 99% Chốt ngay',
        signal: 'Tranh CÓ NGƯỜI đang thao tác đồ vật, nhưng câu dùng chủ ngữ VẬT + "is/are BEING + V3"',
        action:
          'CHỐT NGAY nếu đúng hành động tay đang diễn ra! Đây là câu bẫy 800+ cực hay gặp khi người bị lược bỏ khỏi chủ ngữ.',
        example:
          'Nhân viên đang lau sàn: "A floor is being mopped" / "A rug is being rolled up" (ĐÚNG ✅).',
      },
      {
        id: 'p1-t3',
        badge: 'loai_ngay',
        badgeLabel: '🚫 Loại ngay',
        signal: 'Người ĐANG MẶC SẴN quần áo/mũ/kính nhưng nghe "putting on" hoặc "trying on"',
        action:
          'LOẠI NGAY! "wearing" = trạng thái đang mặc sẵn; "putting on / removing / adjusting" = hành động tay đang xỏ/cởi/chỉnh sửa.',
        example:
          'Người đàn ông đeo sẵn kính ngồi đọc sách: "He is putting on glasses" (SAI ❌) vs "He is wearing glasses" (ĐÚNG ✅).',
      },
      {
        id: 'p1-t4',
        badge: 'meo_800',
        badgeLabel: '🎯 Mẹo 800+',
        signal: 'Tranh chỉ có ĐÚNG 1 NGƯỜI',
        action:
          'BỎ QUA chủ ngữ (cả 4 câu đều là He/She/A man/A woman), dồn 100% tập trung vào ĐỘNG TỪ V-ing và TÂN NGỮ phía sau.',
        example:
          'A woman is [typing / searching / taking down / leaving] → chỉ cần bắt trúng đúng động từ khớp tay/mắt.',
      },
      {
        id: 'p1-t5',
        badge: 'loai_ngay',
        badgeLabel: '🚫 Loại ngay',
        signal: 'Tranh có TỪ 2 NGƯỜI TRỞ LÊN nhưng câu nói "All of them / Both men / They are..." trong khi chỉ 1 người đang làm',
        action:
          'LOẠI NGAY lỗi lệch số lượng chủ ngữ! Nghe rõ phân biệt "One of the women" (chỉ 1 người) vs "Some people / They" (nhiều người cùng làm).',
        example:
          '2 người ngồi bàn, chỉ 1 người đang ghi chép: "They are taking notes" (SAI ❌) vs "One of the men is writing" (ĐÚNG ✅).',
      },
      {
        id: 'p1-t6',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 99% Chốt ngay',
        signal: 'Tranh tả vật/cảnh xuất hiện cụm "trạng thái tĩnh kinh điển ETS"',
        action:
          'ƯU TIÊN CHỐT NGAY nếu đúng vị trí: stacked neatly, arranged in rows, mounted on the wall, suspended from the ceiling, propped against, draped over, unoccupied/vacant, cast shadows, overlooking.',
        example:
          '"Light fixtures are suspended from the ceiling" / "Bicycles are lined up along a railing" (ĐÚNG ✅).',
      },
      {
        id: 'p1-t7',
        badge: 'loai_ngay',
        badgeLabel: '🚫 Loại ngay',
        signal: 'Câu chứa động từ SUY DIỄN mục đích hoặc thời tiết/âm thanh không thấy được trong ảnh',
        action:
          'LOẠI NGAY! Part 1 chỉ mô tả thứ NHÌN THẤY BẰNG MẮT (không thể nhìn ảnh biết ai đang "waiting for a friend" hay "preparing for a concert").',
        example:
          'Người đứng cạnh quầy: "She is waiting for her manager" (suy diễn ❌) vs "She is standing near a counter" (ĐÚNG ✅).',
      },
      {
        id: 'p1-t8',
        badge: 'meo_800',
        badgeLabel: '🎯 Mẹo 800+',
        signal: 'Tranh có CẢ NGƯỜI VÀ VẬT nổi bật ngang nhau (đặc biệt câu 5 & 6)',
        action:
          'ĐỪNG CHỈ NHÌN NGƯỜI! Câu 5–6 rất hay miêu tả 2 câu sai về người, rồi đáp án đúng lại tả đồ vật nằm ở góc/nền phía sau!',
        example:
          'Ông đẩy xe chở thùng: 2 câu tả ông bị sai động từ → đáp án đúng lại là "Boxes have been stacked on a hand truck" (ĐÚNG ✅).',
      },
    ],
  },

  2: {
    part: 2,
    questionRange: 'Câu 7 – 31',
    questionCount: 25,
    roomTimeBudget: '~9 phút (chỉ có 5 giây nghỉ giữa 2 câu)',
    target800ScoreGoal: 'Đúng tối thiểu 21–23 / 25 câu',
    mindsetMantra:
      'Part 2 KHÔNG IN CHỮ — 3 từ đầu câu hỏi là sinh tử. Nghe lặp lại y hệt từ của câu hỏi → GẠCH. Nghe câu "Tôi không biết / Hỏi người khác" → CHỐT LUÔN!',
    executionFlow: [
      {
        step: 'Khóa chết 3 từ đầu tiên của câu hỏi',
        duration: '1 giây đầu',
        detail:
          'Xác định tức thì loại câu hỏi: Wh- (Who/When/Where/Why/What/How), Yes/No (Do/Did/Have/Is/Could), Lựa chọn (A or B), Đề nghị (Why don\'t we), hay Câu trần thuật (Statement).',
      },
      {
        step: 'Loại trừ tức thì theo từng chữ A → B → C',
        duration: '5–6 giây',
        detail:
          'Vừa nghe A, B, C vừa dùng phản xạ loại ngay câu lệch Wh-, lệch thì, hoặc lặp từ. Dù không nghe trọn câu đúng, loại được 2 câu sai là CHỐT câu còn lại ngay!',
      },
      {
        step: 'Quy tắc 1 giây dứt khoát',
        duration: '1 giây sau C',
        detail:
          'Hết C là tô liền tay, tuyệt đối không nghĩ lại khi câu sau bắt đầu đọc số câu ("Number 18...").',
      },
    ],
    instantTriggers: [
      {
        id: 'p2-t1',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 99% Chốt ngay',
        signal: 'Đáp án mang nghĩa "Tôi không biết / Chưa chốt / Hỏi người khác / Tự xem tài liệu"',
        action:
          'KHOANH NGAY KHÔNG CẦN ĐẮN ĐO! Các mẫu bất bại: "I haven\'t checked yet", "It hasn\'t been decided yet", "Ask [Tên người]", "Check the schedule/email", "I\'ve been out of the office all week", "I have no idea".',
        example:
          'Q: "When is the revised budget due?" → A: "Ask Sarah — she is handling the figures." (CHỐT NGAY ✅).',
      },
      {
        id: 'p2-t2',
        badge: 'loai_ngay',
        badgeLabel: '🚫 Loại ngay 100%',
        signal: 'Câu hỏi bắt đầu bằng Wh- (Who / What / When / Where / Why / How) + Đáp án mở đầu bằng "Yes / No / Sure / Of course"',
        action:
          'LOẠI THẲNG TAY trong 0.1 giây đầu! Wh-Question KHÔNG BAO GIỜ trả lời Yes/No.',
        example:
          'Q: "Where is the seminar being held?" → A: "Yes, it starts at nine." (LOẠI NGAY ❌).',
      },
      {
        id: 'p2-t3',
        badge: 'loai_ngay',
        badgeLabel: '🚫 Loại ngay 90%',
        signal: 'Đáp án LẶP LẠI NGUYÊN TỪ hoặc TỪ ĐỒNG ÂM / GẦN ÂM với câu hỏi',
        action:
          'Cảnh giác mức ĐỎ và loại ngay (90% là bẫy đánh vào người nghe yếu bắt từ quen)! Chỉ chọn nếu 2 đáp án kia sai hoàn toàn về logic.',
        example:
          'Q: "...express TRAIN?" → "The TRAINING session..." (BẪY ❌) | Q: "...SIGNED the lease?" → "A clear SIGN" (BẪY ❌).',
      },
      {
        id: 'p2-t4',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 95% Chốt ngay',
        signal: 'Câu hỏi Lựa chọn có "OR" (Would you like A or B? / Should we... A or B?)',
        action:
          'LOẠI Yes/No ngay! Ưu tiên chốt 3 mẫu ăn điểm 800+: (1) "Either one is fine / Whichever is cheaper", (2) "Neither", (3) Đưa phương án thứ 3 bắt đầu bằng "Actually...".',
        example:
          'Q: "Do you prefer aisle or window?" → "Either one is fine with me." (CHỐT NGAY ✅).',
      },
      {
        id: 'p2-t5',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 95% Chốt ngay',
        signal: 'Nghe "Why don\'t we...?" / "How about...?" / "Shall we...?"',
        action:
          'ĐÂY LÀ LỜI ĐỀ NGHỊ — KHÔNG PHẢI HỎI LÝ DO! Loại đáp án "Because..." → chốt ngay câu đồng ý ("That sounds great / Good idea") hoặc từ chối khéo nêu lý do bận.',
        example:
          'Q: "Why don\'t we carpool tomorrow?" → "Great idea, I\'ll pick you up at seven." (CHỐT NGAY ✅).',
      },
      {
        id: 'p2-t6',
        badge: 'meo_800',
        badgeLabel: '🎯 Mẹo 800+',
        signal: 'Bảng chốt nhanh 6 từ để hỏi (WHO / WHERE / WHEN / WHY / HOW LONG / HOW OFTEN)',
        action:
          '• WHO → Tên riêng / Chức vụ / Phòng ban (Accounting, HR) / Đại từ (Me, My assistant).\n• WHERE → Giới từ (in/on/at/next to) / Chỉ đường / Tên nơi.\n• WHEN → Mốc thời gian + KHỚP THÌ (did → last..., will → next.../not until...).\n• WHY → Because / To V (chỉ mục đích) / Hoặc nêu thẳng nguyên nhân bỏ "because".\n• HOW LONG → For + khoảng thời gian / Until + mốc.\n• HOW OFTEN → Once/Twice a week, Every Friday.',
        example:
          'Q: "Why is John flying to Tokyo?" → "To meet with a major supplier." (không cần "Because" vẫn ĐÚNG ✅).',
      },
      {
        id: 'p2-t7',
        badge: 'meo_800',
        badgeLabel: '🎯 Mẹo 800+',
        signal: 'Câu hỏi phủ định ("Didn\'t you...?", "Isn\'t the store...?") hoặc Câu hỏi đuôi ("..., didn\'t you?")',
        action:
          'BỎ QUA chữ "not" để nghe ý lõi! Đáp án ở band 800+ hay trả lời bằng sự đính chính ("Actually...", "Oh, wasn\'t Mark handling that?").',
        example:
          'Q: "You reserved the projector, didn\'t you?" → "Oh, wasn\'t Mark supposed to handle equipment?" (ĐÚNG ✅).',
      },
      {
        id: 'p2-t8',
        badge: 'meo_800',
        badgeLabel: '🎯 Mẹo 800+',
        signal: 'Câu Trần Thuật (Statement — thường xuất hiện từ câu 20 đến 31, không có từ để hỏi)',
        action:
          'Nghe ra TÌNH HUỐNG (than phiền hỏng hóc, báo tin mới, nêu khó khăn) → chọn ngay câu: (1) Đề xuất giải pháp, (2) Đồng tình/khen ngợi, hoặc (3) Hỏi ngược làm rõ.',
        example:
          'Statement: "The freight elevator is out of order again." → "I guess we\'ll take the loading ramp." (ĐÚNG ✅).',
      },
      {
        id: 'p2-t9',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 95% Chốt ngay',
        signal: 'Câu hỏi Yes/No nhưng xuất hiện đáp án "Điều kiện ngoại lệ" (It depends on... / Not if... / Only if...)',
        action:
          'CHỐT NGAY! Câu trả lời phụ thuộc điều kiện gần như 100% là đáp án đúng ở band 800+.',
        example:
          'Q: "Is there a fee for a second suitcase?" → "Not if you\'re a gold-tier member." (ĐÚNG ✅).',
      },
      {
        id: 'p2-t10',
        badge: 'loai_ngay',
        badgeLabel: '🚫 Loại ngay',
        signal: 'Bẫy lệch chủ đề câu hỏi (Hỏi Where lại trả lời giờ; hỏi When lại trả lời địa điểm; hỏi Quá khứ lại trả lời Tương lai vô lý)',
        action:
          'Loại trừ lạnh lùng 2 câu lệch loại / lệch thì — câu thứ 3 dù nghe lạ tai đến mấy vẫn có 95% cơ hội là đáp án đúng!',
        example:
          'Q: "Where is the clinic?" A: "At 3 P.M." (When ❌) | B: "Yes, she\'s fine." (Yes/No ❌) → CHỐT C dù chưa nghe rõ hết C!',
      },
    ],
  },

  3: {
    part: 3,
    questionRange: 'Câu 32 – 70',
    questionCount: 39,
    roomTimeBudget: '~17 phút (13 đoạn hội thoại × 3 câu)',
    target800ScoreGoal: 'Đúng tối thiểu 32–35 / 39 câu',
    mindsetMantra:
      'Bí quyết 450+ Listening là LUÔN ĐI TRƯỚC BĂNG 1 ĐOẠN! Không bao giờ ngồi chờ băng đọc câu hỏi — thời gian băng đọc câu hỏi chính là thời gian đọc trước 3 câu tiếp theo.',
    executionFlow: [
      {
        step: 'Khi băng đọc Directions Part 3 (~30 giây)',
        duration: '30 giây vàng',
        detail:
          'Mở thẳng trang câu 32–34! Đọc nhanh 3 câu hỏi + gạch chân trong đầu từ khóa: Hỏi AI (Man/Woman)? Hỏi CÁI GÌ (vấn đề, địa điểm, hành động tiếp theo)?',
      },
      {
        step: 'Trong lúc băng đọc hội thoại',
        duration: '30–40 giây',
        detail:
          'Mắt giữ nguyên ở 3 câu hỏi hiện tại. Nghe tới đâu CHẤM NHẸ / CHỌN NGAY đáp án câu 1 → câu 2 → câu 3 theo đúng thứ tự đầu–giữa–cuối hội thoại!',
      },
      {
        step: 'Khi băng bắt đầu đọc "Number 32..." (~24 giây)',
        duration: '24 giây chuyển đoạn',
        detail:
          'Dùng 4 giây tô dứt khoát 32–34 → dùng 20 giây CÒN LẠI đọc trước ngay 3 câu 35–37 (và liếc nhanh bảng biểu Graphic nếu có)!',
      },
    ],
    instantTriggers: [
      {
        id: 'p3-t1',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 99% Chốt ngay',
        signal: 'Cấu trúc 3 câu theo trục thời gian: Câu 1 (Đầu) → Câu 2 (Giữa) → Câu 3 (Cuối)',
        action:
          '• Câu 1 (Where / Who / Why calling / What problem): 95% nằm ở 2 LƯỢT THOẠI ĐẦU.\n• Câu 2 (Detail / Graphic / Implied): nằm ở đoạn giữa.\n• Câu 3 (What will the man/woman do next?): nằm ở 2 LƯỢT THOẠI CUỐI!',
        example:
          'Đừng mải tìm đáp án câu 3 ngay từ câu đầu hội thoại — cứ theo đúng trình tự băng chảy là bắt trúng 100%.',
      },
      {
        id: 'p3-t2',
        badge: 'meo_800',
        badgeLabel: '🎯 Mẹo 800+',
        signal: 'Nghe các từ ĐỔI Ý: "Actually...", "Oh, wait...", "However...", "Instead...", "On second thought..."',
        action:
          'QUÊN NGAY thông tin vừa nghe trước đó! Đáp án thật 95% nằm NGAY SAU các từ chuyển hướng này.',
        example:
          '"Let\'s meet Tuesday — oh wait, I have a client call. Let\'s do Thursday instead." → Loại Tuesday ❌, CHỐT Thursday ✅.',
      },
      {
        id: 'p3-t3',
        badge: 'loai_ngay',
        badgeLabel: '🚫 Loại ngay',
        signal: 'Câu hỏi hỏi "What will THE MAN do next?" nhưng người phụ nữ nói "Let me handle that"',
        action:
          'Cảnh giác bẫy HOÁN ĐỔI NGƯỜI LÀM! Trong lúc đọc trước, khóa chặt chữ MAN hay WOMAN trong đầu — đừng chọn hành động của người còn lại!',
        example:
          'Man: "I can pick up the samples." → Woman: "Actually I\'m driving past there, I\'ll grab them." → Người lấy là WOMAN, không phải MAN!',
      },
      {
        id: 'p3-t4',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 95% Chốt ngay',
        signal: 'Câu hỏi có Bảng biểu / Sơ đồ (Look at the graphic...)',
        action:
          'LIẾC 2 CỘT CỦA BẢNG TRƯỚC KHI NGHE: Thông tin audio đọc lên nằm ở Cột 1 → đáp án BẮT BUỘC nằm ngang hàng ở Cột 2! Để ý cụm dịch hàng: "move up one tier", "right across from", "the second option".',
        example:
          'Audio nói "95 guests, Executive (75) won\'t fit, move up one tier" → dóng xuống 1 hàng (Premier) → đọc giá $1,400 ✅.',
      },
      {
        id: 'p3-t5',
        badge: 'loai_ngay',
        badgeLabel: '🚫 Loại ngay',
        signal: 'Câu hỏi Hàm ý ("What does the speaker mean when he/she says \'...\'?") có đáp án lặp nguyên từ sát nghĩa đen',
        action:
          'LOẠI ĐÁP ÁN NGHĨA ĐEN! Lắng nghe **1 câu NGAY TRƯỚC** câu trích (lời mời/đề xuất) và **1 câu NGAY SAU** (phản ứng) để chọn hàm ý thực (từ chối khéo, đổi địa điểm, chê đắt, thúc giục).',
        example:
          '"Room 3B only seats ten comfortably, doesn\'t it?" → Không phải chê ghế hỏng ❌ → Hàm ý: cần đổi sang phòng lớn hơn ✅.',
      },
      {
        id: 'p3-t6',
        badge: 'meo_800',
        badgeLabel: '🎯 Mẹo 800+',
        signal: 'Hội thoại có 3 NGƯỜI (2 Nam 1 Nữ hoặc 2 Nữ 1 Nam)',
        action:
          'Đừng rối! Lắng nghe câu chào đầu tiên để gắn TÊN với VAI TRÒ (khách hàng / quản lý / kỹ thuật) và phân biệt chất giọng (US / UK / AU / CA).',
        example:
          '"Thanks for bringing Sarah from Design along, Mark" → biết ngay Sarah là người thiết kế!',
      },
      {
        id: 'p3-t7',
        badge: 'meo_800',
        badgeLabel: '🎯 Mẹo 800+',
        signal: 'Đáp án chứa Paraphrase từ cụ thể → danh từ nhóm khái quát',
        action:
          'Audio nói đồ vật/hành động cụ thể (`toner & paper`, `give you a ride`, `look over for typos`) → mắt săn ngay cụm khái quát (`office supplies`, `offer transportation`, `proofread a document`).',
        example:
          'Nghe "we\'re out of brochures" → CHỐT "order promotional materials" ✅.',
      },
      {
        id: 'p3-t8',
        badge: 'chot_ngay',
        badgeLabel: '⚡ Quy tắc Cắt lỗ',
        signal: 'Bị lạc mạch hoặc không nghe kịp 1 câu trong đoạn đang chạy',
        action:
          'KHÔNG NÍU KÉO! Khoanh nhanh 1 chữ, thả trôi câu đó và dùng 20 giây tiếp theo ĐỌC TRƯỚC 3 câu đoạn mới để cứu toàn bộ 10 đoạn còn lại!',
        example:
          'Mất 1 câu = -5 điểm. Tiếc 1 câu rồi không kịp đọc trước đoạn sau = mất liền 6–9 câu (-45 điểm)!',
      },
    ],
  },

  4: {
    part: 4,
    questionRange: 'Câu 71 – 100',
    questionCount: 30,
    roomTimeBudget: '~15 phút (10 bài độc thoại × 3 câu)',
    target800ScoreGoal: 'Đúng tối thiểu 24–26 / 30 câu',
    mindsetMantra:
      'Part 4 chỉ có 1 người nói nên KHÔNG lo nhầm vai — nhưng cực nhiều thông tin thừa. Bám chặt 3 câu hỏi đã đọc trước như radar lọc nhiễu!',
    executionFlow: [
      {
        step: 'Định danh ngay thể loại bài nói trong 5 giây đầu',
        duration: '5 giây đầu bài',
        detail:
          'Nhận ra ngay là Voicemail, Thông báo nội bộ, Quảng cáo radio, Hướng dẫn tham quan (Tour), Tin tức/Bản tin, hay Giới thiệu diễn giả → đoán sẵn cấu trúc 3 câu hỏi.',
      },
      {
        step: 'Dùng "Tín hiệu chuyển đoạn" làm mốc nhảy câu',
        duration: 'Trong bài nói',
        detail:
          'Mỗi khi nghe "Next", "Please note", "However", "Before we finish", "Finally", "Keep in mind" → chuyển mắt sang câu kế tiếp vì đáp án chuẩn bị rơi xuống!',
      },
      {
        step: 'Xong câu 100 → Lật ngay Part 5 trong 1 giây!',
        duration: 'Phút thứ 45',
        detail:
          'Tô xong câu 100, hít sâu 1 nhịp 2 giây để chuyển não từ Nghe sang Đọc, bắt đầu ngay câu 101 không để mất giây nào của 75 phút Reading.',
      },
    ],
    instantTriggers: [
      {
        id: 'p4-t1',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 99% Chốt ngay',
        signal: 'Thể loại TIN NHẮN THOẠI (Voicemail: "Hi [Tên], this is [Người gọi] calling from...")',
        action:
          '• Câu 1 (Ai gọi / Gọi để làm gì): nằm ngay 10 GIÂY ĐẦU.\n• Câu 2 (Sự cố / Chi tiết): nằm ở giữa.\n• Câu 3 (Người nghe cần làm gì): nằm ngay CÂU CUỐI CÙNG ("Please call me back / email me / confirm...").',
        example:
          '"Hi Dana, this is Tom calling from the convention center... Give me a ring as soon as you get this."',
      },
      {
        id: 'p4-t2',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 95% Chốt ngay',
        signal: 'Thể loại QUẢNG CÁO (Advertisement) mở đầu bằng câu hỏi ("Tired of...?", "Still spending Sunday...?")',
        action:
          'Câu hỏi mở đầu luôn là NỖI ĐAU KHÁCH HÀNG (đáp án cho câu "Why does the speaker ask...?"). Ưu đãi/giảm giá luôn rơi ở câu gần cuối ("Visit our website / Mention code...").',
        example:
          '"Still matching paper receipts by hand?" → Highlight a problem the software solves ✅.',
      },
      {
        id: 'p4-t3',
        badge: 'meo_800',
        badgeLabel: '🎯 Mẹo 800+',
        signal: 'Nghe chuỗi nhiều con số / mã chuyến bay / phòng họp liên tiếp',
        action:
          'ĐỪNG CỐ NHỚ HẾT MỌI SỐ! Khóa đúng ĐỘNG TỪ trạng thái mà câu hỏi hỏi (`canceled` ≠ `delayed`; `free` ≠ `discounted`; `relocated` ≠ `closed`).',
        example:
          'Hỏi "Which flight is CANCELED?" → bỏ qua nhóm "delayed", chỉ bắt đúng số đi với "have been canceled" ✅.',
      },
      {
        id: 'p4-t4',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 95% Chốt ngay',
        signal: 'Nghe cụm "Keep in mind that..." / "Don\'t forget..." / "I\'d get there before..."',
        action:
          'Đây là tín hiệu 99% cho câu hỏi HÀM Ý hoặc KHUYẾN NGHỊ! Luôn chọn đáp án khuyên người nghe làm hành động thay thế hoặc cảnh báo đông đúc/hết chỗ.',
        example:
          '"Keep in mind the light rail stops right across from our lobby." → Khuyến khích đi tàu điện thay vì lái xe ✅.',
      },
      {
        id: 'p4-t5',
        badge: 'meo_800',
        badgeLabel: '🎯 Mẹo 800+',
        signal: 'Nghe "Originally / Previously / Formerly..." trong Thông báo hoặc Tour',
        action:
          'BẬT CẢNH BÁO ĐỎ! Thông tin đứng sau "Originally" là lịch CŨ (bẫy) — tập trung 100% nghe vế "however / now / has been moved to" ngay kế tiếp!',
        example:
          '"Originally in Room 102, however due to repairs we moved to Main Auditorium." → CHỐT Main Auditorium ✅.',
      },
      {
        id: 'p4-t6',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 95% Chốt ngay',
        signal: 'Graphic Part 4 dạng Biểu đồ Cột/Đường (Bar/Line Chart) hoặc Lịch trình (Schedule)',
        action:
          '• Biểu đồ: liếc sẵn cột CAO NHẤT (`peaked`), THẤP NHẤT (`dipped/dropped sharply`), ĐI NGANG (`remained steady`).\n• Lịch trình: tên người/giờ đứng NGAY TRƯỚC hoặc NGAY SAU mục được nhắc (VD: "right after the break").',
        example:
          '"The speaker right after Networking Break canceled" → nhìn dòng dưới Networking Break lấy tên diễn giả ✅.',
      },
      {
        id: 'p4-t7',
        badge: 'meo_800',
        badgeLabel: '🎯 Mẹo 800+',
        signal: 'Part 4 ít bẫy lắt léo hơn Part 3 — đôi khi đáp án đúng dùng từ gần sát bài nói',
        action:
          'Nếu nghe rõ ý khớp 100% ngữ cảnh (không bị đảo nghĩa bởi `but / however / except`), tự tin chốt ngay và chuyển mắt sang 3 câu tiếp theo!',
        example:
          'Nghe "hand out complimentary samples" → "offer free items" hoặc "distribute product samples" ✅.',
      },
    ],
  },

  5: {
    part: 5,
    questionRange: 'Câu 101 – 130',
    questionCount: 30,
    roomTimeBudget: 'TỐI ĐA 10 PHÚT (15–18 câu ngữ pháp = 4 phút; 12–15 câu từ vựng = 6 phút)',
    target800ScoreGoal: 'Đúng tối thiểu 26–28 / 30 câu',
    mindsetMantra:
      'TUYỆT ĐỐI NHÌN 4 ĐÁP ÁN TRƯỚC KHI ĐỌC ĐỀ! Câu ngữ pháp chốt trong 5–8 giây KHÔNG DỊCH CÂU để tích lũy 55 phút vàng cho Part 7.',
    executionFlow: [
      {
        step: 'Giây 0–2: Quét 4 đáp án A/B/C/D trước',
        duration: '2 giây',
        detail:
          '• Cùng gốc từ → Word Form (chốt 5 giây).\n• Cùng động từ khác thì/dạng → Verb Form (chốt 8 giây).\n• 4 đại từ / liên từ / giới từ → Grammar Signal (chốt 6 giây).\n• 4 từ khác hẳn gốc → Từ vựng/Collocation (mới đọc cả câu, tối đa 25 giây).',
      },
      {
        step: 'Giây 2–8: Soi 2 từ TRƯỚC và 2 từ SAU chỗ trống',
        duration: '5–8 giây',
        detail:
          'Khớp ngay với 12 quy tắc "Thấy là Khoanh" bên dưới. Thấy đúng công thức → KHOANH LUÔN, sang câu tiếp theo không đọc lại thừa!',
      },
      {
        step: 'Giây 30: Kỷ luật cắt lỗ cứng',
        duration: 'Tối đa 30s',
        detail:
          'Câu từ vựng quá lạ đọc 30 giây vẫn phân vân 2 đáp án → khoanh đáp án có cảm giác Collocation quen tai hơn, đánh dấu Flag rồi ĐI TIẾP NGAY!',
      },
    ],
    instantTriggers: [
      {
        id: 'p5-t1',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 5 giây Chốt ngay',
        signal: 'Mạo từ (a/an/the) / Sở hữu (our/their/\'s) / Giới từ (of/in/for/with) + [____] + (Giới từ / Động từ / Dấu câu)',
        action:
          'KHOANH NGAY DANH TỪ (-tion, -ment, -ity, -ance, -ence, -ness; chú ý N đuôi -al: approval, proposal, renewal, arrival).\n⚠ Ngoại lệ: nếu sau [____] ĐÃ CÓ 1 Danh từ tân ngữ (VD: "for [___] the software") → chọn V-ing (for upgrading the software)!',
        example:
          '"...must be handled with [care]." (sau with + dấu chấm → Danh từ) ✅.',
      },
      {
        id: 'p5-t2',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 5 giây Chốt ngay',
        signal: '(1) a/an/the + [____] + Danh từ  HOẶC  (2) be/remain/become/seem + [____]  HOẶC  (3) make/keep/find/consider + O + [____]',
        action:
          'KHOANH NGAY TÍNH TỪ (-ive, -al, -able, -ful, -ous, -ant, -ent)!\n⚠ Soi nhanh 1 giây xem có phải cụm Danh từ ghép cố định không (safety regulations, access card, customer satisfaction, expiration date).',
        example:
          '"The new software will make reporting [efficient]." (make + O + Adj) ✅.',
      },
      {
        id: 'p5-t3',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 3 giây Chốt ngay',
        signal: '(1) [____], S + V (đầu câu trước dấu phẩy)  |  (2) has/is/will + [____] + V3/V-ing/Adj  |  (3) Câu đã ĐỦ S + V + O',
        action:
          'KHOANH NGAY TRẠNG TỪ (-ly)! Đừng dịch câu mất thì giờ!\n⚠ Nhớ 7 ngoại lệ TÍNH TỪ đuôi -ly hay bẫy: timely, costly, friendly, likely, weekly, monthly, quarterly (hay đi với "in a timely manner").',
        example:
          '"The committee has [unanimously] approved the merger." (has + Adv + V3) ✅.',
      },
      {
        id: 'p5-t4',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 5 giây Chốt ngay',
        signal: '4 đáp án lẫn Liên từ và Giới từ (Although vs Despite | Because vs Due to | While vs During)',
        action:
          'NHÌN NGAY PHÍA SAU CHỖ TRỐNG:\n• Thấy Động từ chia thì (S + V) → KHOANH LIÊN TỪ (Although / Because / While / Unless / Once / Provided that).\n• Chỉ thấy Cụm Danh từ / V-ing → KHOANH GIỚI TỪ (Despite / Due to / Owing to / During / Throughout / Prior to / Regarding).',
        example:
          '"[Despite] the severe weather, flights departed on time." (sau chỗ trống là Cụm N, không có V) ✅.',
      },
      {
        id: 'p5-t5',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 3 giây Chốt ngay',
        signal: 'ĐẦU CÂU không có "If": [____] + S + V nguyên mẫu / V3 / to V, ...',
        action:
          'ĐẢO NGỮ ĐIỀU KIỆN (ăn điểm 800+ trong 3 giây):\n• [Should] + S + V nguyên mẫu (Loại 1 — phổ biến nhất!)\n• [Had] + S + V3 (Loại 3 — vế sau có would have V3)\n• [Were] + S + to V / N (Loại 2 — vế sau có would V).',
        example:
          '"[Should] you require further assistance, please contact desk 4." → KHOANH SHOULD NGAY ✅.',
      },
      {
        id: 'p5-t6',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 3 giây Chốt ngay',
        signal: 'suggest / recommend / insist / require / request / essential / mandatory + THAT + S + [____]',
        action:
          'THỨC GIẢ ĐỊNH (Subjunctive): KHOANH ĐỘNG TỪ NGUYÊN MẪU KHÔNG CHIA (`be / submit / wear`) bất kể chủ ngữ là số ít hay động từ trước ở quá khứ!',
        example:
          '"Management insisted that every visitor [wear] an ID badge." (không thêm -s!) ✅.',
      },
      {
        id: 'p5-t7',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 4 giây Chốt ngay',
        signal: 'Đại từ quan hệ: (1) Sau dấu phẩy ", [____]"  |  (2) "[____] + Danh từ" sở hữu  |  (3) "by [____]" cuối câu',
        action:
          '• Sau dấu phẩy ", [____]" → CHỌN `which` (vật) / `who` (người), LOẠI NGAY `that`!\n• [____] + Danh từ (thuộc sở hữu danh từ trước) → CHỌN `whose`!\n• `by + [____]` (tự làm một mình) → CHỌN Đại từ phản thân (`themselves / itself / herself`)!',
        example:
          '"The startup, [whose] founder won an award, raised $5M." → KHOANH WHOSE NGAY ✅.',
      },
      {
        id: 'p5-t8',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 5 giây Chốt ngay',
        signal: 'Câu ĐÃ CÓ Động từ chính chia thì + chỗ trống bổ nghĩa cho Danh từ đứng ngay trước',
        action:
          'RÚT GỌN MỆNH ĐỀ QUAN HỆ — loại hết động từ chia thì! Soi ngay sau chỗ trống:\n• Có Tân ngữ (N) đi trực tiếp → CHỌN `V-ing` (chủ động).\n• Có Giới từ (by / in / for / with / at / to) hoặc dấu phẩy → CHỌN `V3/ed` (bị động)!',
        example:
          '"The containers [equipped] with solar panels save 40% fuel." (sau chỗ trống là giới từ "with" → V3) ✅.',
      },
      {
        id: 'p5-t9',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 5 giây Chốt ngay',
        signal: 'Hòa hợp Chủ-Vị kinh điển: Neither A nor B | A number of vs The number of | N1 of N2',
        action:
          '• Either A or B / Neither A nor B / Not only A but also B → CHIA THEO B!\n• A number of + N nhiều → V SỐ NHIỀU | The number of + N nhiều → V SỐ ÍT!\n• N1 + of/with/along with + N2 → CHIA THEO N1! Tên công ty có đuôi "s" → V SỐ ÍT!',
        example:
          '"The number of online subscribers [has] doubled since March." (The number of → số ít) ✅.',
      },
      {
        id: 'p5-t10',
        badge: 'loai_ngay',
        badgeLabel: '🚫 Loại ngay',
        signal: 'Mệnh đề thời gian/điều kiện (Once / When / As soon as / Before / Until / If) nói về tương lai',
        action:
          'LOẠI NGAY đáp án có `will` trong mệnh đề phụ! Khoanh HIỆN TẠI ĐƠN hoặc HIỆN TẠI HOÀN THÀNH!',
        example:
          '"Once quality inspection [has concluded], the order will ship." (loại "will conclude" ❌) ✅.',
      },
      {
        id: 'p5-t11',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 4 giây Chốt ngay',
        signal: 'Cặp Từ đi đôi cố định (Correlative) & So sánh',
        action:
          '• `both... AND` | `either... OR` | `neither... NOR` | `not only... BUT ALSO` | `between... AND`.\n• Thấy `much / far / even / significantly + [____] + than` → so sánh HƠN (`-er / more`).\n• Thấy `as + [____] + as` → dạng NGUYÊN MẪU (loại `-er/-est`).',
        example:
          '"The revised motor runs significantly [quieter] than the older model." ✅.',
      },
      {
        id: 'p5-t12',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 3 giây Collocation',
        signal: 'Gặp giới từ cố định ngay sát chỗ trống trong câu Từ vựng',
        action:
          'Khoanh ngay các cặp "đinh" ETS lặp đi lặp lại mỗi tháng:\n• `[prior] to` (= before) • `in [compliance] with` • `eligible [for]` • `subject [to]` • `regardless [of]` • `apologize [for]` • `comply / adhere [with/to]` • `in [advance]` • `at [no] extra cost` • `be [responsible] for`.',
        example:
          '"[Prior] to signing the lease..." (thấy "to" sau chỗ trống → loại Before/Ahead, CHỐT Prior ✅).',
      },
    ],
  },

  6: {
    part: 6,
    questionRange: 'Câu 131 – 146',
    questionCount: 16,
    roomTimeBudget: 'TỐI ĐA 8 PHÚT (2 phút / đoạn × 4 đoạn)',
    target800ScoreGoal: 'Đúng tối thiểu 13–15 / 16 câu',
    mindsetMantra:
      'Part 6 là "3 câu Part 5 siêu nhanh + 1 câu Điền câu kẹp bánh mì". Đọc Tiêu đề 3 giây, chốt nhanh 3 câu ngắn trong 45 giây rồi dồn não xử gọn câu điền cả câu!',
    executionFlow: [
      {
        step: 'Đọc tiêu đề & dòng Subject/Date',
        duration: '5 giây',
        detail:
          'Xác định văn bản là Email, Memo, Notice hay Article + bối cảnh thời gian (quá khứ báo cáo hay tương lai thông báo).',
      },
      {
        step: 'Xử lý nhanh 3 câu từ loại / thì / từ vựng',
        duration: '45 giây',
        detail:
          'Áp dụng thẳng 12 công thức Part 5! Riêng câu chia Thì phải liếc câu đầu đoạn kiểm tra mốc thời gian chung.',
      },
      {
        step: 'Kỹ thuật "Kẹp bánh mì" cho câu Sentence Insertion',
        duration: '40–50 giây',
        detail:
          'Đọc kỹ câu NGAY TRƯỚC và câu NGAY SAU chỗ trống → khóa đại từ nối (This, These, They, Such, Those) và mạch logic nguyên nhân–kết quả!',
      },
    ],
    instantTriggers: [
      {
        id: 'p6-t1',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 99% Chốt ngay',
        signal: 'Câu NGAY SAU chỗ trống Sentence Insertion bắt đầu bằng "This/That/These/Those + Danh từ" hoặc "They / It / Such"',
        action:
          'SOI NGAY ĐẠI TỪ CÂU SAU! Nếu câu sau viết "Based on THOSE TRIAL OUTCOMES..." thì câu điền vào BẮT BUỘC phải nêu kết quả của đợt thử nghiệm đó. Loại ngay 3 đáp án không nhắc tới danh từ đó!',
        example:
          'Sau [145]: "Based on those trial outcomes..." → Khoanh ngay câu báo kết quả tích cực của các nhà xuất khẩu thử nghiệm ✅.',
      },
      {
        id: 'p6-t2',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 95% Chốt ngay',
        signal: 'Chỗ trống điền Trạng từ nối đầu câu: However / Therefore / In addition / Otherwise / Nevertheless',
        action:
          'Đọc đúng 2 câu kề nhau rồi phân loại quan hệ:\n• Cùng chiều thêm ý/tiện ích → `In addition / Furthermore / Moreover`.\n• Trái chiều/bất ngờ → `However / Nevertheless / Even so`.\n• Nguyên nhân → Kết quả → `Therefore / As a result / Consequently`.\n• Cảnh báo nếu không làm theo → `Otherwise`.',
        example:
          'Pin mặt trời tích điện ban ngày → [As a result], máy chạy êm suốt đêm ✅.',
      },
      {
        id: 'p6-t3',
        badge: 'meo_800',
        badgeLabel: '🎯 Mẹo 800+',
        signal: 'Câu Sentence Insertion nằm trong EMAIL XIN LỖI / HOÃN LỊCH / ĐỔI CHÍNH SÁCH',
        action:
          'Bám đúng khung 4 nhịp kinh điển của email kinh doanh ETS: (1) Lý do viết thư → (2) Giải thích chi tiết/đồng cảm → (3) Phương án đền bù/hỗ trợ → (4) Lời mời liên hệ.',
        example:
          'Ngay trước câu tặng voucher giảm 15% luôn là câu thể hiện sự đồng cảm ("We understand how critical reliable delivery is...") ✅.',
      },
      {
        id: 'p6-t4',
        badge: 'loai_ngay',
        badgeLabel: '🚫 Loại ngay',
        signal: 'Đáp án Sentence Insertion viết rất hay nhưng nói về chủ đề phụ không ăn nhập đoạn đó (VD: căng-tin, bãi xe, lịch sử năm 1998)',
        action:
          'LOẠI THẲNG TAY các câu "đánh lạc hướng cùng bối cảnh công ty nhưng lệch mạch đoạn" — ETS luôn nhồi 2 câu lạc đề như vậy ở mỗi câu điền câu!',
        example:
          'Đoạn nói về thẻ an ninh cho nhân viên chính thức → Loại câu nói về thực đơn căng-tin ❌ → Chọn câu về lịch cấp thẻ cho nhà thầu tạm thời ✅.',
      },
      {
        id: 'p6-t5',
        badge: 'meo_800',
        badgeLabel: '🎯 Mẹo 800+',
        signal: 'Câu hỏi chọn Thì Động Từ ở Part 6 mà bản thân câu chứa chỗ trống KHÔNG có từ chỉ thời gian',
        action:
          'ĐỌC NGAY CÂU ĐẦU TIÊN CỦA ĐOẠN VÀ DÒNG DATE! Nếu đầu email báo "started her employment this morning" → hành động bổ nhiệm đã xong (`has been hired`), KHÔNG chọn `will be hired`.',
        example:
          'Cả đoạn đang thông báo sự kiện tháng tới ("Next month...") → các động từ kế hoạch kéo theo đều ở thì Tương lai!',
      },
      {
        id: 'p6-t6',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 5 giây Chốt ngay',
        signal: 'Câu Từ vựng trong Part 6 mà đọc 1 câu chưa chốt chắc được',
        action:
          'Đọc tiếp ĐÚNG 1 CÂU NGAY SAU chỗ trống! ETS cực hay đưa ví dụ minh họa ở câu sau để giải thích cho danh từ ở chỗ trống trước.',
        example:
          '"Two of these [events] must be scheduled. They are a cheese-making class and beekeeping..." → nhìn ví dụ câu sau chốt ngay "events" ✅.',
      },
      {
        id: 'p6-t7',
        badge: 'chot_ngay',
        badgeLabel: '⚡ Kỷ luật đồng hồ',
        signal: 'Xong câu 146 — kiểm tra đồng hồ phòng thi',
        action:
          'Mốc vàng 800+: Tổng Part 5 + Part 6 = TỐI ĐA 18 PHÚT (còn nguyên ≥ 55–57 phút cho 54 câu Part 7). Nếu đang ở phút 20, lập tức đẩy tốc độ scanning lên ngay!',
        example:
          '10 phút Part 5 + 8 phút Part 6 + 55 phút Part 7 + 2 phút kiểm tra = 75 phút hoàn hảo!',
      },
    ],
  },

  7: {
    part: 7,
    questionRange: 'Câu 147 – 200',
    questionCount: 54,
    roomTimeBudget: '52 – 55 PHÚT (29 câu Đơn ≤ 25p | 25 câu Kép & Ba ≤ 28p | 2–5p rà soát)',
    target800ScoreGoal: 'Đúng tối thiểu 40–45 / 54 câu',
    mindsetMantra:
      'KHÔNG BAO GIỜ ĐỌC TỪ CHỮ ĐẦU TỚI CHỮ CUỐI RỒI MỚI XEM CÂU HỎI! Đọc câu hỏi → Scan từ khóa cứng → Đối chiếu Paraphrase → Đẩy NOT/TRUE xuống cuối nhóm!',
    executionFlow: [
      {
        step: 'Đoạn đơn (147–175): Quét tiêu đề → Đọc câu hỏi → Scan tìm bằng chứng',
        duration: '≤ 50 giây / câu',
        detail:
          'Mỗi câu hỏi Part 7 gần như đi đúng thứ tự từ trên xuống dưới bài đọc. Làm câu Purpose/Detail/Vocab trước, đẩy NOT/TRUE xuống làm cuối cùng trong nhóm.',
      },
      {
        step: 'Đoạn Kép & Ba (176–200): Kỹ thuật "Cuốn chiếu" (Layered Reading)',
        duration: '≤ 65 giây / câu',
        detail:
          'KHÔNG đọc hết cả 3 đoạn 1 lúc! Đọc câu 1–2 → tra Đoạn 1 giải ngay → đọc tiếp câu 3–5 và đối chiếu chéo Đoạn 2 + Đoạn 3. Tiết kiệm 30% trí nhớ ngắn hạn!',
      },
      {
        step: '5 phút cuối: Quy tắc KHÔNG BỎ TRỐNG Ô NÀO',
        duration: 'Phút 70 – 75',
        detail:
          'Quay lại các câu đã gắn Flag xử nhanh. Nếu còn 60 giây mà chưa kịp đọc 3–4 câu cuối → khoanh xác suất đồng nhất (loại đáp án cực đoan), đảm bảo 200/200 ô đều kín!',
      },
    ],
    instantTriggers: [
      {
        id: 'p7-t1',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 20 giây Chốt ngay',
        signal: 'Câu hỏi Mục đích / Chủ đề ("What is the purpose of this email/notice?", "What is the article mainly about?")',
        action:
          'Đọc ngay: (1) Tiêu đề / dòng Subject, (2) 2–3 câu ĐẦU TIÊN (nếu là thư yêu cầu/khiếu nại dài thì liếc thêm câu chốt cuối cùng). Không cần đọc phần giữa!',
        example:
          'Subject: "Workshop Change Request" → chốt ngay "To switch to a different session" trong 15 giây ✅.',
      },
      {
        id: 'p7-t2',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 20 giây Chốt ngay',
        signal: 'Câu hỏi Hàm ý Chuỗi Tin Nhắn ("At 9:18 A.M., what does Mr. Cho mean when he writes \'...\'?")',
        action:
          'Nhảy thẳng mắt tới mốc giờ `9:18 A.M.` → đọc **1 tin nhắn TRƯỚC + tin 9:18 + 1 tin nhắn SAU** → chốt tức thì! Tuyệt đối bỏ qua đáp án lặp lại nghĩa đen.',
        example:
          '9:17: "Backup cable is in East Annex." → 9:18: "I\'m 5 minutes from East Annex." → 9:19: "Lifesaver!" → Hàm ý: Anh ấy có thể ghé lấy giúp ✅.',
      },
      {
        id: 'p7-t3',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 25 giây Chốt ngay',
        signal: 'Câu hỏi Từ đồng nghĩa ("In paragraph X, the word \'...\' is closest in meaning to")',
        action:
          'Đừng đoán nghĩa từ vựng đứng riêng lẻ! Lắp trực tiếp 4 đáp án A/B/C/D vào đúng vị trí từ đó trong câu gốc — đọc mượt nghĩa nhất là ĐÚNG! Thuộc 8 từ đa nghĩa hay ra nhất: run (= operate), address (= deal with), cover (= include/pay for), issue (= distribute), hold (= host/store), clear (= empty/approve), feature (= include), depart (= leave).',
        example:
          '"...even if they later depart the company" → lắp "leave the company" khớp 100% ✅.',
      },
      {
        id: 'p7-t4',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 30 giây Chốt ngay',
        signal: 'Câu hỏi Chèn câu vào vị trí [1] [2] [3] [4]',
        action:
          'ĐỌC CÂU CẦN CHÈN TRƯỚC → khoanh dấu hiệu nối: đại từ (`it, they, this, such`), mạo từ xác định (`the fee, the breakdown`), từ nối (`However, Also, Instead`). Tìm đúng câu trước `[X]` giới thiệu khái niệm tương ứng!',
        example:
          'Câu chèn: "Credit card statements without a breakdown of individual items will not be accepted." → gắn ngay sau câu yêu cầu "itemized digital receipts" ở [3] ✅.',
      },
      {
        id: 'p7-t5',
        badge: 'meo_800',
        badgeLabel: '🎯 Mẹo 800+',
        signal: 'Câu hỏi có chữ IN HOA "NOT" hoặc "TRUE / mentioned / indicated"',
        action:
          'ĐẨY XUỐNG LÀM CUỐI CÙNG TRONG NHÓM! Lúc đó bạn đã biết vị trí thông tin của cả bài rồi → với câu NOT, rà gạch nhanh 3 đáp án CÓ XUẤT HIỆN (thường được Paraphrase), khoanh đáp án duy nhất sai/không nhắc tới!',
        example:
          'Trong bài có "Please note: monthly internet bills are excluded" → đó chính là đáp án cho câu "Which is NOT covered?" ✅.',
      },
      {
        id: 'p7-t6',
        badge: 'chot_ngay',
        badgeLabel: '⚡ Mỏ vàng 850+',
        signal: 'Đoạn Kép / Đoạn Ba có Bảng giá, Lịch trình, Hóa đơn hoặc Chính sách',
        action:
          'SĂN 3 CHI TIẾT NHỎ MÀ 80% THÍ SINH BỎ SÓT:\n1. Dòng **Date** trên Email (đối chiếu với hạn chót `by May 14` hoặc `within 30/60 days`).\n2. Dòng chú thích in nghiêng / dấu sao (`*Note:`, `P.S.`, `(Non-Member)`, `valid only for...`).\n3. Hậu tố mã hàng (`-CL`, `*`, `#`) gắn với quy định ngoại lệ ở Đoạn 1!',
        example:
          'Hóa đơn ghi "(Standard Account — Non-Member)" + mã "AG-730-CL" → lập tức tra chính sách phí ship $12 & hàng Final Sale ở Đoạn 1 ✅.',
      },
      {
        id: 'p7-t7',
        badge: 'chot_ngay',
        badgeLabel: '⚡ 95% Chốt ngay',
        signal: 'Câu hỏi tính tiền / chọn tên giảng viên / chọn phòng trong Đoạn Kép–Ba (Cross-Reference)',
        action:
          'Nếu câu hỏi hỏi 1 con số/tên mà KHÔNG thấy trực tiếp ở Email → lấy **tiêu chí lọc ở Email** (VD: "afternoon session in Tech Lab 2", "registered delegate") dóng ngang vào **Bảng ở Đoạn 1** → nhớ cộng/trừ thêm dòng giảm giá hoặc phí ship!',
        example:
          'Giá mới $170 - $25 giảm giá đại biểu = $145; đã đóng $140 → chỉ cần bù thêm $5 (KHÔNG chọn bẫy $145 hoặc $30!) ✅.',
      },
      {
        id: 'p7-t8',
        badge: 'loai_ngay',
        badgeLabel: '🚫 Loại ngay',
        signal: 'Đáp án bê NGUYÊN XI 4–5 từ giống hệt trong bài đọc nhưng gài chữ cực đoan hoặc tráo chủ ngữ',
        action:
          'ĐỀ PHÒNG BẪY COPY-PASTE! Kiểm tra ngay: có bị tráo người (A gửi cho B thành B gửi cho A)? Có gài từ cực đoan (`all, only, never, always, must`) sai với bản gốc (`some, most, may`) không?',
        example:
          'Bài nói "pricing will be reviewed next spring" → Loại "will definitely rise" ❌ → CHỐT "could potentially be adjusted" ✅.',
      },
      {
        id: 'p7-t9',
        badge: 'meo_800',
        badgeLabel: '🎯 Mẹo 800+',
        signal: 'Câu hỏi hỏi về NGƯỜI NHẬN EMAIL (VD: "What is Mr. Tarnowski asked to do?")',
        action:
          'Scan từ khóa đại từ **"you / your"** trong thân bài (chứ không tìm tên "Mr. Tarnowski" vì tên ông ấy chỉ nằm ở dòng To / Dear!). Ngược lại, hỏi người gửi → scan **"I / we"** và chữ ký cuối thư.',
        example:
          'Dear Mr. Tarnowski... "Please note you must show the original receipt" → ông Tarnowski được yêu cầu xuất trình hóa đơn gốc ✅.',
      },
      {
        id: 'p7-t10',
        badge: 'chot_ngay',
        badgeLabel: '⚡ Chống đuối giờ',
        signal: 'Đang làm 1 câu Part 7 quá 80–90 giây mà vẫn phân vân 2 đáp án',
        action:
          'DỪNG NGAY LẬP TỨC! Khoanh phương án sát bằng chứng nhất, đánh dấu Flag (F) và sang câu tiếp theo. 1 câu khó không đáng giá bằng việc bị mất 10 câu dễ phía sau vì hết giờ!',
        example:
          'Đạt 800+ Reading chỉ cần đúng ~76–80/100 câu — bạn được phép sai tới 20 câu, đừng bao giờ chết chìm ở 1 câu đánh đố!',
      },
    ],
  },
};

/* ============================================================================
 * 120-MINUTE / 200-QUESTION EXAM-ROOM BLUEPRINT & PSYCHOLOGY PLAYBOOK
 * ============================================================================ */

export const EXAM_120M_TIMELINE: TimelineBlock[] = [
  {
    phase: 'Nghe 1',
    clockRange: 'Phút 00 – 04',
    partLabel: 'Part 1 (Tranh)',
    questions: 'Câu 1 – 6',
    targetCorrect800: '5 – 6 / 6',
    keyAction: 'Tận dụng 1p25s Directions quét trước 6 ảnh. Không người → gạch thẳng "being".',
  },
  {
    phase: 'Nghe 2',
    clockRange: 'Phút 04 – 13',
    partLabel: 'Part 2 (Hỏi–Đáp)',
    questions: 'Câu 7 – 31',
    targetCorrect800: '21 – 23 / 25',
    keyAction: 'Khóa 3 từ đầu. Nghe "I don\'t know / Ask X" chốt ngay. Lỡ câu nào bỏ ngay trong 0.5s.',
  },
  {
    phase: 'Nghe 3',
    clockRange: 'Phút 13 – 30',
    partLabel: 'Part 3 (Hội thoại)',
    questions: 'Câu 32 – 70',
    targetCorrect800: '33 – 35 / 39',
    keyAction: 'LUÔN ĐỌC TRƯỚC 3 CÂU KẾ TIẾP lúc băng đang đọc câu hỏi cũ. Canh từ đổi ý "Actually / But".',
  },
  {
    phase: 'Nghe 4',
    clockRange: 'Phút 30 – 45',
    partLabel: 'Part 4 (Độc thoại)',
    questions: 'Câu 71 – 100',
    targetCorrect800: '25 – 26 / 30',
    keyAction: 'Định danh thể loại 5 giây đầu. Xong câu 100 → hít sâu 2 giây, chuyển thẳng Part 5!',
  },
  {
    phase: 'Đọc 1',
    clockRange: 'Phút 45 – 55',
    partLabel: 'Part 5 (Điền câu)',
    questions: 'Câu 101 – 130',
    targetCorrect800: '26 – 28 / 30',
    keyAction: 'TỐI ĐA 10 PHÚT! Nhìn 4 đáp án trước → Word Form/Thì chốt trong 5–8 giây không dịch câu.',
  },
  {
    phase: 'Đọc 2',
    clockRange: 'Phút 55 – 63',
    partLabel: 'Part 6 (Điền đoạn)',
    questions: 'Câu 131 – 146',
    targetCorrect800: '13 – 15 / 16',
    keyAction: 'TỐI ĐA 8 PHÚT (2p/đoạn)! 3 câu ngắn làm kiểu Part 5; câu điền câu dùng kẹp bánh mì.',
  },
  {
    phase: 'Đọc 3',
    clockRange: 'Phút 63 – 88',
    partLabel: 'Part 7 Đoạn Đơn',
    questions: 'Câu 147 – 175',
    targetCorrect800: '23 – 25 / 29',
    keyAction: '25 PHÚT (~50s/câu). Câu Purpose/Chat/Vocab xử siêu nhanh; đẩy NOT/TRUE xuống cuối nhóm.',
  },
  {
    phase: 'Đọc 4',
    clockRange: 'Phút 88 – 116',
    partLabel: 'Part 7 Kép & Ba',
    questions: 'Câu 176 – 200',
    targetCorrect800: '18 – 20 / 25',
    keyAction: '28 PHÚT (2 Kép + 3 Ba). Đọc cuốn chiếu, săn Date + Footnote (*) + mã hàng để ghép chéo.',
  },
  {
    phase: 'Chốt sổ',
    clockRange: 'Phút 116 – 120',
    partLabel: 'Rà Flag & Tô kín',
    questions: 'Toàn bài 200 câu',
    targetCorrect800: 'Tổng ≥ 164/200 ≈ 820–855',
    keyAction: 'Xử lý nhanh câu Flag, kiểm tra 200/200 ô không bỏ trống (TOEIC không trừ điểm câu sai!).',
  },
];

export const PSYCHOLOGY_PROTOCOLS: PsychologyProtocol[] = [
  {
    id: 'psy-1',
    title: '1. Kỷ luật "Cắt lỗ 1 giây" — Tuyệt đối không để hiệu ứng Domino trong Listening',
    triggerSituation: 'Băng đọc nhanh giọng Úc/Anh hoặc bạn bị phân tâm lỡ mất trọn vẹn 1 câu Part 2 hoặc 1 đoạn Part 3.',
    immediateFix:
      'Khoanh đại 1 chữ trong 0.5 giây, THỞ NHẸ RA và lập tức dồn mắt đọc 3 câu tiếp theo. Coi câu vừa trượt như đã bị xóa khỏi bộ nhớ.',
    whyItSavesPoints:
      'Đạt 445 Listening bạn vẫn được phép sai tới 12–15 câu! Người trượt 800 không phải vì kém, mà vì tiếc 1 câu trượt dẫn đến trễ nhịp Pre-reading và kéo chết 4 đoạn phía sau (mất oan 12 câu).',
  },
  {
    id: 'psy-2',
    title: '2. Tư duy "Được phép sai 30–35 câu" để loại bỏ áp lực cầu toàn',
    triggerSituation: 'Gặp 2–3 câu từ vựng lạ ở Part 5 hoặc đoạn Triple Passage dài 3 trang khiến tim đập nhanh, hoảng loạn nghĩ mình sắp rớt.',
    immediateFix:
      'Nhẩm ngay con số thực tế: Để chạm 800+ (VD: 430 L + 380 R = 810), bạn chỉ cần đúng khoảng 160–164 / 200 câu — nghĩa là ĐƯỢC PHÉP SAI TỚI ~36–40 CÂU! Gặp câu đánh đố 950-level → mỉm cười bỏ qua, giữ thời gian ăn chắc các câu 600–800.',
    whyItSavesPoints:
      'Áp lực phải làm đúng 100% khiến não tiết cortisol gây mù chữ khi đọc Part 7. Chấp nhận "tặng ETS 15 câu khó nhất" giúp bạn bình tĩnh ăn trọn 165+ câu còn lại!',
  },
  {
    id: 'psy-3',
    title: '3. Kỹ thuật Reset Não 3 giây ở mốc Phút 45 & Phút 90 (Chống sập nguồn)',
    triggerSituation: 'Sau 45 phút nghe căng thẳng, mắt mờ và não lờ đờ khi bước vào Part 7 đoạn ba (câu 186–200).',
    immediateFix:
      'Đúng lúc chuyển từ câu 100 → 101, và từ câu 175 → 176: NHẮM MẮT ĐÚNG 3 GIÂY, hít sâu 4 nhịp, thả lỏng vai rồi mở mắt đọc với tốc độ mới. Nếu thi giấy, tô đáp án theo từng cụm 1 trang / 1 bài đọc (trừ 5 phút cuối tô ngay từng câu).',
    whyItSavesPoints:
      '3 giây nhắm mắt ngắt cơn mỏi thị giác hiệu quả hơn việc cố đọc lặp đi lặp lại 1 đoạn văn 4 lần mà không hiểu chữ nào (tốn mất 2 phút!).',
  },
  {
    id: 'psy-4',
    title: '4. Chọn chiến thuật Thứ tự Reading phù hợp với sức bền cá nhân',
    triggerSituation: 'Ở nhà luyện Full Test hay bị hết giờ đúng lúc vào 15 câu Triple Passage cuối cùng.',
    immediateFix:
      'Thử nghiệm trước ở nhà 2 lộ trình:\n• Lộ trình Chuẩn: Part 5 (10p) → Part 6 (8p) → Part 7 từ 147 → 200.\n• Lộ trình "Đánh đầu rồng trước": Part 5 (10p) → Part 6 (8p) → Nhảy thẳng làm Đoạn Kép & Ba 176–200 lúc não còn cực tỉnh (28p) → Quay lại càn quét Đoạn Đơn 147–175 (26p)!',
    whyItSavesPoints:
      'Nhiều thí sinh 800+ tăng ngay +35 đến +50 điểm Reading khi đổi sang làm đoạn Ba lúc đầu óc còn sắc bén, vì đoạn đơn 2–3 câu dễ vẫn làm tốt được khi hơi mệt!',
  },
  {
    id: 'psy-5',
    title: '5. Nghệ thuật "Khoanh xác suất thông minh" khi còn 90 giây cuối',
    triggerSituation: 'Đồng hồ chỉ còn 90 giây mà vẫn còn 4–6 câu Part 7 chưa kịp đọc.',
    immediateFix:
      '1. TUYỆT ĐỐI KHÔNG BỎ TRỐNG (không bị trừ điểm sai).\n2. Nếu kịp liếc đáp án trong 5 giây: loại ngay câu có từ cực đoan (`always / never / only / completely`).\n3. Nếu không kịp đọc chữ nào: chọn **DUY NHẤT 1 CHỮ CÁI CỐ ĐỊNH** (VD toàn bộ `B` hoặc toàn bộ `C`) cho các câu còn lại thay vì đánh zíc-zắc ngẫu nhiên.',
    whyItSavesPoints:
      'Theo xác suất phân bố đều của ETS (~25% mỗi chữ A/B/C/D), đánh đồng nhất 1 cột giúp bảo toàn chắc chắn 25–30% điểm (thêm 1–2 câu = +5 đến +15 điểm) thay vì rủi ro trượt 0% khi đoán loạn.',
  },
];

export const PRE_EXAM_24H_CHECKLIST: PreExamChecklistItem[] = [
  {
    timing: 'Tối trước ngày thi (20:00)',
    task: 'NGỪNG giải đề Full Test mới! Chỉ lướt 20 phút Sổ tay lỗi sai + 12 công thức Part 5 + bảng Paraphrase.',
    reason: 'Làm đề mới sát giờ dễ gặp đề khó làm tụt tự tin và gây mệt não sáng hôm sau.',
  },
  {
    timing: 'Trước giờ đi ngủ (22:30)',
    task: 'Chuẩn bị sẵn CCCD/Hộ chiếu bản gốc còn nguyên vẹn (không rách/bong ép), phiếu báo thi, đồng hồ kim (nếu phòng cho phép). Ngủ đủ 7–8 tiếng.',
    reason: 'Giấc ngủ sâu quyết định trực tiếp tốc độ xử lý trí nhớ ngắn hạn ở Part 2–3–4.',
  },
  {
    timing: 'Sáng ngày thi (Trước khi vào phòng 45 phút)',
    task: 'Đeo tai nghe mở 10 phút Audio Part 2 & Part 3 cũ đã nghe quen (KHÔNG cần làm bài, chỉ nghe làm nóng tai!).',
    reason: 'Cực kỳ hiệu quả: giúp tai thích nghi sẵn tốc độ nói tiếng Anh, tránh hiện tượng "đơ mất 5 câu đầu" khi băng phòng thi vừa bật.',
  },
  {
    timing: '5 phút đầu ngồi trong phòng thi',
    task: 'Kiểm tra chất lượng loa phòng thi lúc giám thị thử âm thanh (giơ tay báo ngay nếu loa rè/nhỏ!). Ăn nhẹ đủ năng lượng, đi vệ sinh trước khi niêm phong đề (2 tiếng không được ra ngoài!).',
    reason: 'Loa rõ và thể trạng thoải mái là điều kiện tiên quyết giữ phong độ tới câu 200.',
  },
];
