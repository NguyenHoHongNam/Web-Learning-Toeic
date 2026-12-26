# ĐẶC TẢ DỰ ÁN: ỨNG DỤNG WEB LUYỆN THI TOEIC 800+ (LOCAL-FIRST PERSONAL APP)

Phiên bản đặc tả: **SPEC v2.1 (Finalized)**

Hãy xây dựng một ứng dụng web luyện thi TOEIC toàn diện mục tiêu 800+ cho cá nhân sử dụng **React 18+ (Vite) + TypeScript + Tailwind CSS**, tích hợp **Google Gemini API** qua SDK chính thức mới nhất **`@google/genai`** (tuyệt đối không dùng SDK cũ `@google/generative-ai`).

**QUY TẮC TRIỂN KHAI BẮT BUỘC:** Không dồn toàn bộ vào 1 lần code gây thiếu sót hoặc làm giả tính năng. Thực hiện tuần tự theo **4 Phase** ở cuối tài liệu; kết thúc mỗi Phase phải đảm bảo `npm run build` thành công không lỗi TypeScript/runtime trước khi sang Phase tiếp theo.

---

## 0. Kiến trúc kỹ thuật & Giao diện
- **Tech Stack:** React 18+, Vite, TypeScript, Tailwind CSS, `@google/genai`, `lucide-react`, `recharts`, `idb` (IndexedDB wrapper), `pdf-lib` (tách trang PDF phía client), `react-markdown` + `remark-gfm` (render đoạn văn Part 6/7 dạng Email, Bảng biểu, Tin nhắn).
- **UI/UX:** Tối giản, độ tương phản cao, tập trung cho luyện đề dài giờ (phong cách Linear/Notion kết hợp giao diện thi máy chuẩn ETS). Hỗ trợ **Light / Dark Mode** lưu vào `localStorage`. Desktop ưu tiên chia 2 cột trong phòng thi.
- **Tổ chức thư mục:**
  - `src/types/toeic.ts` (toàn bộ TypeScript interfaces)
  - `src/db/storage.ts` (IndexedDB + Auto-save + Export/Import JSON không kèm Blob nặng)
  - `src/services/geminiService.ts` (`@google/genai`, `responseSchema`, batching, cache lời giải, hàng đợi giải thích tuần tự)
  - `src/utils/ttsEngine.ts` (Web Speech API với fallback giọng trình duyệt)
  - `src/utils/etsScoring.ts` (bảng quy đổi điểm ETS & định mức tốc độ 800+)
  - `src/utils/srsAlgorithm.ts` (lặp lại ngắt quãng 1 - 3 - 7 - 14 ngày)
  - `src/data/offlineMockData.ts` (bộ đề mẫu đủ Part 1–7 chạy ngay không cần API Key)
  - `src/data/toeicTactics.ts` (cẩm nang chiến thuật 800+, công thức Word Form, Liên từ vs. Giới từ, 100+ cặp Paraphrase ETS)
  - `src/data/studyCurriculum.ts` (trung tâm tự học kiến thức nền trước khi thi: 12 chuyên đề ngữ pháp 800+ kèm Quick Check, 60 từ vựng cốt lõi theo chủ đề, bài khởi động Listening Part 1–2 & cặp từ đồng âm)

---

## 1. Cấu hình Gemini API, Cache & Lưu trữ an toàn
- **Cài đặt API Key:** Nút "Cài đặt API Key" luôn hiển thị trên thanh điều hướng. Cho phép nhập Gemini API Key (ẩn/hiện), nút **"Kiểm tra kết nối"** gọi request nhẹ tới `gemini-2.5-flash` để xác thực, lưu trong `localStorage`.
- **Chuẩn hóa & Kiểm soát Quota Gemini:**
  - Dùng model mặc định `gemini-2.5-flash`, luôn thiết lập `responseMimeType: "application/json"` kèm `responseSchema` chặt chẽ.
  - **Cache lời giải AI:** Lưu mọi kết quả giải thích lỗi sai vào IndexedDB theo `questionId`; khi xem lại đọc thẳng từ cache, không gọi lại API (chỉ gọi lại nếu người dùng bấm "Tạo lại lời giải").
  - **Chống cắt cụt JSON & lỗi 429:** Khi AI sinh đề mới, chỉ sinh theo từng batch nhỏ **15–20 câu/lượt** (không ép 1 request sinh 100–200 câu). Với Mini Test 100 câu / Full Test 200 câu, ưu tiên chọn từ **Ngân hàng đề thật đã nhập**.
  - **Giải thích tuần tự (Sequential Queue):** Hỗ trợ nút **"AI Giải thích lần lượt các câu sai"** chạy tuần tự từng câu cách nhau **1.5–2 giây** kèm nút **Dừng (Stop)** và tiến trình `X/Y câu` để tránh chạm rate limit `429`.
- **Lưu trữ Local-First (IndexedDB + Backup an toàn):**
  - `localStorage`: API Key, Light/Dark Mode, cấu hình phím tắt, tốc độ đọc & tùy chọn ẩn Pre-Part Briefing.
  - `IndexedDB`: Ngân hàng đề thi, Media Blobs (file `.mp3/.wav`, ảnh Part 1 lưu ở object store riêng), lịch sử làm bài (`ExamAttempt`), nháp bài đang làm (`ActiveSession`), sổ tay lỗi sai (`MistakeRecord`), cache lời giải AI (`ExplanationCache`), Flashcard SRS và tiến độ 90 ngày.
  - **Export / Import JSON an toàn:** Mặc định chỉ xuất/nhập **dữ liệu văn bản** (đề thi, tiến độ 90 ngày, lịch sử, lỗi sai, flashcard — nhẹ vài MB) để tuyệt đối tránh tràn RAM (OOM) khi nhồi Audio Blob sang Base64. Nếu đề nào thiếu file audio/ảnh sau khi khôi phục sang máy mới, hiển thị nút **"Gắn lại file Audio/Ảnh"** ngay trên thẻ đề đó.

---

## 2. Tab "Lộ trình 90 ngày (Target 800+)" & Phân tích năng lực
- **Dashboard tổng quan:**
  - Tiến độ ngày (`Ngày X / 90`), chuỗi ngày học liên tiếp (**Streak**), **Streak Freeze** (2 lượt/tháng).
  - **Tách riêng 2 nhóm biểu đồ (Recharts):**
    1. **Biểu đồ điểm ETS (5–495 Listening / 5–495 Reading / Tổng 10–990):** CHỈ tính từ các bài **Mini Test (100 câu)** và **Full Test (200 câu)** để tránh "ảo điểm".
    2. **Biểu đồ Năng lực & Tốc độ theo từng Part (Part 1–7):** Hiển thị `% chính xác` và `Thời gian trung bình (giây/câu)` so sánh với đường chuẩn mục tiêu 800+ (**Part 5 ≤ 20s/câu, Part 6 ≤ 30s/câu, Part 7 ≤ 55s/câu**).
- **Quy tắc ánh xạ ngày học (`currentDay` vs. Thứ thực tế trong tuần):**
  - **Giai đoạn (1 / 2 / 3)** tính theo tiến độ `currentDay` (1–30, 31–60, 61–90).
  - **Bài tập trong ngày** lấy theo **Thứ thực tế của lịch hệ thống (`Thứ 2 – Chủ Nhật`)** để Thứ 7 luôn là ngày làm Mini/Full Test và Chủ Nhật luôn là ngày chữa đề/nghỉ phục hồi dù bắt đầu học vào bất kỳ thứ nào trong tuần. Có nút **"Đổi nhiệm vụ hôm nay"** nếu muốn học lệch lịch.
- **Lịch trình 3 giai đoạn (đủ 7 ngày/tuần):**
  - **Giai đoạn 1 (Ngày 1–30 — Xây nền & Bẫy ngữ pháp):** T2, T4: Part 1, 2 | T3, T5: 30 câu Part 5 + 2 đoạn Part 6 | T6: Ôn từ vựng Paraphrase & Flashcard SRS | T7: Mini Test 100 câu | **CN: Chữa kỹ đề T7 & Nghỉ phục hồi (tự động bảo vệ Streak)**.
  - **Giai đoạn 2 (Ngày 31–60 — Tăng tốc Part 3, 4 & Part 7):** T2, T4: Part 3, 4 | T3, T5: Part 7 (đơn, kép, ba) | T6: Làm lại các câu từng sai | T7: Full Test 200 câu | **CN: Chữa chuyên sâu đề T7 & Nghỉ phục hồi**.
  - **Giai đoạn 3 (Ngày 61–90 — Thực chiến & Tốc độ):** T2, T4, T7: Full Test bấm giờ gắt (10p Part 5, 8p Part 6, 55p Part 7) | T3, T5: Chữa chuyên sâu & Nghe chép chính tả câu sai | T6: Speed Drill tốc độ cao | **CN: Tổng kết điểm yếu & Nghỉ phục hồi**.
- **Nhiệm vụ hôm nay:**
  - Hiển thị checklist theo đúng ngày hiện tại. Nút **"Bắt đầu bài tập hôm nay"** mở hộp thoại chọn nguồn: **"Làm từ Ngân hàng đề thật (ETS/PDF đã nhập)"** (ưu tiên cho Listening & Full Test) hoặc **"AI sinh đề mới (batch 15–20 câu)"**.
  - Chế độ **"Hôm nay bận (Micro-session 10 phút)"**: Làm nhanh 10 câu Part 5 hoặc ôn 15 thẻ SRS vẫn tính giữ Streak.

---

## 3. Tab "Ngân hàng đề & Nhập đề đa nguồn"
Hỗ trợ 4 chế độ nhập đề + danh sách quản lý Ngân hàng đề cá nhân:
1. **Chế độ 1 — Upload Ảnh chụp / File PDF + Audio cục bộ (Vũ khí chính cho đề ETS thật):**
   - Kéo-thả file (`PNG, JPG, WEBP, PDF`) và hỗ trợ **dán nhiều ảnh liên tiếp từ clipboard (`Ctrl+V` / `Cmd+V`)** cho các bài Part 7 đoạn kép/ba dài.
   - Cho phép đính kèm file Audio cục bộ (`.mp3`, `.wav`) lưu dạng Blob trong IndexedDB.
   - Dùng `pdf-lib` cho phép chọn **khoảng trang muốn bóc tách** (VD: trang 1–4) hoặc chia nhỏ theo từng đợt (chunking) trước khi gửi lên Gemini Multimodal (`gemini-2.5-flash`).
2. **Chế độ 2 — Dán văn bản thô (Text/Markdown):**
   - Dán đề copy từ tài liệu ngoài; tự động chia đoạn nếu quá dài rồi gửi Gemini chuẩn hóa thành JSON đề thi.
3. **Chế độ 3 — AI Sinh đề mới (Luyện bổ trợ & Vá điểm yếu):**
   - Chọn Part (**Part 2, 3, 4, 5, 6, 7**; ghi chú Part 1 dùng Chế độ 1 hoặc dữ liệu mẫu), trình độ (**600 / 700 / 800+**), chủ đề (**Business, Office, Finance, HR, Travel, Logistics...**), số lượng câu (tối đa 20 câu/lượt).
   - Part 2, 3, 4 sinh kèm `audioScript` phân rõ vai nhân vật và giới tính.
4. **Chế độ 4 — Cào đề từ Link URL công khai:**
   - Gọi `fetch('https://r.jina.ai/' + url)` để lấy Markdown sạch, rồi đẩy qua Gemini lọc rác và bóc tách câu hỏi (AI tự giải nếu nguồn chưa có đáp án).
   - Ghi chú rõ trên giao diện: chế độ này dành cho trang/blog đề công khai dạng text (Part 5/6/7); nếu gặp lỗi 403/Cloudflare/yêu cầu đăng nhập, hiển thị hướng dẫn chuyển sang copy text (Chế độ 2) hoặc chụp ảnh dán `Ctrl+V` (Chế độ 1).

**Bắt buộc cho cả 4 chế độ:**
- Trạng thái loading rõ từng bước (*"Đang tách trang PDF..." → "AI đang đọc đợt 1/2..." → "Đang chuẩn hóa JSON..."*).
- **Màn hình "Xem trước & Chỉnh sửa nhanh (Preview & Quick Edit)"**: Cho sửa text, đổi đáp án đúng, chỉnh Part, xóa câu lỗi trước khi bấm **"Lưu vào Ngân hàng đề"** hoặc **"Vào phòng thi"**.

---

## 4. Phòng thi Thực chiến, Listening chuẩn hóa & AI Giải thích chuyên sâu
- **Tùy chọn chọn lẻ từng Part & Chế độ làm bài trước khi bắt đầu:**
  - Cho phép chọn **"Làm toàn bộ đề"** HOẶC **tích chọn lẻ từng Part (Part 1–7)** có trong đề (rất tiện để luyện lẻ từng Part từ một bộ Full Test ETS 200 câu), kèm tự động điều chỉnh thời lượng tương ứng.
  - **Practice Mode (Luyện tập):** Chọn đáp án xong hiện ngay đúng/sai, giải thích ngắn/chi tiết, bấm được nút **Tạm dừng (Pause)**, phù hợp Giai đoạn 1 và Speed Drill.
  - **Exam Mode (Thi thật):** Đồng hồ đếm ngược liên tục, nộp hết bài mới chấm và tính điểm.
- **Quy tắc chuẩn thi thật cho Part 1 & Part 2 (Bắt buộc ẩn text khi đang làm bài):**
  - **Part 1 (Tranh):** Trong lúc chưa nộp bài (Exam Mode) hoặc chưa chọn đáp án (Practice Mode), chỉ hiển thị **hình ảnh + 4 nút `(A) (B) (C) (D)`**, ẩn hoàn toàn văn bản 4 câu mô tả. Chỉ hiện nội dung text khi đã nộp bài/đã chọn đáp án (hoặc khi người dùng chủ động bật "Hiện Script").
  - **Part 2 (Hỏi – Đáp):** Trong lúc chưa nộp bài/chưa chọn đáp án, chỉ hiển thị **trình phát Audio + 3 nút `(A) (B) (C)`**, ẩn hoàn toàn văn bản câu hỏi lẫn 3 đáp án.
- **Tự động lưu nháp (Auto-save & Resume):** Mọi đáp án đã khoanh, danh sách Part đã chọn, cờ (Flag), highlight, strikethrough và thời gian còn lại tự động lưu vào IndexedDB (`ActiveSession`) sau mỗi thao tác. Nếu F5 hoặc đóng tab, khi mở lại hiện banner **"Tiếp tục bài đang làm dở"**.
- **Giao diện 2 cột trên Desktop + Công cụ tốc độ cao:**
  - **Pre-Part Briefing:** Trước khi bắt đầu, hiển thị thẻ nhắc nhanh 3 chiến thuật + định mức giây/câu cho Part đó (có checkbox ẩn vĩnh viễn lưu vào `localStorage`).
  - **Highlight văn bản an toàn trên `react-markdown`:** Lưu danh sách highlight theo `{ id, passageIndex, quote, occurrence }` trong React state và render `<mark>` trực tiếp bên trong các text node của `react-markdown` (không dùng `Range.surroundContents` lên DOM và không phá vỡ bảng biểu/in đậm). Khi người dùng bôi đen vắt ngang chữ in đậm/in nghiêng hoặc nhiều dòng/nhiều text node, tự động tách vùng chọn thành từng lát theo mỗi text node con rồi lưu/render lần lượt để không bao giờ bị mất màu. Có nút xóa từng highlight hoặc xóa tất cả.
  - **Gạch bỏ đáp án loại trừ (Strikethrough):** Click chuột phải (hoặc bấm nút gạch ngang nhỏ) vào phương án A/B/C/D để gạch loại trừ nhanh.
  - **Gắn cờ (Flag), Question Palette & Soft Pacing Alert:** Theo dõi thời gian đang dừng ở câu hiện tại; nếu vượt ngưỡng (**30s cho Part 5, 45s cho Part 6, 80s cho Part 7**) đồng hồ câu hiện tại chuyển màu vàng hổ phách nhẹ để nhắc gắn cờ và chuyển câu.
  - **Phím tắt bàn phím:** `A/B/C/D` (hoặc `1/2/3/4`) chọn đáp án, `← / →` chuyển câu, `Space` phát/dừng Audio, `J` tua lùi, `F` gắn cờ, `?` xem bảng phím tắt.
- **Hệ thống Listening tách bạch 2 nguồn (TTS vs. MP3 cục bộ):**
  - **Với đề dùng TTS (`audioScript`):** Dùng Web Speech API xoay vòng 4 accent US/UK/AU/CA và phân giọng Nam/Nữ; tự động fallback sang giọng tiếng Anh có sẵn của trình duyệt nếu thiết bị thiếu voice. Nút tua lùi, lặp A–B và Interactive Transcript hoạt động theo **chỉ số dòng thoại (`lineIndex`)** — bấm vào dòng nào đọc từ dòng đó. Chế độ **Dictation (Nghe chép chính tả)** phát từng câu thoại cho người dùng gõ lại và highlight từ nghe sai/thiếu.
  - **Với đề dùng file MP3 cục bộ (`audioBlobId`):** Trình phát HTML5 Audio có tốc độ `0.8x / 1.0x / 1.2x`, tua nhanh `±5 giây`, **A–B Loop thủ công** (nút "Đặt điểm A" và "Đặt điểm B"). Hỗ trợ lưu `audioStartTime` / `audioEndTime` cho từng `QuestionGroup` (cho phép bấm 1 nút gắn mốc thời gian nhanh khi nghe). **Không dùng `blob.slice()` cắt MP3** (tránh hỏng frame/header VBR): chỉ gửi trực tiếp lên Gemini Multimodal nếu file audio ≤ 15MB; nếu cần cắt đoạn ngắn (≤ 2 phút) từ file dài phải giải mã qua `Web Audio API` xuất ra WAV nhỏ, hoặc ưu tiên dán transcript sẵn kèm gắn mốc thời gian.
- **Chấm điểm & AI Giải thích lỗi sai (tiếng Việt):**
  - Thống kê độ chính xác + giây trung bình/câu theo từng Part; tính điểm ETS nếu làm đủ chuẩn Mini/Full Test.
  - Nút **"AI Giải thích chi tiết"** cho từng câu (có cache IndexedDB) và nút **"AI Giải thích lần lượt các câu sai"** (chạy hàng đợi tuần tự delay 1.5–2s/câu + nút Dừng) trả về JSON gồm:
    1. `errorTag`: Phân loại đúng 1 trong các nhãn chuẩn (*Word Form, Thì & Chia động từ, Giới từ & Liên từ, Từ vựng & Collocation, Suy luận Inference, Câu hỏi NOT/TRUE, Liên kết đa đoạn, Bẫy đồng âm/Phát âm*).
    2. `trapAnalysis`: Chỉ đích danh bẫy khiến đáp án người dùng chọn bị sai.
    3. `formulaAndTips`: Công thức/mẹo nhận diện nhanh dưới 15 giây.
    4. `translation`: Dịch nghĩa câu hỏi/đoạn chứng minh.
    5. `paraphrases`: Danh sách cặp Paraphrase quan trọng (kèm nút **1-click lưu vào Flashcard SRS**).
  - Ô **Ghi chú cá nhân (Personal Note)** dưới mỗi câu sai.

---

## 5. Tab "Học kiến thức trước khi thi", "Sổ tay lỗi sai & Flashcard SRS" & "Cẩm nang 800+"
- **Tab "Học kiến thức" (Trung tâm Tự học nền tảng 800+ — Offline sẵn sàng):**
  - **12 Chuyên đề Ngữ pháp cốt lõi TOEIC 800+:** Word Form, Thì động từ, Hòa hợp S–V, Bị động & Phân từ `-ing/-ed`, Mệnh đề quan hệ & Rút gọn, Liên từ vs. Giới từ, Câu điều kiện & Đảo ngữ (`Should/Were/Had`), So sánh, `To-V` vs `V-ing`, Đại từ & Lượng từ, Thức Giả định (`Subjunctive`), Collocation kinh doanh — mỗi bài có công thức, ví dụ đọc bằng TTS, bẫy ETS, bài **Quick Check** kiểm tra hiểu bài ngay và nút đánh dấu hoàn thành lưu tiến độ.
  - **60 Từ vựng Kinh doanh Cốt lõi theo 6 chủ đề:** Kèm phiên âm IPA, Collocation, câu ví dụ TOEIC, phát âm TTS, **chế độ Ẩn nghĩa tự nhẩm** và nút 1-click đẩy vào Flashcard SRS.
  - **Khởi động Listening:** 18 cụm mô tả tranh Part 1 (tách Hành động vs Trạng thái tĩnh), 10 khuôn mẫu Trả lời gián tiếp Part 2 (nghe cặp Q → A đa giọng) và 12 cặp từ Đồng âm/Gần âm dễ bẫy kèm nút nghe so sánh trực tiếp.
- **Sổ tay lỗi sai:** Tự động lưu câu làm sai vào IndexedDB (bao gồm đầy đủ `imageBlobId`, `audioStartTime`, `audioEndTime` và `examId` để ôn lại câu Listening vẫn xem được tranh và nghe lại đúng đoạn audio); lọc theo Part, `errorTag`, trạng thái (Chưa khắc phục / Đã làm đúng lại). Có nút **"Làm lại các câu từng sai"** và nút **"AI Sinh đề vá điểm yếu"** (lấy Top 3 `errorTag` sai nhiều nhất để sinh bài tập 15 câu chuyên biệt).
- **Flashcard Paraphrase (SRS):** Lật thẻ (Mặt trước: từ trong câu hỏi + ngữ cảnh; Mặt sau: từ tương đương trong bài + nghĩa + nút phát âm TTS). Đánh giá **Quên / Khó / Đã thuộc** để tính `nextReviewAt` theo mốc **1 → 3 → 7 → 14 ngày**. Hiện badge số thẻ cần ôn hôm nay trên thanh điều hướng.
- **Tab / Drawer "Cẩm nang Chiến thuật 800+" (Offline):**
  - Tổng hợp mẹo làm bài từng Part (Part 1–7) kèm ví dụ bẫy kinh điển và định mức tốc độ.
  - Bảng tra nhanh **Hậu tố Word Form** (Danh / Động / Tính / Trạng), **Liên từ vs. Giới từ** hay thi nhất.
  - Bộ **100+ cặp Paraphrase kinh điển của ETS** (có ô tìm kiếm, lọc theo chủ đề và nút 1-click đẩy vào Flashcard SRS để học dần).

---

## 6. Cấu trúc TypeScript Interfaces cốt lõi (`src/types/toeic.ts`)
Định nghĩa đầy đủ các interface sau để đồng bộ toàn bộ ứng dụng:
- `ExamSet`: `{ id, title, description?, sourceType: 'ai' | 'url' | 'file' | 'text' | 'offline', category: 'practice' | 'mini_test' | 'full_test', createdAt, parts: number[], durationMinutes, audioBlobId?: string, groups: QuestionGroup[] }`
- `QuestionGroup`: `{ id, part: 1 | 2 | 3 | 4 | 5 | 6 | 7, passageTitle?: string, passages?: { label: string, content: string }[], imageBlobId?: string, imageUrl?: string, audioStartTime?: number, audioEndTime?: number, audioScript?: { id: string, speaker: string, gender: 'male' | 'female', accent?: 'US' | 'UK' | 'AU' | 'CA', text: string }[], questions: Question[] }` *(Lưu ý: `passages[].content` hỗ trợ Markdown bảng biểu/email và đánh dấu `[1] [2] [3] [4]` cho Part 6/7)*.
- `Question`: `{ id, number, text, options: { A: string, B: string, C: string, D?: string }, correctAnswer: 'A' | 'B' | 'C' | 'D', explanation?: AIExplanation }` *(Lưu ý: `D` là optional vì Part 2 chỉ có 3 đáp án A, B, C)*.
- `HighlightEntry`: `{ id: string, groupId: string, passageIndex: number, quote: string, occurrence: number }`
- `AIExplanation`: `{ errorTag: ErrorTagType, trapAnalysis: string, formulaAndTips: string, translation: string, paraphrases: { source: string, target: string, meaning: string }[], cachedAt: number }`
- `ExamAttempt`: `{ id, examId, examTitle, category, selectedParts: number[], mode: 'practice' | 'exam', startedAt, completedAt, answers: Record<string, AnswerOption>, timeSpentPerQuestion: Record<string, number>, flaggedIds: string[], partStats: Record<number, { correct: number, total: number, avgSeconds: number }>, etsScore?: { listening: number, reading: number, total: number } }`
- `ActiveSession`: Lưu trạng thái bài đang làm dở để Auto-save & Resume (`id, examId, selectedParts, mode, currentIndex, answers, strikethroughs, highlights, flaggedIds, remainingSeconds, elapsedSeconds, timeSpentPerQuestion, updatedAt`).
- `MistakeRecord`: `{ id, questionId, examId, part, questionSnapshot: Question, groupContextSnapshot?: Pick<QuestionGroup, 'passageTitle' | 'passages' | 'audioScript' | 'imageUrl' | 'imageBlobId' | 'audioStartTime' | 'audioEndTime'>, userWrongAnswer: string, errorTag?: ErrorTagType, explanation?: AIExplanation, personalNote?: string, resolved: boolean, wrongCount: number, lastWrongAt: number }`
- `Flashcard`: `{ id, sourcePhrase: string, targetPhrase: string, meaning: string, contextSentence?: string, intervalDays: number, nextReviewAt: number, reviewCount: number, createdAt: number }`
- `StudyProgress`: `{ startDate: string, currentDay: number, streak: number, streakFreezesLeft: number, lastFreezeResetMonth?: string, lastStudyDate?: string, completedDays: Record<string, { dayNumber: number, type: 'full' | 'micro' | 'rest', completedAt: number }> }`

---

## 7. Kế hoạch triển khai theo 4 Phase (BẮT BUỘC LÀM LẦN LƯỢT)
- **Phase 1 (Nền tảng & Phòng thi cốt lõi):** Khởi tạo Vite + React + TS + Tailwind, định nghĩa toàn bộ `src/types/toeic.ts`, thiết lập IndexedDB (`idb`) + `offlineMockData.ts` (đủ Part 1–7) + `toeicTactics.ts` (Cẩm nang 800+ với 100+ cặp Paraphrase ETS, Word Form, Liên từ/Giới từ). Xây dựng khung ứng dụng (Light/Dark mode, điều hướng tab), chọn lẻ từng Part từ đề, Phòng thi 2 cột (Practice Mode + Exam Mode, ẩn text Part 1 & 2 chuẩn thi thật, Auto-save & Resume, Highlight đa-node an toàn trên `react-markdown`, Strikethrough, Flag, Phím tắt, Soft Pacing Alert, Pre-Part Briefing, chấm điểm ETS + thống kê tốc độ từng Part), và Tab/Drawer Cẩm nang 800+.
- **Phase 2 (Gemini Service & Nhập đề đa nguồn):** Tích hợp `@google/genai`, modal cài đặt & test API Key. Xây dựng 4 chế độ nhập đề (Upload nhiều ảnh Ctrl+V / PDF cắt trang bằng `pdf-lib` + đính kèm MP3; Dán text; AI sinh đề batch 15–20 câu; Cào URL `r.jina.ai`), màn hình Preview & Quick Edit và Ngân hàng đề cá nhân.
- **Phase 3 (Listening hoàn chỉnh & AI Giải thích lỗi sai):** Hoàn thiện tách bạch trình phát TTS (line-index loop, fallback giọng, Interactive Transcript, Dictation) và trình phát MP3 cục bộ (tốc độ, ±5s, A–B Loop thủ công, gắn mốc thời gian cho `QuestionGroup`, không dùng `blob.slice()`). Hoàn thiện AI Giải thích lỗi sai chuyên sâu + nút giải thích tuần tự delay 1.5–2s/câu kèm nút Dừng + Cache IndexedDB + Personal Note.
- **Phase 4 (Lộ trình 90 ngày, Smart Review & Backup):** Hoàn thiện Dashboard 90 ngày (3 giai đoạn tách `currentDay` khỏi thứ thực tế T2–CN, Micro-session 10 phút, Streak Freeze, 2 biểu đồ Recharts riêng biệt), Sổ tay lỗi sai (giữ đầy đủ tranh/audio) + nút "AI Sinh đề vá điểm yếu", Flashcard SRS (1-3-7-14 ngày) và Export/Import JSON (text-only kèm cơ chế gắn lại media).
