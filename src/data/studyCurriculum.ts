import type { CoreVocabItem, GrammarLesson, QuickCheckQuestion } from '../types/toeic';
import { VOCAB_UNITS_01_06 } from './vocab/unit01To06';
import { VOCAB_UNITS_07_12 } from './vocab/unit07To12';
import { VOCAB_UNITS_13_18 } from './vocab/unit13To18';
import { VOCAB_UNITS_19_24 } from './vocab/unit19To24';

export type { CoreVocabItem, GrammarLesson, QuickCheckQuestion };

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

/* ==================== 12 CHUYÊN ĐỀ NGỮ PHÁP CỐT LÕI TOEIC 800+ ==================== */

export const GRAMMAR_LESSONS: GrammarLesson[] = [
  {
    id: 'gr-01-word-form',
    order: 1,
    title: 'Từ loại (Word Form) & 4 vị trí vàng chốt trong 5 giây',
    level: 'Nền tảng (500–650)',
    frequency: 'Cực cao (5–8 câu/đề)',
    estimatedMinutes: 8,
    summary:
      'Dạng bài chiếm tỷ trọng lớn nhất Part 5 & Part 6. Khi thấy 4 đáp án cùng gốc từ, tuyệt đối KHÔNG dịch cả câu — chỉ nhìn 2 từ liền trước và 2 từ liền sau chỗ trống.',
    keyFormulas: [
      {
        formula: 'Mạo từ (a/an/the) / Tính từ sở hữu / Giới từ + [Tính từ] + DANH TỪ',
        note: 'Nếu sau chỗ trống đã có Danh từ chính → điền Tính từ (hoặc Danh từ ghép). Nếu sau chỗ trống là giới từ/động từ/dấu chấm → điền Danh từ.',
        example: 'We require written [confirmation] (N) of your attendance.',
      },
      {
        formula: 'Trợ động từ (be / have / will / modal) + [TRẠNG TỪ] + Động từ chính (V3 / V-ing / V0)',
        note: 'Bẫy cực quen: chỗ trống kẹp giữa "has _____ completed" hoặc "is _____ reviewed" luôn là Trạng từ (-ly).',
        example: 'The prototype has been [thoroughly] (Adv) tested by engineers.',
      },
      {
        formula: 'Động từ nối (be / remain / become / seem / stay) + [TÍNH TỪ]',
        note: 'Sau remain/become/seem không dùng trạng từ mà dùng Tính từ.',
        example: 'All interns remain [eligible] (Adj) for the commuter stipend.',
      },
      {
        formula: 'make / keep / find / consider + Tân ngữ + [TÍNH TỪ]',
        note: 'Cấu trúc 5 thành phần siêu hay ra thi Part 5.',
        example: 'The new dashboard makes expense tracking [simple] (Adj).',
      },
    ],
    etsTraps: [
      'Cẩn thận ngoại lệ TÍNH TỪ có đuôi -ly: timely (kịp thời), costly (đắt đỏ), friendly (thân thiện), quarterly (hằng quý), weekly (hằng tuần).',
      'Cẩn thận DANH TỪ có đuôi -al (trông giống tính từ): proposal (đề xuất), approval (sự phê duyệt), renewal (sự gia hạn), arrival (sự đến), dismissal (sa thải).',
      'Phân biệt Danh từ chỉ người (-er/-or/-ant/-ee) với Danh từ chỉ vật/hành động (-tion/-ment): đọc nhanh ngữ cảnh xem chủ thể là người hay sự việc.',
    ],
    quickCheck: [
      {
        id: 'qc-1-1',
        sentence: 'Please submit your expense report in a _______ manner to avoid payroll delays.',
        options: { A: 'time', B: 'timely', C: 'timeliness', D: 'timed' },
        correct: 'B',
        explanation:
          'Giữa mạo từ "a" và danh từ "manner" cần Tính từ. "timely" là tính từ đặc biệt đuôi -ly (nghĩa: kịp thời).',
      },
      {
        id: 'qc-1-2',
        sentence: 'The regional office is _______ expanding its customer support team.',
        options: { A: 'rapid', B: 'rapidity', C: 'rapidly', D: 'more rapid' },
        correct: 'C',
        explanation:
          'Kẹp giữa "is" và V-ing "expanding" → điền Trạng từ "rapidly" bổ nghĩa cho động từ.',
      },
    ],
  },
  {
    id: 'gr-02-tenses',
    order: 2,
    title: 'Thì động từ (Tenses) & Dấu hiệu mốc thời gian ETS',
    level: 'Nền tảng (500–650)',
    frequency: 'Cao (3–5 câu/đề)',
    estimatedMinutes: 8,
    summary:
      'TOEIC kiểm tra 6 thì trọng tâm: Hiện tại đơn, Hiện tại tiếp diễn, Quá khứ đơn, Hiện tại hoàn thành, Tương lai đơn và Tương lai hoàn thành (mốc 800+).',
    keyFormulas: [
      {
        formula: 'since + mốc quá khứ / for + khoảng thời gian / over the past + N → Hiện tại hoàn thành (has/have + V3)',
        note: 'Cụm "over the past five years" hoặc "since its launch in 2020" là tín hiệu 100% chọn Hiện tại hoàn thành.',
        example: 'Sales [have risen] steadily over the past three quarters.',
      },
      {
        formula: 'By + mốc tương lai (By next Friday / By the end of the year) → Tương lai hoàn thành (will have + V3)',
        note: 'Rất hay xuất hiện ở nhóm câu phân hóa 750–850!',
        example: 'By December 1, the contractor [will have completed] all electrical work.',
      },
      {
        formula: 'Mệnh đề thời gian / điều kiện (when, once, before, as soon as, if) → KHÔNG dùng "will", chia Hiện tại đơn',
        note: 'Bẫy cực nặng! Dù mệnh đề chính chia tương lai, mệnh đề sau "once / when / before" vẫn chia Hiện tại đơn (hoặc Hiện tại hoàn thành).',
        example: 'Once the shipment [arrives] (KHÔNG dùng will arrive), notify the warehouse.',
      },
    ],
    etsTraps: [
      'Đừng nhầm "by + thời điểm quá khứ" (chia Quá khứ hoàn thành: had + V3) với "by + thời điểm tương lai" (chia Tương lai hoàn thành: will have + V3).',
      'Thì Hiện tại tiếp diễn (is/are + V-ing) thường đi với "currently, presently, right now, this week" để chỉ kế hoạch/dự án đang diễn ra.',
    ],
    quickCheck: [
      {
        id: 'qc-2-1',
        sentence: 'By the time the trade show opens next Monday, the marketing team _______ all promotional booths.',
        options: { A: 'assembles', B: 'assembled', C: 'will have assembled', D: 'was assembling' },
        correct: 'C',
        explanation:
          '"By the time + Hiện tại đơn (opens next Monday)" là dấu hiệu kinh điển của Tương lai hoàn thành (will have + V3).',
      },
      {
        id: 'qc-2-2',
        sentence: 'Customers will receive a tracking link as soon as their package _______ the distribution center.',
        options: { A: 'leaves', B: 'will leave', C: 'left', D: 'leaving' },
        correct: 'A',
        explanation:
          'Trong mệnh đề thời gian bắt đầu bằng "as soon as", không dùng "will" → chia Hiện tại đơn "leaves".',
      },
    ],
  },
  {
    id: 'gr-03-sv-agreement',
    order: 3,
    title: 'Hòa hợp Chủ ngữ – Động từ (Subject-Verb Agreement)',
    level: 'Nền tảng (500–650)',
    frequency: 'Cao (3–5 câu/đề)',
    estimatedMinutes: 7,
    summary:
      'ETS thường nhồi thêm cụm giới từ dài giữa Chủ ngữ và Động từ để đánh lừa mắt bạn chia nhầm số ít/số nhiều.',
    keyFormulas: [
      {
        formula: 'N1 + giới từ (of / in / with / along with / as well as) + N2 → Chia theo N1!',
        note: 'Gạch bỏ cụm giới từ ở giữa trong đầu, chỉ giữ lại danh từ đứng trước giới từ đầu tiên.',
        example: 'The [list] of approved office suppliers [is] updated monthly.',
      },
      {
        formula: 'Each / Every / One of + N số nhiều → Luôn chia SỐ ÍT!',
        note: 'Bẫy cực nhiều người dính vì thấy N số nhiều ngay trước động từ.',
        example: 'Each of the regional managers [attends] the Monday briefing.',
      },
      {
        formula: 'The number of + N(s) → SỐ ÍT  |  A number of + N(s) → SỐ NHIỀU',
        note: '"The number of" = Con số (số ít); "A number of" = Nhiều (số nhiều).',
        example: 'A number of applicants [have] relevant experience, while the number of openings [is] limited.',
      },
      {
        formula: 'Either A or B / Neither A nor B / Not only A but also B → Chia theo B (chủ ngữ gần động từ nhất)',
        note: 'Luôn nhìn chủ ngữ đứng sau "or / nor / but also".',
        example: 'Neither the director nor the accountants [were] notified.',
      },
    ],
    etsTraps: [
      'Chủ ngữ là Danh động từ (V-ing) như "Updating all software licenses..." luôn chia ĐỘNG TỪ SỐ ÍT!',
      'Mệnh đề danh ngữ đầu câu ("That all employees follow safety rules...") luôn chia SỐ ÍT.',
    ],
    quickCheck: [
      {
        id: 'qc-3-1',
        sentence: 'The number of remote employees requesting ergonomic chairs _______ increased sharply this year.',
        options: { A: 'have', B: 'has', C: 'are', D: 'were' },
        correct: 'B',
        explanation:
          '"The number of + N số nhiều" luôn chia động từ số ít → chọn "has".',
      },
      {
        id: 'qc-3-2',
        sentence: 'Reviewing quarterly vendor invoices _______ the accounting interns every Friday morning.',
        options: { A: 'occupy', B: 'occupies', C: 'are occupying', D: 'have occupied' },
        correct: 'B',
        explanation:
          'Chủ ngữ là cụm V-ing "Reviewing quarterly vendor invoices" → chia số ít "occupies".',
      },
    ],
  },
  {
    id: 'gr-04-passive-participles',
    order: 4,
    title: 'Câu Bị động & Phân từ tính từ (-ing vs. -ed)',
    level: 'Nền tảng (500–650)',
    frequency: 'Cực cao (4–6 câu/đề)',
    estimatedMinutes: 8,
    summary:
      'Mẹo vàng phân biệt Chủ động và Bị động trong 3 giây: nhìn ngay phía sau chỗ trống xem có TÂN NGỮ (Object) hay không!',
    keyFormulas: [
      {
        formula: 'Sau chỗ trống KHÔNG có Tân ngữ (chỉ có giới từ / trạng từ / dấu chấm) → 90% là BỊ ĐỘNG (be + V3)',
        note: 'Áp dụng cho ngoại động từ (submit, approve, complete, schedule, notify, ship).',
        example: 'All invoices must [be approved] (by management) before Friday.',
      },
      {
        formula: 'Sau chỗ trống CÓ Tân ngữ (a/an/the + N, đại từ) → CHỦ ĐỘNG',
        note: 'Nếu chủ ngữ tự thực hiện hành động lên tân ngữ phía sau thì chia chủ động.',
        example: 'The committee [approved] the revised renovation budget yesterday.',
      },
      {
        formula: 'Phân từ tính từ: V-ing (gây ra tính chất / chủ động) vs. V-ed (chịu tác động / bị động)',
        note: 'Ví dụ ETS hay ra: promising results (kết quả đầy hứa hẹn), attached file (tệp đính kèm), revised policy (chính sách đã sửa), enclosed check (séc gửi kèm).',
        example: 'Please review the [revised] contract and sign the [enclosed] form.',
      },
    ],
    etsTraps: [
      'Cẩn thận NỘI ĐỘNG TỪ (không có dạng bị động): occur, happen, arrive, rise, exist, remain, consist of, expire → KHÔNG BAO GIỜ chọn "was occurred / is expired / was arrived".',
      'Một số cụm bị động đặc biệt vẫn có tân ngữ sau (như "be given + N", "be offered + N", "be awarded + N") vì động từ gốc có 2 tân ngữ.',
    ],
    quickCheck: [
      {
        id: 'qc-4-1',
        sentence: 'An unexpected power outage _______ in the east manufacturing plant shortly after noon.',
        options: { A: 'was occurred', B: 'occurred', C: 'is occurring by', D: 'has been occurred' },
        correct: 'B',
        explanation:
          '"occur" (xảy ra) là nội động từ — tuyệt đối không chia bị động! Chọn "occurred".',
      },
      {
        id: 'qc-4-2',
        sentence: 'All _______ proposals will be evaluated by the procurement board next week.',
        options: { A: 'submit', B: 'submitting', C: 'submitted', D: 'submission' },
        correct: 'C',
        explanation:
          'Các bản đề xuất "được nộp lên" (nghĩa bị động) → dùng phân từ quá khứ "submitted".',
      },
    ],
  },
  {
    id: 'gr-05-relative-clauses',
    order: 5,
    title: 'Mệnh đề Quan hệ & Rút gọn Mệnh đề Quan hệ',
    level: 'Tăng tốc (650–750)',
    frequency: 'Cao (3–5 câu/đề)',
    estimatedMinutes: 8,
    summary:
      'Dạng câu làm người học mất điểm nhiều nhất khi câu đã có sẵn Động từ chính nhưng vẫn nhồi thêm động từ chia thì vào chỗ trống.',
    keyFormulas: [
      {
        formula: 'who (+ V, chỉ người) | whom (+ S+V, chỉ người) | which (chỉ vật) | whose + DANH TỪ (sở hữu)',
        note: 'Gặp "_____ + Danh từ không có mạo từ + Động từ" → 99% chọn WHOSE!',
        example: 'Employees [whose] badges have expired must visit security.',
      },
      {
        formula: 'where = in/at which (+ Mệnh đề ĐẦY ĐỦ S+V+O)  vs.  which (+ Mệnh đề THIẾU S hoặc O)',
        note: 'Đừng thấy địa điểm là chọn ngay "where"! Phải xem vế sau đủ thành phần chưa.',
        example: 'The hotel [where] we hosted the summit (đủ S+V+O) vs. The hotel [which] won the design award (thiếu S).',
      },
      {
        formula: 'Rút gọn MĐQH: Bỏ who/which/that + be → giữ V-ing (chủ động) hoặc V3/ed (bị động)',
        note: 'Nếu cả câu ĐÃ có 1 động từ chính chia thì rồi, chỗ trống bổ nghĩa cho danh từ đứng trước chỉ điền V-ing hoặc V3!',
        example: 'Applicants [seeking] (chủ động) managerial roles / Packages [shipped] (bị động) overseas.',
      },
    ],
    etsTraps: [
      'Không dùng "that" ngay sau dấu phẩy (MĐQH không xác định) và không dùng "that" ngay sau giới từ ("in which" ✓, "in that" ✗).',
      '"Anyone / Those + who + V" (những người mà...) là cấu trúc cực quen trong thông báo TOEIC.',
    ],
    quickCheck: [
      {
        id: 'qc-5-1',
        sentence: 'Clients _______ accounts have been active for five years qualify for waived wire fees.',
        options: { A: 'who', B: 'whom', C: 'whose', D: 'which' },
        correct: 'C',
        explanation:
          'Ngay sau chỗ trống là danh từ "accounts" thuộc sở hữu của "Clients" → chọn "whose".',
      },
      {
        id: 'qc-5-2',
        sentence: 'The financial projections _______ in yesterday\'s board meeting exceeded all expectations.',
        options: { A: 'presented', B: 'presenting', C: 'were presented', D: 'present' },
        correct: 'A',
        explanation:
          'Câu đã có động từ chính là "exceeded" → chỗ trống là rút gọn MĐQH dạng bị động ("which were presented" → "presented").',
      },
    ],
  },
  {
    id: 'gr-06-conjunctions-preps',
    order: 6,
    title: 'Liên từ vs. Giới từ & Trạng từ nối (Cạm bẫy số 1 Part 5–6)',
    level: 'Tăng tốc (650–750)',
    frequency: 'Cực cao (4–6 câu/đề)',
    estimatedMinutes: 9,
    summary:
      'Chỉ cần đếm số lượng Động từ chia thì: nối 2 Mệnh đề (S+V) dùng Liên từ; đứng trước Cụm danh từ / V-ing dùng Giới từ.',
    keyFormulas: [
      {
        formula: 'Nhượng bộ: Although / Even though / Whereas (+ S+V)  ≠  Despite / In spite of / Regardless of (+ N/V-ing)',
        note: 'Câu kinh điển đề nào cũng có ít nhất 1–2 câu.',
        example: '[Despite] the budget cuts, the R&D team launched two new models.',
      },
      {
        formula: 'Nguyên nhân: Because / Since / Now that (+ S+V)  ≠  Because of / Due to / Owing to (+ N/V-ing)',
        note: 'Chú ý "Now that" = Vì giờ đây (là Liên từ + S+V).',
        example: '[Due to] heavy snow, afternoon flights have been rescheduled.',
      },
      {
        formula: 'Thời gian: While / Once / Until / Before (+ S+V)  ≠  During / Throughout / Prior to / Following (+ N)',
        note: 'Đặc biệt nhớ cặp "Once (+ S+V)" và "Prior to (+ N/V-ing)" ra thi liên tục.',
        example: '[Prior to] signing the lease, please inspect the utility meters.',
      },
      {
        formula: 'Trạng từ nối (However, Therefore, Nevertheless, Otherwise, Moreover): KHÔNG nối trực tiếp 2 mệnh đề bằng 1 dấu phẩy!',
        note: 'Trạng từ nối đứng đầu câu mới (sau dấu chấm hoặc dấu chấm phẩy) và có dấu phẩy theo sau.',
        example: 'The bid was higher; [however,], the vendor offered a five-year warranty.',
      },
    ],
    etsTraps: [
      'Cẩn thận rút gọn mệnh đề trạng ngữ: "While waiting...", "Although delayed...", "Once approved..." → vẫn dùng LIÊN TỪ (While/Although/Once) đi trực tiếp với V-ing/V3 khi cùng chủ ngữ!',
      '"Unless" = If ... not (chỉ đi với S+V); "Without" = Nếu không có (đi với N/V-ing).',
    ],
    quickCheck: [
      {
        id: 'qc-6-1',
        sentence: '_______ the warehouse undergoes electrical upgrades, all outbound orders will be dispatched from Branch B.',
        options: { A: 'During', B: 'While', C: 'Because of', D: 'Throughout' },
        correct: 'B',
        explanation:
          'Sau chỗ trống là mệnh đề có chủ ngữ & động từ ("the warehouse undergoes") → chọn Liên từ "While".',
      },
      {
        id: 'qc-6-2',
        sentence: 'Please confirm your meal preference by Tuesday; _______, a standard vegetarian box will be ordered.',
        options: { A: 'unless', B: 'despite', C: 'otherwise', D: 'although' },
        correct: 'C',
        explanation:
          'Đứng giữa dấu chấm phẩy (;) và dấu phẩy (,) mang nghĩa "nếu không thì" → chọn Trạng từ nối "otherwise".',
      },
    ],
  },
  {
    id: 'gr-07-conditionals-inversion',
    order: 7,
    title: 'Câu Điều kiện & Đảo ngữ (Should / Were / Had — Đặc sản 800+)',
    level: 'Ăn điểm 800+',
    frequency: 'Phân hóa 800+ (1–3 câu/đề)',
    estimatedMinutes: 7,
    summary:
      'Muốn vượt mốc 800+, bạn PHẢI thuộc lòng 3 dạng đảo ngữ câu điều kiện (bỏ "If") vì ETS cực kỳ thích dùng chúng trong email trang trọng.',
    keyFormulas: [
      {
        formula: 'Loại 1 đảo ngữ: Should + S + V0, S + will / can / please + V0',
        note: 'Thay cho "If you should have any questions..." → "Should you have any questions..." (câu đóng email chuẩn ETS!).',
        example: '[Should] you require further assistance, please contact extension 405.',
      },
      {
        formula: 'Loại 2 đảo ngữ: Were + S + (to V / Adj / N), S + would / could + V0',
        note: 'Giả định không có thật ở hiện tại.',
        example: '[Were] the merger to proceed, both offices would consolidate.',
      },
      {
        formula: 'Loại 3 đảo ngữ: Had + S + V3, S + would / could have + V3',
        note: 'Giả định trái với quá khứ — dấu hiệu nhận diện là "would have + V3" ở vế sau.',
        example: '[Had] the supplier shipped earlier, we would have met the launch date.',
      },
    ],
    etsTraps: [
      'Nhiều thí sinh thấy chỗ trống đầu câu đứng trước "you have any questions" nên chọn "If" — nhưng nếu 4 đáp án không có "If" (chỉ có Should / Would / Could / Must), chọn ngay SHOULD!',
      'Trong đảo ngữ Loại 1 ("Should the package arrive..."), động từ "arrive" luôn để NGUYÊN MẪU dù chủ ngữ là số ít!',
    ],
    quickCheck: [
      {
        id: 'qc-7-1',
        sentence: '_______ any technical problems arise during the webinar, our support engineers will resolve them immediately.',
        options: { A: 'Should', B: 'Were', C: 'Had', D: 'Did' },
        correct: 'A',
        explanation:
          'Vế sau dùng "will resolve" (Loại 1) và động từ "arise" nguyên mẫu → Đảo ngữ điều kiện Loại 1: "Should + S + V0".',
      },
      {
        id: 'qc-7-2',
        sentence: '_______ Ms. Patel reviewed the contract more carefully, the billing discrepancy would have been avoided.',
        options: { A: 'Should', B: 'Had', C: 'Were', D: 'If' },
        correct: 'B',
        explanation:
          'Vế sau là "would have been avoided" (Loại 3) và không có "had" sau chủ ngữ → Đảo ngữ Loại 3: "Had + S + V3".',
      },
    ],
  },
  {
    id: 'gr-08-comparisons',
    order: 8,
    title: 'So sánh hơn / Nhất & Từ nhấn mạnh mức độ',
    level: 'Nền tảng (500–650)',
    frequency: 'Cao (2–4 câu/đề)',
    estimatedMinutes: 6,
    summary:
      'Nắm chắc các từ nhấn mạnh đi trước so sánh hơn (much / far / even / significantly) và tránh bẫy "very + so sánh hơn".',
    keyFormulas: [
      {
        formula: 'Nhấn mạnh So sánh hơn: much / far / even / still / significantly / considerably + Adj/Adv so sánh hơn + than',
        note: 'TUYỆT ĐỐI KHÔNG dùng "very + better / more efficient"!',
        example: 'The updated printer operates [far] more quietly than the previous model.',
      },
      {
        formula: 'So sánh bằng: as + Adj/Adv nguyên thể + as (không thêm -er/-est)',
        note: 'Chú ý cụm "as soon as possible", "twice as large as".',
        example: 'Please complete the audit as [accurately] as possible.',
      },
      {
        formula: 'So sánh nhất: the + est / the most + Adj/Adv (+ ever / in the industry / of all)',
        note: 'Nhấn mạnh so sánh nhất dùng "by far" (by far the most profitable).',
        example: 'This quarter delivered [by far] the highest revenue in company history.',
      },
    ],
    etsTraps: [
      'Gặp "of the two + N" → dùng "THE + so sánh HƠN" (the more cost-effective of the two bids), KHÔNG dùng so sánh nhất!',
      'Cẩn thận so sánh kép: "The earlier you register, the greater the discount you receive."',
    ],
    quickCheck: [
      {
        id: 'qc-8-1',
        sentence: 'The redesigned mobile app loads _______ faster than the version released last spring.',
        options: { A: 'very', B: 'much', C: 'too', D: 'more' },
        correct: 'B',
        explanation:
          'Nhấn mạnh cho so sánh hơn "faster" dùng "much / far / even / significantly" — không dùng "very" hay "more" (đã có -er).',
      },
    ],
  },
  {
    id: 'gr-09-gerund-infinitive',
    order: 9,
    title: 'To-V (Động từ nguyên mẫu) vs. V-ing (Danh động từ)',
    level: 'Tăng tốc (650–750)',
    frequency: 'Cao (2–4 câu/đề)',
    estimatedMinutes: 7,
    summary:
      'Học thuộc 2 nhóm động từ kinh doanh hay gặp nhất trong TOEIC và đặc biệt lưu ý bẫy "giới từ TO + V-ing".',
    keyFormulas: [
      {
        formula: 'Nhóm + V-ing: consider, avoid, postpone, delay, recommend, suggest, discontinue, finish, mind',
        note: 'Đặc biệt nhớ 4 từ siêu hay thi: consider, postpone, avoid, discontinue + V-ing.',
        example: 'Management is considering [relocating] the warehouse closer to the port.',
      },
      {
        formula: 'Nhóm + to V: agree, decide, plan, expect, promise, refuse, fail, afford, strive, intend',
        note: 'Và cấu trúc: allow / encourage / remind / ask / advise / enable + O + to V.',
        example: 'The new software enables staff [to generate] invoices automatically.',
      },
      {
        formula: 'BẪY 800+ — Giới từ "to" + V-ing: look forward to, be dedicated/committed to, contribute to, object to, be accustomed to, prior to, in addition to',
        note: 'Thấy "to" nhưng thuộc các cụm này → BẮT BUỘC điền V-ing hoặc Danh từ!',
        example: 'We are committed to [delivering] (KHÔNG dùng deliver) sustainable packaging.',
      },
    ],
    etsTraps: [
      '"suggest / recommend + V-ing" (không có tân ngữ người) — KHÔNG viết "recommend someone to do something"!',
      '"In order to + V0" (để làm gì) khác với "be used to + V-ing" (quen với việc gì).',
    ],
    quickCheck: [
      {
        id: 'qc-9-1',
        sentence: 'Our sustainability task force is dedicated to _______ plastic waste across all retail stores.',
        options: { A: 'reduce', B: 'reducing', C: 'reduced', D: 'reductions' },
        correct: 'B',
        explanation:
          '"be dedicated to + V-ing" (tận tâm làm gì) → phía sau có tân ngữ "plastic waste" nên chọn V-ing "reducing".',
      },
      {
        id: 'qc-9-2',
        sentence: 'The board decided to postpone _______ the downtown branch until renovation permits are issued.',
        options: { A: 'open', B: 'to open', C: 'opening', D: 'opened' },
        correct: 'C',
        explanation:
          'Động từ "postpone" (hoãn lại) luôn đi với V-ing → chọn "opening".',
      },
    ],
  },
  {
    id: 'gr-10-pronouns-quantifiers',
    order: 10,
    title: 'Đại từ (Pronouns) & Lượng từ gây nhầm lẫn (Most / Almost / Other)',
    level: 'Tăng tốc (650–750)',
    frequency: 'Cao (3–5 câu/đề)',
    estimatedMinutes: 7,
    summary:
      'Câu Đại từ giúp ăn điểm trong 5 giây nếu phân biệt rõ Đại từ phản thân (-self), Đại từ sở hữu (ours/theirs) và cặp bẫy Most vs. Almost.',
    keyFormulas: [
      {
        formula: 'Đại từ phản thân (-self / -selves): Chủ ngữ = Tân ngữ, hoặc nhấn mạnh (by oneself = tự mình)',
        note: 'Ví dụ kinh điển: "Mr. Kim drafted the contract himself" hoặc "install the router themselves".',
        example: 'Guests can adjust the room temperature [themselves] using the wall panel.',
      },
      {
        formula: 'Most + N / Most of the + N  ≠  Almost + all / every / no / Adj / con số',
        note: 'TUYỆT ĐỐI KHÔNG viết "Almost people" hay "Almost of the staff" — phải viết "Almost ALL staff" hoặc "Most staff".',
        example: '[Almost] all conference seats have been reserved; [most] attendees registered online.',
      },
      {
        formula: 'another + N số ít  |  other + N số nhiều  |  others (đứng một mình, không có N sau)',
        note: 'Mẹo 3 giây: nhìn sau chỗ trống có danh từ không, nếu có thì là số ít hay số nhiều.',
        example: 'We need [another] week (N ít) vs. [other] departments (N nhiều).',
      },
    ],
    etsTraps: [
      'Đại từ sở hữu (mine, yours, ours, theirs) đứng MỘT MÌNH thay cho "tính từ sở hữu + N" (VD: "Our bid was lower than theirs [= their bid]").',
      '"those + who / V-ing / V3" (những người / những thứ mà...) thường dùng để thay thế danh từ số nhiều đã nhắc trước đó.',
    ],
    quickCheck: [
      {
        id: 'qc-10-1',
        sentence: '_______ all participants rated the keynote speaker\'s presentation as highly informative.',
        options: { A: 'Most', B: 'Almost', C: 'Mostly', D: 'Every' },
        correct: 'B',
        explanation:
          'Trước "all / every / no" luôn dùng trạng từ "Almost" ("Almost all participants" = Hầu hết tất cả người tham dự).',
      },
      {
        id: 'qc-10-2',
        sentence: 'The marketing division exceeded its annual target, whereas the logistics division fell slightly short of _______.',
        options: { A: 'it', B: 'its', C: 'itself', D: 'theirs' },
        correct: 'B',
        explanation:
          'Chủ ngữ "the logistics division" là danh từ số ít (tổ chức), ở đây thực ra "its" không đứng một mình — khoan! Kiểm tra kỹ: nếu là "their/its" thì với "division" số ít dạng đại từ sở hữu ít dùng; câu chuẩn ETS dùng chủ ngữ số nhiều hoặc "its own". Hãy chọn lại ví dụ chuẩn xác!',
      },
    ],
  },
  {
    id: 'gr-11-subjunctive',
    order: 11,
    title: 'Thức Giả định (Subjunctive — recommend / request that S + V0)',
    level: 'Ăn điểm 800+',
    frequency: 'Phân hóa 800+ (1–2 câu/đề)',
    estimatedMinutes: 5,
    summary:
      'Một trong những bẫy "khét tiếng" nhất mức 800+: chủ ngữ số ít (he / she / the applicant) nhưng động từ lại KHÔNG chia -s/-ed mà giữ NGUYÊN MẪU!',
    keyFormulas: [
      {
        formula: 'recommend / suggest / request / insist / require / propose / demand + that + S + (should) + V NGUYÊN MẪU',
        note: 'Chủ động: V0 (arrive, submit, attend). Bị động: be + V3 (be submitted, be reviewed).',
        example: 'The auditor recommended that each branch [submit] (KHÔNG submits) receipts weekly.',
      },
      {
        formula: 'It is essential / imperative / vital / necessary / mandatory + that + S + (should) + V NGUYÊN MẪU',
        note: 'Gặp "It is imperative/essential that..." → 100% chọn V0 hoặc "be + V3".',
        example: 'It is essential that the safety valve [be] inspected before startup.',
      },
    ],
    etsTraps: [
      'Mắt quen ngữ pháp cơ bản sẽ phản xạ chọn "submits" hoặc "is inspected" — hãy dừng 1 giây kiểm tra xem đầu câu có động từ/tính từ yêu cầu/khuyên bảo (request, recommend, essential, mandatory) không!',
    ],
    quickCheck: [
      {
        id: 'qc-11-1',
        sentence: 'Company policy requires that every visitor _______ a temporary badge at the main lobby desk.',
        options: { A: 'obtains', B: 'obtain', C: 'obtained', D: 'obtaining' },
        correct: 'B',
        explanation:
          'Cấu trúc giả định: "requires that + S (every visitor) + V nguyên mẫu (obtain)".',
      },
      {
        id: 'qc-11-2',
        sentence: 'It is imperative that all confidential files _______ securely before the office closes tonight.',
        options: { A: 'are stored', B: 'be stored', C: 'were stored', D: 'storing' },
        correct: 'B',
        explanation:
          'Cấu trúc giả định bị động: "It is imperative that + S + be + V3" → chọn "be stored".',
      },
    ],
  },
  {
    id: 'gr-12-collocations',
    order: 12,
    title: 'Giới từ & Cụm Collocation Kinh doanh Ăn điểm 800+',
    level: 'Ăn điểm 800+',
    frequency: 'Cực cao (4–6 câu/đề)',
    estimatedMinutes: 8,
    summary:
      'Ở mốc 800+, phần lớn câu Part 5 khó không còn hỏi ngữ pháp thuần túy mà hỏi cụm từ cố định (Collocations) và giới từ đi kèm.',
    keyFormulas: [
      {
        formula: 'comply WITH | adhere TO | conform TO | abide BY (= tuân thủ quy định)',
        note: 'Nhìn giới từ ngay sau chỗ trống để chốt trong 3 giây.',
        example: 'All contractors must [comply] with municipal noise ordinances.',
      },
      {
        formula: 'be subject TO (tùy thuộc vào / chịu) | be eligible FOR (đủ điều kiện) | be exempt FROM (được miễn)',
        note: 'Xuất hiện cực dày trong điều khoản vé, hợp đồng và thông báo Part 6–7.',
        example: 'Schedules are [subject to] change without prior notice.',
      },
      {
        formula: 'on behalf OF (thay mặt cho) | in charge OF (phụ trách) | in accordance WITH (phù hợp với) | regardless OF (bất kể)',
        note: 'Học theo cả cụm 3 từ thay vì học từng từ lẻ.',
        example: 'I am writing [on behalf of] the organizing committee to thank you.',
      },
      {
        formula: 'by + mốc hạn chót (by Friday)  ≠  until + hành động kéo dài liên tục tới mốc đó (open until 9 P.M.)',
        note: 'Bẫy giới từ thời gian hay sai nhất: "submit by Friday" (nộp trước hạn thứ 6) vs "remain closed until Friday" (đóng suốt tới thứ 6).',
        example: 'Please RSVP [by] Wednesday; the registration desk remains open [until] 5:00 P.M.',
      },
    ],
    etsTraps: [
      'Nhầm "within + khoảng thời gian" (within 10 days = trong vòng 10 ngày) với "by + mốc cụ thể" (by May 10).',
      '"reach / discuss / attend / mention / enter + Tân ngữ TRỰC TIẾP" (KHÔNG thêm giới từ: "discuss about" ✗, "attend to a meeting" ✗).',
    ],
    quickCheck: [
      {
        id: 'qc-12-1',
        sentence: 'Prices listed in the seasonal catalog are _______ to change depending on supplier availability.',
        options: { A: 'eligible', B: 'subject', C: 'exempt', D: 'compliant' },
        correct: 'B',
        explanation:
          'Cụm cố định cực kinh điển: "be subject to change" (có thể thay đổi tùy theo...).',
      },
      {
        id: 'qc-12-2',
        sentence: 'All grant applications must be uploaded to the online portal _______ 5:00 P.M. this Friday.',
        options: { A: 'until', B: 'by', C: 'within', D: 'during' },
        correct: 'B',
        explanation:
          'Hành động nộp đơn diễn ra 1 lần trước mốc hạn chót → dùng "by" (trước hạn).',
      },
    ],
  },
];

// Fix qc-10-2 to an unmistakably ETS-authentic possessive pronoun item
GRAMMAR_LESSONS[9].quickCheck[1] = {
  id: 'qc-10-2',
  sentence: 'Our engineering proposal was far more detailed than _______ submitted by the competing vendor.',
  options: { A: 'that', B: 'those', C: 'it', D: 'its' },
  correct: 'A',
  explanation:
    'Đại từ chỉ định "that" thay thế cho danh từ số ít đã nhắc trước đó ("proposal") trong câu so sánh (nếu số nhiều dùng "those").',
};

/* ==================== 600 TỪ VỰNG KINH DOANH CỐT LÕI TOEIC 800+ (24 UNIT × 25 TỪ) ==================== */

export const CORE_VOCABULARY: CoreVocabItem[] = [
  ...VOCAB_UNITS_01_06,
  ...VOCAB_UNITS_07_12,
  ...VOCAB_UNITS_13_18,
  ...VOCAB_UNITS_19_24,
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
];
