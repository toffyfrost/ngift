export type CardLanguage = 'th' | 'en';

export type CardStage = 'front' | 'story' | 'reveal';

export interface CardData {
  person: string;
  org: string;
  rep: string;
  lang: CardLanguage;
  customMessage: string;
}

export const FIELD_LIMITS = {
  person: 60,
  org: 100,
  rep: 60,
  customMessage: 320,
} as const;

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
    editorSubheading: 'ใส่ชื่อผู้รับและลงท้ายการ์ดด้วยชื่อของคุณ แล้วส่งต่อเป็นลิงก์หรือภาพได้ทันที',
    personLabel: 'ชื่อผู้รับ / ลูกค้า',
    personPlaceholder: 'เช่น คุณณิชา',
    orgLabel: 'ชื่อบริษัท / องค์กร',
    orgPlaceholder: 'เช่น บริษัท ตัวอย่าง จำกัด',
    repLabel: 'ชื่อผู้ส่ง',
    repPlaceholder: 'เช่น มินตรา',
    customMsgToggle: 'ปรับแต่งคำอวยพรเอง (ไม่บังคับ)',
    customMsgPlaceholder: 'พิมพ์คำอวยพรที่ต้องการ (เว้นว่างไว้เพื่อใช้ข้อความมาตรฐาน)',
    previewBtn: 'ดูตัวอย่างแบบผู้รับ',
    copyBtn: 'คัดลอกลิงก์',
    lineBtn: 'แชร์ผ่าน LINE',
    savePngBtn: 'บันทึกภาพหน้าการ์ด (PNG)',
    savingPngBtn: 'กำลังสร้างภาพ…',
    privacyNote: 'ผู้ที่มีลิงก์จะเห็นข้อมูลบนการ์ด กรุณาตรวจสอบชื่อและเลือกแชตให้ตรงกับผู้รับ',
    copiedMsg: 'คัดลอกลิงก์แล้ว วางส่งในแชตลูกค้าได้เลย',
    lineDesktopMsg: 'หากหน้าแชร์ LINE ไม่เปิด ให้กดคัดลอกลิงก์แล้ววางในแชตด้วย Ctrl + V',
    pngSavedMsg: 'สร้างภาพ PNG แล้ว หากภาพเปิดในแท็บใหม่ ให้แตะค้างเพื่อบันทึก',
    pngErrorMsg: 'ไม่สามารถสร้างภาพได้ กรุณาลองใหม่อีกครั้ง',
    invalidLinkMsg: 'ลิงก์ไม่สมบูรณ์ กรุณาขอลิงก์ใหม่จากผู้ส่ง',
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
    editorHeading: 'Create New Year 2027 Card',
    editorSubheading: 'Personalize the recipient details, preview the reveal, and share via link or PNG.',
    personLabel: 'Recipient Name',
    personPlaceholder: 'e.g. Khun Nicha',
    orgLabel: 'Company / Organization',
    orgPlaceholder: 'e.g. Example Co., Ltd.',
    repLabel: 'Sender Name',
    repPlaceholder: 'e.g. Mintra',
    customMsgToggle: 'Customize greeting message (optional)',
    customMsgPlaceholder: 'Write a custom message (leave blank to use the default greeting)',
    previewBtn: 'Preview as Recipient',
    copyBtn: 'Copy Link',
    lineBtn: 'Share via LINE',
    savePngBtn: 'Save Card Cover (PNG)',
    savingPngBtn: 'Generating PNG…',
    privacyNote: 'Anyone with the link can view the details on this card. Please verify names before sharing.',
    copiedMsg: 'Link copied! Ready to paste in your chat.',
    lineDesktopMsg: 'If LINE share does not open, copy the link and paste it into LINE.',
    pngSavedMsg: 'PNG saved! If it opened in a new tab, press and hold to save.',
    pngErrorMsg: 'Could not generate PNG image. Please try again.',
    invalidLinkMsg: 'Invalid card link. Please request a new link from the sender.',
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
    replayBtn: 'Replay',
    lineSharePrefix: 'A New Year 2027 gift for you from ngift 🎁\n',
  },
} as const;
