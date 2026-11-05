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
    desc: 'Özel bir gücün yok. Tartış, şüphelen ve vampirleri asın!',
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
    desc: 'Her gece bir oyuncunun vampir olup olmadığını öğrenirsin. Bilgini dikkatli kullan!',
  },
  avci: {
    name: 'Avcı',
    team: 'koy',
    emoji: '🏹',
    color: 'bg-pop-orange',
    desc: 'Ölürsen (gece ya da asılarak) son nefesinde birini vurup yanında götürürsün.',
  },
  deli: {
    name: 'Deli',
    team: 'deli',
    emoji: '🤪',
    color: 'bg-pop-yellow',
    desc: 'Kimsenin tarafında değilsin. Köyü kandırıp kendini astırırsan tek başına kazanırsın!',
  },
};

// Kurulumda açılıp kapatılabilen özel roller
export const SPECIAL_ROLE_IDS = ['doktor', 'gozcu', 'avci', 'deli'];

export const VAMPIRE_RULES = [
  {
    title: 'Anlatıcı seçin',
    text: 'Bir kişi oyunu yönetir ve oynamaz. Geceleri telefon ondadır, uygulama ona ne okuyacağını söyler.',
    color: 'bg-pop-yellow',
  },
  {
    title: 'Rolleri dağıtın',
    text: 'Telefonu sırayla dolaştırın. Herkes karta basılı tutup rolünü gizlice görür. Vampirler birbirini tanır.',
    color: 'bg-pop-blue',
  },
  {
    title: 'Gece',
    text: 'Herkes gözünü kapatır. Anlatıcı sırayla vampirleri, doktoru ve gözcüyü uyandırır, seçimlerini telefona girer.',
    color: 'bg-pop-purple',
  },
  {
    title: 'Gündüz',
    text: 'Gece kimin öldüğü açıklanır. Herkes tartışır ve oylamayla bir şüpheliyi asar. Ölenlerin rolü açıklanır, ölüler konuşamaz.',
    color: 'bg-pop-orange',
  },
  {
    title: 'Kazanma',
    text: 'Tüm vampirler ölürse köylüler, vampirlerin sayısı diğerlerine eşitlenirse vampirler kazanır. Deli asılırsa tek başına kazanır.',
    color: 'bg-pop-pink',
  },
];
