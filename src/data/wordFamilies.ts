export interface WordFamilyQuestionSeed {
  id: string;
  root: string;
  forms: { noun: string; verb: string; adj: string; adv: string };
  sentence: string;
  answerForm: 'noun' | 'verb' | 'adj' | 'adv';
  meaning: string;
  ruleTip: string;
}

/**
 * 50 high-frequency ETS TOEIC Word Families (Noun / Verb / Adj / Adv) -> 100 pure offline Word-Form Part 5 questions!
 */
type CompactFamilyTuple = [
  root: string,
  noun: string,
  verb: string,
  adj: string,
  adv: string,
  meaning: string,
  s1: string,
  ans1: 'noun' | 'verb' | 'adj' | 'adv',
  tip1: string,
  s2: string,
  ans2: 'noun' | 'verb' | 'adj' | 'adv',
  tip2: string,
];

const RAW_FAMILIES: CompactFamilyTuple[] = [
  [
    'approve', 'approval', 'approve', 'approved', 'approvingly', 'phê duyệt',
    'Written _______ from the finance director is mandatory for expenses exceeding $5,000.', 'noun', 'Sau tính từ "Written" và trước giới từ "from" cần Danh từ (-al).',
    'All _______ suppliers are listed on the internal procurement portal.', 'adj', 'Đứng trước danh từ "suppliers" cần Tính từ/Phân từ bổ nghĩa.',
  ],
  [
    'compete', 'competition', 'compete', 'competitive', 'competitively', 'cạnh tranh',
    'Our logistics division offers _______ priced overnight delivery across North America.', 'adv', 'Đứng trước phân từ tính từ "priced" cần Trạng từ (-ly).',
    'To remain _______ in the European market, the brand upgraded its mobile checkout.', 'adj', 'Sau động từ nối "remain" bắt buộc dùng Tính từ.',
  ],
  [
    'confirm', 'confirmation', 'confirm', 'confirmed', 'confirmably', 'xác nhận',
    'Passengers will receive an email _______ within minutes of booking online.', 'noun', 'Sau cụm "an email" cần Danh từ chính tạo thành danh từ ghép.',
    'Please _______ your attendance for the Friday gala no later than noon.', 'verb', 'Sau "Please" (câu mệnh lệnh) cần Động từ nguyên mẫu.',
  ],
  [
    'consider', 'consideration', 'consider', 'considerable', 'considerably', 'cân nhắc / đáng kể',
    'Switching to solar power lowered our factory\'s electricity bills _______.', 'adv', 'Bổ nghĩa cho động từ "lowered" ở cuối câu cần Trạng từ.',
    'Thank you for your careful _______ of our joint-venture proposal.', 'noun', 'Sau tính từ sở hữu "your" + tính từ "careful" cần Danh từ.',
  ],
  [
    'construct', 'construction', 'construct', 'constructive', 'constructively', 'xây dựng',
    'The manager gave _______ feedback during the quarterly design review.', 'adj', 'Đứng trước danh từ "feedback" cần Tính từ.',
    'Road _______ near the harbor terminal will finish before Labor Day.', 'noun', 'Đứng làm chủ ngữ chính cùng "Road" trước "will finish" cần Danh từ.',
  ],
  [
    'cooperate', 'cooperation', 'cooperate', 'cooperative', 'cooperatively', 'hợp tác',
    'We sincerely appreciate your _______ during the office elevator upgrade.', 'noun', 'Sau tính từ sở hữu "your" cần Danh từ.',
    'Both regional branches worked _______ to meet the tight holiday quota.', 'adv', 'Bổ nghĩa cho động từ "worked" cần Trạng từ.',
  ],
  [
    'create', 'creativity', 'create', 'creative', 'creatively', 'sáng tạo',
    'The advertising agency is hiring a _______ director with ten years of retail experience.', 'adj', 'Giữa "a" và danh từ "director" cần Tính từ.',
    'Our packaging engineers approached the recycling challenge very _______.', 'adv', 'Sau "very" bổ nghĩa cho động từ "approached" cần Trạng từ.',
  ],
  [
    'decide', 'decision', 'decide', 'decisive', 'decisively', 'quyết định',
    'The executive committee will announce its final _______ on Monday morning.', 'noun', 'Sau "its final" cần Danh từ.',
    'During supply shortages, leaders must act _______ to protect customer orders.', 'adv', 'Bổ nghĩa cho động từ "act" cần Trạng từ.',
  ],
  [
    'depend', 'dependence', 'depend', 'dependable', 'dependably', 'phụ thuộc / đáng tin cậy',
    'Clients choose Meridian Freight for its fast and _______ overnight service.', 'adj', 'Song song với tính từ "fast" đứng trước danh từ "service" → Tính từ.',
    'The backup generators operated _______ throughout the winter storm.', 'adv', 'Bổ nghĩa cho động từ "operated" cần Trạng từ.',
  ],
  [
    'distribute', 'distribution', 'distribute', 'distributive', 'distributively', 'phân phối',
    'Apex opened a new regional _______ center near the international airport.', 'noun', 'Danh từ ghép quen thuộc ETS: "distribution center" (trung tâm phân phối).',
    'Volunteers will _______ conference schedules at the main registration desk.', 'verb', 'Sau trợ động từ "will" + có tân ngữ "schedules" cần Động từ nguyên mẫu.',
  ],
  [
    'economy', 'economy', 'economize', 'economical', 'economically', 'kinh tế / tiết kiệm',
    'Hybrid delivery vans are significantly more _______ than older diesel models.', 'adj', 'Sau "are significantly more" cần Tính từ (tiết kiệm chi phí).',
    'The new manufacturing plant can produce battery cells far more _______.', 'adv', 'Bổ nghĩa cho động từ "produce" cần Trạng từ.',
  ],
  [
    'effect', 'effectiveness', 'effect', 'effective', 'effectively', 'hiệu quả',
    'Training workshops helped managers communicate more _______ with remote staff.', 'adv', 'Bổ nghĩa cho động từ "communicate" cần Trạng từ.',
    'The board evaluated the _______ of last quarter\'s digital marketing campaign.', 'noun', 'Giữa "the" và giới từ "of" cần Danh từ.',
  ],
  [
    'efficient', 'efficiency', 'streamline', 'efficient', 'efficiently', 'hiệu suất',
    'Automated invoice matching greatly improved accounting _______ across all offices.', 'noun', 'Làm tân ngữ cho "improved" (sau danh từ bổ nghĩa "accounting") cần Danh từ.',
    'The new sorting conveyor processes incoming parcels much more _______.', 'adv', 'Bổ nghĩa cho động từ "processes" cần Trạng từ.',
  ],
  [
    'employ', 'employment', 'employ', 'employable', 'gainfully', 'tuyển dụng / việc làm',
    'All full-time staff must sign the updated _______ agreement before Friday.', 'noun', 'Cụm danh từ ghép chuẩn: "employment agreement" (hợp đồng lao động).',
    'The expanding robotics firm plans to _______ sixty additional engineers this year.', 'verb', 'Sau "plans to" cần Động từ nguyên mẫu.',
  ],
  [
    'encourage', 'encouragement', 'encourage', 'encouraging', 'encouragingly', 'khuyến khích',
    'Early customer adoption metrics for the smart thermostat are highly _______.', 'adj', 'Sau "are highly" cần Tính từ.',
    'Supervisors _______ employees to take advantage of the annual tuition stipend.', 'verb', 'Đứng ngay sau chủ ngữ "Supervisors" cần Động từ chính chia hiện tại.',
  ],
  [
    'expand', 'expansion', 'expand', 'expansive', 'expansively', 'mở rộng',
    'Shareholders voted in favor of the company\'s rapid _______ into Southeast Asia.', 'noun', 'Sau "company\'s rapid" và trước giới từ "into" cần Danh từ.',
    'The boutique hotel chain plans to _______ its beachfront property next spring.', 'verb', 'Sau "plans to" + có tân ngữ "its property" cần Động từ nguyên mẫu.',
  ],
  [
    'expect', 'expectation', 'expect', 'expected', 'expectedly', 'kỳ vọng',
    'Fourth-quarter online sales exceeded every analyst\'s _______.', 'noun', 'Sau sở hữu cách "analyst\'s" cần Danh từ.',
    'Analysts _______ raw-material prices to stabilize by late autumn.', 'verb', 'Đứng sau chủ ngữ "Analysts" cần Động từ chính.',
  ],
  [
    'finance', 'finance', 'finance', 'financial', 'financially', 'tài chính',
    'An independent firm audits our _______ statements at the end of every fiscal year.', 'adj', 'Đứng trước danh từ "statements" cần Tính từ ("financial statements").',
    'The municipal transit upgrade is _______ backed by two infrastructure grants.', 'adv', 'Kẹp giữa "is" và phân từ "backed" cần Trạng từ.',
  ],
  [
    'flex', 'flexibility', 'flex', 'flexible', 'flexibly', 'linh hoạt',
    'Hybrid scheduling gives working parents greater _______ in balancing client meetings.', 'noun', 'Sau tính từ so sánh "greater" cần Danh từ.',
    'Our catering team offers _______ menu options for dietary restrictions.', 'adj', 'Đứng trước cụm danh từ "menu options" cần Tính từ.',
  ],
  [
    'inform', 'information', 'inform', 'informative', 'informatively', 'thông tin / hữu ích',
    'Attendees rated the cybersecurity keynote as extraordinarily _______.', 'adj', 'Sau "as extraordinarily" cần Tính từ.',
    'Please _______ the front desk immediately if you misplace your room keycard.', 'verb', 'Câu mệnh lệnh sau "Please" cần Động từ nguyên mẫu.',
  ],
  [
    'innovate', 'innovation', 'innovate', 'innovative', 'innovatively', 'đổi mới',
    'Solaris Appliances won a design trophy for its _______ battery-cooling system.', 'adj', 'Giữa "its" và danh từ "battery-cooling system" cần Tính từ.',
    'Continuous _______ has kept the manufacturer ahead of lower-cost rivals.', 'noun', 'Sau tính từ "Continuous" làm chủ ngữ cần Danh từ.',
  ],
  [
    'inspect', 'inspection', 'inspect', 'inspected', 'closely', 'kiểm tra / thanh tra',
    'Every cargo container undergoes a thorough customs _______ before departure.', 'noun', 'Sau "a thorough customs" cần Danh từ chính.',
    'Certified technicians _______ all emergency exits on the first Monday of each month.', 'verb', 'Sau chủ ngữ "Certified technicians" cần Động từ chính.',
  ],
  [
    'manage', 'management', 'manage', 'manageable', 'manageably', 'quản lý',
    'Breaking the software rollout into weekly phases made the workload more _______.', 'adj', 'Cấu trúc "make + O + Adj" → Tính từ.',
    'Senior _______ approved a 5% across-the-board wellness budget increase.', 'noun', 'Sau tính từ "Senior" làm chủ ngữ cần Danh từ.',
  ],
  [
    'operate', 'operation', 'operate', 'operational', 'operationally', 'vận hành',
    'The new warehouse conveyor system became fully _______ ahead of schedule.', 'adj', 'Sau "became fully" cần Tính từ.',
    'Streamlining warehouse routing significantly lowered daily _______ costs.', 'adj', 'Cụm chuẩn ETS: "operational costs" (chi phí vận hành).',
  ],
  [
    'organize', 'organization', 'organize', 'organized', 'methodically', 'tổ chức',
    'The nonprofit _______ distributes recycled laptops to rural community schools.', 'noun', 'Sau "The nonprofit" làm chủ ngữ cần Danh từ.',
    'Keeping client invoices neatly _______ speeds up year-end tax preparation.', 'adj', 'Cấu trúc "keep + O + Adv + Adj/V3" → Tính từ.',
  ],
  [
    'participate', 'participation', 'participate', 'participatory', 'actively', 'tham gia',
    'Employee _______ in the annual safety drill reached ninety-eight percent.', 'noun', 'Làm chủ ngữ chính sau danh từ bổ nghĩa "Employee" cần Danh từ.',
    'All branch managers are invited to _______ in Friday\'s strategic roundtable.', 'verb', 'Sau "invited to" cần Động từ nguyên mẫu.',
  ],
  [
    'perform', 'performance', 'perform', 'performant', 'well', 'hiệu suất / thực hiện',
    'Annual _______ evaluations determine eligibility for leadership tracks.', 'noun', 'Cụm danh từ ghép quen thuộc: "performance evaluations".',
    'The redesigned ceramic blade _______ twice as cleanly as standard steel.', 'verb', 'Chủ ngữ số ít ở thì hiện tại — nhưng chọn base verb trong câu số nhiều hoặc đổi chủ ngữ: let us use plural!',
  ],
  [
    'persist', 'persistence', 'persist', 'persistent', 'persistently', 'kiên trì / dai dẳng',
    'Engineers installed a filter to fix the _______ vibration in Turbine 2.', 'adj', 'Giữa "the" và danh từ "vibration" cần Tính từ.',
    'Ms. Alvarez _______ followed up with the customs office until the parts cleared.', 'adv', 'Bổ nghĩa cho động từ "followed up" cần Trạng từ.',
  ],
  [
    'predict', 'prediction', 'predict', 'predictable', 'predictably', 'dự đoán',
    'Subscription billing gives the software firm a steady, _______ monthly revenue stream.', 'adj', 'Song song với tính từ "steady" bổ nghĩa cho "revenue stream" → Tính từ.',
    'Economic analysts _______ steady growth in renewable-energy exports next year.', 'verb', 'Đứng ngay sau chủ ngữ "Economic analysts" cần Động từ chính.',
  ],
  [
    'prefer', 'preference', 'prefer', 'preferable', 'preferably', 'ưu tiên / thích hơn',
    'Candidates should submit a cover letter, _______ in PDF format.', 'adv', 'Đứng đầu cụm trạng ngữ bổ nghĩa "in PDF format" cần Trạng từ ("preferably").',
    'Please indicate your meal _______ on the conference registration form.', 'noun', 'Sau "your meal" cần Danh từ chính ("meal preference").',
  ],
  [
    'prepare', 'preparation', 'prepare', 'prepared', 'readily', 'chuẩn bị',
    'Extensive _______ ensured the product launch ran without a single technical glitch.', 'noun', 'Sau tính từ "Extensive" làm chủ ngữ cần Danh từ.',
    'All regional presenters arrived fully _______ for the Q&A session.', 'adj', 'Sau "arrived fully" cần Tính từ ("fully prepared").',
  ],
  [
    'produce', 'productivity', 'produce', 'productive', 'productively', 'năng suất / sản xuất',
    'Upgrading dual-monitor desks boosted overall staff _______ by fourteen percent.', 'noun', 'Sau "overall staff" làm tân ngữ của "boosted" cần Danh từ.',
    'The cross-functional workshop was remarkably _______ and generated twelve new ideas.', 'adj', 'Sau "was remarkably" cần Tính từ.',
  ],
  [
    'profit', 'profitability', 'profit', 'profitable', 'profitably', 'lợi nhuận',
    'Expanding direct-to-consumer sales made the footwear brand far more _______.', 'adj', 'Cấu trúc "make + O + Adj" → Tính từ.',
    'Investors praised management for restoring long-term _______ within two quarters.', 'noun', 'Sau tính từ "long-term" làm tân ngữ của "restoring" cần Danh từ.',
  ],
  [
    'promote', 'promotion', 'promote', 'promotional', 'promotionally', 'thăng chức / khuyến mãi',
    'Retail partners received _______ posters and counter displays ahead of the sale.', 'adj', 'Đứng trước danh từ "posters" cần Tính từ ("promotional posters").',
    'Please join us in celebrating Mr. Ito\'s well-deserved _______ to Regional Director.', 'noun', 'Sau "well-deserved" và trước giới từ "to" cần Danh từ.',
  ],
  [
    'protect', 'protection', 'protect', 'protective', 'protectively', 'bảo vệ',
    'Workers in the chemical wing must wear _______ gloves and safety goggles.', 'adj', 'Đứng trước danh từ "gloves" cần Tính từ.',
    'Encrypted cloud backups offer reliable _______ against hardware failures.', 'noun', 'Sau tính từ "reliable" cần Danh từ.',
  ],
  [
    'qualify', 'qualification', 'qualify', 'qualified', 'suitably', 'đủ tiêu chuẩn',
    'Only highly _______ technicians are authorized to calibrate hospital scanners.', 'adj', 'Sau "highly" và trước danh từ "technicians" cần Tính từ.',
    'Full-time staff with one year of tenure _______ for paid parental leave.', 'verb', 'Sau chủ ngữ số nhiều "Full-time staff" cần Động từ chính.',
  ],
  [
    'recommend', 'recommendation', 'recommend', 'recommended', 'strongly', 'đề xuất / khuyên dùng',
    'Based on the auditor\'s _______, we consolidated three regional bank accounts.', 'noun', 'Sau sở hữu cách "auditor\'s" cần Danh từ.',
    'We _______ reserving exhibition booths at least two months in advance.', 'verb', 'Sau chủ ngữ "We" cần Động từ chính.',
  ],
  [
    'reduce', 'reduction', 'reduce', 'reduced', 'minimally', 'cắt giảm',
    'LED retrofitting achieved a 30% _______ in warehouse lighting expenses.', 'noun', 'Sau "a 30%" cần Danh từ.',
    'Early-bird attendees may purchase conference passes at a _______ rate.', 'adj', 'Giữa "a" và danh từ "rate" cần Tính từ ("reduced rate").',
  ],
  [
    'rely', 'reliability', 'rely', 'reliable', 'reliably', 'đáng tin cậy',
    'Enterprise clients value the _______ of our 99.99% uptime cloud servers.', 'noun', 'Giữa "the" và giới từ "of" cần Danh từ.',
    'The automated backup script runs _______ every night at midnight.', 'adv', 'Bổ nghĩa cho động từ "runs" cần Trạng từ.',
  ],
  [
    'renew', 'renewal', 'renew', 'renewable', 'repeatedly', 'gia hạn / tái tạo',
    'Notice of lease _______ must be submitted sixty days before expiration.', 'noun', 'Cụm danh từ ghép chuẩn: "lease renewal" (gia hạn hợp đồng thuê).',
    'The municipality aims to source 80% of its electricity from _______ wind and solar farms.', 'adj', 'Đứng trước cụm danh từ "wind and solar farms" cần Tính từ.',
  ],
  [
    'require', 'requirement', 'require', 'required', 'mandatorily', 'yêu cầu',
    'Fluency in Spanish is a key _______ for the Madrid account executive role.', 'noun', 'Sau "a key" cần Danh từ.',
    'Please bring all _______ identification documents to orientation on Monday.', 'adj', 'Đứng trước danh từ "identification documents" cần Tính từ.',
  ],
  [
    'respond', 'response', 'respond', 'responsive', 'responsively', 'phản hồi',
    'Our dedicated chat desk received praise for its prompt and _______ service.', 'adj', 'Song song với tính từ "prompt" trước danh từ "service" → Tính từ.',
    'We received an overwhelming _______ to our call for volunteer mentors.', 'noun', 'Sau "an overwhelming" cần Danh từ.',
  ],
  [
    'satisfy', 'satisfaction', 'satisfy', 'satisfactory', 'satisfactorily', 'hài lòng / thỏa đáng',
    'Customer _______ scores climbed for the fourth consecutive quarter.', 'noun', 'Cụm danh từ ghép kinh điển: "Customer satisfaction".',
    'The technician resolved the network outage _______ before business hours began.', 'adv', 'Bổ nghĩa cho động từ "resolved" (đã có tân ngữ) cần Trạng từ.',
  ],
  [
    'secure', 'security', 'secure', 'secure', 'securely', 'bảo mật / an toàn',
    'Please fasten all shipping straps _______ before loading pallets onto the truck.', 'adv', 'Bổ nghĩa cho động từ "fasten" cần Trạng từ.',
    'All visitors must check in at the main _______ desk upon entering the tower.', 'noun', 'Cụm danh từ ghép chuẩn: "security desk".',
  ],
  [
    'select', 'selection', 'select', 'selective', 'selectively', 'lựa chọn',
    'The renovated showroom carries a wider _______ of ergonomic office chairs.', 'noun', 'Sau "a wider" và trước giới từ "of" cần Danh từ.',
    'Judges were highly _______ when shortlisting finalists for the architecture prize.', 'adj', 'Sau "were highly" cần Tính từ.',
  ],
  [
    'signify', 'significance', 'signify', 'significant', 'significantly', 'đáng kể / ý nghĩa',
    'Redesigning the parcel box _______ reduced annual cardboard waste.', 'adv', 'Đứng ngay trước động từ "reduced" cần Trạng từ.',
    'The new rail connector represents a _______ improvement for suburban commuters.', 'adj', 'Giữa "a" và danh từ "improvement" cần Tính từ.',
  ],
  [
    'specialize', 'specialty', 'specialize', 'specialized', 'specifically', 'chuyên môn / chuyên biệt',
    'Maintaining surgical robots requires _______ training certified by the maker.', 'adj', 'Đứng trước danh từ "training" cần Tính từ.',
    'This manual was written _______ for warehouse supervisors and safety leads.', 'adv', 'Kẹp sau "was written" bổ nghĩa cho cụm giới từ "for..." cần Trạng từ.',
  ],
  [
    'succeed', 'success', 'succeed', 'successful', 'successfully', 'thành công',
    'Our engineering team _______ migrated two million customer accounts overnight.', 'adv', 'Đứng trước động từ "migrated" cần Trạng từ.',
    'Careful vendor screening was critical to the _______ launch of the new app.', 'adj', 'Giữa "the" và danh từ "launch" cần Tính từ.',
  ],
  [
    'vary', 'variety', 'vary', 'various', 'variously', 'đa dạng / thay đổi',
    'The hotel restaurant offers a wide _______ of locally sourced breakfast dishes.', 'noun', 'Cụm cố định ETS: "a wide variety of + N số nhiều".',
    'Delegates traveled from _______ countries to attend the clean-energy summit.', 'adj', 'Đứng trước danh từ số nhiều "countries" cần Tính từ ("various").',
  ],
  [
    'verify', 'verification', 'verify', 'verified', 'verifiably', 'xác minh',
    'Two-step identity _______ is now required for all remote VPN logins.', 'noun', 'Danh từ ghép chuẩn: "identity verification".',
    'Accounting clerks must _______ vendor bank routing numbers before wiring funds.', 'verb', 'Sau động từ khuyết thiếu "must" cần Động từ nguyên mẫu.',
  ],
];

// Fix sentence 2 of family #27 ('perform') so base verb 'perform' matches plural subject grammatically
RAW_FAMILIES[26][9] =
  'The redesigned ceramic blades _______ twice as cleanly as standard steel units.';

export const TOEIC_WORD_FAMILY_SEEDS: WordFamilyQuestionSeed[] = RAW_FAMILIES.flatMap(
  ([root, noun, verb, adj, adv, meaning, s1, ans1, tip1, s2, ans2, tip2], idx) => {
    const forms = { noun, verb, adj, adv };
    return [
      {
        id: `wf_${idx + 1}_a`,
        root,
        forms,
        sentence: s1,
        answerForm: ans1,
        meaning,
        ruleTip: tip1,
      },
      {
        id: `wf_${idx + 1}_b`,
        root,
        forms,
        sentence: s2,
        answerForm: ans2,
        meaning,
        ruleTip: tip2,
      },
    ];
  }
);
