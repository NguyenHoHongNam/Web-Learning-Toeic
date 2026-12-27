import type { ToeicPart } from '../types/toeic';

export interface PartTacticGuide {
  part: ToeicPart;
  title: string;
  section: 'Listening' | 'Reading';
  targetSpeedLabel: string;
  targetSeconds: number;
  softAlertSeconds: number;
  briefingBullets: [string, string, string];
  coreStrategy: string[];
  classicTraps: { trap: string; howToBeat: string }[];
}

export interface WordFormRow {
  type: 'Danh từ (Noun)' | 'Động từ (Verb)' | 'Tính từ (Adj)' | 'Trạng từ (Adv)';
  suffixes: string[];
  positions: string[];
  examples: string[];
}

export interface ConjunctionPrepRow {
  meaning: string;
  conjunctionClause: string;
  prepositionPhrase: string;
  example: string;
}

export interface EtsParaphraseEntry {
  id: string;
  source: string;
  target: string;
  meaning: string;
  category:
    | 'Office & HR'
    | 'Business & Contracts'
    | 'Travel & Events'
    | 'Finance & Billing'
    | 'Operations & Logistics'
    | 'Notices & Customer Service'
    | 'Part 7 Reading Signals';
  example: string;
}

export const PART_TACTICS: Record<ToeicPart, PartTacticGuide> = {
  1: {
    part: 1,
    title: 'Part 1 — Mô tả tranh (Photographs)',
    section: 'Listening',
    targetSpeedLabel: '≤ 20 giây / câu',
    targetSeconds: 20,
    softAlertSeconds: 35,
    briefingBullets: [
      'Phân biệt bị động tiếp diễn (is being + V3 — phải thấy rõ người đang làm) với trạng thái tĩnh (has been + V3 / giới từ vị trí).',
      'Loại ngay câu có từ đồng âm gây nhiễu (copy / coffee, walk / work, glass / grass).',
      'Quét nhanh Chủ thể chính → Hành động tay/mắt → Đồ vật xung quanh trước khi audio phát.',
    ],
    coreStrategy: [
      'Tranh có 1–2 người: tập trung vào động từ hành động (holding, leaning, examining, pointing at) và trang phục/vị trí đứng.',
      'Tranh KHÔNG có người (chỉ vật/phong cảnh): loại ngay 99% đáp án chứa "being + V3" vì không có tác nhân đang tác động.',
      'Dùng chuột phải gạch loại trừ (Strikethrough) ngay khi nghe thấy danh từ/động từ sai lệch.',
    ],
    classicTraps: [
      {
        trap: 'Bẫy "is being + V3" cho tranh không người',
        howToBeat: 'Nếu tranh chỉ có bàn ghế xếp gọn mà không có ai đang xếp → chọn "have been arranged", loại "are being arranged".',
      },
      {
        trap: 'Bẫy đồng âm (Homophones / Similar sounds)',
        howToBeat: 'Nghe kỹ bối cảnh: "working on a report" vs "walking along the road"; "tires" vs "ties".',
      },
      {
        trap: 'Bẫy suy diễn quá mức',
        howToBeat: 'Chỉ chọn hành động nhìn thấy trực tiếp trong ảnh, không đoán mục đích phía sau.',
      },
    ],
  },
  2: {
    part: 2,
    title: 'Part 2 — Hỏi – Đáp (Question-Response)',
    section: 'Listening',
    targetSpeedLabel: '≤ 18 giây / câu',
    targetSeconds: 18,
    softAlertSeconds: 30,
    briefingBullets: [
      'Tập trung 100% vào 3 từ đầu tiên (Wh-word hoặc trợ động từ Do/Did/Have/Would).',
      'Mốc 800+: ưu tiên câu trả lời gián tiếp ("I haven\'t checked yet", "Ask the manager", "That depends on...").',
      'Quy tắc vàng: đáp án lặp lại nguyên từ khóa trong câu hỏi → 90% là bẫy!',
    ],
    coreStrategy: [
      'Nghe 3 từ đầu để khóa loại câu hỏi: Who (người/chức danh/phòng ban), When (thời điểm/mốc sự kiện), Where (địa điểm/chỉ dẫn), Why (lý do/to V).',
      'Câu hỏi Yes/No & Câu hỏi đuôi (Tag question) ở mức 800+ hiếm khi bắt đầu bằng "Yes/No" mà trả lời thẳng bằng thực tế hoặc lời đề nghị.',
      'Câu hỏi lựa chọn (A or B): đáp án đúng có thể chọn 1 trong 2, chọn cả 2, không chọn cái nào, hoặc đẩy sang phương án thứ 3.',
    ],
    classicTraps: [
      {
        trap: 'Bẫy lặp từ (Word Repetition)',
        howToBeat: 'Câu hỏi có "copy" mà đáp án cũng lặp "coffee" hoặc "copy" → cảnh giác loại trừ ngay.',
      },
      {
        trap: 'Bẫy Wh-question nhưng trả lời Yes/No',
        howToBeat: 'Câu hỏi bắt đầu bằng Who/What/When/Where/Why/How → loại thẳng mọi đáp án mở đầu bằng Yes/No/Sure.',
      },
      {
        trap: 'Bẫy trả lời gián tiếp gây hoang mang',
        howToBeat: 'Khi cả 2 câu kia đều sai logic/lặp từ, mạnh dạn chọn câu gián tiếp ("Let me check with HR", "The email was just sent").',
      },
    ],
  },
  3: {
    part: 3,
    title: 'Part 3 — Hội thoại ngắn (Conversations)',
    section: 'Listening',
    targetSpeedLabel: '≤ 25 giây / câu',
    targetSeconds: 25,
    softAlertSeconds: 45,
    briefingBullets: [
      'Áp dụng Pre-reading: tận dụng 10–15 giây chuyển đoạn để đọc lướt 3 câu hỏi kế tiếp và gạch từ khóa.',
      'Xác định rõ câu hỏi hỏi ai (the man / the woman) để tập trung vào đúng lượt thoại của người đó.',
      'Với câu hỏi Graphic (bảng biểu/sơ đồ): nhìn cột thông tin bị hỏi (giá, phòng, giờ) để tai tự bắt phần đối chiếu trong audio.',
    ],
    coreStrategy: [
      '3 câu hỏi luôn đi theo đúng trình tự thời gian của đoạn hội thoại (Đầu → Giữa → Cuối).',
      'Câu hỏi "What does the woman imply when she says..." cần nghe câu trước và câu sau câu trích dẫn để hiểu thái độ (từ chối khéo, đồng ý, lo ngại).',
      'Nếu lỡ mất thông tin 1 câu → khoanh nhanh rồi lập tức đọc trước 3 câu của nhóm tiếp theo, tuyệt đối không níu kéo kẻo domino hỏng cả đoạn sau.',
    ],
    classicTraps: [
      {
        trap: 'Đổi ý ở phút chót ("Actually...", "Wait, let\'s...")',
        howToBeat: 'Nghe thật kỹ các từ chuyển ý: "Actually", "On second thought", "Instead", "However" — đáp án thật nằm ngay sau đó.',
      },
      {
        trap: 'Nhầm lẫn lời của Nam và Nữ',
        howToBeat: 'Đánh dấu sẵn trong đầu câu nào hỏi Man, câu nào hỏi Woman trong lúc Pre-reading.',
      },
    ],
  },
  4: {
    part: 4,
    title: 'Part 4 — Bài nói ngắn (Short Talks)',
    section: 'Listening',
    targetSpeedLabel: '≤ 25 giây / câu',
    targetSeconds: 25,
    softAlertSeconds: 45,
    briefingBullets: [
      'Pre-reading 3 câu hỏi trước khi audio bắt đầu: chú ý câu 1 thường hỏi ngữ cảnh/người nói (ngay 2 câu đầu bài).',
      'Bắt các mốc chuyển ý ("Next", "Please note", "Before we finish", "Finally") vì đó là tín hiệu sang câu hỏi kế tiếp.',
      'Câu hỏi cuối thường hỏi hành động tiếp theo (What will listeners probably do next?) — nằm ở 2 câu cuối cùng.',
    ],
    coreStrategy: [
      'Nhận diện nhanh thể loại bài nói: Thông báo sân bay/văn phòng, Tin nhắn thoại (Voicemail), Quảng cáo radio, Hướng dẫn tham quan (Tour), Giới thiệu diễn giả.',
      'Trong tin nhắn thoại, tên người gọi và lý do gọi luôn xuất hiện ngay câu 1–2; yêu cầu gọi lại hoặc hành động cần làm nằm ở cuối tin nhắn.',
      'Kết hợp đối chiếu thông tin trên bảng biểu (Graphic) ngay khi nghe con số, tên phòng hoặc mã sản phẩm.',
    ],
    classicTraps: [
      {
        trap: 'Bẫy Paraphrase hoàn toàn ở đáp án đúng',
        howToBeat: 'Đáp án đúng hiếm khi dùng đúng từ trong bài nghe (VD: nghe "out of order" → chọn "malfunctioning" hoặc "needs repair").',
      },
      {
        trap: 'Thông tin gây nhiễu xuất hiện trước đáp án thật',
        howToBeat: 'Chú ý các cụm đính chính như "originally scheduled for..., has been moved to...".',
      },
    ],
  },
  5: {
    part: 5,
    title: 'Part 5 — Hoàn thành câu (Incomplete Sentences)',
    section: 'Reading',
    targetSpeedLabel: '≤ 20 giây / câu (tối đa 10 phút / 30 câu)',
    targetSeconds: 20,
    softAlertSeconds: 30,
    briefingBullets: [
      'Nhìn 4 đáp án TRƯỚC khi đọc đề để phân loại nhanh: Ngữ pháp (Word Form / Thì / Đại từ) hay Từ vựng.',
      'Nếu 4 đáp án cùng gốc từ (Word Form) → chỉ nhìn 2 từ trước & sau chỗ trống, chốt trong 5–10 giây, KHÔNG dịch cả câu.',
      'Quá 30 giây chưa chắc → khoanh phương án khả dĩ nhất, bấm Flag (F) và đi tiếp ngay!',
    ],
    coreStrategy: [
      'Ưu tiên tốc độ tuyệt đối: 15–18 câu ngữ pháp xử lý trong 3–4 phút, để dành 6 phút cho các câu Từ vựng & Collocation mức 800+.',
      'Kiểm tra nhanh cấu trúc cốt lõi: Chủ ngữ + Động từ chính đã đủ chưa? Nếu đủ rồi, chỗ trống có thể là Mệnh đề quan hệ rút gọn (V-ing / V3) hoặc Trạng từ.',
      'Với Liên từ vs. Giới từ: nhìn ngay phía sau chỗ trống là Mệnh đề (S + V) hay Cụm danh từ (N / V-ing).',
    ],
    classicTraps: [
      {
        trap: 'Bẫy "Danh từ ghép" vs "Tính từ + Danh từ"',
        howToBeat: 'Một số cụm cố định là N + N (safety regulations, customer satisfaction, expiration date) — đừng mặc định trước N luôn là Adj.',
      },
      {
        trap: 'Bẫy phân từ chủ động (-ing) vs bị động (-ed) làm tính từ',
        howToBeat: 'Danh từ chỉ vật/hiện tượng gây ra cảm giác dùng -ing (promising results), vật chịu tác động dùng -ed (attached file, revised budget).',
      },
      {
        trap: 'Bẫy Trạng từ dễ nhầm (late/lately, hard/hardly, close/closely, high/highly)',
        howToBeat: 'Học thuộc nghĩa tách biệt: "highly recommended" (rất được khuyên), "closely monitor" (giám sát chặt), "hardly" (hầu như không).',
      },
    ],
  },
  6: {
    part: 6,
    title: 'Part 6 — Điền đoạn văn (Text Completion)',
    section: 'Reading',
    targetSpeedLabel: '≤ 30 giây / câu (tối đa 8 phút / 16 câu)',
    targetSeconds: 30,
    softAlertSeconds: 45,
    briefingBullets: [
      'Câu Word Form / Thì / Giới từ xử lý nhanh y như Part 5 (chỉ cần đọc câu chứa chỗ trống + 1 câu liền kề).',
      'Với câu điền cả câu (Sentence Insertion): đọc kỹ câu LIỀN TRƯỚC và LIỀN SAU để bắt đại từ nối (this, they, such, these).',
      'Kiểm tra thì nhất quán của cả đoạn văn (quá khứ báo cáo vs tương lai thông báo kế hoạch).',
    ],
    coreStrategy: [
      'Đọc tiêu đề/chủ đề (Subject/Memo title) trong 3 giây để nắm mục đích văn bản.',
      'Các câu hỏi về liên từ chuyển đoạn (However, Therefore, In addition, Otherwise) BẮT BUỘC dịch quan hệ logic giữa câu trước và câu sau.',
      'Không dịch từng từ cả bài; chỉ đọc sâu xung quanh vị trí [131]–[134].',
    ],
    classicTraps: [
      {
        trap: 'Chọn câu Sentence Insertion có vẻ hợp chủ đề nhưng đứt mạch đại từ',
        howToBeat: 'Soi kỹ câu đứng sau chỗ trống: nếu câu sau bắt đầu bằng "They" hoặc "This delay", câu điền vào phải chứa danh từ số nhiều hoặc nhắc tới "delay".',
      },
      {
        trap: 'Chọn thì chỉ dựa vào 1 câu đơn lẻ',
        howToBeat: 'Trong Part 6, dấu hiệu thì (như "next month" hay "last Friday") thường nằm ở câu đầu tiên của đoạn.',
      },
    ],
  },
  7: {
    part: 7,
    title: 'Part 7 — Đọc hiểu (Reading Comprehension)',
    section: 'Reading',
    targetSpeedLabel: '≤ 55 giây / câu (tối đa 55 phút / 54 câu)',
    targetSeconds: 55,
    softAlertSeconds: 80,
    briefingBullets: [
      'Trình tự chuẩn: Đọc câu hỏi trước → Scan từ khóa (tên riêng, ngày tháng, con số) → Tìm cụm Paraphrase.',
      'Đẩy câu hỏi NOT / TRUE xuống làm CUỐI CÙNG trong nhóm vì lúc đó đã nắm vị trí thông tin cả bài.',
      'Đoạn kép/ba luôn có 1–2 câu liên kết chéo (Cross-reference) nối dữ liệu giữa Bảng biểu và Email phản hồi.',
    ],
    coreStrategy: [
      'Dùng công cụ Highlight (bôi vàng) ngay tên riêng, mốc ngày, số tiền hoặc câu bằng chứng để đỡ đọc lại từ đầu.',
      'Câu hỏi mục đích chính (What is the purpose of this email?): đọc Subject + 2–3 dòng đầu tiên.',
      'Câu hỏi chèn câu vào [1][2][3][4]: kiểm tra đại từ chỉ định (this, that, such, he/she/they) và từ nối (also, however, as a result) trong câu cần chèn.',
      'Kỷ luật Time Boxing: quá 80–90 giây 1 câu → khoanh đáp án nghi ngờ nhất, bấm Flag rồi chuyển ngay để không bị hụt giờ 15 câu cuối.',
    ],
    classicTraps: [
      {
        trap: 'Bẫy "có từ y hệt trong bài" nhưng sai đối tượng/thời gian',
        howToBeat: 'ETS rất hay lấy từ nguyên gốc ở đoạn văn ghép vào đáp án sai ngữ cảnh; đáp án đúng thường được diễn đạt lại bằng Paraphrase.',
      },
      {
        trap: 'Bỏ sót dòng ghi chú nhỏ (Footnote / P.S. / Asterisk *)',
        howToBeat: 'Rất nhiều câu hỏi 800+ giấu điều kiện ngoại lệ ngay ở dòng chú thích "*Offer valid only for..." hoặc dòng P.S. cuối email.',
      },
      {
        trap: 'Câu hỏi liên kết đa đoạn bị trả lời chỉ dựa vào Đoạn 1',
        howToBeat: 'Nếu Email 2 nhắc tên 1 sản phẩm/nhân viên mà không nói giá/chức vụ → quay lại Bảng ở Đoạn 1 để tra chéo!',
      },
    ],
  },
};

export const WORD_FORM_TABLE: WordFormRow[] = [
  {
    type: 'Danh từ (Noun)',
    suffixes: ['-tion / -sion', '-ment', '-ness', '-ity / -ty', '-ance / -ence', '-ship', '-er / -or / -ist (người)', '-al (proposal, approval, renewal)'],
    positions: [
      'Sau mạo từ (a / an / the) + [N]',
      'Sau tính từ sở hữu (my / our / their / its) + [N]',
      'Sau giới từ (of / in / for / with / without) + [N]',
      'Sau tính từ (Adj + [N]) hoặc làm Chủ ngữ / Tân ngữ',
    ],
    examples: ['confirmation', 'requirement', 'productivity', 'compliance', 'applicant', 'approval'],
  },
  {
    type: 'Động từ (Verb)',
    suffixes: ['-ize / -ise', '-ify', '-ate', '-en (strengthen, broaden)', 'V-s / V-ed / V-ing'],
    positions: [
      'Đứng ngay sau Chủ ngữ (S + [V])',
      'Sau trợ động từ / Modal verb (will / can / must / should + [V nguyên mẫu])',
      'Sau "to" chỉ mục đích (to + [V nguyên mẫu])',
      'Đầu câu mệnh lệnh ([Please + V nguyên mẫu])',
    ],
    examples: ['finalize', 'notify', 'allocate', 'expedite', 'broaden', 'implement'],
  },
  {
    type: 'Tính từ (Adj)',
    suffixes: ['-al', '-ful / -less', '-ive', '-ous', '-able / -ible', '-ic', '-ant / -ent', '-ed / -ing (phân từ)'],
    positions: [
      'Đứng trước Danh từ ([Adj] + N)',
      'Sau động từ nối (be / become / remain / seem / feel + [Adj])',
      'Sau keep / make / find / consider + O + [Adj]',
      'Sau trạng từ chỉ mức độ (very / highly / extremely + [Adj])',
    ],
    examples: ['confidential', 'comprehensive', 'eligible', 'substantial', 'mandatory', 'revised'],
  },
  {
    type: 'Trạng từ (Adv)',
    suffixes: ['-ly (Adj + ly)', 'Ngoại lệ Adj đuôi -ly: timely, costly, friendly, weekly, quarterly'],
    positions: [
      'Đứng đầu câu trước dấu phẩy ([Adv], S + V)',
      'Bổ nghĩa cho Động từ (V + [Adv] hoặc [Adv] + V)',
      'Đứng giữa trợ động từ và động từ chính (has + [Adv] + V3 / is + [Adv] + V-ing)',
      'Đứng trước Tính từ hoặc Trạng từ khác ([Adv] + Adj)',
    ],
    examples: ['promptly', 'significantly', 'accurately', 'thoroughly', 'tentatively', 'exclusively'],
  },
];

export const CONJUNCTION_PREP_TABLE: ConjunctionPrepRow[] = [
  {
    meaning: 'Mặc dù / Bất chấp',
    conjunctionClause: 'Although / Though / Even though (+ S + V)',
    prepositionPhrase: 'Despite / In spite of / Regardless of (+ N / V-ing)',
    example: 'Despite the heavy rain, the outdoor exhibition opened on schedule.',
  },
  {
    meaning: 'Bởi vì / Do',
    conjunctionClause: 'Because / Since / As / Now that (+ S + V)',
    prepositionPhrase: 'Because of / Due to / Owing to / Thanks to (+ N / V-ing)',
    example: 'Due to unexpected maintenance, the west elevator is temporarily closed.',
  },
  {
    meaning: 'Trong khi / Trong suốt',
    conjunctionClause: 'While / Whereas (+ S + V)',
    prepositionPhrase: 'During / Throughout (+ N)',
    example: 'During the annual audit, all expense receipts must be submitted promptly.',
  },
  {
    meaning: 'Nếu / Miễn là / Trừ khi',
    conjunctionClause: 'If / Provided that / As long as / Unless (+ S + V)',
    prepositionPhrase: 'In case of / Without / Except for (+ N)',
    example: 'Unless otherwise noted, all training sessions take place in Room 402.',
  },
  {
    meaning: 'Trước khi / Sau khi',
    conjunctionClause: 'Before / After / Once / Until (+ S + V)',
    prepositionPhrase: 'Prior to / Ahead of / Following / Upon (+ N / V-ing)',
    example: 'Prior to signing the lease, please review the revised maintenance terms.',
  },
  {
    meaning: 'Ngoài ra / Bên cạnh đó',
    conjunctionClause: 'In addition, / Furthermore, / Moreover, (Trạng từ nối đầu câu)',
    prepositionPhrase: 'In addition to / Besides / Aside from (+ N / V-ing)',
    example: 'In addition to health insurance, employees receive a commuting stipend.',
  },
  {
    meaning: 'Tuy nhiên / Ngược lại',
    conjunctionClause: 'However, / Nevertheless, / Nonetheless, (Trạng từ nối)',
    prepositionPhrase: 'Instead of / Contrary to / Rather than (+ N / V-ing)',
    example: 'The budget was tightened; nevertheless, the R&D team met its target.',
  },
  {
    meaning: 'Về việc / Liên quan đến',
    conjunctionClause: 'As far as S + V (Theo như...)',
    prepositionPhrase: 'Regarding / Concerning / Pertaining to / With respect to (+ N)',
    example: 'Please contact HR regarding your updated benefits enrollment.',
  },
];

export const ETS_PARAPHRASES: EtsParaphraseEntry[] = [
  // Office & HR (18)
  { id: 'pp-01', source: 'hire new staff', target: 'recruit additional personnel', meaning: 'tuyển thêm nhân sự', category: 'Office & HR', example: 'The branch plans to recruit additional personnel before peak season.' },
  { id: 'pp-02', source: 'apply for a job', target: 'submit an application for a position', meaning: 'nộp đơn ứng tuyển vị trí', category: 'Office & HR', example: 'Candidates must submit an application for the open position by Friday.' },
  { id: 'pp-03', source: 'get promoted', target: 'advance to a senior role', meaning: 'được thăng chức lên vị trí cao hơn', category: 'Office & HR', example: 'Ms. Park advanced to a senior role after leading the merger.' },
  { id: 'pp-04', source: 'quit a job / resign', target: 'step down from a position', meaning: 'từ chức / nghỉ việc', category: 'Office & HR', example: 'The director will step down from his position next quarter.' },
  { id: 'pp-05', source: 'mandatory training', target: 'required workshop', meaning: 'buổi đào tạo bắt buộc', category: 'Office & HR', example: 'Attendance at the cybersecurity workshop is required for all staff.' },
  { id: 'pp-06', source: 'annual performance review', target: 'yearly employee evaluation', meaning: 'đánh giá nhân viên hằng năm', category: 'Office & HR', example: 'Supervisors will schedule yearly evaluations in December.' },
  { id: 'pp-07', source: 'work remotely', target: 'telecommute from home', meaning: 'làm việc từ xa', category: 'Office & HR', example: 'Eligible staff may telecommute two days per week.' },
  { id: 'pp-08', source: 'coworkers', target: 'colleagues / team members', meaning: 'đồng nghiệp', category: 'Office & HR', example: 'Please share the updated calendar with your colleagues.' },
  { id: 'pp-09', source: 'fill a vacancy', target: 'occupy an open position', meaning: 'lấp đầy vị trí đang trống', category: 'Office & HR', example: 'HR is interviewing finalists to fill the accounting vacancy.' },
  { id: 'pp-10', source: 'short-staffed', target: 'understaffed / lacking personnel', meaning: 'thiếu nhân sự', category: 'Office & HR', example: 'Because the clinic is understaffed, wait times may increase.' },
  { id: 'pp-11', source: 'pay raise', target: 'salary increase / compensation adjustment', meaning: 'tăng lương', category: 'Office & HR', example: 'Full-time staff are eligible for an annual salary increase.' },
  { id: 'pp-12', source: 'take time off', target: 'request paid leave', meaning: 'xin nghỉ phép', category: 'Office & HR', example: 'Employees should request paid leave at least two weeks in advance.' },
  { id: 'pp-13', source: 'supervise a team', target: 'oversee a department', meaning: 'quản lý / giám sát bộ phận', category: 'Office & HR', example: 'She oversees a department of forty software engineers.' },
  { id: 'pp-14', source: 'qualified candidate', target: 'eligible applicant', meaning: 'ứng viên đủ điều kiện', category: 'Office & HR', example: 'Only eligible applicants with CPA certification will be contacted.' },
  { id: 'pp-15', source: 'dress code', target: 'attire guidelines', meaning: 'quy định trang phục', category: 'Office & HR', example: 'Business casual attire guidelines apply during client visits.' },
  { id: 'pp-16', source: 'on probation', target: 'in a trial period', meaning: 'trong thời gian thử việc', category: 'Office & HR', example: 'New hires undergo a 90-day trial period before receiving full benefits.' },
  { id: 'pp-17', source: 'retire soon', target: 'depart from the workforce', meaning: 'sắp nghỉ hưu', category: 'Office & HR', example: 'A farewell reception will honor Mr. Sato upon his retirement.' },
  { id: 'pp-18', source: 'assign a task', target: 'delegate a responsibility', meaning: 'giao nhiệm vụ / ủy quyền', category: 'Office & HR', example: 'Managers should delegate routine responsibilities to junior analysts.' },

  // Business & Contracts (18)
  { id: 'pp-19', source: 'sign a contract', target: 'enter into an agreement', meaning: 'ký kết hợp đồng / thỏa thuận', category: 'Business & Contracts', example: 'Both firms entered into a three-year supply agreement.' },
  { id: 'pp-20', source: 'extend a contract', target: 'renew a lease / agreement', meaning: 'gia hạn hợp đồng', category: 'Business & Contracts', example: 'Tenants wishing to renew their lease must notify management.' },
  { id: 'pp-21', source: 'cancel an agreement', target: 'terminate a contract', meaning: 'chấm dứt hợp đồng', category: 'Business & Contracts', example: 'Either party may terminate the contract with 30 days written notice.' },
  { id: 'pp-22', source: 'follow the rules', target: 'comply with regulations', meaning: 'tuân thủ quy định', category: 'Business & Contracts', example: 'All factories must comply with updated environmental regulations.' },
  { id: 'pp-23', source: 'launch a new product', target: 'unveil / introduce a new line', meaning: 'ra mắt sản phẩm mới', category: 'Business & Contracts', example: 'Apex Corp will unveil its next-generation laptop in October.' },
  { id: 'pp-24', source: 'merge with another company', target: 'acquire / consolidate with a firm', meaning: 'sáp nhập / mua lại công ty', category: 'Business & Contracts', example: 'The logistics firm plans to acquire two regional carriers.' },
  { id: 'pp-25', source: 'expand overseas', target: 'enter international markets', meaning: 'mở rộng sang thị trường quốc tế', category: 'Business & Contracts', example: 'Strong domestic sales enabled the brand to enter international markets.' },
  { id: 'pp-26', source: 'competitors', target: 'rival businesses', meaning: 'đối thủ cạnh tranh', category: 'Business & Contracts', example: 'Lower delivery fees gave the company an edge over rival businesses.' },
  { id: 'pp-27', source: 'work together', target: 'collaborate on a joint venture', meaning: 'hợp tác cùng thực hiện', category: 'Business & Contracts', example: 'Two design studios collaborated on the municipal transit project.' },
  { id: 'pp-28', source: 'approve a proposal', target: 'authorize / endorse a plan', meaning: 'phê duyệt đề xuất', category: 'Business & Contracts', example: 'The board of directors authorized the renovation plan yesterday.' },
  { id: 'pp-29', source: 'strictly secret', target: 'highly confidential', meaning: 'tuyệt mật / bảo mật cao', category: 'Business & Contracts', example: 'Client financial records are strictly confidential.' },
  { id: 'pp-30', source: 'negotiate terms', target: 'discuss contract conditions', meaning: 'đàm phán điều khoản', category: 'Business & Contracts', example: 'Legal teams met to discuss contract conditions before signing.' },
  { id: 'pp-31', source: 'boost sales', target: 'drive revenue growth', meaning: 'thúc đẩy doanh số / doanh thu', category: 'Business & Contracts', example: 'Targeted social ads helped drive revenue growth by 18%.' },
  { id: 'pp-32', source: 'conduct a survey', target: 'gather customer feedback', meaning: 'thực hiện khảo sát / thu thập phản hồi', category: 'Business & Contracts', example: 'The marketing team gathered customer feedback after the redesign.' },
  { id: 'pp-33', source: 'establish a branch', target: 'open a regional office', meaning: 'mở chi nhánh khu vực', category: 'Business & Contracts', example: 'We will open a regional office in Singapore early next year.' },
  { id: 'pp-34', source: 'revise a draft', target: 'modify / amend a document', meaning: 'chỉnh sửa bản thảo / tài liệu', category: 'Business & Contracts', example: 'Please amend the proposal to reflect the revised delivery timeline.' },
  { id: 'pp-35', source: 'outperform expectations', target: 'exceed projections', meaning: 'vượt quá kỳ vọng / dự báo', category: 'Business & Contracts', example: 'Third-quarter exports exceeded initial projections.' },
  { id: 'pp-36', source: 'sole provider', target: 'exclusive distributor / vendor', meaning: 'nhà cung cấp độc quyền', category: 'Business & Contracts', example: 'Veridian Inc. became the exclusive distributor of medical sensors.' },

  // Travel & Events (18)
  { id: 'pp-37', source: 'postpone a meeting', target: 'reschedule / push back an event', meaning: 'hoãn / dời lịch cuộc họp', category: 'Travel & Events', example: 'Due to travel delays, the briefing has been pushed back to Thursday.' },
  { id: 'pp-38', source: 'cancel a flight', target: 'call off / suspend air service', meaning: 'hủy chuyến bay', category: 'Travel & Events', example: 'Severe storms forced airlines to suspend evening flights.' },
  { id: 'pp-39', source: 'book a room', target: 'make a reservation / reserve accommodations', meaning: 'đặt phòng / đặt chỗ', category: 'Travel & Events', example: 'Conference attendees should reserve accommodations before May 1.' },
  { id: 'pp-40', source: 'free of charge', target: 'complimentary / at no additional cost', meaning: 'miễn phí', category: 'Travel & Events', example: 'Hotel guests enjoy complimentary shuttle service to the terminal.' },
  { id: 'pp-41', source: 'sign up early', target: 'register in advance', meaning: 'đăng ký trước', category: 'Travel & Events', example: 'Participants who register in advance receive a 20% discount.' },
  { id: 'pp-42', source: 'sold out', target: 'at full capacity / no seats remaining', meaning: 'hết vé / kín chỗ', category: 'Travel & Events', example: 'The keynote workshop is now at full capacity.' },
  { id: 'pp-43', source: 'travel schedule', target: 'itinerary', meaning: 'lịch trình chuyến đi', category: 'Travel & Events', example: 'The travel agent emailed the finalized itinerary to Ms. Lin.' },
  { id: 'pp-44', source: 'host a conference', target: 'organize / stage an annual summit', meaning: 'tổ chức hội nghị', category: 'Travel & Events', example: 'The Grand Convention Center will stage the annual energy summit.' },
  { id: 'pp-45', source: 'invited speaker', target: 'featured presenter / keynote lecturer', meaning: 'diễn giả khách mời', category: 'Travel & Events', example: 'Dr. Patel is the featured presenter at Friday morning\'s session.' },
  { id: 'pp-46', source: 'confirm attendance', target: 'RSVP by the deadline', meaning: 'xác nhận tham dự', category: 'Travel & Events', example: 'Please RSVP by Wednesday so catering quantities can be finalized.' },
  { id: 'pp-47', source: 'light snacks and drinks', target: 'refreshments will be provided', meaning: 'có phục vụ đồ ăn nhẹ và nước uống', category: 'Travel & Events', example: 'Refreshments will be provided in the lobby during intermission.' },
  { id: 'pp-48', source: 'near the subway', target: 'adjacent to public transit', meaning: 'gần ga tàu / phương tiện công cộng', category: 'Travel & Events', example: 'The venue is conveniently located adjacent to the central rail station.' },
  { id: 'pp-49', source: 'delayed departure', target: 'behind schedule', meaning: 'khởi hành trễ / chậm tiến độ', category: 'Travel & Events', example: 'Train 412 is currently running twenty minutes behind schedule.' },
  { id: 'pp-50', source: 'give a speech', target: 'deliver an address / presentation', meaning: 'phát biểu / thuyết trình', category: 'Travel & Events', example: 'The mayor will deliver an opening address at 9:00 A.M.' },
  { id: 'pp-51', source: 'annual event', target: 'yearly gathering / convention', meaning: 'sự kiện thường niên', category: 'Travel & Events', example: 'Over 800 architects attended the yearly convention.' },
  { id: 'pp-52', source: 'move to another room', target: 'relocate to an alternate venue', meaning: 'chuyển sang phòng/địa điểm khác', category: 'Travel & Events', example: 'The seminar has been relocated to Auditorium B.' },
  { id: 'pp-53', source: 'luggage limit', target: 'baggage allowance', meaning: 'hạn mức hành lý', category: 'Travel & Events', example: 'International passengers are granted a higher baggage allowance.' },
  { id: 'pp-54', source: 'sightseeing tour', target: 'guided excursion', meaning: 'chuyến tham quan có hướng dẫn', category: 'Travel & Events', example: 'The package includes a guided excursion through the historic district.' },

  // Finance & Billing (18)
  { id: 'pp-55', source: 'pay back expenses', target: 'reimburse travel costs', meaning: 'hoàn trả chi phí công tác', category: 'Finance & Billing', example: 'Keep all itemized receipts so accounting can reimburse your travel costs.' },
  { id: 'pp-56', source: 'late bill', target: 'overdue invoice / past-due balance', meaning: 'hóa đơn quá hạn', category: 'Finance & Billing', example: 'A late fee applies to any overdue invoice exceeding 30 days.' },
  { id: 'pp-57', source: 'cut expenses', target: 'reduce overhead / trim operating costs', meaning: 'cắt giảm chi phí vận hành', category: 'Finance & Billing', example: 'Switching to LED lighting helped trim operating costs.' },
  { id: 'pp-58', source: 'price went up', target: 'rates increased / hiked fees', meaning: 'giá cả tăng lên', category: 'Finance & Billing', example: 'Shipping rates increased due to higher fuel surcharges.' },
  { id: 'pp-59', source: 'money back', target: 'full refund / credit to your account', meaning: 'hoàn tiền đầy đủ', category: 'Finance & Billing', example: 'Defective items returned within 14 days qualify for a full refund.' },
  { id: 'pp-60', source: 'within budget', target: 'cost-effective / affordable', meaning: 'tiết kiệm chi phí / trong ngân sách', category: 'Finance & Billing', example: 'The committee selected the most cost-effective renovation bid.' },
  { id: 'pp-61', source: 'pay upfront', target: 'submit a deposit in advance', meaning: 'đặt cọc / thanh toán trước', category: 'Finance & Billing', example: 'A 25% deposit is required to secure the catering booking.' },
  { id: 'pp-62', source: 'profit margin', target: 'net earnings / financial returns', meaning: 'lợi nhuận ròng', category: 'Finance & Billing', example: 'Net earnings rose sharply following the software rollout.' },
  { id: 'pp-63', source: 'financial aid / money given', target: 'grant / funding / sponsorship', meaning: 'tài trợ / nguồn vốn', category: 'Finance & Billing', example: 'The lab secured a municipal grant to study solar storage.' },
  { id: 'pp-64', source: 'bill statement', target: 'itemized invoice', meaning: 'hóa đơn chi tiết từng mục', category: 'Finance & Billing', example: 'Please attach an itemized invoice for each vendor transaction.' },
  { id: 'pp-65', source: 'lower the price', target: 'offer a markdown / reduced rate', meaning: 'giảm giá', category: 'Finance & Billing', example: 'Subscribers enjoy a reduced rate on all digital publications.' },
  { id: 'pp-66', source: 'pay in parts', target: 'monthly installments', meaning: 'trả góp theo tháng', category: 'Finance & Billing', example: 'Equipment purchases may be paid in twelve monthly installments.' },
  { id: 'pp-67', source: 'financial report', target: 'quarterly earnings statement', meaning: 'báo cáo tài chính quý', category: 'Finance & Billing', example: 'Shareholders reviewed the quarterly earnings statement online.' },
  { id: 'pp-68', source: 'extra fee', target: 'surcharge / additional levy', meaning: 'phụ phí', category: 'Finance & Billing', example: 'Oversized parcels are subject to an additional surcharge.' },
  { id: 'pp-69', source: 'clear a debt', target: 'settle an outstanding balance', meaning: 'thanh toán khoản nợ còn lại', category: 'Finance & Billing', example: 'Please settle your outstanding balance prior to account closure.' },
  { id: 'pp-70', source: 'price estimate', target: 'written quotation / bid', meaning: 'bảng báo giá', category: 'Finance & Billing', example: 'We requested written quotations from three printing contractors.' },
  { id: 'pp-71', source: 'exempt from fees', target: 'waive the registration charge', meaning: 'miễn lệ phí', category: 'Finance & Billing', example: 'The bank agreed to waive the wire transfer fee for premier clients.' },
  { id: 'pp-72', source: 'allocate funds', target: 'earmark budget for a project', meaning: 'phân bổ ngân sách', category: 'Finance & Billing', example: 'Management earmarked funds for upgrading warehouse robotics.' },

  // Operations & Logistics (18)
  { id: 'pp-73', source: 'out of stock', target: 'temporarily unavailable / backordered', meaning: 'tạm hết hàng', category: 'Operations & Logistics', example: 'The ergonomic chair is currently backordered until July 12.' },
  { id: 'pp-74', source: 'broken machine', target: 'malfunctioning / defective equipment', meaning: 'thiết bị bị lỗi / trục trặc', category: 'Operations & Logistics', example: 'Technicians are replacing a malfunctioning conveyor sensor.' },
  { id: 'pp-75', source: 'fix a building', target: 'undergo renovations / remodeling', meaning: 'đang tu sửa / cải tạo', category: 'Operations & Logistics', example: 'The east wing will undergo renovations throughout August.' },
  { id: 'pp-76', source: 'deliver faster', target: 'expedite a shipment', meaning: 'đẩy nhanh tiến độ giao hàng', category: 'Operations & Logistics', example: 'We paid extra to expedite the shipment of replacement parts.' },
  { id: 'pp-77', source: 'stock inventory', target: 'merchandise on hand / supplies', meaning: 'hàng tồn kho / vật tư', category: 'Operations & Logistics', example: 'Staff conducted a full audit of warehouse inventory on Sunday.' },
  { id: 'pp-78', source: 'regular checkup', target: 'routine maintenance / inspection', meaning: 'bảo trì / kiểm tra định kỳ', category: 'Operations & Logistics', example: 'Servers will be offline briefly for routine maintenance.' },
  { id: 'pp-79', source: 'running late', target: 'experiencing a delay / setback', meaning: 'gặp sự cố chậm trễ', category: 'Operations & Logistics', example: 'Customs clearance caused an unexpected shipping setback.' },
  { id: 'pp-80', source: 'assemble parts', target: 'manufacture / fabricate components', meaning: 'lắp ráp / chế tạo linh kiện', category: 'Operations & Logistics', example: 'The plant fabricates aluminum components for electric vehicles.' },
  { id: 'pp-81', source: 'large quantity order', target: 'bulk purchase / wholesale order', meaning: 'đơn hàng số lượng lớn', category: 'Operations & Logistics', example: 'Bulk purchases of over 50 units qualify for free freight.' },
  { id: 'pp-82', source: 'check quality', target: 'inspect goods for defects', meaning: 'kiểm tra chất lượng hàng hóa', category: 'Operations & Logistics', example: 'Every batch is inspected for defects before packaging.' },
  { id: 'pp-83', source: 'move offices', target: 'relocate headquarters', meaning: 'chuyển trụ sở / văn phòng', category: 'Operations & Logistics', example: 'The company will relocate its headquarters to the harbor district.' },
  { id: 'pp-84', source: 'save energy', target: 'conserve power / improve efficiency', meaning: 'tiết kiệm năng lượng', category: 'Operations & Logistics', example: 'Motion sensors were installed to conserve power in conference rooms.' },
  { id: 'pp-85', source: 'replace old tech', target: 'upgrade outdated hardware', meaning: 'nâng cấp thiết bị cũ', category: 'Operations & Logistics', example: 'IT plans to upgrade outdated workstations this quarter.' },
  { id: 'pp-86', source: 'wrong item sent', target: 'shipping discrepancy / order error', meaning: 'giao nhầm hàng / sai lệch đơn', category: 'Operations & Logistics', example: 'Please report any shipping discrepancy within 48 hours of delivery.' },
  { id: 'pp-87', source: 'store safely', target: 'keep in a climate-controlled facility', meaning: 'lưu trữ bảo quản cẩn thận', category: 'Operations & Logistics', example: 'Perishable ingredients are kept in a climate-controlled warehouse.' },
  { id: 'pp-88', source: 'set up software', target: 'install and configure a system', meaning: 'cài đặt và cấu hình phần mềm', category: 'Operations & Logistics', example: 'Engineers configured the new billing platform over the weekend.' },
  { id: 'pp-89', source: 'finish on time', target: 'meet a tight deadline', meaning: 'hoàn thành đúng hạn', category: 'Operations & Logistics', example: 'Contractors worked double shifts to meet the tight deadline.' },
  { id: 'pp-90', source: 'track a package', target: 'monitor transit status', meaning: 'theo dõi tình trạng vận chuyển', category: 'Operations & Logistics', example: 'Customers can monitor transit status using the tracking number.' },

  // Notices & Customer Service (18)
  { id: 'pp-91', source: 'tell people about', target: 'notify / inform residents of', meaning: 'thông báo cho mọi người về', category: 'Notices & Customer Service', example: 'Building management notified tenants of the water shutoff.' },
  { id: 'pp-92', source: 'say sorry', target: 'apologize for the inconvenience', meaning: 'xin lỗi vì sự bất tiện', category: 'Notices & Customer Service', example: 'We sincerely apologize for any inconvenience during repairs.' },
  { id: 'pp-93', source: 'ask for help', target: 'seek assistance / reach out to support', meaning: 'liên hệ nhờ hỗ trợ', category: 'Notices & Customer Service', example: 'Please reach out to customer support if the coupon fails to apply.' },
  { id: 'pp-94', source: 'show ID card', target: 'present valid identification', meaning: 'xuất trình giấy tờ tùy thân', category: 'Notices & Customer Service', example: 'Visitors must present valid identification at the security desk.' },
  { id: 'pp-95', source: 'not allowed', target: 'strictly prohibited / restricted', meaning: 'bị nghiêm cấm / hạn chế', category: 'Notices & Customer Service', example: 'Flash photography is strictly prohibited inside the gallery.' },
  { id: 'pp-96', source: 'valid until', target: 'expires on / remains in effect through', meaning: 'có hiệu lực đến ngày', category: 'Notices & Customer Service', example: 'The promotional voucher remains in effect through October 31.' },
  { id: 'pp-97', source: 'fill out a form', target: 'complete a questionnaire / registration', meaning: 'điền vào biểu mẫu', category: 'Notices & Customer Service', example: 'New patients should complete the intake form prior to arrival.' },
  { id: 'pp-98', source: 'call with questions', target: 'direct inquiries to', meaning: 'gửi thắc mắc tới', category: 'Notices & Customer Service', example: 'Please direct all billing inquiries to extension 204.' },
  { id: 'pp-99', source: 'open longer', target: 'extended operating hours', meaning: 'kéo dài giờ mở cửa', category: 'Notices & Customer Service', example: 'The library will offer extended operating hours during finals week.' },
  { id: 'pp-100', source: 'repair guarantee', target: 'manufacturer\'s warranty', meaning: 'chế độ bảo hành', category: 'Notices & Customer Service', example: 'All appliances carry a two-year manufacturer\'s warranty.' },
  { id: 'pp-101', source: 'solve a complaint', target: 'address / resolve a concern', meaning: 'giải quyết khiếu nại / vấn đề', category: 'Notices & Customer Service', example: 'The store manager resolved the billing concern immediately.' },
  { id: 'pp-102', source: 'loyal buyers', target: 'returning customers / repeat patrons', meaning: 'khách hàng thân thiết', category: 'Notices & Customer Service', example: 'Returning customers earn points redeemable for free coffee.' },
  { id: 'pp-103', source: 'give proof of purchase', target: 'provide an original receipt', meaning: 'cung cấp hóa đơn mua hàng', category: 'Notices & Customer Service', example: 'Exchanges require an original receipt dated within 30 days.' },
  { id: 'pp-104', source: 'available right away', target: 'accessible immediately', meaning: 'có sẵn / truy cập ngay lập tức', category: 'Notices & Customer Service', example: 'Digital manuals are accessible immediately after account activation.' },
  { id: 'pp-105', source: 'stop receiving emails', target: 'opt out / unsubscribe from alerts', meaning: 'hủy đăng ký nhận thông báo', category: 'Notices & Customer Service', example: 'Members may opt out of promotional newsletters at any time.' },
  { id: 'pp-106', source: 'limited time offer', target: 'temporary promotion / seasonal deal', meaning: 'ưu đãi có thời hạn', category: 'Notices & Customer Service', example: 'Take advantage of our seasonal promotion while supplies last.' },
  { id: 'pp-107', source: 'parking spaces available', target: 'complimentary lot adjacent to entrance', meaning: 'có chỗ đỗ xe gần lối vào', category: 'Notices & Customer Service', example: 'A complimentary parking lot is located adjacent to the west entrance.' },
  { id: 'pp-108', source: 'give a gift / reward', target: 'offer an incentive / voucher', meaning: 'tặng ưu đãi / phiếu quà tặng', category: 'Notices & Customer Service', example: 'Survey respondents receive a $10 store voucher as an incentive.' },

  // Office & HR — Band 800–900+ Expansion (+12)
  { id: 'pp-109', source: 'new employee', target: 'recent hire / incoming staff member', meaning: 'nhân viên mới tuyển', category: 'Office & HR', example: 'Each incoming staff member is paired with a department mentor.' },
  { id: 'pp-110', source: 'work extra hours', target: 'put in overtime', meaning: 'làm thêm giờ / tăng ca', category: 'Office & HR', example: 'Technicians who put in overtime during the rollout receive double pay.' },
  { id: 'pp-111', source: 'transfer to another office', target: 'relocate to a sister branch', meaning: 'chuyển công tác sang chi nhánh khác', category: 'Office & HR', example: 'Mr. Cho opted to relocate to our sister branch in Osaka.' },
  { id: 'pp-112', source: 'skill workshop', target: 'professional development seminar', meaning: 'hội thảo nâng cao nghiệp vụ', category: 'Office & HR', example: 'Annual stipends cover tuition for professional development seminars.' },
  { id: 'pp-113', source: 'job perks', target: 'employee benefits package', meaning: 'gói phúc lợi nhân viên', category: 'Office & HR', example: 'Our enhanced benefits package now includes dental and transit subsidies.' },
  { id: 'pp-114', source: 'get fired / let go', target: 'be dismissed / laid off', meaning: 'bị sa thải / cắt giảm nhân sự', category: 'Office & HR', example: 'No full-time engineers were laid off during the restructuring.' },
  { id: 'pp-115', source: 'write a recommendation', target: 'provide a professional reference', meaning: 'viết thư giới thiệu / xác nhận năng lực', category: 'Office & HR', example: 'Finalists must provide two professional references from former supervisors.' },
  { id: 'pp-116', source: 'handle complaints', target: 'field customer inquiries', meaning: 'tiếp nhận & xử lý phản hồi khách hàng', category: 'Office & HR', example: 'Bilingual agents field customer inquiries from across the Asia-Pacific region.' },
  { id: 'pp-117', source: 'be in charge of', target: 'spearhead / oversee operations', meaning: 'chịu trách nhiệm dẫn dắt / điều hành', category: 'Office & HR', example: 'Ms. Morales will spearhead the transition to automated payroll.' },
  { id: 'pp-118', source: 'fill in for someone', target: 'cover a colleague\'s shift', meaning: 'làm thay ca cho đồng nghiệp', category: 'Office & HR', example: 'Thanks for covering my Saturday shift while I attended the wedding.' },
  { id: 'pp-119', source: 'work well under pressure', target: 'thrive in a fast-paced environment', meaning: 'làm việc tốt trong môi trường áp lực cao', category: 'Office & HR', example: 'Ideal candidates thrive in a fast-paced newsroom environment.' },
  { id: 'pp-120', source: 'staff turnover', target: 'employee attrition rate', meaning: 'tỷ lệ nghỉ việc / biến động nhân sự', category: 'Office & HR', example: 'Flexible scheduling cut our annual employee attrition rate in half.' },

  // Business & Contracts — Band 800–900+ Expansion (+12)
  { id: 'pp-121', source: 'break a contract', target: 'breach an agreement', meaning: 'vi phạm hợp đồng', category: 'Business & Contracts', example: 'Unauthorized disclosure of client data constitutes a breach of agreement.' },
  { id: 'pp-122', source: 'legal responsibility', target: 'contractual liability', meaning: 'trách nhiệm pháp lý theo hợp đồng', category: 'Business & Contracts', example: 'Insurance coverage limits the carrier\'s contractual liability.' },
  { id: 'pp-123', source: 'make a decision', target: 'reach a consensus / finalize a determination', meaning: 'đạt đồng thuận / chốt quyết định', category: 'Business & Contracts', example: 'Committee members reached a consensus on the headquarters site.' },
  { id: 'pp-124', source: 'main focus', target: 'primary objective / core priority', meaning: 'mục tiêu trọng tâm / ưu tiên hàng đầu', category: 'Business & Contracts', example: 'Improving delivery reliability remains our primary objective this year.' },
  { id: 'pp-125', source: 'official permission', target: 'formal authorization / clearance', meaning: 'sự cấp phép chính thức', category: 'Business & Contracts', example: 'Contractors need formal clearance before accessing the server vault.' },
  { id: 'pp-126', source: 'be owned by', target: 'operate as a subsidiary of', meaning: 'hoạt động như công ty con của', category: 'Business & Contracts', example: 'Harbor Logistics operates as a wholly owned subsidiary of Meridian Group.' },
  { id: 'pp-127', source: 'share profits', target: 'distribute dividends', meaning: 'chia cổ tức / lợi nhuận', category: 'Business & Contracts', example: 'The board voted to distribute quarterly dividends to stockholders.' },
  { id: 'pp-128', source: 'check accuracy', target: 'verify / corroborate figures', meaning: 'xác minh tính chính xác số liệu', category: 'Business & Contracts', example: 'Independent accountants corroborated the annual revenue figures.' },
  { id: 'pp-129', source: 'stop making a product', target: 'discontinue a product line', meaning: 'ngừng sản xuất dòng sản phẩm', category: 'Business & Contracts', example: 'Due to declining demand, the firm discontinued its analog camera line.' },
  { id: 'pp-130', source: 'long-term partnership', target: 'strategic alliance', meaning: 'liên minh chiến lược lâu dài', category: 'Business & Contracts', example: 'The two automakers formed a strategic alliance to build battery plants.' },
  { id: 'pp-131', source: 'gain market share', target: 'capture a larger segment of the market', meaning: 'chiếm lĩnh thêm thị phần', category: 'Business & Contracts', example: 'Competitive pricing helped the brand capture a larger segment of the youth market.' },
  { id: 'pp-132', source: 'strictly required', target: 'legally binding / compulsory', meaning: 'có tính ràng buộc pháp lý / bắt buộc', category: 'Business & Contracts', example: 'Electronic signatures on the renewal form are legally binding.' },

  // Travel & Events — Band 800–900+ Expansion (+12)
  { id: 'pp-133', source: 'arrive at the hotel', target: 'check in at the front desk', meaning: 'làm thủ tục nhận phòng', category: 'Travel & Events', example: 'Guests arriving after midnight may check in at the 24-hour front desk.' },
  { id: 'pp-134', source: 'short business trip', target: 'brief corporate visit / out-of-town assignment', meaning: 'chuyến công tác ngắn ngày', category: 'Travel & Events', example: 'Ms. Tanaka is away on a brief out-of-town assignment until Wednesday.' },
  { id: 'pp-135', source: 'ticket counter', target: 'check-in kiosk / box office', meaning: 'quầy vé / ki-ốt làm thủ tục', category: 'Travel & Events', example: 'Passengers with carry-on bags only can use the self-service check-in kiosks.' },
  { id: 'pp-136', source: 'direct flight', target: 'nonstop air service', meaning: 'chuyến bay thẳng không quá cảnh', category: 'Travel & Events', example: 'SkyLine Airways launched daily nonstop service between Seoul and Austin.' },
  { id: 'pp-137', source: 'change plans', target: 'alter / adjust the itinerary', meaning: 'thay đổi lịch trình', category: 'Travel & Events', example: 'Severe fog forced executives to adjust their return itinerary.' },
  { id: 'pp-138', source: 'special guest', target: 'distinguished honoree', meaning: 'khách mời danh dự', category: 'Travel & Events', example: 'Dr. Rivera will be recognized as this year\'s distinguished honoree.' },
  { id: 'pp-139', source: 'give out handouts', target: 'distribute printed materials', meaning: 'phát tài liệu in ấn', category: 'Travel & Events', example: 'Volunteers will distribute printed conference programs at the entrance.' },
  { id: 'pp-140', source: 'attend online', target: 'participate virtually via livestream', meaning: 'tham dự trực tuyến', category: 'Travel & Events', example: 'Overseas staff may participate virtually via our encrypted livestream.' },
  { id: 'pp-141', source: 'bad weather', target: 'inclement weather conditions', meaning: 'điều kiện thời tiết khắc nghiệt', category: 'Travel & Events', example: 'In the event of inclement weather, the outdoor concert moves indoors.' },
  { id: 'pp-142', source: 'parking garage closed', target: 'lot unavailable due to resurfacing', meaning: 'nhà xe đóng cửa để trải lại mặt đường', category: 'Travel & Events', example: 'The south garage is unavailable through Friday due to asphalt resurfacing.' },
  { id: 'pp-143', source: 'event space', target: 'banquet hall / auditorium venue', meaning: 'không gian tổ chức sự kiện', category: 'Travel & Events', example: 'Our newly refurbished banquet hall accommodates up to 350 diners.' },
  { id: 'pp-144', source: 'shuttle bus', target: 'courtesy transit van', meaning: 'xe trung chuyển miễn phí', category: 'Travel & Events', example: 'A courtesy transit van loops between the rail station and business park.' },

  // Finance & Billing — Band 800–900+ Expansion (+12)
  { id: 'pp-145', source: 'go over budget', target: 'exceed allocated funds', meaning: 'vượt quá ngân sách được cấp', category: 'Finance & Billing', example: 'Unexpected plumbing repairs caused the remodel to exceed allocated funds.' },
  { id: 'pp-146', source: 'check financial books', target: 'conduct an external audit', meaning: 'thực hiện kiểm toán độc lập', category: 'Finance & Billing', example: 'An independent firm conducts our external financial audit every March.' },
  { id: 'pp-147', source: 'yearly sales', target: 'annual revenue / gross turnover', meaning: 'doanh thu hằng năm', category: 'Finance & Billing', example: 'Annual revenue surpassed $40 million for the first time in company history.' },
  { id: 'pp-148', source: 'money owed', target: 'accounts payable / balance due', meaning: 'khoản tiền phải trả / dư nợ', category: 'Finance & Billing', example: 'Please remit the remaining balance due within fifteen business days.' },
  { id: 'pp-149', source: 'bank transfer', target: 'electronic wire remittance', meaning: 'chuyển khoản ngân hàng điện tử', category: 'Finance & Billing', example: 'International vendors prefer payment via electronic wire remittance.' },
  { id: 'pp-150', source: 'cut taxes / tax break', target: 'tax deduction / fiscal incentive', meaning: 'khấu trừ thuế / ưu đãi tài khóa', category: 'Finance & Billing', example: 'Municipal fiscal incentives encouraged manufacturers to install solar roofs.' },
  { id: 'pp-151', source: 'keep track of spending', target: 'monitor expenditures', meaning: 'theo dõi sát các khoản chi tiêu', category: 'Finance & Billing', example: 'Department heads use real-time dashboards to monitor travel expenditures.' },
  { id: 'pp-152', source: 'rising costs', target: 'escalating overhead / inflation pressures', meaning: 'chi phí vận hành leo thang', category: 'Finance & Billing', example: 'Escalating utility overhead prompted management to renegotiate leases.' },
  { id: 'pp-153', source: 'worth the money', target: 'yield a strong return on investment', meaning: 'đáng đồng tiền / sinh lời cao', category: 'Finance & Billing', example: 'Upgrading warehouse automation yielded a strong return on investment.' },
  { id: 'pp-154', source: 'lose money', target: 'incur a net loss / deficit', meaning: 'chịu lỗ ròng / thâm hụt', category: 'Finance & Billing', example: 'The retail subsidiary incurred a slight net loss during the first quarter.' },
  { id: 'pp-155', source: 'pay automatically', target: 'enroll in recurring autopay', meaning: 'đăng ký thanh toán tự động định kỳ', category: 'Finance & Billing', example: 'Policyholders who enroll in recurring autopay save $5 per month.' },
  { id: 'pp-156', source: 'split the cost', target: 'share expenses evenly', meaning: 'chia đều chi phí', category: 'Finance & Billing', example: 'Both participating firms agreed to share trade-show booth expenses evenly.' },

  // Operations & Logistics — Band 800–900+ Expansion (+12)
  { id: 'pp-157', source: 'run out of materials', target: 'deplete raw inventory', meaning: 'cạn kiệt nguyên vật liệu thô', category: 'Operations & Logistics', example: 'Port congestion threatened to deplete raw aluminum inventory.' },
  { id: 'pp-158', source: 'speed up production', target: 'accelerate manufacturing output', meaning: 'đẩy nhanh sản lượng sản xuất', category: 'Operations & Logistics', example: 'Adding a night shift allowed the plant to accelerate manufacturing output.' },
  { id: 'pp-159', source: 'test a prototype', target: 'pilot / trial a preliminary model', meaning: 'chạy thử nghiệm mẫu thiết kế đầu tiên', category: 'Operations & Logistics', example: 'Three regional stores will pilot the self-checkout kiosks in June.' },
  { id: 'pp-160', source: 'check safety', target: 'perform a compliance inspection', meaning: 'kiểm tra tuân thủ an toàn', category: 'Operations & Logistics', example: 'Fire marshals perform an unannounced compliance inspection annually.' },
  { id: 'pp-161', source: 'delay in supply', target: 'supply chain bottleneck / disruption', meaning: 'tắc nghẽn / gián đoạn chuỗi cung ứng', category: 'Operations & Logistics', example: 'Component shortages created a temporary supply chain bottleneck.' },
  { id: 'pp-162', source: 'send by mail', target: 'dispatch via courier', meaning: 'gửi đi qua dịch vụ chuyển phát', category: 'Operations & Logistics', example: 'Original signed deeds will be dispatched via overnight courier.' },
  { id: 'pp-163', source: 'pack carefully', target: 'secure in protective crating', meaning: 'đóng gói chắc chắn trong thùng bảo vệ', category: 'Operations & Logistics', example: 'Fragile optical lenses are secured in custom foam-lined crating.' },
  { id: 'pp-164', source: 'broken part', target: 'faulty component', meaning: 'linh kiện bị lỗi hỏng', category: 'Operations & Logistics', example: 'Technicians isolated the faulty heating component within minutes.' },
  { id: 'pp-165', source: 'clean up a site', target: 'clear debris from the premises', meaning: 'dọn sạch phế thải khỏi khu vực', category: 'Operations & Logistics', example: 'Landscapers will clear storm debris from the campus premises by noon.' },
  { id: 'pp-166', source: 'reduce waste', target: 'minimize excess scrap / emissions', meaning: 'giảm thiểu phế liệu dư thừa / khí thải', category: 'Operations & Logistics', example: 'Precision laser cutting helped minimize excess metal scrap by 22%.' },
  { id: 'pp-167', source: 'computer crash', target: 'unexpected system outage', meaning: 'sự cố sập / gián đoạn hệ thống bất ngờ', category: 'Operations & Logistics', example: 'Redundant cloud servers prevent downtime during an unexpected outage.' },
  { id: 'pp-168', source: 'move goods by ship', target: 'transport cargo via maritime freight', meaning: 'vận chuyển hàng hóa đường biển', category: 'Operations & Logistics', example: 'Heavy machinery is transported via maritime freight to reduce fuel costs.' },

  // Notices & Customer Service — Band 800–900+ Expansion (+12)
  { id: 'pp-169', source: 'get in touch', target: 'contact / reach our representative', meaning: 'liên hệ đại diện hỗ trợ', category: 'Notices & Customer Service', example: 'Please reach our account representative if you require rush shipping.' },
  { id: 'pp-170', source: 'give back a product', target: 'return merchandise for exchange', meaning: 'trả lại hàng để đổi sản phẩm khác', category: 'Notices & Customer Service', example: 'Unopened merchandise may be returned for exchange within 45 days.' },
  { id: 'pp-171', source: 'tell us what you think', target: 'share your candid impressions', meaning: 'chia sẻ đánh giá thẳng thắn của bạn', category: 'Notices & Customer Service', example: 'Guests are invited to share their candid impressions via our brief poll.' },
  { id: 'pp-172', source: 'must show ticket', target: 'present valid admission pass', meaning: 'xuất trình vé vào cửa hợp lệ', category: 'Notices & Customer Service', example: 'Visitors must present a valid admission pass to enter the VIP lounge.' },
  { id: 'pp-173', source: 'change your mind', target: 'modify or cancel a booking', meaning: 'thay đổi hoặc hủy đặt chỗ', category: 'Notices & Customer Service', example: 'Reservations may be modified or canceled penalty-free up to 24 hours prior.' },
  { id: 'pp-174', source: 'wait in line', target: 'queue at the service desk', meaning: 'xếp hàng tại quầy dịch vụ', category: 'Notices & Customer Service', example: 'Mobile check-in eliminates the need to queue at the lobby desk.' },
  { id: 'pp-175', source: 'special discount for members', target: 'exclusive subscriber savings', meaning: 'ưu đãi giảm giá độc quyền cho hội viên', category: 'Notices & Customer Service', example: 'Check your monthly newsletter for exclusive subscriber savings.' },
  { id: 'pp-176', source: 'damaged on arrival', target: 'received in defective condition', meaning: 'nhận hàng trong tình trạng hư hại', category: 'Notices & Customer Service', example: 'Photograph any parcel received in defective condition before discarding packaging.' },
  { id: 'pp-177', source: 'free sample', target: 'complimentary trial / demonstration unit', meaning: 'mẫu dùng thử miễn phí', category: 'Notices & Customer Service', example: 'Enterprise buyers may request a complimentary 30-day trial unit.' },
  { id: 'pp-178', source: 'update your info', target: 'keep account details current', meaning: 'cập nhật thông tin tài khoản mới nhất', category: 'Notices & Customer Service', example: 'Please keep your mailing address current to avoid statement delays.' },
  { id: 'pp-179', source: 'warning sign', target: 'cautionary notice posted', meaning: 'biển cảnh báo được niêm yết', category: 'Notices & Customer Service', example: 'Cautionary notices are posted along freshly waxed corridors.' },
  { id: 'pp-180', source: 'temporary closure', target: 'suspended operations until further notice', meaning: 'tạm ngừng hoạt động cho đến khi có thông báo mới', category: 'Notices & Customer Service', example: 'The ferry pier has suspended operations until safety repairs conclude.' },

  // Part 7 Reading Signals — High-Frequency Band 800–900+ Paraphrases (+36)
  { id: 'pp-181', source: 'first time', target: 'inaugural', meaning: 'lần đầu tiên / khai mạc', category: 'Part 7 Reading Signals', example: 'Over 1,200 delegates attended the city\'s inaugural green-tech summit.' },
  { id: 'pp-182', source: 'every two weeks', target: 'biweekly', meaning: 'hai tuần một lần', category: 'Part 7 Reading Signals', example: 'Salaried staff receive payroll deposits on a biweekly schedule.' },
  { id: 'pp-183', source: 'every three months', target: 'quarterly', meaning: 'hằng quý (3 tháng/lần)', category: 'Part 7 Reading Signals', example: 'Safety audits are conducted quarterly across all distribution hubs.' },
  { id: 'pp-184', source: 'right next to', target: 'adjacent to / directly across from', meaning: 'ngay liền kề / đối diện trực tiếp', category: 'Part 7 Reading Signals', example: 'The pharmacy sits adjacent to the hospital\'s east entrance.' },
  { id: 'pp-185', source: 'at least', target: 'a minimum of', meaning: 'tối thiểu là', category: 'Part 7 Reading Signals', example: 'Applicants must possess a minimum of five years of supervisory experience.' },
  { id: 'pp-186', source: 'no more than', target: 'up to / capped at', meaning: 'tối đa / giới hạn trần ở mức', category: 'Part 7 Reading Signals', example: 'Meal reimbursements are capped at $65 per travel day.' },
  { id: 'pp-187', source: 'almost everyone', target: 'the vast majority of', meaning: 'đại đa số', category: 'Part 7 Reading Signals', example: 'The vast majority of respondents favored flexible Friday hours.' },
  { id: 'pp-188', source: 'except for', target: 'excluding / with the exception of', meaning: 'ngoại trừ / không tính', category: 'Part 7 Reading Signals', example: 'All store items are 20% off, excluding clearance electronics.' },
  { id: 'pp-189', source: 'because of', target: 'owing to / as a consequence of', meaning: 'do / bởi vì', category: 'Part 7 Reading Signals', example: 'Owing to bridge repairs, express buses will follow a detour.' },
  { id: 'pp-190', source: 'instead of', target: 'in lieu of / as an alternative to', meaning: 'thay vì / thay thế cho', category: 'Part 7 Reading Signals', example: 'Employees may select extra vacation days in lieu of a cash bonus.' },
  { id: 'pp-191', source: 'ahead of time', target: 'prior to / well in advance', meaning: 'trước thời hạn / sớm trước nhiều ngày', category: 'Part 7 Reading Signals', example: 'Submit speaker slides well in advance so AV staff can test animations.' },
  { id: 'pp-192', source: 'right after', target: 'immediately following / upon completion of', meaning: 'ngay sau khi hoàn tất', category: 'Part 7 Reading Signals', example: 'A networking reception will be held immediately following the keynote.' },
  { id: 'pp-193', source: 'famous / well-known', target: 'renowned / acclaimed', meaning: 'nổi tiếng / được giới chuyên môn ca ngợi', category: 'Part 7 Reading Signals', example: 'Acclaimed architect Kenji Mori designed the museum\'s glass atrium.' },
  { id: 'pp-194', source: 'hard to find', target: 'scarce / in limited supply', meaning: 'khan hiếm / số lượng có hạn', category: 'Part 7 Reading Signals', example: 'Signed collector editions are in limited supply at the bookshop.' },
  { id: 'pp-195', source: 'easy to use', target: 'user-friendly / intuitive', meaning: 'dễ sử dụng / trực quan', category: 'Part 7 Reading Signals', example: 'Customers praised the redesigned mobile app for its intuitive layout.' },
  { id: 'pp-196', source: 'built to last', target: 'durable / heavy-duty', meaning: 'bền bỉ / chịu lực cao', category: 'Part 7 Reading Signals', example: 'Our heavy-duty nylon luggage withstands frequent international transit.' },
  { id: 'pp-197', source: 'cheaper option', target: 'economical alternative', meaning: 'phương án tiết kiệm chi phí hơn', category: 'Part 7 Reading Signals', example: 'Refurbished monitors offer an economical alternative for temporary staff.' },
  { id: 'pp-198', source: 'most recent', target: 'latest / up-to-date', meaning: 'mới nhất / cập nhật nhất', category: 'Part 7 Reading Signals', example: 'Always reference the latest employee handbook posted on the portal.' },
  { id: 'pp-199', source: 'old / out of date', target: 'obsolete / superseded', meaning: 'lỗi thời / đã bị thay thế', category: 'Part 7 Reading Signals', example: 'The 2022 expense form has been superseded by the digital workflow.' },
  { id: 'pp-200', source: 'happen at the same time', target: 'coincide with / run concurrently', meaning: 'diễn ra cùng lúc / trùng thời điểm', category: 'Part 7 Reading Signals', example: 'The software fair coincides with the city\'s annual design festival.' },
  { id: 'pp-201', source: 'make simpler', target: 'streamline / simplify', meaning: 'tinh gọn hóa quy trình', category: 'Part 7 Reading Signals', example: 'Single sign-on streamlined login procedures across all company apps.' },
  { id: 'pp-202', source: 'add more features', target: 'enhance functionality', meaning: 'nâng cao tính năng', category: 'Part 7 Reading Signals', example: 'Version 4.2 enhances reporting functionality for multi-currency accounts.' },
  { id: 'pp-203', source: 'fix a mistake', target: 'rectify an oversight', meaning: 'khắc phục sai sót', category: 'Part 7 Reading Signals', example: 'Billing acted promptly to rectify the invoice oversight.' },
  { id: 'pp-204', source: 'ask for permission', target: 'request prior consent', meaning: 'xin sự chấp thuận trước', category: 'Part 7 Reading Signals', example: 'Journalists must request prior consent before filming inside the lab.' },
  { id: 'pp-205', source: 'prove something is true', target: 'substantiate a claim', meaning: 'chứng minh / củng cố tuyên bố', category: 'Part 7 Reading Signals', example: 'Clinical trial data substantiated the company\'s battery-life claims.' },
  { id: 'pp-206', source: 'not clear / vague', target: 'ambiguous / unspecified', meaning: 'mơ hồ / chưa nêu rõ', category: 'Part 7 Reading Signals', example: 'Legal counsel revised several ambiguous terms in the warranty draft.' },
  { id: 'pp-207', source: 'very important', target: 'crucial / pivotal / paramount', meaning: 'cực kỳ quan trọng / then chốt', category: 'Part 7 Reading Signals', example: 'Accurate demand forecasting is paramount for perishable food retailers.' },
  { id: 'pp-208', source: 'small change', target: 'minor adjustment / slight modification', meaning: 'điều chỉnh nhỏ', category: 'Part 7 Reading Signals', example: 'Only a minor adjustment to the seating chart is required.' },
  { id: 'pp-209', source: 'big improvement', target: 'substantial upgrade / dramatic gain', meaning: 'cải thiện lớn / bước nhảy vọt', category: 'Part 7 Reading Signals', example: 'Fiber internet delivered a dramatic gain in remote video call stability.' },
  { id: 'pp-210', source: 'slowly increase', target: 'rise steadily / climb gradually', meaning: 'tăng trưởng ổn định dần dần', category: 'Part 7 Reading Signals', example: 'Subscription renewals have climbed gradually over six consecutive quarters.' },
  { id: 'pp-211', source: 'drop suddenly', target: 'plummet / decline sharply', meaning: 'sụt giảm mạnh đột ngột', category: 'Part 7 Reading Signals', example: 'Foot traffic declined sharply during the week of street paving.' },
  { id: 'pp-212', source: 'stay the same', target: 'remain unchanged / level off', meaning: 'giữ nguyên không đổi / chững lại', category: 'Part 7 Reading Signals', example: 'Membership dues will remain unchanged for existing subscribers.' },
  { id: 'pp-213', source: 'agree completely', target: 'unanimously endorse', meaning: 'nhất trí thông qua hoàn toàn', category: 'Part 7 Reading Signals', example: 'The planning committee unanimously endorsed the bike-lane proposal.' },
  { id: 'pp-214', source: 'not enough', target: 'insufficient / inadequate', meaning: 'không đủ / thiếu hụt', category: 'Part 7 Reading Signals', example: 'Insufficient warehouse capacity forced the firm to lease an annex.' },
  { id: 'pp-215', source: 'extra / more than needed', target: 'surplus / excess', meaning: 'dư thừa / thặng dư', category: 'Part 7 Reading Signals', example: 'Surplus office furniture was donated to local community schools.' },
  { id: 'pp-216', source: 'put off until later', target: 'defer / table for future review', meaning: 'gác lại để xem xét sau', category: 'Part 7 Reading Signals', example: 'Executives deferred the international rebranding until next fiscal year.' },
];
