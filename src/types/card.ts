export type CardLanguage = 'th' | 'en';

export type CardStage = 'front' | 'story' | 'reveal';

export type GreetingMode = 'standard' | 'custom';

export type CardOccasion = 'newyear2027' | 'christmas' | 'cny' | 'thankyou' | 'birthday';

export interface CardDesign {
  hand: number; // 0..5
  box: number; // 0..7
  icon: number; // 0..10
  logo: string; // '' (default ngift logo) or data:image/png;base64,...
  logoSize: number; // 50..200 (%)
}

export interface CardData {
  person: string;
  org: string;
  rep: string;
  lang: CardLanguage;
  occasion: CardOccasion;
  greetingMode: GreetingMode;
  customMessage: string;
  voiceAudio?: string;
  voiceDuration?: number;
  design: CardDesign;
}

export interface SentCardRecord {
  id: string;
  shortId?: string;
  person: string;
  org: string;
  occasion: CardOccasion;
  url: string;
  createdAt: string;
  views?: number;
  lastOpenedAt?: string | null;
}

export interface OccasionTheme {
  id: CardOccasion;
  labelTh: string;
  labelEn: string;
  cardBg: string;
  revealBg: string;
  studioGlow: string;
  frameColor: string;
  scriptFront: string;
  scriptEnd: string;
  heroDisplay: string;
  storyLinesTh: readonly [string, string, string];
  storyLinesEn: readonly [string, string, string];
  defaultGreetingTh: string;
  defaultGreetingEn: string;
  sharePrefixTh: string;
  sharePrefixEn: string;
  /** Optional dedicated full-bleed artwork URL (replaces the gloved-hands gift box image). */
  artworkUrl?: string;
}

export const OCCASION_THEMES: Record<CardOccasion, OccasionTheme> = {
  newyear2027: {
    id: 'newyear2027',
    labelTh: 'ปีใหม่ 2027',
    labelEn: 'New Year 2027',
    cardBg: '#040b17',
    revealBg: 'radial-gradient(ellipse at 50% 40%, rgba(16,36,59,0.56), rgba(2,8,20,0.88))',
    studioGlow: 'radial-gradient(ellipse at 25% 32%, #18304c 0%, #061122 52%, #030a15 100%)',
    frameColor: 'rgba(211, 172, 108, 0.42)',
    scriptFront: 'A gift for you',
    scriptEnd: 'Happy New Year',
    heroDisplay: '2027',
    storyLinesTh: [
      'ตลอดปีที่ผ่านมา\nทุกความตั้งใจของคุณสร้างสิ่งดี ๆ\nไว้มากมาย',
      'ทุกเป้าหมายที่ทุ่มเท\nและทุกวันที่ก้าวเดินร่วมกัน',
      'ขอบคุณที่ให้เราได้เป็นส่วนหนึ่ง\nในความสำเร็จตลอดปีที่ผ่านมา',
    ],
    storyLinesEn: [
      'Throughout the past year,\nyour dedication created\nso many meaningful moments',
      'Every milestone achieved,\nevery step forward together',
      'We are truly grateful to be\npart of your journey',
    ],
    defaultGreetingTh:
      'ขอบคุณที่ไว้วางใจและเดินเคียงข้างกันเสมอมา\n\nขอให้ปีใหม่ 2027 นี้ เต็มไปด้วยความสุข\nสุขภาพแข็งแรง และความสำเร็จงดงาม\nในทุกสิ่งที่ตั้งใจไว้ครับ',
    defaultGreetingEn:
      'Thank you for your trust and partnership\nthroughout the past year.\n\nWishing you a joyful, healthy,\nand remarkably successful 2027 ahead.',
    sharePrefixTh: 'ของขวัญปีใหม่ 2027 จาก ngift สำหรับคุณ 🎁\n',
    sharePrefixEn: 'A New Year 2027 gift for you from ngift 🎁\n',
  },
  christmas: {
    id: 'christmas',
    labelTh: 'เมอร์รี่คริสต์มาส',
    labelEn: 'Merry Christmas',
    cardBg: '#2b0509',
    revealBg: 'radial-gradient(ellipse at 50% 40%, rgba(142,18,28,0.68), rgba(34,5,9,0.92))',
    studioGlow: 'radial-gradient(ellipse at 25% 32%, #75111c 0%, #2d060b 52%, #170306 100%)',
    frameColor: 'rgba(247, 211, 128, 0.56)',
    scriptFront: 'Merry Christmas',
    scriptEnd: 'Merry Christmas',
    heroDisplay: '🎄',
    storyLinesTh: [
      'ในคืนคริสต์มาสอันแสนอบอุ่นนี้\nขอส่งต่อความสุขและรอยยิ้มถึงคุณ',
      'ขอให้เสียงระฆังและแสงดาว\nนำพาแต่เรื่องราวดี ๆ เข้ามาในชีวิต',
      'อบอุ่นหัวใจ สมหวังในทุกคำอธิษฐาน\nและมีความสุขตลอดเทศกาลนะครับ',
    ],
    storyLinesEn: [
      'On this warm and magical Christmas,\nwe send our brightest wishes to you',
      'May twinkling lights and festive cheer\nfill your heart and home with joy',
      'Wishing you peace, love,\nand wonderful memories this season',
    ],
    defaultGreetingTh:
      'เมอร์รี่คริสต์มาสนะครับ\n\nขอให้เทศกาลแห่งความสุขนี้\nนำพาความอบอุ่น รอยยิ้ม เสียงหัวเราะ\nและสิ่งดี ๆ มาสู่คุณและคนที่คุณรักตลอดไปครับ',
    defaultGreetingEn:
      'Merry Christmas!\n\nWishing you a season filled with warmth,\nlaughter, love, and magical moments\nwith everyone you hold dear.',
    sharePrefixTh: 'การ์ดอวยพรเมอร์รี่คริสต์มาสจาก ngift สำหรับคุณ 🎄\n',
    sharePrefixEn: 'A Merry Christmas gift card for you from ngift 🎄\n',
    artworkUrl: '/christmas-card.jpg',
  },
  cny: {
    id: 'cny',
    labelTh: 'ตรุษจีน',
    labelEn: 'Chinese New Year',
    cardBg: '#1b0508',
    revealBg: 'radial-gradient(ellipse at 50% 40%, rgba(92,16,24,0.62), rgba(20,4,7,0.9))',
    studioGlow: 'radial-gradient(ellipse at 25% 32%, #4a1019 0%, #1c0509 52%, #110305 100%)',
    frameColor: 'rgba(244, 198, 114, 0.48)',
    scriptFront: 'A gift of fortune',
    scriptEnd: 'Gong Xi Fa Cai',
    heroDisplay: '2027',
    storyLinesTh: [
      'เนื่องในเทศกาลตรุษจีนปีนี้\nขอส่งต่อคำอวยพรอันเป็นสิริมงคล',
      'ขอให้กิจการรุ่งเรือง ก้าวหน้า\nและเต็มไปด้วยโอกาสดี ๆ ตลอดปี',
      'มั่งคั่ง มั่นคง และมีความสุข\nทั้งคุณและครอบครัวครับ',
    ],
    storyLinesEn: [
      'As the Lunar New Year arrives,\nwe send our warmest blessings',
      'May prosperity and good fortune\nfollow every step you take',
      'Wishing you abundance, harmony,\nand lasting success all year long',
    ],
    defaultGreetingTh:
      'ซินเจียยู่อี่ ซินนี้ฮวดไช้\n\nขอให้ปีใหม่จีนนี้เป็นปีแห่งความมั่งคั่ง\nกิจการเจริญรุ่งเรือง สุขภาพแข็งแรง\nและสมปรารถนาในทุกประการครับ',
    defaultGreetingEn:
      'Wishing you prosperity, good health,\nand boundless joy this Lunar New Year.\n\nMay every endeavor flourish\nwith remarkable success.',
    sharePrefixTh: 'ของขวัญอวยพรตรุษจีนจาก ngift สำหรับคุณ 🧧\n',
    sharePrefixEn: 'A Lunar New Year blessing for you from ngift 🧧\n',
  },
  thankyou: {
    id: 'thankyou',
    labelTh: 'ขอบคุณลูกค้า',
    labelEn: 'Thank You',
    cardBg: '#041410',
    revealBg: 'radial-gradient(ellipse at 50% 40%, rgba(14,62,50,0.58), rgba(3,16,13,0.9))',
    studioGlow: 'radial-gradient(ellipse at 25% 32%, #0e382e 0%, #051713 52%, #030e0b 100%)',
    frameColor: 'rgba(222, 189, 126, 0.44)',
    scriptFront: 'With our gratitude',
    scriptEnd: 'Thank You',
    heroDisplay: '✦',
    storyLinesTh: [
      'ทุกความไว้วางใจที่คุณมอบให้\nมีความหมายกับเราเสมอ',
      'ขอบคุณสำหรับความร่วมมือ\nและการสนับสนุนที่อบอุ่นตลอดมา',
      'เรายินดีและพร้อมดูแลคุณ\nในทุกก้าวต่อไปครับ',
    ],
    storyLinesEn: [
      'Your trust and support mean\nmore to us than words can say',
      'Thank you for being a valued\npart of our journey',
      'We look forward to serving\nand growing alongside you',
    ],
    defaultGreetingTh:
      'ขอขอบพระคุณจากใจสำหรับความไว้วางใจ\nและการสนับสนุนที่มอบให้เราเสมอมา\n\nหวังเป็นอย่างยิ่งว่าจะได้ดูแล\nและร่วมสร้างความสำเร็จไปด้วยกันต่อไปครับ',
    defaultGreetingEn:
      'Heartfelt thanks for your continued trust\nand partnership.\n\nIt is truly a privilege to work with you,\nand we look forward to many more milestones together.',
    sharePrefixTh: 'การ์ดขอบคุณสุดพิเศษจาก ngift สำหรับคุณ 🌿\n',
    sharePrefixEn: 'A heartfelt Thank You card for you from ngift 🌿\n',
  },
  birthday: {
    id: 'birthday',
    labelTh: 'วันเกิด',
    labelEn: 'Birthday',
    cardBg: '#12081c',
    revealBg: 'radial-gradient(ellipse at 50% 40%, rgba(62,28,94,0.58), rgba(14,6,22,0.9))',
    studioGlow: 'radial-gradient(ellipse at 25% 32%, #351852 0%, #150922 52%, #0b0412 100%)',
    frameColor: 'rgba(242, 193, 152, 0.46)',
    scriptFront: 'Make a wish',
    scriptEnd: 'Happy Birthday',
    heroDisplay: '🎂',
    storyLinesTh: [
      'วันนี้เป็นวันพิเศษของคุณ\nขอให้เต็มไปด้วยรอยยิ้มและเสียงหัวเราะ',
      'ขอให้ทุกความฝันที่ตั้งใจไว้\nค่อย ๆ เป็นจริงอย่างงดงาม',
      'และมีแต่คนดี ๆ เรื่องราวดี ๆ\nรายล้อมตลอดปีนี้ครับ',
    ],
    storyLinesEn: [
      'Today is all about celebrating\nsomeone truly special',
      'May every wish you make\ncome to life beautifully',
      'Wishing you joy, laughter,\nand unforgettable moments ahead',
    ],
    defaultGreetingTh:
      'สุขสันต์วันเกิดนะครับ\n\nขอให้ปีนี้เป็นปีที่ยอดเยี่ยม\nสุขภาพแข็งแรง มีความสุขในทุก ๆ วัน\nและสมหวังในทุกสิ่งที่ปรารถนาครับ',
    defaultGreetingEn:
      'Wishing you a wonderful birthday\nfilled with warmth, joy, and celebration.\n\nMay the year ahead bring you\nhealth, happiness, and every success.',
    sharePrefixTh: 'ของขวัญวันเกิดสุดพิเศษจาก ngift สำหรับคุณ 🎂\n',
    sharePrefixEn: 'A special Birthday gift for you from ngift 🎂\n',
  },
};

export const OCCASION_LIST: readonly CardOccasion[] = [
  'newyear2027',
  'christmas',
  'cny',
  'thankyou',
  'birthday',
];

export const DEFAULT_DESIGN: CardDesign = {
  hand: 0,
  box: 0,
  icon: 0,
  logo: '',
  logoSize: 100,
};

export const FIELD_LIMITS = {
  person: 60,
  org: 100,
  rep: 60,
  customMessage: 300,
} as const;

export const MASCOT_ICONS = ['', '🎅', '🦌', '🎄', '⛄', '🐻', '🐰', '🐱', '🐶', '🐼', '🥳'] as const;

export const HAND_OPTIONS: Record<CardLanguage, readonly string[]> = {
  th: [
    'ถุงมือเดิม · น้ำเงิน',
    'ถุงมือถัก · สีธรรมชาติ',
    'ถุงมือยาง · เขียว',
    'ถุงมือเคฟล่า · เหลือง',
    'ถุงมือกันบาด · เทา',
    'มือเปล่า · ไม่ใส่ถุงมือ',
  ],
  en: [
    'Original navy gloves',
    'Natural knit gloves',
    'Green rubber gloves',
    'Yellow Kevlar gloves',
    'Grey cut-resistant gloves',
    'Bare hands (no gloves)',
  ],
};

export const BOX_OPTIONS: Record<CardLanguage, readonly string[]> = {
  th: [
    'มิดไนต์โกลด์',
    'แดงทับทิมลายจุด',
    'เขียวมรกตลายเพชร',
    'งาช้างโบสีน้ำเงิน',
    'ม่วงประกายดาว',
    'ฟ้าน้ำแข็ง',
    'ชมพูโรสโกลด์',
    'ดำลายตารางทอง',
  ],
  en: [
    'Midnight gold',
    'Ruby dots',
    'Emerald diamonds',
    'Ivory & blue bow',
    'Violet stars',
    'Ice blue',
    'Rose gold',
    'Black & gold grid',
  ],
};

export const DEMO_DATA: Record<CardLanguage, Pick<CardData, 'person' | 'org' | 'rep'>> = {
  th: {
    person: 'คุณณิชา',
    org: 'บริษัท ตัวอย่าง จำกัด',
    rep: 'มินตรา',
  },
  en: {
    person: 'Khun Nicha',
    org: 'Example Co., Ltd.',
    rep: 'Mintra',
  },
};

export const COPY = {
  th: {
    editorHeading: 'สร้างการ์ดของขวัญดิจิทัล',
    editorSubheading: 'เลือกโอกาสพิเศษ ตกแต่งการ์ด และส่งต่อให้ผู้รับผ่านลิงก์สั้นหรือภาพ PNG',
    occasionLabel: 'โอกาสพิเศษ / ธีมการ์ด',
    personLabel: 'ชื่อผู้รับ / ลูกค้า',
    personPlaceholder: 'เช่น คุณณิชา',
    orgLabel: 'ชื่อบริษัท / องค์กร',
    orgPlaceholder: 'เช่น บริษัท ตัวอย่าง จำกัด',
    repLabel: 'ชื่อผู้ส่ง',
    repPlaceholder: 'เช่น มินตรา',
    customizeTitle: 'ตกแต่งการ์ด · ถุงมือ กล่อง โลโก้ และอีโมจิ',
    handLabel: 'มือที่ถือกล่อง',
    boxLabel: 'กล่องของขวัญ',
    emojiLabel: 'อีโมจิตอนจบ',
    emojiOff: 'ไม่มี',
    logoLabel: 'โลโก้ผู้ส่ง · PNG / JPG / WebP ≤ 5 MB',
    restoreLogoBtn: 'ใช้โลโก้ ngift',
    logoSizeLabel: 'ขนาดโลโก้',
    resetSizeBtn: 'คืนค่า',
    logoHint:
      'PNG โปร่งใสจะไม่มีพื้นหลัง แนะนำโลโก้สีอ่อนบนการ์ดสีเข้ม เมื่อสร้างลิงก์ โลโก้จะถูกเก็บบนโฮสต์และผู้มีลิงก์จะเห็นได้',
    logoErrorMsg: 'ใช้โลโก้ไม่ได้ กรุณาเลือก PNG, JPG หรือ WebP ขนาดไม่เกิน 5 MB',
    savePresetBtn: 'บันทึกเป็น Brand Kit',
    clearPresetBtn: 'ล้าง Brand Kit',
    presetSavedMsg: 'บันทึก Brand Kit แล้ว ครั้งหน้าจะโหลดโลโก้และดีไซน์นี้ให้อัตโนมัติ',
    presetClearedMsg: 'ล้าง Brand Kit ที่บันทึกไว้แล้ว',
    greetingLegend: 'คำอวยพร',
    greetingStandard: 'คำอวยพรมาตรฐาน',
    greetingCustom: 'เขียนเอง',
    customMsgPlaceholder: 'พิมพ์คำอวยพรถึงผู้รับที่นี่',
    customMsgNote: 'ข้อความนี้จะแสดงตามที่พิมพ์ทั้ง TH และ EN',
    previewBtn: 'ดูตัวอย่างแบบผู้รับ',
    copyBtn: 'คัดลอกลิงก์',
    creatingLinkMsg: 'กำลังสร้างลิงก์สั้น…',
    lineBtn: 'แชร์ผ่าน LINE',
    savePngBtn: 'บันทึกภาพหน้าการ์ด (PNG)',
    savingPngBtn: 'กำลังสร้างภาพ…',
    saveWishBtn: 'บันทึกภาพคำอวยพร (PNG)',
    privacyNote: 'ผู้ที่มีลิงก์จะเห็นข้อมูลและโลโก้บนการ์ด กรุณาตรวจสอบชื่อและเลือกแชตให้ตรงกับผู้รับ',
    copiedShortMsg: 'คัดลอกลิงก์สั้นแล้ว วางส่งในแชต LINE ได้เลย',
    copiedHashMsg: 'คัดลอกลิงก์แล้ว วางส่งในแชตลูกค้าได้เลย',
    lineDesktopMsg: 'หากหน้าแชร์ LINE ไม่เปิด ให้กดคัดลอกลิงก์แล้ววางในแชตด้วย Ctrl + V',
    pngSavedMsg: 'สร้างภาพ PNG แล้ว หากภาพเปิดในแท็บใหม่ ให้แตะค้างเพื่อบันทึก',
    pngErrorMsg: 'ไม่สามารถสร้างภาพได้ กรุณาลองใหม่อีกครั้ง',
    invalidLinkMsg: 'ลิงก์ไม่สมบูรณ์หรือหมดอายุ กรุณาขอลิงก์ใหม่จากผู้ส่ง',
    loadingCardMsg: 'กำลังเปิดการ์ดของคุณ…',
    editBackBtn: '‹ แก้ไขการ์ด',
    openBtn: 'เปิดของขวัญ',
    skipBtn: 'ข้ามไปที่คำอวยพร ›',
    signOff: 'ด้วยความขอบคุณจากใจ',
    replayBtn: 'เปิดอีกครั้ง',
    soundOnLabel: 'เปิดเสียง',
    soundOffLabel: 'ปิดเสียง',
    soundPrompt: 'มีเสียงเพลงบรรเลง • แตะเพื่อเปิดเสียง',
    soundPlayingHint: 'กำลังเล่นเสียงเพลงบรรเลง',
    recentTitle: 'ประวัติลิงก์ที่สร้างล่าสุด',
    recentCopy: 'คัดลอก',
    recentOpen: 'เปิด',
    recentClear: 'ล้างประวัติ',
    voiceLegend: 'อัดเสียงอวยพรจากผู้ส่ง (ไม่บังคับ · สูงสุด 45 วิ)',
    voiceRecordBtn: 'เริ่มอัดเสียงอวยพร',
    voiceStopBtn: 'หยุดอัด',
    voiceReRecordBtn: 'อัดใหม่',
    voiceDeleteBtn: 'ลบเสียง',
    voicePlayBtn: 'ฟังเสียงที่อัด',
    voicePauseBtn: 'หยุดชั่วคราว',
    voiceRecordingHint: 'กำลังอัดเสียง… พูดคำอวยพรได้เลย',
    voiceReadyHint: 'แนบเสียงอวยพรแล้ว พร้อมส่งไปกับลิงก์การ์ด',
    voiceUnsupportedMsg: 'เบราว์เซอร์นี้ไม่รองรับการอัดเสียงผ่านไมโครโฟน',
    voiceDeniedMsg: 'ไม่สามารถเข้าถึงไมโครโฟนได้ กรุณาอนุญาตสิทธิ์ไมโครโฟนในเบราว์เซอร์',
    voiceTooLargeMsg: 'ไฟล์เสียงใหญ่เกินกำหนด กรุณาอัดให้สั้นลงเล็กน้อย',
    voiceCardBadge: 'มีเสียงอวยพรจากผู้ส่ง',
    voiceCardTitle: 'เสียงอวยพรจาก',
    voiceCardTapHint: 'แตะเพื่อฟังเสียงอวยพร',
  },
  en: {
    editorHeading: 'Interactive Gift Card Studio',
    editorSubheading: 'Pick an occasion, customize the box & logo, and share via short link or PNG.',
    occasionLabel: 'Occasion / Theme',
    personLabel: 'Recipient Name',
    personPlaceholder: 'e.g. Khun Nicha',
    orgLabel: 'Company / Organization',
    orgPlaceholder: 'e.g. Example Co., Ltd.',
    repLabel: 'Your Name',
    repPlaceholder: 'e.g. Mintra',
    customizeTitle: 'Customize · Gloves, Box, Logo & Emoji',
    handLabel: 'Hands holding the gift',
    boxLabel: 'Gift box style',
    emojiLabel: 'Closing emoji',
    emojiOff: 'Off',
    logoLabel: 'Sender logo · PNG / JPG / WebP ≤ 5 MB',
    restoreLogoBtn: 'Use ngift logo',
    logoSizeLabel: 'Logo size',
    resetSizeBtn: 'Reset',
    logoHint:
      'Transparent PNGs keep transparency. Light logos look best on dark cards. Creating a link stores the logo so anyone with the link can see it.',
    logoErrorMsg: 'Invalid image. Please choose a PNG, JPG, or WebP file up to 5 MB.',
    savePresetBtn: 'Save as Brand Kit',
    clearPresetBtn: 'Clear Brand Kit',
    presetSavedMsg: 'Brand Kit saved! Your logo and style will auto-load next time.',
    presetClearedMsg: 'Saved Brand Kit cleared.',
    greetingLegend: 'Greeting',
    greetingStandard: 'Standard greeting',
    greetingCustom: 'Write your own',
    customMsgPlaceholder: 'Write your wishes here',
    customMsgNote: 'Your custom text stays the same in both TH and EN.',
    previewBtn: 'Preview as Recipient',
    copyBtn: 'Copy Link',
    creatingLinkMsg: 'Creating short link…',
    lineBtn: 'Share via LINE',
    savePngBtn: 'Save Card Cover (PNG)',
    savingPngBtn: 'Generating PNG…',
    saveWishBtn: 'Save Greeting (PNG)',
    privacyNote: 'Anyone with the link can view this card and logo. Please check details before sharing.',
    copiedShortMsg: 'Short link copied! Paste it into LINE.',
    copiedHashMsg: 'Link copied! Ready to paste in your chat.',
    lineDesktopMsg: 'If LINE share does not open, copy the link and paste it into LINE.',
    pngSavedMsg: 'PNG saved! If it opened in a new tab, press and hold to save.',
    pngErrorMsg: 'Could not generate PNG image. Please try again.',
    invalidLinkMsg: 'Invalid or expired card link. Please ask the sender for a new one.',
    loadingCardMsg: 'Opening your gift card…',
    editBackBtn: '‹ Edit Card',
    openBtn: 'Open Your Gift',
    skipBtn: 'Skip to Greeting ›',
    signOff: 'With warmest appreciation',
    replayBtn: 'Open again',
    soundOnLabel: 'Sound on',
    soundOffLabel: 'Mute',
    soundPrompt: 'Ambient music included • Tap for sound',
    soundPlayingHint: 'Ambient music playing',
    recentTitle: 'Recently Created Links',
    recentCopy: 'Copy',
    recentOpen: 'Open',
    recentClear: 'Clear',
    voiceLegend: 'Voice Greeting (Optional · up to 45s)',
    voiceRecordBtn: 'Record Voice Greeting',
    voiceStopBtn: 'Stop',
    voiceReRecordBtn: 'Re-record',
    voiceDeleteBtn: 'Remove',
    voicePlayBtn: 'Play Recording',
    voicePauseBtn: 'Pause',
    voiceRecordingHint: 'Recording… speak your greeting now',
    voiceReadyHint: 'Voice greeting attached and ready to share',
    voiceUnsupportedMsg: 'Voice recording is not supported in this browser.',
    voiceDeniedMsg: 'Microphone access denied. Please allow microphone permission.',
    voiceTooLargeMsg: 'Recording is too large. Please try a shorter message.',
    voiceCardBadge: 'Voice greeting included',
    voiceCardTitle: 'Voice greeting from',
    voiceCardTapHint: 'Tap to listen',
  },
} as const;
