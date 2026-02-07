"use client";

import { useState, useEffect } from "react";
import { parseMonsterText, MonsterData } from "../lib/monsterParser";
import { buildCcfoliaMonsterJson } from "../lib/ccfolia";

export default function Home() {
  // 1. 입력받을 원본 텍스트
  const [rawText, setRawText] = useState("");

  // 2. 파싱 후 수정할 몬스터 데이터
  const [monster, setMonster] = useState<MonsterData | null>(null);

  // 3. 저장된 몬스터 목록
  const [savedMonsters, setSavedMonsters] = useState<MonsterData[]>([]);

  // 4. 페이지 로드 시 저장된 목록 불러오기
  useEffect(() => {
    const saved = localStorage.getItem("my_monsters");
    if (saved) {
      try {
        setSavedMonsters(JSON.parse(saved));
      } catch (e) {
        console.error("저장된 데이터 불러오기 실패", e);
      }
    }
  }, []);

  // 5. 텍스트 파싱 핸들러
  const handleParse = () => {
    if (!rawText.trim()) return;
    const parsed = parseMonsterText(rawText);
    setMonster(parsed);
  };

  // 6. 데이터 수정 핸들러
  const handleChange = (field: keyof MonsterData, value: string | number) => {
    if (!monster) return;
    setMonster({ ...monster, [field]: value });
  };

// ✅ [추가] 체크박스 전용 핸들러
  const handleCheck = (field: keyof MonsterData, checked: boolean) => {
    if (!monster) return;
    // 기존 데이터를 유지(...monster)하면서 hideStatus만 바꿈
    setMonster({ ...monster, [field]: checked } as MonsterData);
  };

  // 7. 현재 작업 중인 몬스터 저장하기 (Local Storage)
  const handleSave = () => {
    if (!monster) return;
    
    // 이미 같은 이름이 있으면 덮어쓰기, 없으면 추가
    const newList = savedMonsters.filter((m) => m.name !== monster.name);
    newList.push(monster);
    
    // 이름순 정렬
    newList.sort((a, b) => a.name.localeCompare(b.name));

    setSavedMonsters(newList);
    localStorage.setItem("my_monsters", JSON.stringify(newList));
    alert(`${monster.name} 저장 완료!`);
  };

  // 8. 저장된 몬스터 불러오기
  const handleLoad = (m: MonsterData) => {
    // ✅ [수정] 옛날 데이터라 hideStatus가 없으면 true(비공개)로 강제 설정
    const loaded = {
      ...m,
      hideStatus: m.hideStatus ?? true, 
    };
    
    setMonster(loaded);
    setRawText(""); 
  };

  // 9. 삭제 기능
  const handleDelete = (name: string) => {
    if (!confirm(`${name}을(를) 삭제할까요?`)) return;
    const newList = savedMonsters.filter((m) => m.name !== name);
    setSavedMonsters(newList);
    localStorage.setItem("my_monsters", JSON.stringify(newList));
  };

  // 10. 코코포리아 복사
  const handleCopyJson = () => {
    if (!monster) return;
    const json = buildCcfoliaMonsterJson(monster);
    const str = JSON.stringify(json, null, 2); // 코코포리아는 들여쓰기 없어도 되지만 보기 좋게
    navigator.clipboard.writeText(str);
    alert("코코포리아용 JSON이 복사되었습니다!");
  };

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: 20, display: "flex", gap: 20 }}>
      {/* 왼쪽: 입력 및 저장 목록 */}
      <div style={{ flex: 1 }}>
        <h1>👾 몬스터 변환기</h1>
        
        <div style={{ marginBottom: 20 }}>
          <h3>1. 텍스트 붙여넣기</h3>
          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="여기에 D&D Beyond 몬스터 스탯 블록을 붙여넣으세요..."
            rows={10}
            style={{ width: "100%", padding: 10, borderRadius: 5, border: "1px solid #ccc" }}
          />
          <button 
            onClick={handleParse}
            style={{ marginTop: 10, padding: "10px 20px", background: "#333", color: "#fff", border: "none", borderRadius: 5, cursor: "pointer" }}
          >
            분석하기 (Parse)
          </button>
        </div>

        <hr />

        <div>
          <h3>💾 저장된 몬스터 ({savedMonsters.length})</h3>
          <ul style={{ listStyle: "none", padding: 0, maxHeight: 400, overflowY: "auto" }}>
            {savedMonsters.map((m, i) => (
              <li key={i} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #eee" }}>
                <span 
                  onClick={() => handleLoad(m)} 
                  style={{ cursor: "pointer", fontWeight: "bold", color: "#0070f3" }}
                >
                  {m.name} (CR ?)
                </span>
                <button onClick={() => handleDelete(m.name)} style={{ fontSize: "12px", background: "none", border: "none", color: "red", cursor: "pointer" }}>
                  삭제
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 오른쪽: 수정 및 변환 */}
      <div style={{ flex: 1, background: "#f9f9f9", padding: 20, borderRadius: 10 }}>
        {monster ? (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2>📝 수정 및 변환</h2>
              <div>
                <button onClick={handleSave} style={{ marginRight: 10, padding: "8px 16px", background: "#28a745", color: "white", border: "none", borderRadius: 5, cursor: "pointer" }}>
                  저장하기
                </button>
                <button onClick={handleCopyJson} style={{ padding: "8px 16px", background: "#0070f3", color: "white", border: "none", borderRadius: 5, cursor: "pointer" }}>
                  코코포리아 복사
                </button>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
              <label>
                이름:
                <input type="text" value={monster.name} onChange={(e) => handleChange("name", e.target.value)} style={inputStyle} />
              </label>
              <label>
                이니셔티브 보너스:
                <input type="number" value={monster.initiative} onChange={(e) => handleChange("initiative", Number(e.target.value))} style={inputStyle} />
              </label>
              <label>
                HP (최대):
                <input type="number" value={monster.hpMax} onChange={(e) => handleChange("hpMax", Number(e.target.value))} style={inputStyle} />
              </label>
              <label>
                AC:
                <input type="number" value={monster.ac} onChange={(e) => handleChange("ac", Number(e.target.value))} style={inputStyle} />
              </label>
			  {/* ✅ [추가] 스테이터스 비공개 체크박스 */}
              <label style={{ display: "flex", alignItems: "center", cursor: "pointer", marginTop: 28 }}>
                <input 
                  type="checkbox" 
                  checked={monster.hideStatus} 
                  onChange={(e) => handleCheck("hideStatus", e.target.checked)}
                  style={{ width: 20, height: 20, marginRight: 8 }}
                />
                스테이터스 비공개
              </label>
              <label style={{ gridColumn: "span 2" }}>
                이동속도:
                <input type="text" value={monster.speed} onChange={(e) => handleChange("speed", e.target.value)} style={inputStyle} />
              </label>
            </div>

            <label style={labelBlockStyle}>
              특징 (Traits) - 한글 번역하세요!
              <textarea value={monster.traits} onChange={(e) => handleChange("traits", e.target.value)} rows={4} style={textareaStyle} />
            </label>

            <label style={labelBlockStyle}>
              행동 (Actions)
              <textarea value={monster.actions} onChange={(e) => handleChange("actions", e.target.value)} rows={6} style={textareaStyle} />
            </label>

            <label style={labelBlockStyle}>
              보너스 행동 (Bonus Actions)
              <textarea value={monster.bonusActions} onChange={(e) => handleChange("bonusActions", e.target.value)} rows={3} style={textareaStyle} />
            </label>

            <label style={labelBlockStyle}>
              대응 (Reactions)
              <textarea value={monster.reactions} onChange={(e) => handleChange("reactions", e.target.value)} rows={3} style={textareaStyle} />
            </label>

          </>
        ) : (
          <div style={{ textAlign: "center", color: "#888", marginTop: 100 }}>
            왼쪽에서 텍스트를 넣고 <br />
            [분석하기] 버튼을 눌러주세요.
          </div>
        )}
      </div>
    </div>
  );
}

const inputStyle = { width: "100%", padding: 8, marginTop: 4, borderRadius: 4, border: "1px solid #ddd" };
const textareaStyle = { width: "100%", padding: 8, marginTop: 4, borderRadius: 4, border: "1px solid #ddd", fontFamily: "monospace" };
const labelBlockStyle = { display: "block", marginTop: 15, fontWeight: "bold" };