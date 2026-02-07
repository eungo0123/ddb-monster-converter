// src/lib/monsterParser.ts

export type MonsterData = {
  name: string;
  ac: number;
  hp: number;
  hpMax: number;
  initiative: number;
  speed: string;
  
  stats: { [key: string]: number };
  saves: { [key: string]: number };
  skills: { [key: string]: number };
  
  traits: string;
  actions: string;
  bonusActions: string;
  reactions: string;
  hideStatus: boolean;
};

export function parseMonsterText(text: string): MonsterData {
  const lines = text.split(/\n/).map(l => l.trim()).filter(Boolean);
  
  const data: MonsterData = {
    name: lines[0] || "Unknown Monster",
    ac: 10,
    hp: 10,
    hpMax: 10,
    initiative: 0,
    speed: "30 ft.",
    
    // 기본값 (못 찾으면 0)
    stats: { STR: 0, DEX: 0, CON: 0, INT: 0, WIS: 0, CHA: 0 },
    saves: {},
    skills: {},

    traits: "",
    actions: "",
    bonusActions: "",
    reactions: "",
    hideStatus: true,
  };

  const acMatch = text.match(/Armor Class\s*(\d+)/i);
  if (acMatch) data.ac = parseInt(acMatch[1], 10);

  const hpMatch = text.match(/Hit Points\s*(\d+)/i);
  if (hpMatch) {
    const val = parseInt(hpMatch[1], 10);
    data.hp = val;
    data.hpMax = val;
  }

  const initMatch = text.match(/Roll Initiative!\s*([+-]?\d+)/i);
  if (initMatch) {
    data.initiative = parseInt(initMatch[1], 10);
  }

  const speedMatch = text.match(/Speed\s*(.+)/i);
  if (speedMatch) data.speed = speedMatch[1].trim();

  // ✅ [수정] 능력치 파싱 (더 강력해짐!)
  // STR, Strength 모두 찾고, 숫자 사이에 줄바꿈/공백/기타문자가 껴있어도 찾아냄
  // 예: "STR 8 (-1)", "Strength \n 8 \n (-1)" 모두 통과
  const statRegex = /(STR|Strength|DEX|Dexterity|CON|Constitution|INT|Intelligence|WIS|Wisdom|CHA|Charisma)[^0-9-]*(\d+)\s*\(([+-]?\d+)\)/gi;
  let match;
  while ((match = statRegex.exec(text)) !== null) {
    // "Strength" -> "STR" 로 통일 (앞 3글자만 따서 대문자로)
    const key = match[1].substring(0, 3).toUpperCase();
    const mod = parseInt(match[3], 10); // 정규식 그룹 순서 주의 (3번째가 수정치)
    data.stats[key] = mod;
  }

  // 이니셔티브 보정 (못 찾았으면 DEX 사용)
  if (!initMatch && data.stats.DEX !== 0) {
    data.initiative = data.stats.DEX;
  }

  // ✅ [수정] 내성 굴림 (Saving Throws)
  // "Saving Throws" 또는 "Saves" 키워드 모두 허용
  const saveMatch = text.match(/(?:Saving Throws|Saves)\s+(.*?)(?:\r?\n|Skills|Senses|Languages|Challenge)/i);
  if (saveMatch) {
    const saveText = saveMatch[1];
    const regex = /([a-zA-Z]+)\s*([+-]\d+)/g;
    let sm;
    while ((sm = regex.exec(saveText)) !== null) {
      const key = sm[1].substring(0, 3).toUpperCase(); 
      data.saves[key] = parseInt(sm[2], 10);
    }
  }

  // 스킬 (Skills)
  const skillMatch = text.match(/Skills\s+(.*?)(?:\r?\n|Senses|Languages|Challenge)/i);
  if (skillMatch) {
    const skillText = skillMatch[1];
    const regex = /([a-zA-Z\s]+)\s*([+-]\d+)/g;
    let skm;
    while ((skm = regex.exec(skillText)) !== null) {
      const name = skm[1].trim();
      const val = parseInt(skm[2], 10);
      data.skills[name] = val;
    }
  }

  // 섹션 나누기 (기존 동일)
  const fullText = text.replace(/\r\n/g, "\n");
  const idxTraits = fullText.indexOf("Traits");
  const idxActions = fullText.indexOf("Actions");
  const idxBonus = fullText.indexOf("Bonus Actions");
  const idxReactions = fullText.indexOf("Reactions");
  const idxLegendary = fullText.indexOf("Legendary Actions");

  const sections = [
    { name: "traits", start: idxTraits },
    { name: "actions", start: idxActions },
    { name: "bonusActions", start: idxBonus },
    { name: "reactions", start: idxReactions },
    { name: "legendary", start: idxLegendary },
  ].filter(s => s.start !== -1).sort((a, b) => a.start - b.start);

  for (let i = 0; i < sections.length; i++) {
    const current = sections[i];
    const next = sections[i + 1];
    const end = next ? next.start : fullText.length;
    let content = fullText.slice(current.start, end).trim();
    content = content.replace(/^(Traits|Actions|Bonus Actions|Reactions|Legendary Actions)/i, "").trim();

    if (current.name === "traits") data.traits = content;
    if (current.name === "actions") data.actions = content;
    if (current.name === "bonusActions") data.bonusActions = content;
    if (current.name === "reactions") data.reactions = content;
    if (current.name === "legendary") data.actions += `\n\n[전설적 행동]\n${content}`;
  }

  return data;
}