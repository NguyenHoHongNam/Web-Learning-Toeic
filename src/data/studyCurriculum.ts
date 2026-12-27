import type { CoreVocabItem, GrammarLesson, QuickCheckQuestion } from '../types/toeic';
import { GRAMMAR_LESSONS_01_06 } from './grammar/lessons01To06';
import { GRAMMAR_LESSONS_07_12 } from './grammar/lessons07To12';
import { GRAMMAR_LESSONS_13_17 } from './grammar/lessons13To17';
import { GRAMMAR_LESSONS_18_22 } from './grammar/lessons18To22';
import { VOCAB_UNITS_01_06 } from './vocab/unit01To06';
import { VOCAB_UNITS_07_12 } from './vocab/unit07To12';
import { VOCAB_UNITS_13_18 } from './vocab/unit13To18';
import { VOCAB_UNITS_19_24 } from './vocab/unit19To24';
import { VOCAB_UNITS_25_30 } from './vocab/unit25To30';
import { VOCAB_UNITS_31_36 } from './vocab/unit31To36';
import {
  EXTRA_HOMOPHONE_PAIRS,
  EXTRA_PART1_KEY_PHRASES,
  EXTRA_PART2_INDIRECT_PATTERNS,
  PART34_IMPLIED_MEANINGS,
  PART34_PARAPHRASE_TRAPS,
  type Part34ImpliedItem,
  type Part34TrapItem,
} from './listeningMastery';

export type {
  CoreVocabItem,
  GrammarLesson,
  QuickCheckQuestion,
  Part34ImpliedItem,
  Part34TrapItem,
};
export { PART34_IMPLIED_MEANINGS, PART34_PARAPHRASE_TRAPS };

export interface Part1PhraseItem {
  id: string;
  phrase: string;
  meaning: string;
  type: 'Hành động (Có người)' | 'Trạng thái tĩnh (Vật/Cảnh)';
  example: string;
}

export interface Part2IndirectItem {
  id: string;
  question: string;
  indirectAnswer: string;
  meaning: string;
  pattern: string;
}

export interface HomophonePair {
  id: string;
  wordA: string;
  ipaA: string;
  meaningA: string;
  wordB: string;
  ipaB: string;
  meaningB: string;
  tip: string;
}

/* ==================== 22 CHUYÊN ĐỀ NGỮ PHÁP TOEIC 500–800+ (220 CÂU BÀI TẬP OFFLINE) ==================== */

export const GRAMMAR_LESSONS: GrammarLesson[] = [
  ...GRAMMAR_LESSONS_01_06,
  ...GRAMMAR_LESSONS_07_12,
  ...GRAMMAR_LESSONS_13_17,
  ...GRAMMAR_LESSONS_18_22,
];

/* ==================== 900 TỪ VỰNG KINH DOANH CỐT LÕI TOEIC 800–900+ (36 UNIT × 25 TỪ) ==================== */

export const CORE_VOCABULARY: CoreVocabItem[] = [
  ...VOCAB_UNITS_01_06,
  ...VOCAB_UNITS_07_12,
  ...VOCAB_UNITS_13_18,
  ...VOCAB_UNITS_19_24,
  ...VOCAB_UNITS_25_30,
  ...VOCAB_UNITS_31_36,
];

/* ==================== KHỞI ĐỘNG LISTENING (PART 1, PART 2 & ĐỒNG ÂM) ==================== */

export const PART1_KEY_PHRASES: Part1PhraseItem[] = [
  { id: 'p1p-01', phrase: 'is leaning against a railing', meaning: 'đang tựa vào lan can', type: 'Hành động (Có người)', example: 'A man is leaning against a metal railing overlooking the river.' },
  { id: 'p1p-02', phrase: 'is reaching for an item on a shelf', meaning: 'đang với tay lấy món đồ trên kệ', type: 'Hành động (Có người)', example: 'A shopper is reaching for a box on the upper shelf.' },
  { id: 'p1p-03', phrase: 'is examining / inspecting merchandise', meaning: 'đang xem xét kỹ hàng hóa', type: 'Hành động (Có người)', example: 'Two customers are examining garments on a display rack.' },
  { id: 'p1p-04', phrase: 'is adjusting a ceiling fixture', meaning: 'đang điều chỉnh thiết bị đèn trần', type: 'Hành động (Có người)', example: 'A technician on a ladder is adjusting a ceiling fixture.' },
  { id: 'p1p-05', phrase: 'is wheeling / pushing a cart', meaning: 'đang đẩy xe đẩy hàng', type: 'Hành động (Có người)', example: 'A worker is wheeling a hand truck loaded with boxes.' },
  { id: 'p1p-06', phrase: 'are gathered around a workstation', meaning: 'đang tụ tập quanh bàn làm việc', type: 'Hành động (Có người)', example: 'Several colleagues are gathered around a computer monitor.' },
  { id: 'p1p-07', phrase: 'is pouring a beverage into a cup', meaning: 'đang rót đồ uống vào cốc', type: 'Hành động (Có người)', example: 'A server is pouring coffee into a ceramic mug.' },
  { id: 'p1p-08', phrase: 'is wiping down a countertop', meaning: 'đang lau chùi mặt quầy', type: 'Hành động (Có người)', example: 'A cafe employee is wiping down the counter with a cloth.' },
  { id: 'p1p-09', phrase: 'is stepping onto / boarding a vehicle', meaning: 'đang bước lên xe / tàu', type: 'Hành động (Có người)', example: 'Passengers are boarding a commuter bus at the curb.' },
  { id: 'p1p-10', phrase: 'is strolling along a walkway', meaning: 'đang tản bộ dọc lối đi', type: 'Hành động (Có người)', example: 'Pedestrians are strolling along a tree-lined walkway.' },
  { id: 'p1p-11', phrase: 'have been stacked neatly', meaning: 'đã được xếp chồng gọn gàng (tranh KHÔNG người)', type: 'Trạng thái tĩnh (Vật/Cảnh)', example: 'Cardboard boxes have been stacked neatly beside the loading dock.' },
  { id: 'p1p-12', phrase: 'are arranged in rows', meaning: 'được xếp thành từng hàng ngay ngắn', type: 'Trạng thái tĩnh (Vật/Cảnh)', example: 'Folding chairs are arranged in rows facing a podium.' },
  { id: 'p1p-13', phrase: 'is suspended from the ceiling', meaning: 'được treo lơ lửng từ trần nhà', type: 'Trạng thái tĩnh (Vật/Cảnh)', example: 'Modern light fixtures are suspended from the lobby ceiling.' },
  { id: 'p1p-14', phrase: 'are lined up along the curb', meaning: 'xếp dọc theo lề đường', type: 'Trạng thái tĩnh (Vật/Cảnh)', example: 'Bicycles are lined up along a metal rack outside the station.' },
  { id: 'p1p-15', phrase: 'is unoccupied / vacant', meaning: 'đang để trống không có người ngồi', type: 'Trạng thái tĩnh (Vật/Cảnh)', example: 'Most of the dining tables on the patio are unoccupied.' },
  { id: 'p1p-16', phrase: 'cast shadows across the pavement', meaning: 'đổ bóng xuống vỉa hè / mặt đường', type: 'Trạng thái tĩnh (Vật/Cảnh)', example: 'Tall trees cast long shadows across the brick pavement.' },
  { id: 'p1p-17', phrase: 'overlooks the waterfront', meaning: 'nhìn ra bờ sông / bến cảng', type: 'Trạng thái tĩnh (Vật/Cảnh)', example: 'A wooden bench overlooks a calm harbor.' },
  { id: 'p1p-18', phrase: 'is mounted on the wall', meaning: 'được gắn cố định lên tường', type: 'Trạng thái tĩnh (Vật/Cảnh)', example: 'A flat-screen monitor has been mounted on the conference room wall.' },
  ...EXTRA_PART1_KEY_PHRASES,
];

export const PART2_INDIRECT_PATTERNS: Part2IndirectItem[] = [
  { id: 'p2i-01', question: 'When will the revised budget be finalized?', indirectAnswer: 'Ask Sarah — she is compiling the last numbers.', meaning: 'Đẩy sang người phụ trách nắm thông tin', pattern: 'Chuyển người trả lời (Ask X / Check with Y)' },
  { id: 'p2i-02', question: 'Where is the quarterly sales seminar being held?', indirectAnswer: 'They just emailed the updated schedule.', meaning: 'Chỉ sang nguồn tài liệu/email chứa đáp án', pattern: 'Chỉ sang tài liệu (It\'s in the email / on the flyer)' },
  { id: 'p2i-03', question: 'Did the vendor deliver the printer cartridges yet?', indirectAnswer: 'I\'ve been in meetings all morning.', meaning: 'Nêu lý do bận nên chưa biết/chưa kiểm tra', pattern: 'Lý do không biết (I\'ve been out / I haven\'t checked)' },
  { id: 'p2i-04', question: 'Why was the flight to Chicago delayed?', indirectAnswer: 'Have you looked outside at the snowstorm?', meaning: 'Trả lời bằng câu hỏi ngược gợi ý hiển nhiên', pattern: 'Hỏi ngược lại (Rhetorical question)' },
  { id: 'p2i-05', question: 'Would you like to sit near the window or the aisle?', indirectAnswer: 'Either one is fine with me.', meaning: 'Câu hỏi lựa chọn (A or B) → chọn bên nào cũng được', pattern: 'Lựa chọn linh hoạt (Either / Neither / Whichever)' },
  { id: 'p2i-06', question: 'Could you review my presentation slides before lunch?', indirectAnswer: 'My schedule is completely packed until two.', meaning: 'Từ chối khéo bằng cách nêu lịch bận', pattern: 'Từ chối lịch sự (Nêu trở ngại thực tế)' },
  { id: 'p2i-07', question: 'How much does it cost to upgrade our cloud plan?', indirectAnswer: 'That depends on how many users we add.', meaning: 'Trả lời phụ thuộc vào điều kiện cụ thể', pattern: 'Phụ thuộc điều kiện (It depends on...)' },
  { id: 'p2i-08', question: 'You reserved the projector for Room 402, didn\'t you?', indirectAnswer: 'Oh, wasn\'t Mark supposed to handle the equipment?', meaning: 'Câu hỏi đuôi → bất ngờ vì nghĩ người khác lo việc đó', pattern: 'Đính chính trách nhiệm (Wasn\'t X handling that?)' },
  { id: 'p2i-09', question: 'Who is leading the new-hire orientation tomorrow?', indirectAnswer: 'HR hasn\'t announced the speaker yet.', meaning: 'Chưa có quyết định / chưa công bố chính thức', pattern: 'Chưa chốt (Hasn\'t been decided / announced yet)' },
  { id: 'p2i-10', question: 'Should we order lunch from Bistro Fresh again?', indirectAnswer: 'Actually, several people requested Thai food this time.', meaning: 'Gợi ý phương án thứ 3 thay thế câu hỏi Yes/No', pattern: 'Đề xuất phương án khác (Actually, ...)' },
  ...EXTRA_PART2_INDIRECT_PATTERNS,
];

export const HOMOPHONE_PAIRS: HomophonePair[] = [
  { id: 'hm-01', wordA: 'copy', ipaA: '/ˈkɑː.pi/', meaningA: 'bản sao / photo', wordB: 'coffee', ipaB: '/ˈkɔː.fi/', meaningB: 'cà phê', tip: 'Nghe phụ âm giữa: /p/ (copy) vs /f/ (coffee) — bẫy kinh điển nhất Part 1 & 2!' },
  { id: 'hm-02', wordA: 'walk', ipaA: '/wɔːk/', meaningA: 'đi bộ', wordB: 'work', ipaB: '/wɜːrk/', meaningB: 'làm việc', tip: 'Nghe âm r + nguyên âm tròn môi: /wɔːk/ vs /wɜːrk/.' },
  { id: 'hm-03', wordA: 'personnel', ipaA: '/ˌpɜːr.sənˈel/', meaningA: 'nhân sự / phòng NS', wordB: 'personal', ipaB: '/ˈpɜːr.sən.əl/', meaningB: 'cá nhân', tip: 'Trọng âm rơi âm 3 ở personnel (nhân sự), rơi âm 1 ở personal (cá nhân).' },
  { id: 'hm-04', wordA: 'receipt', ipaA: '/rɪˈsiːt/', meaningA: 'hóa đơn biên lai', wordB: 'recipe', ipaB: '/ˈres.ə.pi/', meaningB: 'công thức nấu ăn', tip: 'Chữ "p" trong receipt là âm CÂM (/rɪˈsiːt/).' },
  { id: 'hm-05', wordA: 'train', ipaA: '/treɪn/', meaningA: 'tàu hỏa', wordB: 'training', ipaB: '/ˈtreɪ.nɪŋ/', meaningB: 'buổi đào tạo', tip: 'Part 2 siêu hay hỏi về "train" rồi bẫy đáp án có "training session"!' },
  { id: 'hm-06', wordA: 'tire', ipaA: '/taɪər/', meaningA: 'lốp xe', wordB: 'tie', ipaB: '/taɪ/', meaningB: 'cà vạt / buộc', tip: 'Rất hay bẫy ở Part 1 giữa tranh thợ sửa xe và tranh nhân viên văn phòng.' },
  { id: 'hm-07', wordA: 'glass', ipaA: '/ɡlæs/', meaningA: 'kính / ly thủy tinh', wordB: 'grass', ipaB: '/ɡræs/', meaningB: 'bãi cỏ', tip: 'Phân biệt âm /l/ và /r/ khi mô tả tranh ngoài trời Part 1.' },
  { id: 'hm-08', wordA: 'fare', ipaA: '/fer/', meaningA: 'giá vé tàu xe', wordB: 'fair', ipaB: '/fer/', meaningB: 'hội chợ / công bằng', tip: 'Phát âm giống hệt nhau! Phải nghe ngữ cảnh: "bus fare" vs "job fair".' },
  { id: 'hm-09', wordA: 'board', ipaA: '/bɔːrd/', meaningA: 'bảng / lên tàu / ban GĐ', wordB: 'bored', ipaB: '/bɔːrd/', meaningB: 'chán nản', tip: 'Trong TOEIC, "board" hay gặp nhất với nghĩa: boarding pass, board of directors, bulletin board.' },
  { id: 'hm-10', wordA: 'stationary', ipaA: '/ˈsteɪ.ʃə.ner.i/', meaningA: 'đứng yên cố định', wordB: 'stationery', ipaB: '/ˈsteɪ.ʃə.ner.i/', meaningB: 'văn phòng phẩm', tip: 'Đọc giống hệt nhau! Chú ý bối cảnh văn phòng (stationery supplies = giấy bút).' },
  { id: 'hm-11', wordA: 'statue', ipaA: '/ˈstætʃ.uː/', meaningA: 'bức tượng', wordB: 'status', ipaB: '/ˈsteɪ.təs/', meaningB: 'tình trạng, tiến độ', tip: 'Tranh công viên hay có "statue"; email công việc hay hỏi "order status".' },
  { id: 'hm-12', wordA: 'plant', ipaA: '/plænt/', meaningA: 'nhà máy / cây xanh', wordB: 'plan', ipaB: '/plæn/', meaningB: 'kế hoạch', tip: 'Trong TOEIC Business, "manufacturing plant" = nhà máy sản xuất (không phải cây cối!).' },
  ...EXTRA_HOMOPHONE_PAIRS,
];
