/* ============================================================
   DENDOR — bio page configuration
   Меняй только этот файл, чтобы обновить данные страницы.
   ============================================================ */

const CONFIG = {
  profile: {
    name: "DENDOR",
    prompt: "dendor@deworld",
    role: "DeWorld dev // Java // Minecraft plugins",
    bio:
      "DENDOR — разработчик и основатель DeWorld. Делаю Minecraft-плагины, " +
      "развиваю серверы и YouTube-канал. Пишу код, музыку и иногда видосы.",
    site: "https://de-world.net",
  },

  github: {
    user: "DENDORoff",
    // Полный год: 52 колонки-недели, 7 строк-дней недели.
    graphWeeks: 52,
  },

  discord: {
    tag: "dendoroff",
    user: "1470170052274815171",
    guild: "867681876231979028",
    serverUrl: "https://discord.de-world.net",
    // Реальная иконка сообщества DEWORLD (аватарка vk.com/deworld_ru),
    // сохранена локально. Запасной вариант — иконка MC-сервера.
    icon: "assets/deworld-icon.png",
    iconFallback: "assets/deworld-mc-icon.png",
    // Имя в guild widget.json (для поиска твоего аватара/статуса)
    widgetName: "DENDOR",
    // Публичный лог игр, обновляется GitHub Actions без токена Discord
    historyUrl: "assets/discord-activity.json",
    // Описание профиля Discord (если активного статуса нет).
    // Поддерживает <a:name:id> / <:name:id> — нарисуются как эмодзи.
    // Пусто → берётся profile.bio.
    bio: "deworld dev",
  },

  steam: {
    url: "https://steamcommunity.com/id/DENDOR_YT",
    name: "ᴅᴇɴᴅᴏʀ",
    avatar:
      "https://avatars.fastly.steamstatic.com/f66810876e9f494a073bcc92e568975f6882c1df_full.jpg",
    memberSince: "October 2, 2023",
  },

  twitch: {
    login: "DENDORoff",
    url: "https://www.twitch.tv/DENDORoff",
    clientId: "kimne78kx3ncx6brgo4mv6wki5h1ko",
  },

  youtube: {
    channelId: "UCnPHpCrXyRREynAUPcYnqqA",
    handle: "@deworld_ru",
    url: "https://youtube.de-world.net",
  },

  minecraft: {
    host: "mc.de-world.net",
    refreshMs: 60000,
  },

  weather: {
    city: "Pavlodar", // Kazakhstan
  },

  music: {
    dir: "music",
    repo: "DENDORoff/DENDORoff.github.io",
    volume: 80,
    // Манифест архива релизов YouTube: 8 последних релизов, до 24 файлов.
    // Обновляется GitHub Action, версии (slowed / speed up) собраны кнопками.
    manifest: "music/releases.json",
    // Ручной плейлист (строки "music/track.mp3" или {file,title,artist}).
    // Пусто → плеер берёт манифест и сканирует папку music/ через GitHub API.
    tracks: [],
  },

  socials: [
    { name: "Telegram", sub: "@tg_dendor", url: "https://t.me/tg_dendor", icon: "telegram" },
    { name: "Telegram канал", sub: "@deworld_ru", url: "https://t.me/deworld_ru", icon: "telegram" },
    { name: "ВКонтакте", sub: "vk_dendor", url: "https://vk.com/vk_dendor", icon: "vk" },
    { name: "ВКонтакте паблик", sub: "@deworld_ru", url: "https://vk.com/deworld_ru", icon: "vk" },
    { name: "Discord", sub: "dendoroff", url: "https://discord.de-world.net", icon: "discord" },
    { name: "YouTube", sub: "@deworld_ru", url: "https://youtube.de-world.net", icon: "youtube" },
    { name: "Twitch", sub: "DENDORoff", url: "https://www.twitch.tv/DENDORoff", icon: "twitch" },
    { name: "Steam", sub: "DENDOR_YT", url: "https://steamcommunity.com/id/DENDOR_YT", icon: "steam" },
    { name: "GitHub", sub: "DENDORoff", url: "https://github.com/DENDORoff", icon: "github" },
    { name: "Сайт", sub: "de-world.net", url: "https://de-world.net", icon: "globe" },
  ],

  // Навыки по категориям — как на lume.su/dendor
  skillGroups: [
    { name: "Языки", items: ["Python", "PHP", "HTML", "CSS", "JavaScript", "Java"] },
    { name: "Веб и приложения", items: ["Node.js"] },
    { name: "Серверы и данные", items: ["GitHub", "MySQL", "Cloudflare", "Git", "Docker"] },
    { name: "Дизайн", items: ["Canva"] },
    { name: "Видео и аудио", items: ["OBS Studio", "FL Studio"] },
    { name: "Ещё", items: ["Minecraft plugins", "Minecraft servers"] },
  ],

  projects: [
    {
      title: "DeWorld",
      desc:
        "Сеть Minecraft серверов с собственной экосистемой: прокси, " +
        "плагины, монетизация. Заходи — серверы онлайн.",
      link: "https://de-world.net",
      btn: "de-world.net",
      chips: ["mc.de-world.net", "Velocity", "custom plugins"],
      icon: "website",
    },
    {
      title: "Dw-плагины",
      desc:
        "Серия плагинов для Spigot/Paper: чат, broadcast, цвета, " +
        "библиотеки. Открытый код на GitHub.",
      link: "https://github.com/DENDORoff?tab=repositories",
      btn: "github.com/DENDORoff",
      chips: ["DwChat", "DwBroadcast", "DwChatColor", "CMILib"],
      icon: "github",
    },
    {
      title: "YouTube-канал",
      desc:
        "Геймплей, шорты и highlight'ы: DOOM Eternal, Forza Horizon " +
        "и другие игры. Подписывайся.",
      link: "https://youtube.de-world.net",
      btn: "@deworld_ru",
      chips: ["shorts", "геймплей", "highlight'ы"],
      icon: "youtube",
    },
    {
      title: "Треки",
      desc: "Оригинальная музыка. Пишу в FL Studio.",
      link: "https://band.link/dendor",
      btn: "BandLink",
      icon: "music",
    },
  ],

  openProject: {
    title: "И это ещё не всё…",
    desc:
      "Открыт для новых проектов и коллабораций. Есть идея — " +
      "пиши, обсудим.",
    link: "https://t.me/tg_dendor",
    btn: "написать в Telegram",
  },

  heroLines: [
    "делаю Minecraft-плагины и серверы",
    "пишу код на Java и JavaScript",
    "стримлю, снимаю видосы, делаю музыку",
    "основатель проекта DeWorld",
    "открыт для новых проектов",
  ],

  bootLines: [
    "[    0.001] BIOS check ......................... OK",
    "[    0.014] mounting /dev/deworld ............... OK",
    "[    0.037] loading dendor.core ................. OK",
    "[    0.061] syncing github / discord / steam .... OK",
    "[    0.088] ping mc.de-world.net ............... 21ms",
    "[    0.113] ACCESS GRANTED — welcome, guest_",
  ],
};
