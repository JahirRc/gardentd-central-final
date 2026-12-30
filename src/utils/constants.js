const RARE_GRAD = "linear-gradient(90deg, #58a5fe 0%, #1c3ba1 100%)";
const EPIC_GRAD = "linear-gradient(90deg, #fd34fe 0%, #88009f 100%)";
const UNCOMMON_GRAD = "linear-gradient(90deg, #00ffcb 0%, #2bff12 100%)";

export const SHINY_GRAD = "linear-gradient(to right, #ff0000, #ff8000, #ffff00, #00ff00, #0000ff, #4b0082, #9400d3)";

export const RARITIES_CONFIG = {
  leaderboard: { order: 1, color: "#8d46d3", gradient: "#8d46d3" },
  exclusive: { order: 2, color: "#8d46d3", gradient: "#8d46d3" },
  godly: { order: 3, color: "#d300d3", gradient: "#d300d3" },
  legendary: { order: 4, color: "#d30404", gradient: "#d30404" },
  "low-rarity-valuable": { order: 5, color: "#8a5a2b", gradient: "#8a5a2b" },
  item: { order: 6, color: "#2ecc71", gradient: "#2ecc71" }  
};

export const STATUS_CONFIG = {
  "Rising": { color: "#98FB98", description: "This unit's value is increasing by large amounts." },
  "Stable": { color: "#ADD8E6", description: "This unit is traded fairly around its current value." },
  "Unstable": { color: "#FFD700", description: "This unit's value is unpredictable and may rise or fall significantly." },
  "Dropping": { color: "#FFB6C1", description: "This unit's value is decreasing by large amounts." },
  "Slowly Rising": { color: "#C1FFC1", description: "This unit's value is increasing by small amounts over time." },
  "Slowly Dropping": { color: "#FFC0CB", description: "This unit's value is decreasing by small amounts over time." },
  "Fluctuating": { color: "#F5F5DC", description: "This unit's value is predictable and regularly rises or drops within a set amount." },
  "Inflated": { color: "#A0522D", description: "This unit's value appears higher than normal and may not be accurate." },
  "Outdated": { color: "#D3D3D3", description: "This unit's value is outdated due to a lack of recent trades." },
  "N/A": { color: "white", description: "No status data is available for this unit." }
};

export const ENCHANTMENTS = {
  engineer: { name: "Engineer", icon: { main: "93647038473862", backup: "1-h-hVtuBMyk7UCXcZIgETiCZXSd0n19S" } },
  puppetNightmare: { name: "Puppet Nightmare", icon: { main: "86771240714078", backup: "1GiokPLb0AJNlEwBlYYCVsE3wFVcccLqm" } },
  investor: { name: "Investor", icon: { main: "125813008281947", backup: "1q1UJy0SAje-hTxGW-DPwO44y_TG_2bNr" } },
  haywire: { name: "Haywire", icon: { main: "117317527170196", backup: "1aCu6yM0MF-3M-XQ8XYphZeDUhG11rRrB" } },
  phantom: { name: "Phantom", icon: { main: "72527123327369", backup: "1iWkTo5_YTYkb_PWIMA3d3uYvyrzcWN8K" } },
  blighted: { name: "Blighted", icon: { main: "88048779655872", backup: "1an2l2VcginQXZwZBZ3Ot88bCG2evi2gs" } },
  scooped: { name: "Scooped", icon: { main: "125114912353911", backup: "12Lcf9wTk7m9Xs2Cxh6vfJsigkcUU8QUg" } },
  springlocked: { name: "Springlocked", icon: { main: "123866759920062", backup: "1im-s2EJACC6OJgzlA3Bu-qey5LfkTPyG" } },
  shadow: { name: "Shadow", icon: { main: "99623807358106", backup: "1Lqktkv3x6__MSZ4OZVWzYBUoncJDa_nQ" } },
  vengeance: { name: "Vengeance", icon: { main: "102900592403837", backup: "1et4SIfBs1bGxxwNRcz5xhe3MHoVHyxKa" } },
  hijacked: { name: "Hijacked", icon: { main: "119162961673302", backup: "1x6VFukpu9fgsiz2Z6Gs9MertOo4gVurY" } },
};

export const DEVELOPER_ICON = { main: "137184066086381", backup: "1hiBSmpQmg3gEyARKjIrnM6kToLoBgbR9" };

export const ELEMENTS_IMAGES = [
  { name: "UNIVERSAL",          main: "117151247190724", backup: "1_JgOXAqeMJbCyBW8n8JF3UfDBFwaiBw6" },
  { name: "FIRE",               main: "116912705859881", backup: "1oI0h-nH9M8_K4tzGYs-0_Yqn2sZ_V2Uc" },
  { name: "WATER",              main: "120890762996242", backup: "1hZ8xRAyc5cS1-2Z9HB4TkZAyaf0DJSlp" },
  { name: "ELECTRICITY",        main: "122879618114412", backup: "1zA08n_SWDh8E4GNHkgZZZe2isyBc0icO" },
  { name: "DARK",               main: "76272501921269",  backup: "1OAGp-FZhnuvKBW6Q0_DSUKjVXnzIxO91" },
  { name: "LIGHT",              main: "124713909613913", backup: "1yLN4juPAkF_MMwN-F4eFVU_m1IwufpA5" },
  { name: "NATURE",             main: "79339806649613",  backup: "1hkkhiqgoN8DjvMJx0YldTIBZXSZTJ_Ew" },
  { name: "RUST",               main: "80173943027614",  backup: "1UmPNsciLOMLpXQhPhMC1lhGF9svVckdO" },
  { name: "NEUTRAL",            main: "102368979125602", backup: "1t2l8DCNSbpzBJD6t4o-Ppxgus57xOgmQ" },
  { name: "WATER/ELECTRICITY",  main: "85897758320911",  backup: "1Vzd2Au3xVRsk9-T_sIP6ESDV4JzYtHMO" },
  { name: "DARK/LIGHT",         main: "84724160958144",  backup: "1OsEojO2xT1WR_etmZgGHCtqf1q8LXjP_" },
  { name: "DARK/WATER",         main: "120671030072750", backup: "1RM34yO-FeIknWMgh1ZbMFO4ygkTyawlZ" },
  { name: "ELECTRICITY/LIGHT",  main: "71207420258737",  backup: "14APMLLtL3ygjEzjYzsra6kVpBQlzaCNs" },
  { name: "FIRE/RUST",          main: "121408514780847", backup: "1LkLSldGkQLrp62r6CsqZ0PzZQKzQC2Iw" },
  { name: "NATURE/RUST",        main: "106100324297203", backup: "1DWN1M6EU0MY1_dKTg6LgXAOltQ6H43ts" },
  { name: "NATURE/DARK",        main: "107353309863284", backup: "15Fmh21fNSaBTtJwsPG5bZqfnEUiaqrmt" },
  { name: "DARK/ELECTRICITY",    main: "70787285073057", backup: "1w8VzWweQ-c4VyUnG013IpIybBUxbBu1H" },
  { name: "DARK/NEUTRAL",    main: "72782083326322", backup: "172ummbRB43TcVa6PrT86q2ROC0K3o1Qo" },
  { name: "NEUTRAL/RUST/NATURE",    main: "77340445932777", backup: "1eWrgoxqYoW5lTRFmup52KCu6bQr5WMGY" },
  { name: "DARK/FIRE/LIGHT",    main: "116631513722015", backup: "1XVoYRALKKRkza_W8h3CZDzKJfxZ5QarV" },
  { name: "ELECTRICITY/RUST",    main: "108795085943818", backup: "1uZc276VVVpKkjZ7K49-puHwNhkUd9yPl" },
  { name: "FIRE/LIGHT",    main: "93326031136914", backup: "13sGi9mmaxDOZ9qq_yhHVEn87l0-ibrQV" }
];

export const TIER_GRADIENTS = [
  "linear-gradient(90deg, #34d399 0%, #059669 100%)",
  RARE_GRAD,
  EPIC_GRAD,
  "linear-gradient(90deg, #ffb81f 0%, #ff6f02 100%)",
  "linear-gradient(90deg, #ff5c5c 0%, #a10d0c 100%)",
  "linear-gradient(90deg, #00ffcb 0%, #0d9488 100%)",
];

export const ELEMENT_COLOR_PRESETS = {
  neutral: '#818181', fire: '#e94416', water: '#4eb7f6', electricity: '#fbe531',
  rust: '#90502f', nature: '#65b63d', light: '#f9f0ad', dark: '#3d3c41',
  ice: '#67e8f9', thunder: '#facc15', wind: '#6ee7b7',
  water_electricity:   'linear-gradient(90deg, #50cfff 0%, #f6fe60 100%)',
  electricity_light:   'linear-gradient(90deg, #fef088 0%, #7cffe4 100%)',
  water_dark:          'linear-gradient(90deg, #446aad 0%, #211f1c 100%)',
  light_dark:          'linear-gradient(90deg, #333337 0%, #eeeeee 100%)',
  nature_dark:         'linear-gradient(90deg, #0d2f1e 0%, #211f1c 100%)',
  rust_nature:         'linear-gradient(90deg, #a49181 0%, #18451d 100%)',
  fire_rust:           'linear-gradient(90deg, #a5673f 0%, #ee4914 100%)',
  universal:           'linear-gradient(90deg, #31298c 0%, #6375fe 100%)',
  neutral_rust_nature: 'linear-gradient(90deg, #a49181 0%, #8c572c 50%, #18451d 100%)',
  dark_electricity:    'linear-gradient(90deg, #211f1c 0%, #cddf49 100%)',
  dark_fire_light:     'linear-gradient(90deg, #161618 0%, #d15c47 50%, #eeeeee 100%)',
  dark_neutral:        'linear-gradient(90deg, #161618 0%, #949494 100%)',
  shiny:               SHINY_GRAD
};

export const RARITY_COLOR_PRESETS = Object.fromEntries(
  Object.entries(RARITIES_CONFIG).map(([k, v]) => [k, v.gradient])
);

export const COLOR_PRESETS = {
  ...RARITY_COLOR_PRESETS,
  ...ELEMENT_COLOR_PRESETS,
};

export const COLOR_PRESETS_LC = Object.fromEntries(
  Object.entries(COLOR_PRESETS).map(([k, v]) => [k.toLowerCase(), v])
);

export const SHINY_ICON = "https://iili.io/qBLp2qJ.png";
export const TOKEN_ICON = "https://iili.io/qzLLYl4.webp";
export const ICON_VALUE = "https://iili.io/CCSVM42.png";
export const ICON_DATA = "https://iili.io/Cxf5JBS.png";