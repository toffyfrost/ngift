export type CardLanguage = 'th' | 'en';

export type CardStage = 'front' | 'story' | 'reveal';

export type GreetingMode = 'standard' | 'custom';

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
  greetingMode: GreetingMode;
  customMessage: string;
  design: CardDesign;
}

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

export const MASCOT_ICONS = ['', '🐻', '🐰', '🐱', '🐶', '🐼', '🐧', '🦊', '🦁', '🥳', '⛄'] as const;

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
    editorHeading: 'สร้างการ์ดปีใหม่ 2027',
    editorSubheading: 'ใส่ชื่อผู้รับ ตกแต่งการ์ด และลงท้ายด้วยชื่อของคุณ',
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
    occasionFront: 'A gift for you',
    openBtn: 'เปิดของขวัญปีใหม่',
    skipBtn: 'ข้ามไปที่คำอวยพร ›',
    occasionEnd: 'Happy New Year',
    storyLines: [
      'ตลอดปีที่ผ่านมา\nทุกความตั้งใจของคุณสร้างสิ่งดี ๆ\nไว้มากมาย',
      'ทุกเป้าหมายที่ทุ่มเท\nและทุกวันที่ก้าวเดินร่วมกัน',
      'ขอบคุณที่ให้เราได้เป็นส่วนหนึ่ง\nในความสำเร็จตลอดปีที่ผ่านมา',
    ],
    defaultGreeting:
      'ขอบคุณที่ไว้วางใจและเดินเคียงข้างกันเสมอมา\n\nขอให้ปีใหม่ 2027 นี้ เต็มไปด้วยความสุข\nสุขภาพแข็งแรง และความสำเร็จงดงาม\nในทุกสิ่งที่ตั้งใจไว้ครับ',
    signOff: 'ด้วยความขอบคุณจากใจ',
    replayBtn: 'เปิดอีกครั้ง',
    lineSharePrefix: 'ของขวัญปีใหม่ 2027 จาก ngift สำหรับคุณ 🎁\n',
  },
  en: {
    editorHeading: 'New Year Card 2027',
    editorSubheading: 'Enter recipient details, customize the design, and sign with your name.',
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
      'Transparent PNGs keep transparency. Light logos look best on navy. Creating a link stores the logo so anyone with the link can see it.',
    logoErrorMsg: 'Invalid image. Please choose a PNG, JPG, or WebP file up to 5 MB.',
    greetingLegend: 'Greeting',
    greetingStandard: 'Standard greeting',
    greetingCustom: 'Write your own',
    customMsgPlaceholder: 'Write your New Year wishes here',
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
    occasionFront: 'A gift for you',
    openBtn: 'Open Your Gift',
    skipBtn: 'Skip to Greeting ›',
    occasionEnd: 'Happy New Year',
    storyLines: [
      'Throughout the past year,\nyour dedication created\nso many meaningful moments',
      'Every milestone achieved,\nevery step forward together',
      'We are truly grateful to be\npart of your journey',
    ],
    defaultGreeting:
      'Thank you for your trust and partnership\nthroughout the past year.\n\nWishing you a joyful, healthy,\nand remarkably successful 2027 ahead.',
    signOff: 'With warmest appreciation',
    replayBtn: 'Open again',
    lineSharePrefix: 'A New Year 2027 gift for you from ngift 🎁\n',
  },
} as const;
