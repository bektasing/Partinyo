// Vampir Köylü rolleri ve kuralları
export const ROLES = {
  vampir: {
    name: 'Vampir',
    team: 'vampir',
    emoji: '🧛',
    color: 'bg-pop-red',
    desc: 'Her gece diğer vampirlerle birlikte bir kurban seç. Gündüz kimliğini gizle!',
    detail:
      'Her gece vampirlerin hepsi telefonu sırayla alır ve kimi avlamak istediğine oy verir. En çok oyu alan kişi ölür; eşitlik olursa eşit kalanlar arasından rastgele biri seçilir. Vampirler birbirini tanır ve diğer vampirlerin oyunu görebilir ama değiştiremez.',
  },
  koylu: {
    name: 'Köylü',
    team: 'koy',
    emoji: '🧑‍🌾',
    color: 'bg-pop-green',
    desc: 'Özel bir gücün yok. Tartış, şüphelen ve vampirleri köyden temizleyin!',
    detail:
      'Özel bir gücü yoktur. Gündüz tartışmasında ipuçlarını değerlendirir, oy kullanır ve vampirleri bulmaya çalışır.',
  },
  doktor: {
    name: 'Doktor',
    team: 'koy',
    emoji: '🩺',
    color: 'bg-pop-blue',
    desc: 'Her gece birini (kendin dahil) korursun. Aynı kişiyi üst üste iki gece koruyamazsın.',
    detail:
      'Her gece kendisi dahil bir kişiyi korur. Vampirler veya şerif o kişiyi hedef alırsa kişi ölmez. Aynı kişiyi üst üste iki gece koruyamaz.',
  },
  gozcu: {
    name: 'Gözcü',
    team: 'koy',
    emoji: '🔮',
    color: 'bg-pop-purple',
    desc: 'Her gece bir oyuncunun vampir olup olmadığını gizlice öğrenirsin.',
    detail:
      'Her gece bir oyuncunun vampir olup olmadığını gizlice öğrenir. Seçimini yaptıktan sonra değiştiremez. Bilgiyi gündüz çok belli etmeden kullanmalıdır.',
  },
  serif: {
    name: 'Şerif',
    team: 'koy',
    emoji: '⭐',
    color: 'bg-pop-yellow',
    desc: 'Gece istediğin birini vurabilirsin (2 mermin var). Yanlışlıkla masum vurursan sabaha intihar edersin!',
    detail:
      'Başlangıçta 2 mermisi vardır. Gece isterse birini vurur. Vurduğu kişi vampirse vampir ölür; masum birini vurursa o kişi ölür ve şerif vicdan azabından sabaha intihar eder.',
  },
  avci: {
    name: 'Avcı',
    team: 'koy',
    emoji: '🏹',
    color: 'bg-pop-orange',
    desc: 'Öldüğün an (gece veya asılarak) son bir hamleyle istediğin kişiyi yanında ölüme götürürsün.',
    detail:
      'Gece vampirler tarafından öldürülür ya da gündüz asılırsa, elendiği an son hamle olarak istediği birini vurup yanında götürür.',
  },
  saklaban: {
    name: 'Şaklaban',
    team: 'saklaban',
    emoji: '🤡',
    color: 'bg-pop-pink',
    desc: 'Amacın köy halkına kendini astırmak! Seni asarlarsa tek başına kazanırsın.',
    detail:
      'Hiçbir takımda değildir. Gündüz oylamasında köy halkı onu asarsa oyun anında biter ve tek başına kazanır. Gece öldürülürse bir şey kazanamaz, bu yüzden şüpheli ama inandırıcı davranmalıdır.',
  },
};

export const ROLE_ORDER = ['vampir', 'doktor', 'gozcu', 'serif', 'avci', 'koylu', 'saklaban'];

// Kullanıcının sağladığı varsayılan rol tablosu (4 - 20 kişi)
export const DEFAULT_ROLES_BY_COUNT = {
  4: { vampir: 1, gozcu: 1, doktor: 1, avci: 0, serif: 0, koylu: 1 },
  5: { vampir: 1, gozcu: 1, doktor: 1, avci: 0, serif: 0, koylu: 2 },
  6: { vampir: 1, gozcu: 1, doktor: 1, avci: 0, serif: 0, koylu: 3 },
  7: { vampir: 2, gozcu: 1, doktor: 1, avci: 0, serif: 0, koylu: 3 },
  8: { vampir: 2, gozcu: 1, doktor: 1, avci: 1, serif: 0, koylu: 3 },
  9: { vampir: 2, gozcu: 1, doktor: 1, avci: 1, serif: 0, koylu: 4 },
  10: { vampir: 3, gozcu: 1, doktor: 1, avci: 1, serif: 0, koylu: 4 },
  11: { vampir: 3, gozcu: 1, doktor: 1, avci: 1, serif: 1, koylu: 4 },
  12: { vampir: 3, gozcu: 1, doktor: 1, avci: 1, serif: 1, koylu: 5 },
  13: { vampir: 4, gozcu: 1, doktor: 1, avci: 1, serif: 1, koylu: 5 },
  14: { vampir: 4, gozcu: 1, doktor: 1, avci: 1, serif: 1, koylu: 6 },
  15: { vampir: 4, gozcu: 1, doktor: 1, avci: 1, serif: 1, koylu: 7 },
  16: { vampir: 5, gozcu: 1, doktor: 1, avci: 1, serif: 1, koylu: 7 },
  17: { vampir: 5, gozcu: 1, doktor: 1, avci: 1, serif: 1, koylu: 8 },
  18: { vampir: 5, gozcu: 1, doktor: 2, avci: 1, serif: 1, koylu: 8 },
  19: { vampir: 6, gozcu: 1, doktor: 2, avci: 1, serif: 1, koylu: 8 },
  20: { vampir: 6, gozcu: 2, doktor: 2, avci: 1, serif: 1, koylu: 8 },
};

export const TEAM_LABELS = {
  vampir: 'Vampir Takımı',
  koy: 'Köylü Takımı',
  saklaban: 'Bağımsız',
};

export const RULE_CATEGORIES = [
  {
    id: 'goal',
    title: 'Oyunun Amacı',
    emoji: '🎯',
    color: 'bg-pop-yellow',
    items: [
      {
        title: 'Köylüler',
        text: 'Aralarındaki gizli vampirleri bulup gündüz oylamasıyla köyden uzaklaştırmaya çalışır.',
      },
      {
        title: 'Vampirler',
        text: 'Kimliklerini gizleyip her gece bir köylü avlar. Sayıları köylülere eşitlenirse kazanırlar.',
      },
      {
        title: 'Şaklaban',
        text: 'Kimsenin tarafında değildir. Tek hedefi köy halkına kendini astırmaktır.',
      },
    ],
  },
  {
    id: 'flow',
    title: 'Oyun Akışı',
    emoji: '🔄',
    color: 'bg-pop-blue',
    items: [
      {
        title: '1. Rolleri Öğrenin',
        text: 'Telefon sırayla dolaşır. Herkes karta basılı tutarak rolünü gizlice görür.',
      },
      {
        title: '2. Gece',
        text: 'Telefon yaşayan herkesin eline sırayla geçer. Özel rolü olanlar hamlesini yapar, diğerleri sadece bakıp devreder. Böylece kimin rolü olduğu anlaşılmaz.',
      },
      {
        title: '3. Sabah Raporu',
        text: 'Telefon son oyuncuda kalır. O kişi geceyi sesli okur: vampirlerin oyları, doktorun korumaları, şerifin atışı ve kimlerin öldüğü.',
      },
      {
        title: '4. Gündüz',
        text: 'Herkes tartışır, sonra oylama ile bir şüpheli asılır. İsterseniz kimseyi asmadan geceye geçebilirsiniz.',
      },
    ],
  },
  {
    id: 'modes',
    title: 'Oyun Modları',
    emoji: '📱',
    color: 'bg-pop-green',
    items: [
      {
        title: 'Anlatıcısız (Varsayılan)',
        text: 'Kimse dışarıda kalmaz. Gece telefon elden ele dolaşır ve herkes seçimini kimseye göstermeden yapar.',
      },
      {
        title: 'Anlatıcılı',
        text: 'Bir kişi oyunu yönetir ve oynamaz. Telefon onda kalır; roller sırayla uyandırılır ve seçimler tek ekrandan girilir.',
      },
    ],
  },
  {
    id: 'night',
    title: 'Gece Kuralları',
    emoji: '🌙',
    color: 'bg-pop-purple',
    items: [
      {
        title: 'Vampir Oylaması',
        text: 'Her vampir kendi hedefine oy verir. Gece bitince oylar sayılır, en çok oyu alan ölür. Eşitlik varsa sadece eşit kalanlar arasından rastgele biri seçilir.',
      },
      {
        title: 'Koruma',
        text: 'Doktorun koruduğu kişi vampir ya da şerif saldırısından etkilenmez.',
      },
      {
        title: 'Şerifin Vicdan Azabı',
        text: 'Şerif masum birini vurursa hedef ölür ve şerif sabaha intihar eder.',
      },
    ],
  },
  {
    id: 'roles',
    title: 'Karakterler',
    emoji: '🎭',
    color: 'bg-pop-orange',
    items: [],
    roles: true,
  },
  {
    id: 'win',
    title: 'Kazanma Koşulları',
    emoji: '🏆',
    color: 'bg-pop-pink',
    items: [
      { title: 'Köylüler Kazanır', text: 'Tüm vampirler elenirse.' },
      {
        title: 'Vampirler Kazanır',
        text: 'Yaşayan vampir sayısı diğer yaşayanların sayısına eşit ya da fazla olursa.',
      },
      {
        title: 'Şaklaban Kazanır',
        text: 'Gündüz oylamasında asılırsa oyun biter ve tek başına kazanır.',
      },
    ],
  },
];
