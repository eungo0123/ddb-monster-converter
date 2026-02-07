// src/lib/ccfolia.ts
import { MonsterData } from "./monsterParser";

const ABILITY_KO: Record<string, string> = {
  STR: "근력",
  DEX: "민첩",
  CON: "건강",
  INT: "지능",
  WIS: "지혜",
  CHA: "매력",
};

const SKILL_KO: Record<string, string> = {
  "Acrobatics": "곡예",
  "Animal Handling": "동물 조련",
  "Arcana": "마법학",
  "Athletics": "운동",
  "Deception": "기만",
  "History": "역사",
  "Insight": "통찰",
  "Intimidation": "위협",
  "Investigation": "조사",
  "Medicine": "의학",
  "Nature": "자연",
  "Perception": "지각",
  "Performance": "공연",
  "Persuasion": "설득",
  "Religion": "종교",
  "Sleight of Hand": "손재주",
  "Stealth": "은신",
  "Survival": "생존",
};

export function buildCcfoliaMonsterJson(monster: MonsterData) {
  const status = [
    { label: "HP", value: String(monster.hp), max: String(monster.hpMax) },
    { label: "AC", value: String(monster.ac), max: String(monster.ac) },
  ];

  const params = [
    { label: "이니셔티브", value: String(monster.initiative) },
    { label: "이동속도", value: monster.speed },
  ];

  const commandLines: string[] = [];
  
  // 1. 기본 판정
  commandLines.push(`1d20+${monster.initiative} 이니셔티브`);
  commandLines.push("");

  // 2. 능력치 및 내성 굴림
  // (능력치 값이 0이어도 무조건 출력하도록 고정 리스트 사용)
  const ABILITY_ORDER = ["STR", "DEX", "CON", "INT", "WIS", "CHA"];
  
  commandLines.push("--- 능력치 & 내성 (Ability & Save) ---");
  for (const key of ABILITY_ORDER) {
    const val = monster.stats[key] ?? 0;
    const ko = ABILITY_KO[key] ?? key;
    const sign = val >= 0 ? "+" : "";
    
    // 능력치 판정
    commandLines.push(`1d20${sign}${val} ${ko} 판정`);

    // 내성 굴림 (명시된 값이 있으면 덮어씀, 없으면 능력치 수정치 사용)
    const saveVal = monster.saves[key] ?? val;
    const saveSign = saveVal >= 0 ? "+" : "";
    
    commandLines.push(`1d20${saveSign}${saveVal} ${ko} 내성`);
  }
  commandLines.push("");

  // 3. 스킬
  const skillKeys = Object.keys(monster.skills);
  if (skillKeys.length > 0) {
    commandLines.push("--- 기술 (Skills) ---");
    for (const key of skillKeys) {
      const val = monster.skills[key];
      const sign = val >= 0 ? "+" : "";
      const koName = SKILL_KO[key] ?? key;
      commandLines.push(`1d20${sign}${val} ${koName}`);
    }
    commandLines.push("");
  }

  if (monster.actions) {
    commandLines.push("--- 행동 (Actions) ---");
    commandLines.push(monster.actions);
    commandLines.push("");
  }
  
  if (monster.bonusActions) {
    commandLines.push("--- 보너스 행동 (Bonus Actions) ---");
    commandLines.push(monster.bonusActions);
    commandLines.push("");
  }

  if (monster.reactions) {
    commandLines.push("--- 대응 (Reactions) ---");
    commandLines.push(monster.reactions);
    commandLines.push("");
  }

  if (monster.traits) {
    commandLines.push("--- 특징 (Traits) ---");
    commandLines.push(monster.traits);
  }

  return {
    kind: "character",
    data: {
      name: monster.name,
      memo: `NPC: ${monster.name}\n\n[이동속도] ${monster.speed}`,
      initiative: monster.initiative,
      status,
      params,
      active: true,
      secret: monster.hideStatus, // 첫 번째 옵션(비공개)
      invisible: false,
      hideStatus: false, 
      commands: commandLines.join("\n"),
    },
  };
}