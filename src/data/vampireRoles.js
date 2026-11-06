// Vampir Köylü rolleri ve kuralları
export const ROLES = {
  vampir: {
    name: 'Vampir',
    team: 'vampir',
    emoji: '🧛',
    color: 'bg-pop-red',
    desc: 'Her gece diğer vampirlerle birlikte bir kurban seç. Gündüz kimliğini gizle!',
  },
  koylu: {
    name: 'Köylü',
    team: 'koy',
    emoji: '🧑‍🌾',
    color: 'bg-pop-green',
    desc: 'Özel bir gücün yok. Tartış, şüphelen ve vampirleri köyden temizleyin!',
  },
  doktor: {
    name: 'Doktor',
    team: 'koy',
    emoji: '🩺',
    color: 'bg-pop-blue',
    desc: 'Her gece birini (kendin dahil) korursun. Aynı kişiyi üst üste iki gece koruyamazsın.',
  },
  gozcu: {
    name: 'Gözcü',
    team: 'koy',
    emoji: '🔮',
    color: 'bg-pop-purple',
    desc: 'Her gece bir oyuncunun vampir olup olmadığını gizlice öğrenirsin.',
  },
  serif: {
    name: 'Şerif',
    team: 'koy',
    emoji: '⭐',
    color: 'bg-pop-yellow',
    desc: 'Gece istediğin birini vurabilirsin (2 mermin var). Yanlışlıkla masum vurursan sabaha intihar edersin!',
  },
  avci: {
    name: 'Avcı',
    team: 'koy',
    emoji: '🏹',
    color: 'bg-pop-orange',
    desc: 'Öldüğün an (gece veya asılarak) son bir hamleyle istediğin kişiyi yanında ölüme götürürsün.',
  },
  deli: {
    name: 'Deli',
    team: 'deli',
    emoji: '🤪',
    color: 'bg-pop-pink',
    desc: 'Amacın kendini köy halkına astırmak! Eğer seni asarlarsa tek başına kazanırsın.',
  },
};

export const ROLE_ORDER = ['vampir', 'doktor', 'gozcu', 'serif', 'avci', 'koylu', 'deli'];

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

export const VAMPIRE_RULES = [
  {
    title: 'Anlatıcısız (Elden Ele) Oynanış',
    text: 'Varsayılan modda kimsenin dışarıda kalmasına gerek yoktur. Gece telefon sırayla herkesin eline geçer, herkes gizlice hamlesini yapar veya masum gibi davranıp sıradakine devreder.',
    color: 'bg-pop-yellow',
  },
  {
    title: 'Sabah Raporu',
    text: 'Gece turu bitince telefon son oyuncuda kalır. Son oyuncu sabah raporunu sesli okur: doktor kimi korudu, vampirler kimi avladı veya şerif kimi vurdu hepsi anlatılır.',
    color: 'bg-pop-blue',
  },
  {
    title: 'Şerif ve Avcı Rolleri',
    text: 'Şerif geceleri inisiyatif alıp birini vurabilir; köylü vurursa sabah vicdan azabından ölür! Avcı ise gece ya da gündüz elendiği an son nefesinde istediği birini vurup yanında götürür.',
    color: 'bg-pop-orange',
  },
  {
    title: 'Gündüz Tartışması ve Oylama',
    text: 'Gündüzleri herkes tartışır ve şüphelenilen kişi oylamayla asılır. İstenirse o gün kimse asılmadan geceye geçilebilir.',
    color: 'bg-pop-purple',
  },
  {
    title: 'Kazanma Koşulları',
    text: 'Tüm vampirler elenirse köylüler kazanır. Vampir sayısı yaşayan köylü sayısına eşitlenirse vampirler kazanır. Deli asılırsa tek başına kazanır!',
    color: 'bg-pop-pink',
  },
];
