import type { ExamSet } from '../types/toeic';
import { OFFLINE_READING_MASTERY_EXAMS } from './offlinePart7Mastery';

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

/**
 * Clean illustrative SVG scenes for Part 1 offline mock questions:
 * Scene 1: An empty conference room with chairs neatly arranged around a table, laptops & binders placed on it (NO people — tests "are being arranged" vs "have been placed" trap!).
 * Scene 2: A technician on a stepladder inspecting/installing a ceiling light fixture in a bright lobby with a toolbox below.
 */
const PART1_EMPTY_MEETING_ROOM_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
  <defs>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f1f5f9"/>
      <stop offset="100%" stop-color="#e2e8f0"/>
    </linearGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#cbd5e1"/>
      <stop offset="100%" stop-color="#94a3b8"/>
    </linearGradient>
  </defs>
  <rect width="640" height="250" fill="url(#wall)"/>
  <rect y="250" width="640" height="150" fill="url(#floor)"/>
  <!-- Large office window -->
  <rect x="40" y="32" width="210" height="135" rx="4" fill="#dbeafe" stroke="#64748b" stroke-width="5"/>
  <line x1="145" y1="32" x2="145" y2="167" stroke="#64748b" stroke-width="4"/>
  <line x1="40" y1="100" x2="250" y2="100" stroke="#64748b" stroke-width="3"/>
  <!-- Whiteboard on right wall -->
  <rect x="330" y="42" width="240" height="118" rx="4" fill="#ffffff" stroke="#475569" stroke-width="4"/>
  <line x1="355" y1="75" x2="480" y2="75" stroke="#3b82f6" stroke-width="3"/>
  <line x1="355" y1="98" x2="535" y2="98" stroke="#94a3b8" stroke-width="3"/>
  <line x1="355" y1="120" x2="460" y2="120" stroke="#94a3b8" stroke-width="3"/>
  <!-- Potted plant in corner -->
  <rect x="582" y="185" width="32" height="40" rx="4" fill="#b45309"/>
  <ellipse cx="598" cy="165" rx="22" ry="28" fill="#15803d"/>
  <ellipse cx="585" cy="172" rx="14" ry="18" fill="#16a34a"/>
  <!-- Back chairs neatly arranged -->
  <g fill="#334155">
    <rect x="150" y="185" width="54" height="58" rx="8"/>
    <rect x="245" y="185" width="54" height="58" rx="8"/>
    <rect x="340" y="185" width="54" height="58" rx="8"/>
    <rect x="435" y="185" width="54" height="58" rx="8"/>
  </g>
  <!-- Conference table -->
  <polygon points="105,235 535,235 570,315 70,315" fill="#78350f" stroke="#451a03" stroke-width="3"/>
  <rect x="135" y="315" width="22" height="58" fill="#451a03"/>
  <rect x="483" y="315" width="22" height="58" fill="#451a03"/>
  <!-- Laptops, binders & water glasses placed neatly on the table -->
  <g>
    <!-- Closed laptop 1 -->
    <polygon points="165,252 225,252 232,272 158,272" fill="#94a3b8" stroke="#334155" stroke-width="2"/>
    <!-- Document folder -->
    <rect x="278" y="254" width="66" height="22" rx="2" fill="#f8fafc" stroke="#64748b" stroke-width="2"/>
    <line x1="286" y1="262" x2="334" y2="262" stroke="#94a3b8" stroke-width="2"/>
    <line x1="286" y1="268" x2="322" y2="268" stroke="#94a3b8" stroke-width="2"/>
    <!-- Closed laptop 2 -->
    <polygon points="392,252 452,252 459,272 385,272" fill="#94a3b8" stroke="#334155" stroke-width="2"/>
    <!-- Water pitcher & glasses -->
    <rect x="304" y="218" width="18" height="28" rx="4" fill="#bae6fd" stroke="#0284c7" stroke-width="2"/>
    <rect x="330" y="232" width="10" height="14" rx="2" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.5"/>
  </g>
  <!-- Front chair tops -->
  <g fill="#1e293b">
    <rect x="155" y="310" width="64" height="52" rx="8"/>
    <rect x="288" y="310" width="64" height="52" rx="8"/>
    <rect x="421" y="310" width="64" height="52" rx="8"/>
  </g>
</svg>
`);

const PART1_TECHNICIAN_LADDER_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
  <rect width="640" height="290" fill="#f8fafc"/>
  <rect y="290" width="640" height="110" fill="#cbd5e1"/>
  <!-- Ceiling & light fixture -->
  <rect width="640" height="32" fill="#e2e8f0"/>
  <rect x="280" y="32" width="110" height="18" rx="4" fill="#fef08a" stroke="#ca8a04" stroke-width="3"/>
  <!-- Doorway on left -->
  <rect x="52" y="95" width="115" height="195" fill="#e2e8f0" stroke="#64748b" stroke-width="4"/>
  <circle cx="152" cy="195" r="5" fill="#475569"/>
  <!-- Notice board on right -->
  <rect x="475" y="105" width="120" height="90" rx="4" fill="#fef3c7" stroke="#92400e" stroke-width="4"/>
  <rect x="490" y="120" width="38" height="45" fill="#ffffff"/>
  <rect x="540" y="125" width="40" height="50" fill="#ffffff"/>
  <!-- A-frame stepladder -->
  <g stroke="#475569" stroke-width="7" stroke-linecap="round">
    <line x1="255" y1="335" x2="310" y2="150"/>
    <line x1="365" y1="335" x2="310" y2="150"/>
    <line x1="270" y1="285" x2="350" y2="285" stroke-width="5"/>
    <line x1="283" y1="240" x2="337" y2="240" stroke-width="5"/>
    <line x1="295" y1="195" x2="325" y2="195" stroke-width="5"/>
  </g>
  <!-- Worker standing on ladder reaching up to adjust ceiling light -->
  <!-- Legs -->
  <line x1="305" y1="198" x2="296" y2="240" stroke="#1d4ed8" stroke-width="14" stroke-linecap="round"/>
  <line x1="322" y1="198" x2="328" y2="240" stroke="#1d4ed8" stroke-width="14" stroke-linecap="round"/>
  <!-- Torso (safety vest) -->
  <rect x="294" y="122" width="38" height="78" rx="10" fill="#f97316"/>
  <rect x="294" y="146" width="38" height="8" fill="#fef08a"/>
  <rect x="294" y="166" width="38" height="8" fill="#fef08a"/>
  <!-- Head & hard hat -->
  <circle cx="315" cy="102" r="17" fill="#fed7aa"/>
  <path d="M296 98 C298 78, 332 78, 334 98 Z" fill="#eab308" stroke="#a16207" stroke-width="2"/>
  <rect x="293" y="95" width="44" height="5" rx="2" fill="#ca8a04"/>
  <!-- Arms reaching up to fixture -->
  <line x1="326" y1="130" x2="342" y2="56" stroke="#1e293b" stroke-width="11" stroke-linecap="round"/>
  <line x1="300" y1="132" x2="318" y2="58" stroke="#1e293b" stroke-width="11" stroke-linecap="round"/>
  <!-- Toolbox & safety cone on floor -->
  <rect x="398" y="302" width="66" height="36" rx="4" fill="#dc2626" stroke="#7f1d1d" stroke-width="2"/>
  <rect x="418" y="294" width="26" height="8" rx="2" fill="#475569"/>
  <polygon points="205,338 232,338 222,292 215,292" fill="#f97316"/>
  <rect x="212" y="310" width="13" height="6" fill="#ffffff"/>
</svg>
`);

export const OFFLINE_MOCK_EXAMS: ExamSet[] = [
  {
    id: 'offline-ets-full-preview-800',
    title: 'Đề mẫu Tổng hợp ETS 800+ (Đủ Part 1–7 Offline)',
    description:
      'Bộ đề mẫu đầy đủ 7 Part (Listening & Reading) kèm ảnh minh họa Part 1, hội thoại TTS đa giọng, bảng biểu Markdown Part 3/4/7 và bẫy đặc trưng mức 800+. Chạy ngay không cần API Key.',
    sourceType: 'offline',
    category: 'mini_test',
    createdAt: new Date('2026-12-01T08:00:00Z').getTime(),
    parts: [1, 2, 3, 4, 5, 6, 7],
    durationMinutes: 25,
    groups: [
      /* ==================== PART 1 (2 questions) ==================== */
      {
        id: 'mock-g-p1-1',
        part: 1,
        passageTitle: 'Part 1 — Photograph 1',
        imageUrl: PART1_EMPTY_MEETING_ROOM_SVG,
        audioScript: [
          { id: 'p1-1-a', speaker: 'Narrator', gender: 'female', accent: 'US', text: 'A. Chairs are being stacked in the corner of the room.' },
          { id: 'p1-1-b', speaker: 'Narrator', gender: 'female', accent: 'US', text: 'B. Some laptops and folders have been placed on a conference table.' },
          { id: 'p1-1-c', speaker: 'Narrator', gender: 'female', accent: 'US', text: 'C. A presenter is writing notes on a whiteboard.' },
          { id: 'p1-1-d', speaker: 'Narrator', gender: 'female', accent: 'US', text: 'D. People are seated around a table reviewing documents.' },
        ],
        questions: [
          {
            id: 'mock-q-1',
            number: 1,
            text: 'Look at the picture marked Number 1 and select the statement that best describes what you see.',
            options: {
              A: 'Chairs are being stacked in the corner of the room.',
              B: 'Some laptops and folders have been placed on a conference table.',
              C: 'A presenter is writing notes on a whiteboard.',
              D: 'People are seated around a table reviewing documents.',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Bẫy đồng âm/Phát âm',
              trapAnalysis:
                'Đáp án (A) dùng bị động tiếp diễn "are being stacked" — sai vì tranh KHÔNG có người đang thực hiện hành động. (C) và (D) đều nhắc đến người trong khi phòng họp trống.',
              formulaAndTips:
                'Quy tắc Part 1: Tranh KHÔNG có người → loại ngay "is/are being + V3", ưu tiên "has/have been + V3" hoặc giới từ vị trí.',
              translation:
                'Một vài chiếc máy tính xách tay và tập hồ sơ đã được đặt sẵn trên bàn họp.',
              paraphrases: [
                { source: 'have been placed on', target: 'are arranged / set on', meaning: 'được đặt sẵn trên' },
                { source: 'conference table', target: 'meeting room table', meaning: 'bàn phòng họp' },
              ],
              cachedAt: Date.now(),
            },
          },
        ],
      },
      {
        id: 'mock-g-p1-2',
        part: 1,
        passageTitle: 'Part 1 — Photograph 2',
        imageUrl: PART1_TECHNICIAN_LADDER_SVG,
        audioScript: [
          { id: 'p1-2-a', speaker: 'Narrator', gender: 'male', accent: 'UK', text: 'A. A worker is standing on a ladder to adjust a ceiling fixture.' },
          { id: 'p1-2-b', speaker: 'Narrator', gender: 'male', accent: 'UK', text: 'B. A technician is walking out of the lobby doorway.' },
          { id: 'p1-2-c', speaker: 'Narrator', gender: 'male', accent: 'UK', text: 'C. A toolbox is being carried up the stairs.' },
          { id: 'p1-2-d', speaker: 'Narrator', gender: 'male', accent: 'UK', text: 'D. Notices are being removed from a bulletin board.' },
        ],
        questions: [
          {
            id: 'mock-q-2',
            number: 2,
            text: 'Look at the picture marked Number 2 and select the statement that best describes what you see.',
            options: {
              A: 'A worker is standing on a ladder to adjust a ceiling fixture.',
              B: 'A technician is walking out of the lobby doorway.',
              C: 'A toolbox is being carried up the stairs.',
              D: 'Notices are being removed from a bulletin board.',
            },
            correctAnswer: 'A',
            explanation: {
              errorTag: 'Bẫy đồng âm/Phát âm',
              trapAnalysis:
                '(B) gây nhiễu bằng từ "walking" gần âm "working" và có cánh cửa phía sau. (C) sai vì hộp dụng cụ đang đặt trên sàn, không ai đang mang lên cầu thang.',
              formulaAndTips:
                'Xác định hành động tay và vị trí của nhân vật chính: đang đứng trên thang chữ A (ladder) với tay lên đèn trần (ceiling fixture).',
              translation:
                'Một công nhân đang đứng trên thang để điều chỉnh thiết bị đèn trần.',
              paraphrases: [
                { source: 'ceiling fixture', target: 'overhead light', meaning: 'đèn lắp trần' },
                { source: 'adjust', target: 'inspect / repair', meaning: 'điều chỉnh / sửa chữa' },
              ],
              cachedAt: Date.now(),
            },
          },
        ],
      },

      /* ==================== PART 2 (4 questions — ONLY A, B, C!) ==================== */
      {
        id: 'mock-g-p2-1',
        part: 2,
        passageTitle: 'Part 2 — Question 7',
        audioScript: [
          { id: 'p2-1-q', speaker: 'Question', gender: 'female', accent: 'US', text: 'When will the quarterly budget report be finalized?' },
          { id: 'p2-1-a', speaker: 'Response A', gender: 'male', accent: 'US', text: 'A. Yes, it was quite a large budget.' },
          { id: 'p2-1-b', speaker: 'Response B', gender: 'male', accent: 'US', text: 'B. Ask Hannah — she is compiling the last figures.' },
          { id: 'p2-1-c', speaker: 'Response C', gender: 'male', accent: 'US', text: 'C. On the third floor near accounting.' },
        ],
        questions: [
          {
            id: 'mock-q-3',
            number: 7,
            text: 'When will the quarterly budget report be finalized?',
            options: {
              A: 'Yes, it was quite a large budget.',
              B: 'Ask Hannah — she is compiling the last figures.',
              C: 'On the third floor near accounting.',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Bẫy đồng âm/Phát âm',
              trapAnalysis:
                '(A) dính 2 bẫy kinh điển: câu hỏi Wh- ("When") không trả lời "Yes", lại còn lặp lại từ "budget". (C) trả lời nơi chốn (Where) thay vì thời gian.',
              formulaAndTips:
                'Mốc 800+ Part 2: Đáp án đúng thường là câu trả lời gián tiếp chỉ sang người nắm thông tin ("Ask Hannah...").',
              translation:
                'Khi nào báo cáo ngân sách quý sẽ hoàn tất? — Hỏi Hannah đi, cô ấy đang tổng hợp các số liệu cuối cùng.',
              paraphrases: [
                { source: 'be finalized', target: 'compiling the last figures', meaning: 'hoàn thiện số liệu cuối' },
              ],
              cachedAt: Date.now(),
            },
          },
        ],
      },
      {
        id: 'mock-g-p2-2',
        part: 2,
        passageTitle: 'Part 2 — Question 8',
        audioScript: [
          { id: 'p2-2-q', speaker: 'Question', gender: 'male', accent: 'AU', text: 'Wouldn\'t it be faster to take the express train to the airport?' },
          { id: 'p2-2-a', speaker: 'Response A', gender: 'female', accent: 'CA', text: 'A. The training session starts at nine.' },
          { id: 'p2-2-b', speaker: 'Response B', gender: 'female', accent: 'CA', text: 'B. Actually, the rail line is closed for track repairs today.' },
          { id: 'p2-2-c', speaker: 'Response C', gender: 'female', accent: 'CA', text: 'C. I packed two suitcases.' },
        ],
        questions: [
          {
            id: 'mock-q-4',
            number: 8,
            text: "Wouldn't it be faster to take the express train to the airport?",
            options: {
              A: 'The training session starts at nine.',
              B: 'Actually, the rail line is closed for track repairs today.',
              C: 'I packed two suitcases.',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Bẫy đồng âm/Phát âm',
              trapAnalysis:
                '(A) là bẫy đồng âm/từ gần giống kinh điển: "train" (tàu hỏa) vs "training" (đào tạo). (C) đánh lạc hướng bằng từ liên quan chủ đề sân bay ("suitcases").',
              formulaAndTips:
                'Với câu hỏi gợi ý phủ định ("Wouldn\'t it be...?"), đáp án hay bắt đầu bằng "Actually..." để đưa ra trở ngại thực tế.',
              translation:
                'Đi tàu tốc hành ra sân bay chẳng phải nhanh hơn sao? — Thực ra hôm nay tuyến đường sắt đóng cửa để sửa ray rồi.',
              paraphrases: [
                { source: 'express train', target: 'rail line', meaning: 'tuyến tàu hỏa / đường sắt' },
              ],
              cachedAt: Date.now(),
            },
          },
        ],
      },
      {
        id: 'mock-g-p2-3',
        part: 2,
        passageTitle: 'Part 2 — Question 9',
        audioScript: [
          { id: 'p2-3-q', speaker: 'Question', gender: 'female', accent: 'UK', text: 'Should we order the catering from Bistro Fresh or Green Leaf Kitchen?' },
          { id: 'p2-3-a', speaker: 'Response A', gender: 'male', accent: 'US', text: 'A. Either one is fine as long as they offer vegetarian dishes.' },
          { id: 'p2-3-b', speaker: 'Response B', gender: 'male', accent: 'US', text: 'B. Yes, I placed the order yesterday.' },
          { id: 'p2-3-c', speaker: 'Response C', gender: 'male', accent: 'US', text: 'C. In the kitchen behind the conference hall.' },
        ],
        questions: [
          {
            id: 'mock-q-5',
            number: 9,
            text: 'Should we order the catering from Bistro Fresh or Green Leaf Kitchen?',
            options: {
              A: 'Either one is fine as long as they offer vegetarian dishes.',
              B: 'Yes, I placed the order yesterday.',
              C: 'In the kitchen behind the conference hall.',
            },
            correctAnswer: 'A',
            explanation: {
              errorTag: 'Bẫy đồng âm/Phát âm',
              trapAnalysis:
                'Câu hỏi lựa chọn (A or B) KHÔNG trả lời bằng Yes/No nên loại (B); (C) lặp từ "kitchen" là bẫy.',
              formulaAndTips:
                'Câu hỏi "A or B" rất hay chọn đáp án "Either one is fine" / "Neither" kèm điều kiện.',
              translation:
                'Chúng ta nên đặt tiệc từ Bistro Fresh hay Green Leaf Kitchen? — Bên nào cũng được miễn là có món chay.',
              paraphrases: [],
              cachedAt: Date.now(),
            },
          },
        ],
      },
      {
        id: 'mock-g-p2-4',
        part: 2,
        passageTitle: 'Part 2 — Question 10',
        audioScript: [
          { id: 'p2-4-q', speaker: 'Question', gender: 'male', accent: 'CA', text: 'Why hasn\'t the client signed the revised lease yet?' },
          { id: 'p2-4-a', speaker: 'Response A', gender: 'female', accent: 'US', text: 'A. At the reception desk downstairs.' },
          { id: 'p2-4-b', speaker: 'Response B', gender: 'female', accent: 'US', text: 'B. Their legal department is still reviewing the insurance clause.' },
          { id: 'p2-4-c', speaker: 'Response C', gender: 'female', accent: 'US', text: 'C. It was a very clear sign.' },
        ],
        questions: [
          {
            id: 'mock-q-6',
            number: 10,
            text: "Why hasn't the client signed the revised lease yet?",
            options: {
              A: 'At the reception desk downstairs.',
              B: 'Their legal department is still reviewing the insurance clause.',
              C: 'It was a very clear sign.',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Bẫy đồng âm/Phát âm',
              trapAnalysis:
                '(C) bẫy từ đa nghĩa/đồng âm: động từ "signed" (ký) bị lặp thành danh từ "sign" (biển báo/dấu hiệu).',
              formulaAndTips:
                'Câu hỏi "Why..." ở TOEIC 800+ thường bỏ luôn chữ "Because" ở đầu câu trả lời — cứ chọn câu nêu nguyên nhân trực tiếp.',
              translation:
                'Sao khách hàng vẫn chưa ký hợp đồng thuê đã sửa đổi? — Bộ phận pháp lý của họ vẫn đang xem xét điều khoản bảo hiểm.',
              paraphrases: [],
              cachedAt: Date.now(),
            },
          },
        ],
      },

      /* ==================== PART 3 (1 Conversation with Graphic, 3 questions) ==================== */
      {
        id: 'mock-g-p3-1',
        part: 3,
        passageTitle: 'Part 3 — Conversation with Graphic (Questions 32–34)',
        passages: [
          {
            label: 'Venue Package Table',
            content: `### Meridian Conference Center — Workshop Packages

| Package | Max Capacity | Equipment Included | Rate |
| :--- | :---: | :--- | :---: |
| **Standard** | 40 guests | Projector & Screen | $650 |
| **Executive** | 75 guests | Projector, Wireless Mics, Live Recording | $950 |
| **Premier** | 120 guests | Full AV Suite & On-site Technician | $1,400 |
| **Summit** | 200 guests | Auditorium Stage & Simultaneous Translation | $2,200 |`,
          },
        ],
        audioScript: [
          {
            id: 'p3-1-1',
            speaker: 'Woman',
            gender: 'female',
            accent: 'US',
            text: 'Hi David, I\'m finalizing our venue booking with the Meridian Conference Center for next month\'s regional sales seminar.',
          },
          {
            id: 'p3-1-2',
            speaker: 'Man',
            gender: 'male',
            accent: 'UK',
            text: 'Great. How many registrations have we received so far? Originally we expected about sixty people.',
          },
          {
            id: 'p3-1-3',
            speaker: 'Woman',
            gender: 'female',
            accent: 'US',
            text: 'Actually, ninety-five branch managers signed up as of this morning, and our vice president requested live video recording with an on-site technician just in case.',
          },
          {
            id: 'p3-1-4',
            speaker: 'Man',
            gender: 'male',
            accent: 'UK',
            text: 'In that case, the Executive option won\'t fit everyone. Let\'s move up one tier. Also, could you ask the venue manager if they can waive the setup fee since we hosted our awards dinner there last year?',
          },
          {
            id: 'p3-1-5',
            speaker: 'Woman',
            gender: 'female',
            accent: 'US',
            text: 'Good idea. I\'ll email her right after lunch and copy you on the message.',
          },
        ],
        questions: [
          {
            id: 'mock-q-7',
            number: 32,
            text: 'What event are the speakers planning?',
            options: {
              A: 'An annual awards dinner',
              B: 'A regional sales seminar',
              C: 'A shareholder meeting',
              D: 'A product launch exhibition',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Suy luận (Inference)',
              trapAnalysis:
                '(A) "awards dinner" là sự kiện năm ngoái họ từng tổ chức ở đây, không phải sự kiện tháng tới.',
              formulaAndTips: 'Câu 1 Part 3 thường nằm ngay 1–2 lượt thoại mở đầu.',
              translation: 'Người phụ nữ nói cô đang chốt đặt địa điểm cho "next month\'s regional sales seminar".',
              paraphrases: [],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'mock-q-8',
            number: 33,
            text: 'Look at the graphic. How much will the speakers most likely pay for the package?',
            options: {
              A: '$650',
              B: '$950',
              C: '$1,400',
              D: '$2,200',
            },
            correctAnswer: 'C',
            explanation: {
              errorTag: 'Liên kết đa đoạn',
              trapAnalysis:
                '(B) là bẫy số cũ (ban đầu dự kiến 60 người dùng gói Executive $950), nhưng thực tế có 95 người đăng ký và cần kỹ thuật viên tại chỗ → nâng lên 1 bậc là gói Premier ($1,400).',
              formulaAndTips: 'Câu hỏi Graphic luôn cần ghép thông tin trong lời thoại ("95 managers", "move up one tier") với cột Rate trên bảng.',
              translation: 'Với 95 người tham dự và yêu cầu kỹ thuật viên trực tiếp, gói Premier sức chứa 120 khách có giá $1,400.',
              paraphrases: [
                { source: 'move up one tier', target: 'Premier package (120 guests)', meaning: 'nâng lên một gói cao hơn' },
              ],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'mock-q-9',
            number: 34,
            text: 'What will the woman probably do after lunch?',
            options: {
              A: 'Send a request to the venue manager',
              B: 'Confirm the catering menu',
              C: 'Meet with the vice president',
              D: 'Tour the auditorium stage',
            },
            correctAnswer: 'A',
            explanation: {
              errorTag: 'Từ vựng & Collocation',
              trapAnalysis: 'Hành động cuối cùng của người phụ nữ là gửi email cho quản lý địa điểm xin miễn phí setup.',
              formulaAndTips: 'Câu cuối Part 3 luôn bám sát lượt thoại cuối cùng.',
              translation: 'Cô ấy nói: "I\'ll email her right after lunch" (hỏi quản lý miễn phí lắp đặt).',
              paraphrases: [
                { source: 'email her to ask if they can waive the fee', target: 'send a request to the venue manager', meaning: 'gửi yêu cầu tới quản lý địa điểm' },
              ],
              cachedAt: Date.now(),
            },
          },
        ],
      },

      /* ==================== PART 4 (1 Short Talk, 3 questions) ==================== */
      {
        id: 'mock-g-p4-1',
        part: 4,
        passageTitle: 'Part 4 — Recorded Announcement (Questions 71–73)',
        audioScript: [
          {
            id: 'p4-1-1',
            speaker: 'Announcer',
            gender: 'male',
            accent: 'AU',
            text: 'Attention all Westfield Electronics employees. Please be aware that our IT department will be upgrading the building\'s main Wi-Fi servers this Friday evening starting at 6:00 P.M.',
          },
          {
            id: 'p4-1-2',
            speaker: 'Announcer',
            gender: 'male',
            accent: 'AU',
            text: 'During the four-hour maintenance window, wireless access and cloud storage will be temporarily unavailable throughout the campus. However, wired desktop computers in the customer support center will remain operational.',
          },
          {
            id: 'p4-1-3',
            speaker: 'Announcer',
            gender: 'male',
            accent: 'AU',
            text: 'Before leaving the office on Friday, please remember to save all local files and completely shut down your laptops. If you have any urgent weekend deadlines that require remote access, submit a temporary VPN request on the company portal by noon Thursday.',
          },
        ],
        questions: [
          {
            id: 'mock-q-10',
            number: 71,
            text: 'What is the main purpose of the announcement?',
            options: {
              A: 'To introduce a new IT department director',
              B: 'To inform staff of a scheduled network upgrade',
              C: 'To explain how to install new laptop software',
              D: 'To announce extended weekend office hours',
            },
            correctAnswer: 'B',
          },
          {
            id: 'mock-q-11',
            number: 72,
            text: 'According to the speaker, what will NOT be affected during the maintenance?',
            options: {
              A: 'Building-wide Wi-Fi service',
              B: 'Cloud storage folders',
              C: 'Wired computers in customer support',
              D: 'Remote portal logins',
            },
            correctAnswer: 'C',
          },
          {
            id: 'mock-q-12',
            number: 73,
            text: 'What should employees with urgent weekend work do by Thursday at noon?',
            options: {
              A: 'Back up files on an external drive',
              B: 'Request temporary VPN access online',
              C: 'Relocate to the customer support wing',
              D: 'Turn off desktop monitors early',
            },
            correctAnswer: 'B',
          },
        ],
      },

      /* ==================== PART 5 (6 questions — 800+ Grammar & Vocab Traps) ==================== */
      {
        id: 'mock-g-p5-1',
        part: 5,
        passageTitle: 'Part 5 — Incomplete Sentences',
        questions: [
          {
            id: 'mock-q-13',
            number: 101,
            text: 'All expense reimbursement claims must be submitted with _______ receipts within ten business days of travel.',
            options: {
              A: 'item',
              B: 'itemize',
              C: 'itemized',
              D: 'itemization',
            },
            correctAnswer: 'C',
            explanation: {
              errorTag: 'Word Form',
              trapAnalysis:
                'Chỗ trống đứng giữa giới từ "with" và danh từ số nhiều "receipts" → cần một Tính từ bổ nghĩa cho "receipts". Phân từ quá khứ "itemized" (được liệt kê chi tiết từng khoản) đóng vai trò tính từ.',
              formulaAndTips:
                'Nhìn 4 đáp án cùng gốc từ "item-" → chốt trong 5 giây: [Giới từ + _____ + Danh từ] → điền Tính từ (itemized receipts = hóa đơn kê chi tiết).',
              translation:
                'Mọi yêu cầu hoàn trả chi phí phải được nộp kèm hóa đơn kê chi tiết trong vòng 10 ngày làm việc sau chuyến công tác.',
              paraphrases: [
                { source: 'expense reimbursement', target: 'pay back travel costs', meaning: 'hoàn trả chi phí' },
              ],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'mock-q-14',
            number: 102,
            text: '_______ the unexpected surge in raw material prices, Apex Manufacturing maintained its profit margin last quarter.',
            options: {
              A: 'Although',
              B: 'Despite',
              C: 'Whereas',
              D: 'Even though',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Giới từ & Liên từ',
              trapAnalysis:
                'Phía sau chỗ trống là cụm danh từ "the unexpected surge in raw material prices" (KHÔNG có động từ chia thì), nên loại ngay 3 liên từ mệnh đề (A), (C), (D).',
              formulaAndTips:
                'Bẫy kinh điển ETS: Despite / In spite of + Cụm danh từ; Although / Even though / Whereas + Mệnh đề (S + V).',
              translation:
                'Mặc dù giá nguyên vật liệu thô tăng đột biến ngoài dự kiến, Apex Manufacturing vẫn duy trì được biên lợi nhuận quý trước.',
              paraphrases: [
                { source: 'unexpected surge', target: 'sudden sharp increase', meaning: 'sự tăng vọt bất ngờ' },
              ],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'mock-q-15',
            number: 103,
            text: 'The new logistics platform enables dispatchers to monitor shipment routes much more _______ than before.',
            options: {
              A: 'accurate',
              B: 'accuracy',
              C: 'accurately',
              D: 'accuracies',
            },
            correctAnswer: 'C',
            explanation: {
              errorTag: 'Word Form',
              trapAnalysis:
                'Động từ thường "monitor" + tân ngữ "shipment routes" đã đủ ý → cần Trạng từ bổ nghĩa cho hành động giám sát ("monitor ... more accurately").',
              formulaAndTips: 'S + V thường + O + more + [Adv] + than.',
              translation:
                'Nền tảng logistics mới cho phép điều phối viên giám sát tuyến giao hàng chính xác hơn nhiều so với trước đây.',
              paraphrases: [],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'mock-q-16',
            number: 104,
            text: 'Suppliers wishing to bid on the municipal contract must strictly _______ with all workplace safety standards.',
            options: {
              A: 'adhere',
              B: 'comply',
              C: 'conform',
              D: 'observe',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Từ vựng & Collocation',
              trapAnalysis:
                'Cả 4 từ đều mang nghĩa "tuân thủ", nhưng đi với giới từ "with" ở phía sau chỉ có "comply with" ("adhere to", "conform to", "observe + N" không có giới từ).',
              formulaAndTips:
                'Collocation vàng 800+: comply WITH = abide BY = adhere TO = conform TO = observe + N (tuân thủ quy định).',
              translation:
                'Các nhà cung cấp muốn đấu thầu hợp đồng thành phố phải tuân thủ nghiêm ngặt mọi tiêu chuẩn an toàn lao động.',
              paraphrases: [
                { source: 'comply with standards', target: 'follow safety rules', meaning: 'tuân thủ tiêu chuẩn' },
              ],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'mock-q-17',
            number: 105,
            text: '_______ the revised architectural blueprints are approved by the city inspector, construction on the annex can begin immediately.',
            options: {
              A: 'Once',
              B: 'During',
              C: 'Prior to',
              D: 'Regarding',
            },
            correctAnswer: 'A',
            explanation: {
              errorTag: 'Giới từ & Liên từ',
              trapAnalysis:
                'Sau chỗ trống là một mệnh đề đầy đủ "the revised architectural blueprints are approved..." → chỉ có liên từ "Once" (một khi) đi được với mệnh đề. (B), (C), (D) đều là giới từ.',
              formulaAndTips: 'Once + S + V (một khi...) = liên từ thời gian siêu hay thi trong TOEIC 800+.',
              translation:
                'Một khi bản vẽ kiến trúc sửa đổi được thanh tra thành phố phê duyệt, việc thi công khu nhà phụ có thể bắt đầu ngay lập tức.',
              paraphrases: [],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'mock-q-18',
            number: 106,
            text: 'Ms. Tanaka was praised by the executive committee for her _______ approach to resolving supply chain bottlenecks.',
            options: {
              A: 'proactive',
              B: 'vacant',
              C: 'expired',
              D: 'hesitant',
            },
            correctAnswer: 'A',
            explanation: {
              errorTag: 'Từ vựng & Collocation',
              trapAnalysis:
                'Ngữ cảnh mang nghĩa tích cực ("was praised" — được khen ngợi) → loại (B) trống, (C) hết hạn, (D) do dự. Chọn "proactive" (chủ động).',
              formulaAndTips: 'Đọc nhanh sắc thái câu (praised = tích cực) để loại ngay các tính từ tiêu cực/lệch nghĩa.',
              translation:
                'Bà Tanaka được ban điều hành khen ngợi vì cách tiếp cận chủ động trong việc giải quyết các nút thắt chuỗi cung ứng.',
              paraphrases: [
                { source: 'resolving bottlenecks', target: 'eliminating operational delays', meaning: 'giải quyết nút thắt vận hành' },
              ],
              cachedAt: Date.now(),
            },
          },
        ],
      },

      /* ==================== PART 6 (1 Passage, 4 questions including Sentence Insertion) ==================== */
      {
        id: 'mock-g-p6-1',
        part: 6,
        passageTitle: 'Part 6 — Internal Memo (Questions 131–134)',
        passages: [
          {
            label: 'Internal Memo',
            content: `**MEMORANDUM**

**To:** All Northbridge Consulting Staff
**From:** Facilities Operations Team
**Date:** October 14
**Subject:** Parking Garage Renovation

Beginning Monday, October 21, levels B2 and B3 of the main parking garage will be closed for concrete resurfacing and lighting upgrades. This project is expected to **[131]** approximately three weeks, concluding on November 11.

During this period, parking spaces on level B1 will be reserved **[132]** for visiting clients and company fleet vehicles. **[133]** Passes may be picked up from the ground-floor security desk starting this Thursday upon presentation of your staff ID.

We appreciate your patience as we work to modernize our facilities. **[134]**, please allow an extra ten minutes for your morning commute while the shuttle service operates.`,
          },
        ],
        questions: [
          {
            id: 'mock-q-19',
            number: 131,
            text: 'Select the best word for blank [131].',
            options: {
              A: 'last',
              B: 'lasted',
              C: 'lasting',
              D: 'lasts',
            },
            correctAnswer: 'A',
            explanation: {
              errorTag: 'Thì & Chia động từ',
              trapAnalysis: 'Cấu trúc "is expected to + V nguyên mẫu" → chọn "last" (kéo dài).',
              formulaAndTips: 'be expected to + V-infinitive.',
              translation: 'Dự án này dự kiến sẽ kéo dài khoảng ba tuần.',
              paraphrases: [],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'mock-q-20',
            number: 132,
            text: 'Select the best word for blank [132].',
            options: {
              A: 'exclusive',
              B: 'exclusively',
              C: 'exclusivity',
              D: 'exclude',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Word Form',
              trapAnalysis: 'Cấu trúc bị động "will be reserved + [Adv] + for..." → cần Trạng từ bổ nghĩa cho động từ "reserved".',
              formulaAndTips: 'be + V3 + [Adv] + giới từ → exclusively (dành riêng độc quyền).',
              translation: 'Các chỗ đỗ xe ở tầng B1 sẽ được dành riêng cho khách hàng đến thăm và xe công vụ.',
              paraphrases: [],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'mock-q-21',
            number: 133,
            text: 'Select the best sentence for blank [133].',
            options: {
              A: 'The cafeteria will also offer an expanded breakfast menu next month.',
              B: 'Employees who commute by car will receive complimentary passes for the Oak Street Garage.',
              C: 'Construction workers completed the lighting installation ahead of schedule.',
              D: 'Annual parking fees were adjusted slightly earlier this year.',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Liên kết đa đoạn',
              trapAnalysis:
                'Câu đứng ngay sau [133] bắt đầu bằng "Passes may be picked up..." → câu chèn vào BẮT BUỘC phải giới thiệu danh từ "passes" cho nhân viên.',
              formulaAndTips:
                'Mẹo Sentence Insertion Part 6: Soi danh từ lặp/đại từ ở câu liền sau ("Passes" ← "complimentary passes").',
              translation:
                'Nhân viên đi làm bằng ô tô sẽ nhận được thẻ đỗ xe miễn phí tại nhà xe Oak Street.',
              paraphrases: [
                { source: 'complimentary passes', target: 'free parking permits', meaning: 'thẻ đỗ xe miễn phí' },
              ],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'mock-q-22',
            number: 134,
            text: 'Select the best transition for blank [134].',
            options: {
              A: 'In the meantime',
              B: 'Otherwise',
              C: 'Nevertheless',
              D: 'For instance',
            },
            correctAnswer: 'A',
            explanation: {
              errorTag: 'Giới từ & Liên từ',
              trapAnalysis:
                'Câu nhắc nhân viên trong thời gian chờ nâng cấp hãy đi làm sớm hơn 10 phút → chọn "In the meantime" (Trong thời gian đó).',
              formulaAndTips: 'In the meantime = Meanwhile (trong thời gian chờ đợi / tạm thời).',
              translation: 'Trong thời gian đó, vui lòng cộng thêm 10 phút cho chặng đường đi làm buổi sáng.',
              paraphrases: [],
              cachedAt: Date.now(),
            },
          },
        ],
      },

      /* ==================== PART 7 — Single Passage (3 questions + [1][2][3][4] insertion) ==================== */
      {
        id: 'mock-g-p7-1',
        part: 7,
        passageTitle: 'Part 7 — Single Passage: Notice (Questions 147–149)',
        passages: [
          {
            label: 'Public Notice',
            content: `## HARBORVIEW PUBLIC LIBRARY — DIGITAL ARCHIVE LAUNCH

Starting **November 1**, Harborview Public Library cardholders will gain complimentary access to our newly digitized **Regional Business & Newspaper Archive**, featuring over 120 years of local trade journals, historic maps, and municipal directories. — **[1]** —

To explore the archive remotely, log in at \`www.harborviewlibrary.org/archive\` using your 12-digit library card number and PIN. — **[2]** — Cardholders whose accounts have been inactive for more than twenty-four months must visit any branch circulation desk with photo identification to reactivate online privileges. — **[3]** —

On **Saturday, November 9, from 10:00 A.M. to 11:30 A.M.**, lead archivist **Claire Bennett** will host an introductory workshop in the Main Branch Learning Lab demonstrating advanced keyword filtering and citation export tools. — **[4]** — Seating is capped at 30 participants; please register at the reference desk or online by November 6.

*Note: Printing high-resolution scans on-site costs $0.25 per page, though downloading PDF copies to a personal USB drive is completely free.*`,
          },
        ],
        questions: [
          {
            id: 'mock-q-23',
            number: 147,
            text: 'Who must visit a library branch in person before using the archive remotely?',
            options: {
              A: 'Anyone who wants to download PDF copies',
              B: 'Patrons whose cards have been unused for over two years',
              C: 'Residents who wish to attend Claire Bennett\'s workshop',
              D: 'Researchers requesting high-resolution printed maps',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Từ vựng & Collocation',
              trapAnalysis:
                'Đoạn 2 ghi: "accounts have been inactive for more than twenty-four months must visit any branch..." — Paraphrase chuẩn ETS: "twenty-four months" = "two years", "inactive" = "unused".',
              formulaAndTips: 'Scan từ khóa "visit ... in person" / "remotely" rồi đối chiếu con số quy đổi tháng ↔ năm.',
              translation: 'Những bạn đọc có thẻ không sử dụng quá hai năm (24 tháng) phải đến trực tiếp chi nhánh để kích hoạt lại.',
              paraphrases: [
                { source: 'inactive for more than twenty-four months', target: 'unused for over two years', meaning: 'không hoạt động quá 2 năm' },
              ],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'mock-q-24',
            number: 148,
            text: 'In which of the positions marked [1], [2], [3], and [4] does the following sentence best belong?\n\n"These materials were previously available only on microfilm inside the Main Branch reading room."',
            options: {
              A: '[1]',
              B: '[2]',
              C: '[3]',
              D: '[4]',
            },
            correctAnswer: 'A',
            explanation: {
              errorTag: 'Liên kết đa đoạn',
              trapAnalysis:
                'Cụm "These materials" (những tài liệu này) nhắc trực tiếp đến "local trade journals, historic maps, and municipal directories" vừa được liệt kê ngay trước vị trí [1].',
              formulaAndTips: 'Bắt ngay đại từ chỉ định "These materials" → tìm câu đứng ngay trước có danh sách tài liệu số nhiều.',
              translation: 'Những tài liệu này trước đây chỉ có sẵn trên vi phim tại phòng đọc Chi nhánh Chính.',
              paraphrases: [],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'mock-q-25',
            number: 149,
            text: 'What is indicated about downloading scans to a USB drive?',
            options: {
              A: 'It requires attending the November 9 workshop first.',
              B: 'It is limited to ten pages per visit.',
              C: 'There is no fee for this service.',
              D: 'It costs $0.25 per document.',
            },
            correctAnswer: 'C',
            explanation: {
              errorTag: 'Suy luận (Inference)',
              trapAnalysis:
                'Bẫy dòng Footnote (*Note*) cuối bài: in ấn mới tốn $0.25/trang, còn tải PDF về USB cá nhân thì "completely free" (= no fee).',
              formulaAndTips: 'Luôn kiểm tra dòng *Note* cuối bài đọc Part 7!',
              translation: 'Việc tải bản sao PDF về ổ USB cá nhân là hoàn toàn miễn phí.',
              paraphrases: [
                { source: 'completely free', target: 'no fee for this service', meaning: 'hoàn toàn miễn phí' },
              ],
              cachedAt: Date.now(),
            },
          },
        ],
      },

      /* ==================== PART 7 — Double Passage (Table + Email, 4 questions with Cross-ref & NOT) ==================== */
      {
        id: 'mock-g-p7-2',
        part: 7,
        passageTitle: 'Part 7 — Double Passage: Vendor Catalog & Email (Questions 176–179)',
        passages: [
          {
            label: 'Document 1: Catering Price List',
            content: `## VERDANT KITCHEN — CORPORATE CATERING MENU

All packages require a **minimum of 20 guests** and include biodegradable plates, napkins, and setup.

| Package Code | Menu Highlights | Price per Guest | Advance Notice |
| :--- | :--- | :---: | :---: |
| **VK-101** | Artisan Sandwiches, Seasonal Salad, Fruit Platter | $18 | 48 hours |
| **VK-204** | Grilled Salmon, Roasted Vegetables, Wild Rice, Dessert | $32 | 72 hours |
| **VK-308** | Mediterranean Mezze, Herb Chicken, Baklava Tray | $26 | 48 hours |
| **VK-410** | Plant-Based Curry Bowl, Flatbread, Mango Sorbet (100% Vegan) | $24 | 72 hours |

**Delivery Policy:** Free delivery within 10 miles of downtown. Orders exceeding **$1,000** automatically receive a **10% corporate loyalty discount** and complimentary iced coffee urns.`,
          },
          {
            label: 'Document 2: Client E-mail',
            content: `**From:** Daniel Cho <d.cho@solsticearchitects.com>
**To:** Orders Desk <orders@verdantkitchen.com>
**Date:** Tuesday, May 5, 9:15 A.M.
**Subject:** Catering Inquiry — Client Design Showcase (May 12)

Hello Verdant Kitchen Team,

Solstice Architects is hosting our Spring Design Showcase next Tuesday, **May 12**, at our downtown studio (3 miles from your main kitchen). We are expecting **45 guests** in total.

After polling our clients, we would like to order your **Mediterranean Mezze** package for the group. However, six attendees follow a strictly vegan diet, so could we substitute six portions from your **VK-410** menu at no extra administrative charge? Please confirm whether the total order still qualifies for your bulk-order discount.

Additionally, we will need setup completed by **11:45 A.M.** sharp, as the keynote presentation starts at noon. Please send an itemized quotation to this email address so our finance director can issue payment by Friday.

Best regards,
**Daniel Cho**
Office Operations Coordinator, Solstice Architects`,
          },
        ],
        questions: [
          {
            id: 'mock-q-26',
            number: 176,
            text: 'What is the base per-guest price of the main package Mr. Cho wants to order?',
            options: {
              A: '$18',
              B: '$24',
              C: '$26',
              D: '$32',
            },
            correctAnswer: 'C',
            explanation: {
              errorTag: 'Liên kết đa đoạn',
              trapAnalysis:
                'Câu hỏi liên kết chéo: Email (Doc 2) chọn gói "Mediterranean Mezze" → quay lại Bảng (Doc 1) tra mã VK-308 → giá $26/khách. (B) $24 là giá của 6 suất thay thế VK-410.',
              formulaAndTips: 'Đoạn kép luôn có câu nối tên gói ở Email sang cột Giá ở Bảng!',
              translation: 'Gói Mediterranean Mezze (VK-308) có đơn giá gốc là $26 mỗi khách.',
              paraphrases: [],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'mock-q-27',
            number: 177,
            text: 'Why will Solstice Architects receive complimentary iced coffee urns?',
            options: {
              A: 'Their studio is located less than 10 miles from downtown.',
              B: 'They placed the order more than 72 hours in advance.',
              C: 'Their total catering cost exceeds $1,000.',
              D: 'They agreed to pay before the Friday deadline.',
            },
            correctAnswer: 'C',
            explanation: {
              errorTag: 'Liên kết đa đoạn',
              trapAnalysis:
                'Tính nhẩm nhanh liên kết 2 đoạn: 39 suất × $26 ($1,014) + 6 suất × $24 ($144) = $1,158 > $1,000. Theo Delivery Policy ở Doc 1, đơn trên $1,000 được giảm 10% VÀ tặng bình cà phê đá miễn phí.',
              formulaAndTips: 'Khoảng cách < 10 dặm chỉ giúp miễn phí giao hàng (bẫy A), còn điều kiện tặng cà phê là hóa đơn > $1,000.',
              translation: 'Tổng giá trị đơn hàng vượt quá $1,000 nên tự động nhận ưu đãi giảm 10% và tặng cà phê đá.',
              paraphrases: [
                { source: 'orders exceeding $1,000', target: 'bulk-order discount', meaning: 'đơn hàng vượt mốc nhận chiết khấu số lượng lớn' },
              ],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'mock-q-28',
            number: 178,
            text: 'What is NOT mentioned about the Spring Design Showcase?',
            options: {
              A: 'It will be held at Solstice Architects\' downtown studio.',
              B: 'A keynote presentation begins at 12:00 P.M.',
              C: 'Some guests have specific dietary requirements.',
              D: 'Parking vouchers will be distributed to attendees.',
            },
            correctAnswer: 'D',
            explanation: {
              errorTag: 'Câu hỏi NOT/TRUE',
              trapAnalysis:
                '(A) downtown studio, (B) keynote starts at noon, (C) 6 attendees follow a vegan diet đều xuất hiện rõ ràng trong Email. Chỉ (D) phiếu đỗ xe không hề được nhắc tới.',
              formulaAndTips: 'Làm câu NOT cuối cùng trong nhóm: loại 3 đáp án có thật trong bài bằng Strikethrough (chuột phải).',
              translation: 'Phiếu gửi xe cho khách tham dự không được đề cập trong cả hai văn bản.',
              paraphrases: [
                { source: 'follow a strictly vegan diet', target: 'specific dietary requirements', meaning: 'yêu cầu ăn kiêng đặc biệt' },
              ],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'mock-q-29',
            number: 179,
            text: 'What does Mr. Cho ask Verdant Kitchen to send?',
            options: {
              A: 'A sample platter of Mediterranean dishes',
              B: 'A detailed price breakdown',
              C: 'Proof of biodegradable certification',
              D: 'A revised delivery route map',
            },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Từ vựng & Collocation',
              trapAnalysis: 'Đoạn cuối Email: "Please send an itemized quotation" = "a detailed price breakdown" (bảng báo giá chi tiết).',
              formulaAndTips: 'Paraphrase kinh điển ETS: itemized quotation = detailed price breakdown.',
              translation: 'Ông Cho yêu cầu gửi bảng báo giá chi tiết từng mục để giám đốc tài chính thanh toán trước thứ Sáu.',
              paraphrases: [
                { source: 'itemized quotation', target: 'detailed price breakdown', meaning: 'bảng báo giá chi tiết' },
              ],
              cachedAt: Date.now(),
            },
          },
        ],
      },
    ],
  },
  {
    id: 'offline-speed-drill-p5-800',
    title: 'Speed Drill Part 5 — Bẫy Ngữ pháp & Từ vựng 800+ (10 câu)',
    description:
      'Bài tập tốc độ cao chuẩn Giai đoạn 1 & 3 (mục tiêu ≤ 20 giây/câu, cảnh báo vàng ở 30 giây). Rất phù hợp cho chế độ Micro-session 10 phút hoặc Practice Mode.',
    sourceType: 'offline',
    category: 'practice',
    createdAt: new Date('2026-12-05T08:00:00Z').getTime(),
    parts: [5],
    durationMinutes: 4,
    groups: [
      {
        id: 'drill-g-p5-1',
        part: 5,
        passageTitle: 'Part 5 — 800+ Speed Drill',
        questions: [
          {
            id: 'drill-q-1',
            number: 101,
            text: 'The newly hired regional director was _______ recommended by several former clients.',
            options: { A: 'high', B: 'highly', C: 'height', D: 'higher' },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Word Form',
              trapAnalysis: 'Trước phân từ quá khứ "recommended" cần Trạng từ chỉ mức độ → "highly recommended" (rất được đề cử).',
              formulaAndTips: 'Collocation chuẩn: highly recommended / highly qualified / highly confidential.',
              translation: 'Giám đốc khu vực mới tuyển được nhiều khách hàng cũ đánh giá và giới thiệu rất cao.',
              paraphrases: [],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'drill-q-2',
            number: 102,
            text: '_______ notifying the human resources department, employees may not take more than five consecutive vacation days.',
            options: { A: 'Unless', B: 'Without', C: 'Except', D: 'Despite' },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Giới từ & Liên từ',
              trapAnalysis: 'Sau chỗ trống là V-ing ("notifying") mang nghĩa "nếu không thông báo trước" → chọn giới từ "Without".',
              formulaAndTips: 'Without + V-ing = Nếu không làm gì đó.',
              translation: 'Nếu không thông báo cho phòng nhân sự, nhân viên không được nghỉ phép quá 5 ngày liên tiếp.',
              paraphrases: [],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'drill-q-3',
            number: 103,
            text: 'All software licenses purchased before June 30 remain _______ for complimentary technical upgrades through next year.',
            options: { A: 'eligibility', B: 'eligibly', C: 'eligible', D: 'ineligibility' },
            correctAnswer: 'C',
            explanation: {
              errorTag: 'Word Form',
              trapAnalysis: 'Động từ nối "remain" + Tính từ ("remain eligible for..." = vẫn đủ điều kiện nhận...).',
              formulaAndTips: 'remain / become / seem / stay + [Adj] — chốt trong 5 giây!',
              translation: 'Mọi bản quyền phần mềm mua trước ngày 30/6 vẫn đủ điều kiện nâng cấp kỹ thuật miễn phí hết năm sau.',
              paraphrases: [
                { source: 'remain eligible for', target: 'qualify for', meaning: 'đủ điều kiện nhận' },
              ],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'drill-q-4',
            number: 104,
            text: 'Please review the _______ itinerary carefully and report any scheduling conflicts to Ms. Diaz.',
            options: { A: 'attach', B: 'attaching', C: 'attached', D: 'attachment' },
            correctAnswer: 'C',
            explanation: {
              errorTag: 'Word Form',
              trapAnalysis: 'Lịch trình "được đính kèm" (mang nghĩa bị động) → dùng phân từ quá khứ "attached" trước danh từ "itinerary".',
              formulaAndTips: 'the attached file / document / itinerary / invoice.',
              translation: 'Vui lòng xem kỹ lịch trình đính kèm và báo lại mọi xung đột lịch cho cô Diaz.',
              paraphrases: [],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'drill-q-5',
            number: 105,
            text: 'Orders placed after 3:00 P.M. will be processed the following business day _______ expedited shipping is selected.',
            options: { A: 'unless', B: 'until', C: 'during', D: 'regardless of' },
            correctAnswer: 'A',
            explanation: {
              errorTag: 'Giới từ & Liên từ',
              trapAnalysis: 'Sau chỗ trống là mệnh đề "expedited shipping is selected", ngữ cảnh điều kiện phủ định ("trừ khi chọn giao hàng hỏa tốc") → chọn "unless".',
              formulaAndTips: 'Unless = If ... not (trừ khi).',
              translation: 'Các đơn đặt sau 3 giờ chiều sẽ được xử lý vào ngày làm việc kế tiếp trừ khi chọn giao hàng hỏa tốc.',
              paraphrases: [
                { source: 'expedited shipping', target: 'express delivery', meaning: 'giao hàng hỏa tốc' },
              ],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'drill-q-6',
            number: 106,
            text: 'The finance team has been working _______ to reconcile the quarterly tax filings before Friday\'s audit.',
            options: { A: 'diligence', B: 'diligent', C: 'diligently', D: 'more diligent' },
            correctAnswer: 'C',
            explanation: {
              errorTag: 'Word Form',
              trapAnalysis: 'Bổ nghĩa cho động từ "has been working" → cần Trạng từ "diligently" (chăm chỉ, cẩn trọng).',
              formulaAndTips: 'work + [Adv] (diligently / closely / efficiently).',
              translation: 'Đội ngũ tài chính đã làm việc miệt mài để đối chiếu hồ sơ thuế quý trước đợt kiểm toán thứ Sáu.',
              paraphrases: [],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'drill-q-7',
            number: 107,
            text: 'Because the main auditorium is undergoing acoustic repairs, tomorrow\'s orientation will be _______ to Conference Room C.',
            options: { A: 'relocated', B: 'replaced', C: 'resigned', D: 'retrieved' },
            correctAnswer: 'A',
            explanation: {
              errorTag: 'Từ vựng & Collocation',
              trapAnalysis: 'Di chuyển sự kiện/văn phòng sang địa điểm khác dùng "relocate to" (chuyển địa điểm).',
              formulaAndTips: 'relocate + to + [địa điểm] = move to an alternate venue.',
              translation: 'Do hội trường chính đang sửa chữa cách âm, buổi định hướng ngày mai sẽ được chuyển sang Phòng họp C.',
              paraphrases: [
                { source: 'be relocated to', target: 'be moved to an alternate room', meaning: 'được chuyển sang địa điểm khác' },
              ],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'drill-q-8',
            number: 108,
            text: '_______ to finalizing the partnership agreement, legal counsel from both firms conducted a thorough risk assessment.',
            options: { A: 'Ahead', B: 'Before', C: 'Prior', D: 'Previous' },
            correctAnswer: 'C',
            explanation: {
              errorTag: 'Giới từ & Liên từ',
              trapAnalysis: 'Đi với giới từ "to" ngay phía sau → chỉ có "Prior to" (= Before). "Ahead" đi với "of", "Before" không đi với "to", "Previous" cần trạng từ "Previously to" hoặc không dùng thế này.',
              formulaAndTips: 'Prior to + N / V-ing = Trước khi (xuất hiện cực dày trong TOEIC Part 5/6).',
              translation: 'Trước khi hoàn tất thỏa thuận hợp tác, cố vấn pháp lý hai công ty đã đánh giá rủi ro kỹ lưỡng.',
              paraphrases: [
                { source: 'prior to finalizing', target: 'before signing', meaning: 'trước khi hoàn tất / ký kết' },
              ],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'drill-q-9',
            number: 109,
            text: 'Neither the warehouse supervisor nor the shipping clerks _______ notified about the sudden change in customs regulations.',
            options: { A: 'was', B: 'were', C: 'has been', D: 'is' },
            correctAnswer: 'B',
            explanation: {
              errorTag: 'Thì & Chia động từ',
              trapAnalysis: 'Cấu trúc "Neither A nor B + V": động từ chia theo chủ ngữ gần nhất B ("the shipping clerks" — số nhiều) → chọn "were".',
              formulaAndTips: 'Either A or B / Neither A nor B / Not only A but also B → chia động từ theo B!',
              translation: 'Cả giám sát kho lẫn các nhân viên giao nhận đều chưa được thông báo về sự thay đổi đột ngột trong quy định hải quan.',
              paraphrases: [],
              cachedAt: Date.now(),
            },
          },
          {
            id: 'drill-q-10',
            number: 110,
            text: 'Customer satisfaction scores rose _______ after the company introduced 24-hour live chat support.',
            options: { A: 'substance', B: 'substantial', C: 'substantially', D: 'substantiate' },
            correctAnswer: 'C',
            explanation: {
              errorTag: 'Word Form',
              trapAnalysis: 'Nội động từ "rose" (tăng lên) cần Trạng từ bổ nghĩa mức độ → "substantially" (đáng kể).',
              formulaAndTips: 'rise / increase / grow / decline + [Adv] (substantially / sharply / significantly).',
              translation: 'Điểm hài lòng khách hàng tăng lên đáng kể sau khi công ty triển khai hỗ trợ trò chuyện trực tuyến 24 giờ.',
              paraphrases: [
                { source: 'rose substantially', target: 'increased significantly', meaning: 'tăng lên đáng kể' },
              ],
              cachedAt: Date.now(),
            },
          },
        ],
      },
    ],
  },
  ...OFFLINE_READING_MASTERY_EXAMS,
];
