import type { WordCategory, WordPair } from "@/types/game";

/**
 * 18 chủ đề từ vựng (193 cặp từ) cho game "Ai là Gián Điệp".
 * Nguồn tham khảo: trochoinhom.com/tro-choi/ai-la-gian-diep/tu-khoa/
 */
export const WORD_CATEGORIES: WordCategory[] = [
  {
    "id": "doi-song",
    "label": "Đời sống thường nhật",
    "description": "Các đồ vật, hoạt động quen thuộc – phù hợp cho nhóm mới chơi hoặc gia đình.",
    "difficulty": "easy",
    "tags": [
      "family",
      "icebreaker"
    ]
  },
  {
    "id": "am-thuc",
    "label": "Ẩm thực & đồ uống",
    "description": "Những món ăn, quán quen – tạo nhiều góc mô tả thú vị.",
    "difficulty": "easy",
    "tags": [
      "family",
      "icebreaker"
    ]
  },
  {
    "id": "dia-diem",
    "label": "Địa điểm & hành trình",
    "description": "Địa danh quen thuộc để kiểm tra khả năng mô tả bằng trải nghiệm.",
    "difficulty": "medium",
    "tags": [
      "icebreaker"
    ]
  },
  {
    "id": "cong-nghe",
    "label": "Công nghệ & văn phòng",
    "description": "Từ khóa sát sườn dân công sở, tăng độ “troll” cho nhóm thân quen.",
    "difficulty": "medium",
    "tags": [
      "corporate",
      "online"
    ]
  },
  {
    "id": "nghe-thuat",
    "label": "Nghệ thuật & giải trí",
    "description": "Đòi hỏi khả năng ẩn dụ tinh tế – hợp với nhóm thích sáng tạo.",
    "difficulty": "hard",
    "tags": [
      "icebreaker"
    ]
  },
  {
    "id": "the-thao",
    "label": "Thể thao & vận động",
    "description": "Đem lại năng lượng sôi nổi, dễ liên hệ với đội trẻ trung.",
    "difficulty": "medium",
    "tags": [
      "family",
      "icebreaker"
    ]
  },
  {
    "id": "cam-xuc",
    "label": "Cảm xúc & trạng thái",
    "description": "Chiến thuật mô tả bằng cảm nhận – tăng độ khó vì từ trừu tượng.",
    "difficulty": "hard",
    "tags": [
      "corporate",
      "online"
    ]
  },
  {
    "id": "noi-bo",
    "label": "Chủ đề nội bộ & văn hoá công ty",
    "description": "Gắn với insider joke hoặc dự án – nên cá nhân hoá trước buổi chơi.",
    "difficulty": "hard",
    "tags": [
      "corporate"
    ]
  },
  {
    "id": "dong-vat",
    "label": "Động vật & thiên nhiên",
    "description": "Từ gần gũi thiên nhiên – rất vui khi mô tả bằng hành vi, tiếng kêu.",
    "difficulty": "easy",
    "tags": [
      "family",
      "icebreaker"
    ]
  },
  {
    "id": "phim-truyen-hinh",
    "label": "Phim & truyền hình",
    "description": "Đoán qua cảm xúc, thể loại – hợp nhóm mê phim.",
    "difficulty": "medium",
    "tags": [
      "online",
      "icebreaker"
    ]
  },
  {
    "id": "mang-xa-hoi",
    "label": "Mạng xã hội & xu hướng",
    "description": "Từ khoá gen Z, trend TikTok – nhóm trẻ sẽ rất thích.",
    "difficulty": "medium",
    "tags": [
      "online",
      "icebreaker"
    ]
  },
  {
    "id": "du-lich",
    "label": "Du lịch & trải nghiệm",
    "description": "Mô tả qua cảm giác, khung cảnh – ai đi rồi sẽ biết, ai chưa đi sẽ lộ.",
    "difficulty": "medium",
    "tags": [
      "family",
      "icebreaker"
    ]
  },
  {
    "id": "truong-hoc",
    "label": "Trường học & tuổi thơ",
    "description": "Gợi nhớ kỷ niệm đi học – ai cũng có chuyện để kể.",
    "difficulty": "easy",
    "tags": [
      "family",
      "icebreaker"
    ]
  },
  {
    "id": "am-nhac-viet",
    "label": "Âm nhạc Việt",
    "description": "Nghệ sĩ, bài hát, thể loại Việt – nhóm nghe nhạc nhiều sẽ gây cấn.",
    "difficulty": "hard",
    "tags": [
      "online",
      "icebreaker"
    ]
  },
  {
    "id": "mua-sam",
    "label": "Mua sắm & thương mại",
    "description": "Sale, voucher, sàn TMĐT – ai cũng từng \"cháy ví\".",
    "difficulty": "easy",
    "tags": [
      "family",
      "online"
    ]
  },
  {
    "id": "halloween-le-hoi",
    "label": "Lễ hội & sự kiện",
    "description": "Halloween, Tết, Giáng sinh – mỗi dịp một bộ từ vui.",
    "difficulty": "medium",
    "tags": [
      "family",
      "icebreaker"
    ]
  },
  {
    "id": "suc-khoe",
    "label": "Sức khoẻ & chăm sóc bản thân",
    "description": "Từ về thói quen healthy – nhóm văn phòng rất đồng cảm.",
    "difficulty": "medium",
    "tags": [
      "corporate",
      "family"
    ]
  },
  {
    "id": "ai-cong-nghe-moi",
    "label": "AI & công nghệ mới",
    "description": "ChatGPT, crypto, metaverse – thử thách nhóm am hiểu tech.",
    "difficulty": "hard",
    "tags": [
      "corporate",
      "online"
    ]
  }
];

export const PRESET_WORD_PAIRS: WordPair[] = [
  {
    "id": "doi-song-01",
    "categoryId": "doi-song",
    "category": "Đời sống thường nhật",
    "difficulty": "easy",
    "wordA": "Siêu thị",
    "wordB": "Chợ đêm",
    "note": "Dễ phân biệt bằng khung giờ mở cửa."
  },
  {
    "id": "doi-song-02",
    "categoryId": "doi-song",
    "category": "Đời sống thường nhật",
    "difficulty": "easy",
    "wordA": "Máy giặt",
    "wordB": "Tiệm giặt ủi"
  },
  {
    "id": "doi-song-03",
    "categoryId": "doi-song",
    "category": "Đời sống thường nhật",
    "difficulty": "easy",
    "wordA": "Đồng hồ báo thức",
    "wordB": "Chuông nhà thờ"
  },
  {
    "id": "doi-song-04",
    "categoryId": "doi-song",
    "category": "Đời sống thường nhật",
    "difficulty": "easy",
    "wordA": "Sofa",
    "wordB": "Ghế salon"
  },
  {
    "id": "doi-song-05",
    "categoryId": "doi-song",
    "category": "Đời sống thường nhật",
    "difficulty": "easy",
    "wordA": "Thang máy",
    "wordB": "Thang bộ"
  },
  {
    "id": "doi-song-06",
    "categoryId": "doi-song",
    "category": "Đời sống thường nhật",
    "difficulty": "easy",
    "wordA": "Lịch treo tường",
    "wordB": "Sổ tay"
  },
  {
    "id": "doi-song-07",
    "categoryId": "doi-song",
    "category": "Đời sống thường nhật",
    "difficulty": "easy",
    "wordA": "Tủ lạnh",
    "wordB": "Thùng đá"
  },
  {
    "id": "doi-song-08",
    "categoryId": "doi-song",
    "category": "Đời sống thường nhật",
    "difficulty": "easy",
    "wordA": "Bàn ăn",
    "wordB": "Bàn tiệc"
  },
  {
    "id": "doi-song-09",
    "categoryId": "doi-song",
    "category": "Đời sống thường nhật",
    "difficulty": "easy",
    "wordA": "Bàn chải răng",
    "wordB": "Tăm xỉa"
  },
  {
    "id": "doi-song-10",
    "categoryId": "doi-song",
    "category": "Đời sống thường nhật",
    "difficulty": "easy",
    "wordA": "Xích đu",
    "wordB": "Ghế bập bênh"
  },
  {
    "id": "doi-song-11",
    "categoryId": "doi-song",
    "category": "Đời sống thường nhật",
    "difficulty": "easy",
    "wordA": "Quạt trần",
    "wordB": "Máy lạnh"
  },
  {
    "id": "doi-song-12",
    "categoryId": "doi-song",
    "category": "Đời sống thường nhật",
    "difficulty": "easy",
    "wordA": "Bình hoa",
    "wordB": "Chậu cây"
  },
  {
    "id": "doi-song-13",
    "categoryId": "doi-song",
    "category": "Đời sống thường nhật",
    "difficulty": "easy",
    "wordA": "Gối ôm",
    "wordB": "Gấu bông"
  },
  {
    "id": "am-thuc-01",
    "categoryId": "am-thuc",
    "category": "Ẩm thực & đồ uống",
    "difficulty": "easy",
    "wordA": "Phở bò",
    "wordB": "Hủ tiếu",
    "note": "So sánh nước dùng giúp lộ gián điệp."
  },
  {
    "id": "am-thuc-02",
    "categoryId": "am-thuc",
    "category": "Ẩm thực & đồ uống",
    "difficulty": "easy",
    "wordA": "Trà sữa",
    "wordB": "Sinh tố"
  },
  {
    "id": "am-thuc-03",
    "categoryId": "am-thuc",
    "category": "Ẩm thực & đồ uống",
    "difficulty": "easy",
    "wordA": "Bánh mì",
    "wordB": "Burger"
  },
  {
    "id": "am-thuc-04",
    "categoryId": "am-thuc",
    "category": "Ẩm thực & đồ uống",
    "difficulty": "easy",
    "wordA": "Lẩu thái",
    "wordB": "Lẩu kim chi"
  },
  {
    "id": "am-thuc-05",
    "categoryId": "am-thuc",
    "category": "Ẩm thực & đồ uống",
    "difficulty": "easy",
    "wordA": "Bánh plan",
    "wordB": "Cheese cake"
  },
  {
    "id": "am-thuc-06",
    "categoryId": "am-thuc",
    "category": "Ẩm thực & đồ uống",
    "difficulty": "easy",
    "wordA": "Cơm tấm",
    "wordB": "Bún thịt nướng"
  },
  {
    "id": "am-thuc-07",
    "categoryId": "am-thuc",
    "category": "Ẩm thực & đồ uống",
    "difficulty": "easy",
    "wordA": "Cà phê phin",
    "wordB": "Espresso"
  },
  {
    "id": "am-thuc-08",
    "categoryId": "am-thuc",
    "category": "Ẩm thực & đồ uống",
    "difficulty": "easy",
    "wordA": "Nem nướng",
    "wordB": "Chả giò"
  },
  {
    "id": "am-thuc-09",
    "categoryId": "am-thuc",
    "category": "Ẩm thực & đồ uống",
    "difficulty": "easy",
    "wordA": "Bắp rang",
    "wordB": "Snack khoai"
  },
  {
    "id": "am-thuc-10",
    "categoryId": "am-thuc",
    "category": "Ẩm thực & đồ uống",
    "difficulty": "easy",
    "wordA": "Nước mía",
    "wordB": "Nước dừa"
  },
  {
    "id": "am-thuc-11",
    "categoryId": "am-thuc",
    "category": "Ẩm thực & đồ uống",
    "difficulty": "easy",
    "wordA": "Chè bưởi",
    "wordB": "Chè thái"
  },
  {
    "id": "am-thuc-12",
    "categoryId": "am-thuc",
    "category": "Ẩm thực & đồ uống",
    "difficulty": "easy",
    "wordA": "Gỏi cuốn",
    "wordB": "Bò bía"
  },
  {
    "id": "am-thuc-13",
    "categoryId": "am-thuc",
    "category": "Ẩm thực & đồ uống",
    "difficulty": "easy",
    "wordA": "Xôi mặn",
    "wordB": "Xôi ngọt"
  },
  {
    "id": "dia-diem-01",
    "categoryId": "dia-diem",
    "category": "Địa điểm & hành trình",
    "difficulty": "medium",
    "wordA": "Thư viện",
    "wordB": "Hiệu sách",
    "note": "Hỏi về thẻ mượn sách hay thanh toán."
  },
  {
    "id": "dia-diem-02",
    "categoryId": "dia-diem",
    "category": "Địa điểm & hành trình",
    "difficulty": "medium",
    "wordA": "Công viên nước",
    "wordB": "Hồ bơi"
  },
  {
    "id": "dia-diem-03",
    "categoryId": "dia-diem",
    "category": "Địa điểm & hành trình",
    "difficulty": "medium",
    "wordA": "Ga tàu",
    "wordB": "Sân bay"
  },
  {
    "id": "dia-diem-04",
    "categoryId": "dia-diem",
    "category": "Địa điểm & hành trình",
    "difficulty": "medium",
    "wordA": "Bưu điện",
    "wordB": "Cửa hàng tiện lợi"
  },
  {
    "id": "dia-diem-05",
    "categoryId": "dia-diem",
    "category": "Địa điểm & hành trình",
    "difficulty": "medium",
    "wordA": "Saigon Waterbus",
    "wordB": "Phà"
  },
  {
    "id": "dia-diem-06",
    "categoryId": "dia-diem",
    "category": "Địa điểm & hành trình",
    "difficulty": "medium",
    "wordA": "Chợ nổi",
    "wordB": "Làng nghề"
  },
  {
    "id": "dia-diem-07",
    "categoryId": "dia-diem",
    "category": "Địa điểm & hành trình",
    "difficulty": "medium",
    "wordA": "Khu phố đi bộ",
    "wordB": "Night club"
  },
  {
    "id": "dia-diem-08",
    "categoryId": "dia-diem",
    "category": "Địa điểm & hành trình",
    "difficulty": "medium",
    "wordA": "Núi Bà Đen",
    "wordB": "Bà Nà Hills"
  },
  {
    "id": "dia-diem-09",
    "categoryId": "dia-diem",
    "category": "Địa điểm & hành trình",
    "difficulty": "medium",
    "wordA": "Cầu Rồng",
    "wordB": "Cầu Thủ Thiêm"
  },
  {
    "id": "dia-diem-10",
    "categoryId": "dia-diem",
    "category": "Địa điểm & hành trình",
    "difficulty": "medium",
    "wordA": "Phố cổ Hội An",
    "wordB": "Làng gốm"
  },
  {
    "id": "dia-diem-11",
    "categoryId": "dia-diem",
    "category": "Địa điểm & hành trình",
    "difficulty": "medium",
    "wordA": "Bến Nhà Rồng",
    "wordB": "Dinh Độc Lập"
  },
  {
    "id": "dia-diem-12",
    "categoryId": "dia-diem",
    "category": "Địa điểm & hành trình",
    "difficulty": "medium",
    "wordA": "Chùa Một Cột",
    "wordB": "Chùa Bái Đính"
  },
  {
    "id": "cong-nghe-01",
    "categoryId": "cong-nghe",
    "category": "Công nghệ & văn phòng",
    "difficulty": "medium",
    "wordA": "Bảng kanban",
    "wordB": "Timeline Gantt",
    "note": "Nhận biết cách quản lý tiến độ."
  },
  {
    "id": "cong-nghe-02",
    "categoryId": "cong-nghe",
    "category": "Công nghệ & văn phòng",
    "difficulty": "medium",
    "wordA": "Sprint retrospective",
    "wordB": "Daily standup"
  },
  {
    "id": "cong-nghe-03",
    "categoryId": "cong-nghe",
    "category": "Công nghệ & văn phòng",
    "difficulty": "medium",
    "wordA": "USB-C hub",
    "wordB": "Dock laptop"
  },
  {
    "id": "cong-nghe-04",
    "categoryId": "cong-nghe",
    "category": "Công nghệ & văn phòng",
    "difficulty": "medium",
    "wordA": "Hackathon",
    "wordB": "Workshop"
  },
  {
    "id": "cong-nghe-05",
    "categoryId": "cong-nghe",
    "category": "Công nghệ & văn phòng",
    "difficulty": "medium",
    "wordA": "Sơ đồ tư duy",
    "wordB": "Mind map"
  },
  {
    "id": "cong-nghe-06",
    "categoryId": "cong-nghe",
    "category": "Công nghệ & văn phòng",
    "difficulty": "medium",
    "wordA": "Password manager",
    "wordB": "OTP token"
  },
  {
    "id": "cong-nghe-07",
    "categoryId": "cong-nghe",
    "category": "Công nghệ & văn phòng",
    "difficulty": "medium",
    "wordA": "Slack huddle",
    "wordB": "Zoom breakout"
  },
  {
    "id": "cong-nghe-08",
    "categoryId": "cong-nghe",
    "category": "Công nghệ & văn phòng",
    "difficulty": "medium",
    "wordA": "Figma",
    "wordB": "Miro"
  },
  {
    "id": "cong-nghe-09",
    "categoryId": "cong-nghe",
    "category": "Công nghệ & văn phòng",
    "difficulty": "medium",
    "wordA": "Storyboard",
    "wordB": "Wireframe"
  },
  {
    "id": "cong-nghe-10",
    "categoryId": "cong-nghe",
    "category": "Công nghệ & văn phòng",
    "difficulty": "medium",
    "wordA": "Serverless",
    "wordB": "Microservice"
  },
  {
    "id": "cong-nghe-11",
    "categoryId": "cong-nghe",
    "category": "Công nghệ & văn phòng",
    "difficulty": "medium",
    "wordA": "Pull request",
    "wordB": "Code review"
  },
  {
    "id": "cong-nghe-12",
    "categoryId": "cong-nghe",
    "category": "Công nghệ & văn phòng",
    "difficulty": "medium",
    "wordA": "Dark mode",
    "wordB": "Light mode"
  },
  {
    "id": "cong-nghe-13",
    "categoryId": "cong-nghe",
    "category": "Công nghệ & văn phòng",
    "difficulty": "medium",
    "wordA": "Notion",
    "wordB": "Google Docs"
  },
  {
    "id": "nghe-thuat-01",
    "categoryId": "nghe-thuat",
    "category": "Nghệ thuật & giải trí",
    "difficulty": "hard",
    "wordA": "Nhạc Jazz",
    "wordB": "Nhạc Blues",
    "note": "Nói về tiết tấu sẽ tố gián điệp."
  },
  {
    "id": "nghe-thuat-02",
    "categoryId": "nghe-thuat",
    "category": "Nghệ thuật & giải trí",
    "difficulty": "hard",
    "wordA": "Ballet",
    "wordB": "Múa đương đại"
  },
  {
    "id": "nghe-thuat-03",
    "categoryId": "nghe-thuat",
    "category": "Nghệ thuật & giải trí",
    "difficulty": "hard",
    "wordA": "Comic",
    "wordB": "Graphic novel"
  },
  {
    "id": "nghe-thuat-04",
    "categoryId": "nghe-thuat",
    "category": "Nghệ thuật & giải trí",
    "difficulty": "hard",
    "wordA": "Phim arthouse",
    "wordB": "Phim indie"
  },
  {
    "id": "nghe-thuat-05",
    "categoryId": "nghe-thuat",
    "category": "Nghệ thuật & giải trí",
    "difficulty": "hard",
    "wordA": "Phim noir",
    "wordB": "Trinh thám cổ điển"
  },
  {
    "id": "nghe-thuat-06",
    "categoryId": "nghe-thuat",
    "category": "Nghệ thuật & giải trí",
    "difficulty": "hard",
    "wordA": "Pop art",
    "wordB": "Impressionism"
  },
  {
    "id": "nghe-thuat-07",
    "categoryId": "nghe-thuat",
    "category": "Nghệ thuật & giải trí",
    "difficulty": "hard",
    "wordA": "Lễ hội âm nhạc",
    "wordB": "Live session"
  },
  {
    "id": "nghe-thuat-08",
    "categoryId": "nghe-thuat",
    "category": "Nghệ thuật & giải trí",
    "difficulty": "hard",
    "wordA": "Đàn cello",
    "wordB": "Đàn contrabass"
  },
  {
    "id": "nghe-thuat-09",
    "categoryId": "nghe-thuat",
    "category": "Nghệ thuật & giải trí",
    "difficulty": "hard",
    "wordA": "Âm thanh binaural",
    "wordB": "Lo-fi chill"
  },
  {
    "id": "nghe-thuat-10",
    "categoryId": "nghe-thuat",
    "category": "Nghệ thuật & giải trí",
    "difficulty": "hard",
    "wordA": "Kịch nói",
    "wordB": "Improvisation"
  },
  {
    "id": "the-thao-01",
    "categoryId": "the-thao",
    "category": "Thể thao & vận động",
    "difficulty": "medium",
    "wordA": "Cầu lông",
    "wordB": "Tennis",
    "note": "Dây cước hay lưới giúp phân biệt."
  },
  {
    "id": "the-thao-02",
    "categoryId": "the-thao",
    "category": "Thể thao & vận động",
    "difficulty": "medium",
    "wordA": "Leo núi nhân tạo",
    "wordB": "Tập xà đơn"
  },
  {
    "id": "the-thao-03",
    "categoryId": "the-thao",
    "category": "Thể thao & vận động",
    "difficulty": "medium",
    "wordA": "Trượt patin",
    "wordB": "Trượt ván"
  },
  {
    "id": "the-thao-04",
    "categoryId": "the-thao",
    "category": "Thể thao & vận động",
    "difficulty": "medium",
    "wordA": "Đua xe đạp",
    "wordB": "Tour phượt"
  },
  {
    "id": "the-thao-05",
    "categoryId": "the-thao",
    "category": "Thể thao & vận động",
    "difficulty": "medium",
    "wordA": "Gym",
    "wordB": "Crossfit"
  },
  {
    "id": "the-thao-06",
    "categoryId": "the-thao",
    "category": "Thể thao & vận động",
    "difficulty": "medium",
    "wordA": "Yoga",
    "wordB": "Pilates"
  },
  {
    "id": "the-thao-07",
    "categoryId": "the-thao",
    "category": "Thể thao & vận động",
    "difficulty": "medium",
    "wordA": "Bơi tiếp sức",
    "wordB": "Bơi tự do"
  },
  {
    "id": "the-thao-08",
    "categoryId": "the-thao",
    "category": "Thể thao & vận động",
    "difficulty": "medium",
    "wordA": "Lướt ván",
    "wordB": "Lướt sóng"
  },
  {
    "id": "the-thao-09",
    "categoryId": "the-thao",
    "category": "Thể thao & vận động",
    "difficulty": "medium",
    "wordA": "Bóng rổ 3x3",
    "wordB": "Bóng rổ 5 người"
  },
  {
    "id": "the-thao-10",
    "categoryId": "the-thao",
    "category": "Thể thao & vận động",
    "difficulty": "medium",
    "wordA": "Đá cầu",
    "wordB": "Đá banh"
  },
  {
    "id": "the-thao-11",
    "categoryId": "the-thao",
    "category": "Thể thao & vận động",
    "difficulty": "medium",
    "wordA": "Võ taekwondo",
    "wordB": "Võ karate"
  },
  {
    "id": "the-thao-12",
    "categoryId": "the-thao",
    "category": "Thể thao & vận động",
    "difficulty": "medium",
    "wordA": "Nhảy dây",
    "wordB": "Nhảy bao bố"
  },
  {
    "id": "cam-xuc-01",
    "categoryId": "cam-xuc",
    "category": "Cảm xúc & trạng thái",
    "difficulty": "hard",
    "wordA": "Hào hứng",
    "wordB": "Phấn khích",
    "note": "Nhấn mạnh cấp độ cảm xúc."
  },
  {
    "id": "cam-xuc-02",
    "categoryId": "cam-xuc",
    "category": "Cảm xúc & trạng thái",
    "difficulty": "hard",
    "wordA": "Bồn chồn",
    "wordB": "Nôn nao"
  },
  {
    "id": "cam-xuc-03",
    "categoryId": "cam-xuc",
    "category": "Cảm xúc & trạng thái",
    "difficulty": "hard",
    "wordA": "Thu mình",
    "wordB": "Lặng im"
  },
  {
    "id": "cam-xuc-04",
    "categoryId": "cam-xuc",
    "category": "Cảm xúc & trạng thái",
    "difficulty": "hard",
    "wordA": "Bay bổng",
    "wordB": "Mơ màng"
  },
  {
    "id": "cam-xuc-05",
    "categoryId": "cam-xuc",
    "category": "Cảm xúc & trạng thái",
    "difficulty": "hard",
    "wordA": "Tỉnh táo",
    "wordB": "Minh mẫn"
  },
  {
    "id": "cam-xuc-06",
    "categoryId": "cam-xuc",
    "category": "Cảm xúc & trạng thái",
    "difficulty": "hard",
    "wordA": "Hoài niệm",
    "wordB": "Lưu luyến"
  },
  {
    "id": "cam-xuc-07",
    "categoryId": "cam-xuc",
    "category": "Cảm xúc & trạng thái",
    "difficulty": "hard",
    "wordA": "Choáng ngợp",
    "wordB": "Ngợp thở"
  },
  {
    "id": "cam-xuc-08",
    "categoryId": "cam-xuc",
    "category": "Cảm xúc & trạng thái",
    "difficulty": "hard",
    "wordA": "An tâm",
    "wordB": "Yên lòng"
  },
  {
    "id": "cam-xuc-09",
    "categoryId": "cam-xuc",
    "category": "Cảm xúc & trạng thái",
    "difficulty": "hard",
    "wordA": "Quyết đoán",
    "wordB": "Dứt khoát"
  },
  {
    "id": "cam-xuc-10",
    "categoryId": "cam-xuc",
    "category": "Cảm xúc & trạng thái",
    "difficulty": "hard",
    "wordA": "Lúng túng",
    "wordB": "Bối rối"
  },
  {
    "id": "noi-bo-01",
    "categoryId": "noi-bo",
    "category": "Chủ đề nội bộ & văn hoá công ty",
    "difficulty": "hard",
    "wordA": "All-hands",
    "wordB": "Townhall",
    "note": "Đặt câu hỏi về người dẫn chương trình."
  },
  {
    "id": "noi-bo-02",
    "categoryId": "noi-bo",
    "category": "Chủ đề nội bộ & văn hoá công ty",
    "difficulty": "hard",
    "wordA": "OKR quý",
    "wordB": "KPI năm"
  },
  {
    "id": "noi-bo-03",
    "categoryId": "noi-bo",
    "category": "Chủ đề nội bộ & văn hoá công ty",
    "difficulty": "hard",
    "wordA": "Quỹ cà phê",
    "wordB": "Tiệc thứ sáu"
  },
  {
    "id": "noi-bo-04",
    "categoryId": "noi-bo",
    "category": "Chủ đề nội bộ & văn hoá công ty",
    "difficulty": "hard",
    "wordA": "Sổ tay nhân viên",
    "wordB": "Wiki nội bộ"
  },
  {
    "id": "noi-bo-05",
    "categoryId": "noi-bo",
    "category": "Chủ đề nội bộ & văn hoá công ty",
    "difficulty": "hard",
    "wordA": "Đội sản phẩm",
    "wordB": "Tribe"
  },
  {
    "id": "noi-bo-06",
    "categoryId": "noi-bo",
    "category": "Chủ đề nội bộ & văn hoá công ty",
    "difficulty": "hard",
    "wordA": "Hành trình khách hàng",
    "wordB": "User journey"
  },
  {
    "id": "noi-bo-07",
    "categoryId": "noi-bo",
    "category": "Chủ đề nội bộ & văn hoá công ty",
    "difficulty": "hard",
    "wordA": "Họp one-on-one",
    "wordB": "Retro nhóm"
  },
  {
    "id": "noi-bo-08",
    "categoryId": "noi-bo",
    "category": "Chủ đề nội bộ & văn hoá công ty",
    "difficulty": "hard",
    "wordA": "Trao giải MVP",
    "wordB": "Trao giải Best Effort"
  },
  {
    "id": "noi-bo-09",
    "categoryId": "noi-bo",
    "category": "Chủ đề nội bộ & văn hoá công ty",
    "difficulty": "hard",
    "wordA": "Onboarding",
    "wordB": "Buddy system"
  },
  {
    "id": "noi-bo-10",
    "categoryId": "noi-bo",
    "category": "Chủ đề nội bộ & văn hoá công ty",
    "difficulty": "hard",
    "wordA": "Camp ngoài thành",
    "wordB": "Company trip"
  },
  {
    "id": "dong-vat-01",
    "categoryId": "dong-vat",
    "category": "Động vật & thiên nhiên",
    "difficulty": "easy",
    "wordA": "Mèo nhà",
    "wordB": "Mèo rừng",
    "note": "Hỏi về nơi sống dễ lộ gián điệp."
  },
  {
    "id": "dong-vat-02",
    "categoryId": "dong-vat",
    "category": "Động vật & thiên nhiên",
    "difficulty": "easy",
    "wordA": "Chó Husky",
    "wordB": "Chó Phú Quốc"
  },
  {
    "id": "dong-vat-03",
    "categoryId": "dong-vat",
    "category": "Động vật & thiên nhiên",
    "difficulty": "easy",
    "wordA": "Cá heo",
    "wordB": "Cá voi"
  },
  {
    "id": "dong-vat-04",
    "categoryId": "dong-vat",
    "category": "Động vật & thiên nhiên",
    "difficulty": "easy",
    "wordA": "Đại bàng",
    "wordB": "Diều hâu"
  },
  {
    "id": "dong-vat-05",
    "categoryId": "dong-vat",
    "category": "Động vật & thiên nhiên",
    "difficulty": "easy",
    "wordA": "Rùa biển",
    "wordB": "Rùa cạn"
  },
  {
    "id": "dong-vat-06",
    "categoryId": "dong-vat",
    "category": "Động vật & thiên nhiên",
    "difficulty": "easy",
    "wordA": "Ong mật",
    "wordB": "Bướm"
  },
  {
    "id": "dong-vat-07",
    "categoryId": "dong-vat",
    "category": "Động vật & thiên nhiên",
    "difficulty": "easy",
    "wordA": "Voi châu Á",
    "wordB": "Voi châu Phi"
  },
  {
    "id": "dong-vat-08",
    "categoryId": "dong-vat",
    "category": "Động vật & thiên nhiên",
    "difficulty": "easy",
    "wordA": "Cú mèo",
    "wordB": "Chim cánh cụt"
  },
  {
    "id": "dong-vat-09",
    "categoryId": "dong-vat",
    "category": "Động vật & thiên nhiên",
    "difficulty": "easy",
    "wordA": "Hươu cao cổ",
    "wordB": "Ngựa vằn"
  },
  {
    "id": "dong-vat-10",
    "categoryId": "dong-vat",
    "category": "Động vật & thiên nhiên",
    "difficulty": "easy",
    "wordA": "Khỉ đột",
    "wordB": "Tinh tinh"
  },
  {
    "id": "phim-truyen-hinh-01",
    "categoryId": "phim-truyen-hinh",
    "category": "Phim & truyền hình",
    "difficulty": "medium",
    "wordA": "Running Man",
    "wordB": "Squid Game",
    "note": "Cùng gameshow Hàn nhưng khác tông."
  },
  {
    "id": "phim-truyen-hinh-02",
    "categoryId": "phim-truyen-hinh",
    "category": "Phim & truyền hình",
    "difficulty": "medium",
    "wordA": "Hai Phượng",
    "wordB": "Lật Mặt"
  },
  {
    "id": "phim-truyen-hinh-03",
    "categoryId": "phim-truyen-hinh",
    "category": "Phim & truyền hình",
    "difficulty": "medium",
    "wordA": "Marvel",
    "wordB": "DC"
  },
  {
    "id": "phim-truyen-hinh-04",
    "categoryId": "phim-truyen-hinh",
    "category": "Phim & truyền hình",
    "difficulty": "medium",
    "wordA": "Netflix",
    "wordB": "Disney+"
  },
  {
    "id": "phim-truyen-hinh-05",
    "categoryId": "phim-truyen-hinh",
    "category": "Phim & truyền hình",
    "difficulty": "medium",
    "wordA": "Anime",
    "wordB": "Hoạt hình 3D"
  },
  {
    "id": "phim-truyen-hinh-06",
    "categoryId": "phim-truyen-hinh",
    "category": "Phim & truyền hình",
    "difficulty": "medium",
    "wordA": "Phim tài liệu",
    "wordB": "Phim dựa trên sự kiện thật"
  },
  {
    "id": "phim-truyen-hinh-07",
    "categoryId": "phim-truyen-hinh",
    "category": "Phim & truyền hình",
    "difficulty": "medium",
    "wordA": "Rap Việt",
    "wordB": "King of Rap"
  },
  {
    "id": "phim-truyen-hinh-08",
    "categoryId": "phim-truyen-hinh",
    "category": "Phim & truyền hình",
    "difficulty": "medium",
    "wordA": "K-Drama",
    "wordB": "C-Drama"
  },
  {
    "id": "phim-truyen-hinh-09",
    "categoryId": "phim-truyen-hinh",
    "category": "Phim & truyền hình",
    "difficulty": "medium",
    "wordA": "Harry Potter",
    "wordB": "Lord of the Rings"
  },
  {
    "id": "phim-truyen-hinh-10",
    "categoryId": "phim-truyen-hinh",
    "category": "Phim & truyền hình",
    "difficulty": "medium",
    "wordA": "Parasite",
    "wordB": "Us (Jordan Peele)"
  },
  {
    "id": "mang-xa-hoi-01",
    "categoryId": "mang-xa-hoi",
    "category": "Mạng xã hội & xu hướng",
    "difficulty": "medium",
    "wordA": "TikTok",
    "wordB": "YouTube Shorts",
    "note": "Hỏi về thuật toán gợi ý."
  },
  {
    "id": "mang-xa-hoi-02",
    "categoryId": "mang-xa-hoi",
    "category": "Mạng xã hội & xu hướng",
    "difficulty": "medium",
    "wordA": "Story Instagram",
    "wordB": "Story Facebook"
  },
  {
    "id": "mang-xa-hoi-03",
    "categoryId": "mang-xa-hoi",
    "category": "Mạng xã hội & xu hướng",
    "difficulty": "medium",
    "wordA": "Livestream bán hàng",
    "wordB": "Đấu giá online"
  },
  {
    "id": "mang-xa-hoi-04",
    "categoryId": "mang-xa-hoi",
    "category": "Mạng xã hội & xu hướng",
    "difficulty": "medium",
    "wordA": "Meme",
    "wordB": "Sticker"
  },
  {
    "id": "mang-xa-hoi-05",
    "categoryId": "mang-xa-hoi",
    "category": "Mạng xã hội & xu hướng",
    "difficulty": "medium",
    "wordA": "Filter AR",
    "wordB": "Deepfake"
  },
  {
    "id": "mang-xa-hoi-06",
    "categoryId": "mang-xa-hoi",
    "category": "Mạng xã hội & xu hướng",
    "difficulty": "medium",
    "wordA": "Influencer",
    "wordB": "KOL"
  },
  {
    "id": "mang-xa-hoi-07",
    "categoryId": "mang-xa-hoi",
    "category": "Mạng xã hội & xu hướng",
    "difficulty": "medium",
    "wordA": "Podcast",
    "wordB": "Audiobook"
  },
  {
    "id": "mang-xa-hoi-08",
    "categoryId": "mang-xa-hoi",
    "category": "Mạng xã hội & xu hướng",
    "difficulty": "medium",
    "wordA": "Group chat",
    "wordB": "Forum"
  },
  {
    "id": "mang-xa-hoi-09",
    "categoryId": "mang-xa-hoi",
    "category": "Mạng xã hội & xu hướng",
    "difficulty": "medium",
    "wordA": "Unbox",
    "wordB": "Review"
  },
  {
    "id": "mang-xa-hoi-10",
    "categoryId": "mang-xa-hoi",
    "category": "Mạng xã hội & xu hướng",
    "difficulty": "medium",
    "wordA": "Cancel culture",
    "wordB": "Boycott"
  },
  {
    "id": "du-lich-01",
    "categoryId": "du-lich",
    "category": "Du lịch & trải nghiệm",
    "difficulty": "medium",
    "wordA": "Glamping",
    "wordB": "Cắm trại",
    "note": "Khác nhau ở mức độ tiện nghi."
  },
  {
    "id": "du-lich-02",
    "categoryId": "du-lich",
    "category": "Du lịch & trải nghiệm",
    "difficulty": "medium",
    "wordA": "Resort",
    "wordB": "Homestay"
  },
  {
    "id": "du-lich-03",
    "categoryId": "du-lich",
    "category": "Du lịch & trải nghiệm",
    "difficulty": "medium",
    "wordA": "Đi phượt",
    "wordB": "City tour"
  },
  {
    "id": "du-lich-04",
    "categoryId": "du-lich",
    "category": "Du lịch & trải nghiệm",
    "difficulty": "medium",
    "wordA": "Lặn biển",
    "wordB": "Lướt sóng"
  },
  {
    "id": "du-lich-05",
    "categoryId": "du-lich",
    "category": "Du lịch & trải nghiệm",
    "difficulty": "medium",
    "wordA": "Xe khách giường nằm",
    "wordB": "Tàu hoả"
  },
  {
    "id": "du-lich-06",
    "categoryId": "du-lich",
    "category": "Du lịch & trải nghiệm",
    "difficulty": "medium",
    "wordA": "Đà Lạt",
    "wordB": "Sapa"
  },
  {
    "id": "du-lich-07",
    "categoryId": "du-lich",
    "category": "Du lịch & trải nghiệm",
    "difficulty": "medium",
    "wordA": "Phú Quốc",
    "wordB": "Côn Đảo"
  },
  {
    "id": "du-lich-08",
    "categoryId": "du-lich",
    "category": "Du lịch & trải nghiệm",
    "difficulty": "medium",
    "wordA": "Chợ đêm",
    "wordB": "Phố đi bộ"
  },
  {
    "id": "du-lich-09",
    "categoryId": "du-lich",
    "category": "Du lịch & trải nghiệm",
    "difficulty": "medium",
    "wordA": "Vé máy bay giá rẻ",
    "wordB": "Voucher khách sạn"
  },
  {
    "id": "du-lich-10",
    "categoryId": "du-lich",
    "category": "Du lịch & trải nghiệm",
    "difficulty": "medium",
    "wordA": "Passport",
    "wordB": "Visa"
  },
  {
    "id": "truong-hoc-01",
    "categoryId": "truong-hoc",
    "category": "Trường học & tuổi thơ",
    "difficulty": "easy",
    "wordA": "Giờ ra chơi",
    "wordB": "Giờ thể dục",
    "note": "Cùng được chạy nhảy nhưng khác hoàn toàn."
  },
  {
    "id": "truong-hoc-02",
    "categoryId": "truong-hoc",
    "category": "Trường học & tuổi thơ",
    "difficulty": "easy",
    "wordA": "Bảng đen",
    "wordB": "Máy chiếu"
  },
  {
    "id": "truong-hoc-03",
    "categoryId": "truong-hoc",
    "category": "Trường học & tuổi thơ",
    "difficulty": "easy",
    "wordA": "Bài kiểm tra",
    "wordB": "Bài thuyết trình"
  },
  {
    "id": "truong-hoc-04",
    "categoryId": "truong-hoc",
    "category": "Trường học & tuổi thơ",
    "difficulty": "easy",
    "wordA": "Căn tin",
    "wordB": "Xe bánh mì trước cổng"
  },
  {
    "id": "truong-hoc-05",
    "categoryId": "truong-hoc",
    "category": "Trường học & tuổi thơ",
    "difficulty": "easy",
    "wordA": "Sổ liên lạc",
    "wordB": "Group phụ huynh"
  },
  {
    "id": "truong-hoc-06",
    "categoryId": "truong-hoc",
    "category": "Trường học & tuổi thơ",
    "difficulty": "easy",
    "wordA": "Trực nhật",
    "wordB": "Lao động công ích"
  },
  {
    "id": "truong-hoc-07",
    "categoryId": "truong-hoc",
    "category": "Trường học & tuổi thơ",
    "difficulty": "easy",
    "wordA": "Kẹo mút",
    "wordB": "Kẹo cao su"
  },
  {
    "id": "truong-hoc-08",
    "categoryId": "truong-hoc",
    "category": "Trường học & tuổi thơ",
    "difficulty": "easy",
    "wordA": "Bi ve",
    "wordB": "Dây thun"
  },
  {
    "id": "truong-hoc-09",
    "categoryId": "truong-hoc",
    "category": "Trường học & tuổi thơ",
    "difficulty": "easy",
    "wordA": "Cặp sách",
    "wordB": "Ba lô"
  },
  {
    "id": "truong-hoc-10",
    "categoryId": "truong-hoc",
    "category": "Trường học & tuổi thơ",
    "difficulty": "easy",
    "wordA": "Lớp trưởng",
    "wordB": "Bí thư"
  },
  {
    "id": "am-nhac-viet-01",
    "categoryId": "am-nhac-viet",
    "category": "Âm nhạc Việt",
    "difficulty": "hard",
    "wordA": "Sơn Tùng M-TP",
    "wordB": "Jack",
    "note": "Cùng dòng pop nhưng khác phong cách."
  },
  {
    "id": "am-nhac-viet-02",
    "categoryId": "am-nhac-viet",
    "category": "Âm nhạc Việt",
    "difficulty": "hard",
    "wordA": "Bolero",
    "wordB": "Nhạc vàng"
  },
  {
    "id": "am-nhac-viet-03",
    "categoryId": "am-nhac-viet",
    "category": "Âm nhạc Việt",
    "difficulty": "hard",
    "wordA": "Rap underground",
    "wordB": "Rap mainstream"
  },
  {
    "id": "am-nhac-viet-04",
    "categoryId": "am-nhac-viet",
    "category": "Âm nhạc Việt",
    "difficulty": "hard",
    "wordA": "Nhạc EDM",
    "wordB": "Nhạc remix"
  },
  {
    "id": "am-nhac-viet-05",
    "categoryId": "am-nhac-viet",
    "category": "Âm nhạc Việt",
    "difficulty": "hard",
    "wordA": "Hoàng Thuỳ Linh",
    "wordB": "Bích Phương"
  },
  {
    "id": "am-nhac-viet-06",
    "categoryId": "am-nhac-viet",
    "category": "Âm nhạc Việt",
    "difficulty": "hard",
    "wordA": "Karaoke",
    "wordB": "Hát đám cưới"
  },
  {
    "id": "am-nhac-viet-07",
    "categoryId": "am-nhac-viet",
    "category": "Âm nhạc Việt",
    "difficulty": "hard",
    "wordA": "Nhạc phim",
    "wordB": "Nhạc quảng cáo"
  },
  {
    "id": "am-nhac-viet-08",
    "categoryId": "am-nhac-viet",
    "category": "Âm nhạc Việt",
    "difficulty": "hard",
    "wordA": "Đen Vâu",
    "wordB": "Wowy"
  },
  {
    "id": "am-nhac-viet-09",
    "categoryId": "am-nhac-viet",
    "category": "Âm nhạc Việt",
    "difficulty": "hard",
    "wordA": "Indie Việt",
    "wordB": "Nhạc trữ tình"
  },
  {
    "id": "am-nhac-viet-10",
    "categoryId": "am-nhac-viet",
    "category": "Âm nhạc Việt",
    "difficulty": "hard",
    "wordA": "Liveshow",
    "wordB": "Concert"
  },
  {
    "id": "mua-sam-01",
    "categoryId": "mua-sam",
    "category": "Mua sắm & thương mại",
    "difficulty": "easy",
    "wordA": "Shopee",
    "wordB": "Lazada",
    "note": "Hỏi về màu sắc app."
  },
  {
    "id": "mua-sam-02",
    "categoryId": "mua-sam",
    "category": "Mua sắm & thương mại",
    "difficulty": "easy",
    "wordA": "Flash sale",
    "wordB": "Mã giảm giá"
  },
  {
    "id": "mua-sam-03",
    "categoryId": "mua-sam",
    "category": "Mua sắm & thương mại",
    "difficulty": "easy",
    "wordA": "Mua trả góp",
    "wordB": "Mua trả thẳng"
  },
  {
    "id": "mua-sam-04",
    "categoryId": "mua-sam",
    "category": "Mua sắm & thương mại",
    "difficulty": "easy",
    "wordA": "Cửa hàng tiện lợi",
    "wordB": "Tạp hoá"
  },
  {
    "id": "mua-sam-05",
    "categoryId": "mua-sam",
    "category": "Mua sắm & thương mại",
    "difficulty": "easy",
    "wordA": "Thử đồ",
    "wordB": "Order online"
  },
  {
    "id": "mua-sam-06",
    "categoryId": "mua-sam",
    "category": "Mua sắm & thương mại",
    "difficulty": "easy",
    "wordA": "Túi giấy",
    "wordB": "Túi nilon"
  },
  {
    "id": "mua-sam-07",
    "categoryId": "mua-sam",
    "category": "Mua sắm & thương mại",
    "difficulty": "easy",
    "wordA": "Freeship",
    "wordB": "Giao hoả tốc"
  },
  {
    "id": "mua-sam-08",
    "categoryId": "mua-sam",
    "category": "Mua sắm & thương mại",
    "difficulty": "easy",
    "wordA": "Hoàn tiền",
    "wordB": "Đổi trả"
  },
  {
    "id": "mua-sam-09",
    "categoryId": "mua-sam",
    "category": "Mua sắm & thương mại",
    "difficulty": "easy",
    "wordA": "Xe đẩy siêu thị",
    "wordB": "Giỏ xách"
  },
  {
    "id": "mua-sam-10",
    "categoryId": "mua-sam",
    "category": "Mua sắm & thương mại",
    "difficulty": "easy",
    "wordA": "Thẻ thành viên",
    "wordB": "Điểm tích luỹ"
  },
  {
    "id": "halloween-le-hoi-01",
    "categoryId": "halloween-le-hoi",
    "category": "Lễ hội & sự kiện",
    "difficulty": "medium",
    "wordA": "Bánh trung thu",
    "wordB": "Đèn lồng",
    "note": "Cùng Trung thu nhưng khác vai trò."
  },
  {
    "id": "halloween-le-hoi-02",
    "categoryId": "halloween-le-hoi",
    "category": "Lễ hội & sự kiện",
    "difficulty": "medium",
    "wordA": "Cây thông Noel",
    "wordB": "Ông già Noel"
  },
  {
    "id": "halloween-le-hoi-03",
    "categoryId": "halloween-le-hoi",
    "category": "Lễ hội & sự kiện",
    "difficulty": "medium",
    "wordA": "Pháo hoa",
    "wordB": "Đèn lồng trời"
  },
  {
    "id": "halloween-le-hoi-04",
    "categoryId": "halloween-le-hoi",
    "category": "Lễ hội & sự kiện",
    "difficulty": "medium",
    "wordA": "Bánh chưng",
    "wordB": "Bánh tét"
  },
  {
    "id": "halloween-le-hoi-05",
    "categoryId": "halloween-le-hoi",
    "category": "Lễ hội & sự kiện",
    "difficulty": "medium",
    "wordA": "Lì xì",
    "wordB": "Quà tặng"
  },
  {
    "id": "halloween-le-hoi-06",
    "categoryId": "halloween-le-hoi",
    "category": "Lễ hội & sự kiện",
    "difficulty": "medium",
    "wordA": "Cosplay",
    "wordB": "Hoá trang Halloween"
  },
  {
    "id": "halloween-le-hoi-07",
    "categoryId": "halloween-le-hoi",
    "category": "Lễ hội & sự kiện",
    "difficulty": "medium",
    "wordA": "Múa lân",
    "wordB": "Múa rồng"
  },
  {
    "id": "halloween-le-hoi-08",
    "categoryId": "halloween-le-hoi",
    "category": "Lễ hội & sự kiện",
    "difficulty": "medium",
    "wordA": "Countdown",
    "wordB": "Giao thừa"
  },
  {
    "id": "halloween-le-hoi-09",
    "categoryId": "halloween-le-hoi",
    "category": "Lễ hội & sự kiện",
    "difficulty": "medium",
    "wordA": "Valentine",
    "wordB": "White Day"
  },
  {
    "id": "halloween-le-hoi-10",
    "categoryId": "halloween-le-hoi",
    "category": "Lễ hội & sự kiện",
    "difficulty": "medium",
    "wordA": "Hội chợ xuân",
    "wordB": "Chợ hoa Tết"
  },
  {
    "id": "suc-khoe-01",
    "categoryId": "suc-khoe",
    "category": "Sức khoẻ & chăm sóc bản thân",
    "difficulty": "medium",
    "wordA": "Detox",
    "wordB": "Nhịn ăn gián đoạn",
    "note": "Cùng mục đích nhưng khác cách làm."
  },
  {
    "id": "suc-khoe-02",
    "categoryId": "suc-khoe",
    "category": "Sức khoẻ & chăm sóc bản thân",
    "difficulty": "medium",
    "wordA": "Vitamin C",
    "wordB": "Vitamin D"
  },
  {
    "id": "suc-khoe-03",
    "categoryId": "suc-khoe",
    "category": "Sức khoẻ & chăm sóc bản thân",
    "difficulty": "medium",
    "wordA": "Chạy bộ buổi sáng",
    "wordB": "Đi bộ buổi tối"
  },
  {
    "id": "suc-khoe-04",
    "categoryId": "suc-khoe",
    "category": "Sức khoẻ & chăm sóc bản thân",
    "difficulty": "medium",
    "wordA": "Nước lọc",
    "wordB": "Nước ion kiềm"
  },
  {
    "id": "suc-khoe-05",
    "categoryId": "suc-khoe",
    "category": "Sức khoẻ & chăm sóc bản thân",
    "difficulty": "medium",
    "wordA": "Ngủ trưa",
    "wordB": "Thiền"
  },
  {
    "id": "suc-khoe-06",
    "categoryId": "suc-khoe",
    "category": "Sức khoẻ & chăm sóc bản thân",
    "difficulty": "medium",
    "wordA": "Kem chống nắng",
    "wordB": "Serum"
  },
  {
    "id": "suc-khoe-07",
    "categoryId": "suc-khoe",
    "category": "Sức khoẻ & chăm sóc bản thân",
    "difficulty": "medium",
    "wordA": "Massage",
    "wordB": "Xông hơi"
  },
  {
    "id": "suc-khoe-08",
    "categoryId": "suc-khoe",
    "category": "Sức khoẻ & chăm sóc bản thân",
    "difficulty": "medium",
    "wordA": "Đo huyết áp",
    "wordB": "Đo đường huyết"
  },
  {
    "id": "suc-khoe-09",
    "categoryId": "suc-khoe",
    "category": "Sức khoẻ & chăm sóc bản thân",
    "difficulty": "medium",
    "wordA": "Thực phẩm organic",
    "wordB": "Thực phẩm chức năng"
  },
  {
    "id": "suc-khoe-10",
    "categoryId": "suc-khoe",
    "category": "Sức khoẻ & chăm sóc bản thân",
    "difficulty": "medium",
    "wordA": "Nha khoa",
    "wordB": "Mắt kính"
  },
  {
    "id": "ai-cong-nghe-moi-01",
    "categoryId": "ai-cong-nghe-moi",
    "category": "AI & công nghệ mới",
    "difficulty": "hard",
    "wordA": "ChatGPT",
    "wordB": "Gemini",
    "note": "Cùng là AI chatbot nhưng khác nhà phát triển."
  },
  {
    "id": "ai-cong-nghe-moi-02",
    "categoryId": "ai-cong-nghe-moi",
    "category": "AI & công nghệ mới",
    "difficulty": "hard",
    "wordA": "Bitcoin",
    "wordB": "Ethereum"
  },
  {
    "id": "ai-cong-nghe-moi-03",
    "categoryId": "ai-cong-nghe-moi",
    "category": "AI & công nghệ mới",
    "difficulty": "hard",
    "wordA": "NFT",
    "wordB": "Token airdrop"
  },
  {
    "id": "ai-cong-nghe-moi-04",
    "categoryId": "ai-cong-nghe-moi",
    "category": "AI & công nghệ mới",
    "difficulty": "hard",
    "wordA": "Xe điện",
    "wordB": "Xe tự lái"
  },
  {
    "id": "ai-cong-nghe-moi-05",
    "categoryId": "ai-cong-nghe-moi",
    "category": "AI & công nghệ mới",
    "difficulty": "hard",
    "wordA": "Drone",
    "wordB": "Robot hút bụi"
  },
  {
    "id": "ai-cong-nghe-moi-06",
    "categoryId": "ai-cong-nghe-moi",
    "category": "AI & công nghệ mới",
    "difficulty": "hard",
    "wordA": "VR headset",
    "wordB": "Kính AR"
  },
  {
    "id": "ai-cong-nghe-moi-07",
    "categoryId": "ai-cong-nghe-moi",
    "category": "AI & công nghệ mới",
    "difficulty": "hard",
    "wordA": "Smart home",
    "wordB": "Smart watch"
  },
  {
    "id": "ai-cong-nghe-moi-08",
    "categoryId": "ai-cong-nghe-moi",
    "category": "AI & công nghệ mới",
    "difficulty": "hard",
    "wordA": "Cloud storage",
    "wordB": "NAS"
  },
  {
    "id": "ai-cong-nghe-moi-09",
    "categoryId": "ai-cong-nghe-moi",
    "category": "AI & công nghệ mới",
    "difficulty": "hard",
    "wordA": "5G",
    "wordB": "Wifi 7"
  },
  {
    "id": "ai-cong-nghe-moi-10",
    "categoryId": "ai-cong-nghe-moi",
    "category": "AI & công nghệ mới",
    "difficulty": "hard",
    "wordA": "App gọi xe",
    "wordB": "App giao đồ ăn"
  }
];
