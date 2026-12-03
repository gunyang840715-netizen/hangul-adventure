// 시계와 시간 (2026-11-13 사용자 요청 — 수학·맞춤법 모드, 초등 2학년 아이)
// "정답만 맞히는 퀴즈가 아니라, 시곗바늘 이동과 시간의 흐름을 이해시키는 데 집중" — 글은 짧고 쉬운 한국어(사용자 예시 그대로 '-요' 말투)
//  0 시계 바늘 알아보기(짧은 바늘=시 · 긴 바늘=분 · 초침은 심화) → 1 정각 읽기 → 2 30분·15분·45분 읽기 → 3 5분 단위 읽기(잘하면 1분 단위 도전)
//  → 4 시계 직접 맞추기 → 5 60분 이내의 시간 전후 계산 → 6 시간을 넘나드는 전후 계산
//  12-03 사용자 요청("몇 시간 몇 분 전후 · 24시간 넘게 전후로 며칠 몇 시 · 며칠 몇 시 사이 몇 시간 · 분까지 · 달력까지 넣어서 날짜와 시간을 완전 마스터,
//  더 세분화해서 15단계 이상도 됨, 단계별로 20문제씩"): → 7 몇 시간 후·전 → 8 몇 시간 몇 분 후·전 → 9 걸린 시간 → 10 오전과 오후(낮 12시를 넘어)
//  → 11 하루·여러 날의 시간 계산(예전 7단계) → 12 며칠 몇 시(24시간 넘게 전후) → 13 며칠 몇 시 사이 몇 시간 → 14 며칠 몇 시 몇 분(분까지 전후)
//  → 15 며칠 몇 시 몇 분 사이 몇 시간 몇 분 → 16 달력과 요일 → 17 달마다 날수와 날짜 계산 → 18 날짜와 시간 종합(달이 바뀌는 날)
//  · 문제는 그때그때 만든다(은행 없음). 유형(CkKind)마다 기록 열쇠가 하나 — 틀린 유형은 짧게 다시 복습.
//  · 한 판 = 본 문제 20개(12-03 사용자 요청 — 예전 10개). 한 번에 맞힌 것이 18개(90%) 이상이면 그 단계 통과.
//    (예전의 '처음 6문제를 모두 맞히면 바로 통과'는 20문제를 다 풀도록 뺐다)
//    연속 3번 정답이면 조금 어렵게, 연속 2번 오답이면 조금 쉽게(도움 숫자·쉬운 수) — 난이도 자동 조절.
//  · 오답: 정답을 바로 보여 주지 않고 구체적인 힌트 → 다시 풀기(고르기 2번·돌림판과 맞추기 3번 틀리면 풀이를 보여 줌). 기록은 '한 번에 맞혔나'.
//  · 저장: 새 칸 없음(shared/merge.js 그대로) — 단계는 State.math.lv.ck(나중에 바꾼 쪽), 유형별 상태는 sp['ck:유형'](맞춤법과 같은 상태 규칙),
//    하루 기록은 solvedC·correctC['날짜:ck'·'날짜:ck.유형'], 이 학습에 쓴 시간은 ms['날짜:ck'].
// 이 파일은 spellData.ts(기록 상태 규칙)만 부른다 (mathData.ts가 이 파일의 열쇠 목록을 씀 — 서로 부르면 꼬임).
import { spOf, SP_WRONG, SP_FIX1, SP_RECHECK_MIN } from './spellData';

export type Rnd = () => number;
export type CkKind = 'r0' | 'r30' | 'r15' | 'r45' | 'r5' | 'r1' | 's0' | 's5' | 'a1' | 'b1' | 'a2' | 'b2' | 'd1' | 'd2' | 'd3'
  // 12-03: 7단계부터 (열쇠 'ck:유형'으로 저장되므로 이름은 바꾸지 않고 뒤에 더하기만)
  | 'a3' | 'b3' | 'a4' | 'b4' | 'g1' | 'g2' | 'g3' | 'o1' | 'o2' | 'o3' | 'w1' | 'w2' | 'v1' | 'v2' | 'w3' | 'w4' | 'v3' | 'v4'
  | 'k1' | 'k2' | 'k3' | 'n1' | 'n2' | 'n3' | 'q1' | 'q2' | 'q3';

/** 하루 기록 열쇠의 항목 이름 ('날짜:ck') */
export const CK_CAT = 'ck';
/** 단계 수: 0 바늘 알아보기 + 1~18단계. State.math.lv.ck = 통과한 단계 수(0~19, 19이면 모두 통과)
 *  (12-03: 8 → 19. 예전에 '모두 통과'였던 8은 이제 '8단계까지 왔음' — 예전 7단계(하루·여러 날)는 11단계로 옮김) */
export const CK_MAX = 19;
export const CK_ROUND = 20;      // 한 판의 본 문제 수 (12-03 사용자 요청: 단계별로 20문제)
export const CK_PASS = 18;       // 한 번에 맞힌 본 문제가 이만큼이면 통과 (90%)
export const CK_BONUS_MAX = 3;   // 한 판의 도전 문제(1분 단위 등)는 여기까지
export const CK_AGAIN_MAX = 4;   // 한 판에서 '다시 한 번'은 여기까지

export interface CkStepDef { step: number; icon: string; name: string; short: string; goal: string; learned: string }
/** 단계 (이름은 사용자 원문 그대로) — learned: 그 단계를 한 뒤 보여 주는 '오늘 배운 것' 한 문장 */
export const CK_STEPS: CkStepDef[] = [
  { step: 0, icon: '🕰️', name: '시계 바늘 알아보기', short: '바늘 알아보기', goal: '짧은 바늘·긴 바늘·초침', learned: "짧은 바늘은 '시', 긴 바늘은 '분'을 알려줘요." },
  { step: 1, icon: '🕐', name: '정각 읽기', short: '정각 읽기', goal: '몇 시일까요?', learned: "긴 바늘이 12를 가리키면 '정각', 짧은 바늘이 가리키는 숫자가 '시'예요." },
  { step: 2, icon: '🕞', name: '30분, 15분, 45분 읽기', short: '30·15·45분', goal: '긴 바늘이 6·3·9일 때', learned: '긴 바늘이 3이면 15분, 6이면 30분, 9면 45분이에요.' },
  { step: 3, icon: '🕔', name: '5분 단위 읽기', short: '5분 단위 읽기', goal: '숫자 × 5 = 분', learned: "긴 바늘이 가리키는 숫자에 5를 곱하면 '분'이에요." },
  { step: 4, icon: '👆', name: '시계 직접 맞추기', short: '시계 맞추기', goal: '바늘을 끌어서 맞추기', learned: '긴 바늘이 움직이면 짧은 바늘도 조금씩 따라가요. 30분이면 두 숫자의 한가운데!' },
  { step: 5, icon: '➡️', name: '60분 이내의 시간 전후 계산', short: '몇 분 후·전', goal: '같은 시 안에서', learned: "'후'는 시계 방향으로, '전'은 시계 반대 방향으로 긴 바늘이 움직여요." },
  { step: 6, icon: '🔄', name: '시간을 넘나드는 전후 계산', short: '시를 넘어서', goal: '60분이 넘으면 다음 시', learned: "60분이 되면 1시간! 긴 바늘이 12를 지나면 '시'가 바뀌어요." },
  // 12-03 사용자 요청: 7단계부터 더 잘게 — 몇 시간 몇 분 · 걸린 시간 · 오전/오후 · 하루(예전 7단계) · 며칠 몇 시(분까지) · 달력
  { step: 7, icon: '⏩', name: '몇 시간 후·전 계산', short: '몇 시간 후·전', goal: '1시간 = 짧은 바늘 한 칸', learned: '1시간이 지나면 긴 바늘은 한 바퀴, 짧은 바늘은 숫자 한 칸을 가요.' },
  { step: 8, icon: '⏱️', name: '몇 시간 몇 분 후·전 계산', short: '몇 시간 몇 분', goal: '시간 먼저, 그다음 분', learned: '시간은 시간끼리, 분은 분끼리! 분이 60을 넘으면 1시간이 늘어요.' },
  { step: 9, icon: '⌛', name: '걸린 시간 구하기', short: '걸린 시간', goal: '몇 시간 몇 분 동안?', learned: '걸린 시간은 1시간씩 먼저 세고, 남은 분을 더 세면 돼요.' },
  { step: 10, icon: '🌗', name: '오전과 오후 — 낮 12시를 넘어서', short: '오전과 오후', goal: '낮 12시 지나면 오후', learned: '낮 12시를 지나면 오후! 오후는 다시 1시부터 세요.' },
  { step: 11, icon: '🌞', name: '하루·여러 날의 시간 계산', short: '하루와 여러 날', goal: '하루는 24시간', learned: '하루는 24시간! 여러 날은 24를 그 날 수만큼 더하면(곱하면) 돼요.' },
  { step: 12, icon: '📅', name: '24시간 넘게 전후 — 며칠 몇 시', short: '며칠 몇 시', goal: '24시간 = 날짜 하루', learned: '24시간이 지나면 날짜만 하루 바뀌고, 시각은 그대로예요.' },
  { step: 13, icon: '🧮', name: '며칠 몇 시까지 몇 시간 지났나', short: '며칠 사이 몇 시간', goal: '하루마다 24시간', learned: '날짜가 하루 바뀔 때마다 24시간! 남은 시간을 더하면 돼요.' },
  { step: 14, icon: '📆', name: '24시간 넘게 전후 — 며칠 몇 시 몇 분', short: '며칠 몇 시 몇 분', goal: '날짜 → 시 → 분', learned: '날짜, 시간, 분을 차례로 옮기면 어려운 계산도 쉬워요.' },
  { step: 15, icon: '🔢', name: '며칠 몇 시 몇 분까지 몇 시간 몇 분 지났나', short: '며칠 사이 몇 분', goal: '하루씩·1시간씩·분', learned: '하루씩 24시간, 1시간씩, 마지막에 분을 세면 걸린 시간이 나와요.' },
  { step: 16, icon: '🗓️', name: '달력과 요일', short: '달력과 요일', goal: '1주일은 7일', learned: '1주일은 7일! 7일이 지나면 같은 요일이 돌아와요.' },
  { step: 17, icon: '📖', name: '달마다 날수와 날짜 계산', short: '날수와 날짜', goal: '30일? 31일?', learned: '주먹으로 세면 달마다 30일인지 31일인지 알 수 있어요.' },
  { step: 18, icon: '🏆', name: '날짜와 시간 종합', short: '날짜와 시간 종합', goal: '달이 바뀌어도 척척', learned: '달의 마지막 날을 알면 달이 바뀌어도 날짜와 시간을 계산할 수 있어요.' },
];
/** 하루는 24시간 장면(해와 달)으로 시작하는 단계 — 예전 7단계 */
export const CK_DAY_STEP = 11;
/** 모두 통과한 뒤의 '골고루 복습' 한 판을 한 뒤 보여 주는 한 문장 */
export const CK_MIX_LEARNED = '시계를 읽고, 맞추고, 시간을 계산하는 방법을 골고루 연습했어요.';
export const CK_REVIEW_LEARNED = '틀렸던 문제를 힌트를 보고 다시 풀면 내 것이 돼요.';

export interface CkKindDef { id: CkKind; step: number; name: string; bonus?: boolean }
/** 유형 (부모 화면의 '어려워하는 유형' 이름) */
export const CK_KINDS: CkKindDef[] = [
  { id: 'r0', step: 1, name: '정각 읽기' },
  { id: 'r30', step: 2, name: '30분 읽기' },
  { id: 'r15', step: 2, name: '15분 읽기' },
  { id: 'r45', step: 2, name: '45분 읽기' },
  { id: 'r5', step: 3, name: '5분 단위 읽기' },
  { id: 'r1', step: 3, name: '1분 단위 읽기(도전)', bonus: true },
  { id: 's0', step: 4, name: '정각·30분 맞추기' },
  { id: 's5', step: 4, name: '5분 단위 맞추기' },
  { id: 'a1', step: 5, name: '몇 분 후(같은 시 안)' },
  { id: 'b1', step: 5, name: '몇 분 전(같은 시 안)' },
  { id: 'a2', step: 6, name: '몇 분 후(시가 바뀜)' },
  { id: 'b2', step: 6, name: '몇 분 전(시가 바뀜)' },
  { id: 'd1', step: 11, name: '하루는 24시간' },
  { id: 'd2', step: 11, name: '여러 날은 몇 시간' },
  { id: 'd3', step: 11, name: '며칠과 몇 시간' },
  // 12-03 사용자 요청: 7단계부터
  { id: 'a3', step: 7, name: '몇 시간 후' },
  { id: 'b3', step: 7, name: '몇 시간 전' },
  { id: 'a4', step: 8, name: '몇 시간 몇 분 후' },
  { id: 'b4', step: 8, name: '몇 시간 몇 분 전' },
  { id: 'g1', step: 9, name: '걸린 시간(몇 시간)' },
  { id: 'g2', step: 9, name: '걸린 시간(몇 시간 몇 분)' },
  { id: 'g3', step: 9, name: '1시간은 60분(시간과 분 바꾸기)' },
  { id: 'o1', step: 10, name: '낮 12시를 넘어 몇 시간 후' },
  { id: 'o2', step: 10, name: '낮 12시를 넘어 몇 시간 전' },
  { id: 'o3', step: 10, name: '오전부터 오후까지 걸린 시간' },
  { id: 'w1', step: 12, name: '며칠 몇 시(24시간 넘게 후)' },
  { id: 'w2', step: 12, name: '며칠 몇 시(24시간 넘게 전)' },
  { id: 'v1', step: 13, name: '며칠 몇 시까지 몇 시간' },
  { id: 'v2', step: 13, name: '며칠 몇 시보다 몇 시간 전' },
  { id: 'w3', step: 14, name: '며칠 몇 시 몇 분(후)' },
  { id: 'w4', step: 14, name: '며칠 몇 시 몇 분(전)' },
  { id: 'v3', step: 15, name: '며칠 몇 시 몇 분까지 몇 시간 몇 분' },
  { id: 'v4', step: 15, name: '며칠 몇 시 몇 분보다 몇 시간 몇 분 전' },
  { id: 'k1', step: 16, name: '1주일은 7일(주일과 날 바꾸기)' },
  { id: 'k2', step: 16, name: '날짜로 요일 찾기' },
  { id: 'k3', step: 16, name: '며칠 후·전의 요일' },
  { id: 'n1', step: 17, name: '달마다 날수(30일·31일)' },
  { id: 'n2', step: 17, name: '1년은 12개월(년과 개월 바꾸기)' },
  { id: 'n3', step: 17, name: '며칠 후·전의 날짜' },
  { id: 'q1', step: 18, name: '몇 월 며칠 몇 시(달이 바뀜)' },
  { id: 'q2', step: 18, name: '며칠 후인지(달이 바뀜)' },
  { id: 'q3', step: 18, name: '몇 월 며칠 몇 시까지 몇 시간' },
];
export const CK_KIND: Record<CkKind, CkKindDef> = Object.fromEntries(CK_KINDS.map(k => [k.id, k])) as Record<CkKind, CkKindDef>;
export const isCkKind = (x: unknown): x is CkKind => typeof x === 'string' && Object.prototype.hasOwnProperty.call(CK_KIND, x);
/** 유형별 기록 열쇠 (State.math.sp — 맞춤법 '문장id.번호', 빈칸 추리 'bk숫자'와 겹치지 않게 ':') */
export const ckKey = (kind: CkKind) => 'ck:' + kind;
export const CK_KEY_SET = new Set(CK_KINDS.map(k => ckKey(k.id)));
/** 하루 기록 열쇠의 뒷부분: '날짜:ck'(이 학습 전체) · '날짜:ck.유형' */
export const ckDaySuffix = (kind?: CkKind) => (kind ? `${CK_CAT}.${kind}` : CK_CAT);
export const CK_DAY_SUFFIX = new Set([CK_CAT, ...CK_KINDS.map(k => ckDaySuffix(k.id))]);

// ---------------- 시각 (분으로 셈: 0 = 밤 12시, 720 = 낮 12시) ----------------
export const mod = (a: number, n: number) => ((a % n) + n) % n;
/** 시계 숫자판의 '시' (1~12) */
export const H12 = (t: number) => { const h = Math.floor(mod(Math.round(t), 720) / 60); return h === 0 ? 12 : h; };
export const MIN = (t: number) => mod(Math.round(t), 60);
/** '3시 25분' · 정각은 '3시' */
export const hm = (t: number) => (MIN(t) ? `${H12(t)}시 ${MIN(t)}분` : `${H12(t)}시`);
export const ampmOf = (t: number) => (mod(Math.round(t), 1440) < 720 ? '오전' : '오후');
/** '오후 3시 25분' */
export const hmAP = (t: number) => `${ampmOf(t)} ${hm(t)}`;
/** 24시간 표기 '15:25' */
export const h24 = (t: number) => `${Math.floor(mod(Math.round(t), 1440) / 60)}:${String(MIN(t)).padStart(2, '0')}`;
/** 바늘 각도(도, 12시 방향이 0, 시계 방향) — 짧은 바늘은 1분에 0.5도씩 따라 움직인다 */
export const minuteAngle = (t: number) => mod(t, 60) * 6;
export const hourAngle = (t: number) => mod(t, 720) * 0.5;

// ---------------- 조사 (숫자를 한자말로 읽을 때의 받침) ----------------
const hasB = (n: number) => [0, 1, 3, 6, 7, 8].includes(Math.abs(Math.round(n)) % 10);
export const nEul = (n: number) => `${n}${hasB(n) ? '을' : '를'}`;
export const nGwa = (n: number) => `${n}${hasB(n) ? '과' : '와'}`;
export const nEun = (n: number) => `${n}${hasB(n) ? '은' : '는'}`;
/** '25로' · '30으로' (ㄹ 받침인 1·7·8은 '로') */
export const nRo = (n: number) => `${n}${hasB(n) && ![1, 7, 8].includes(Math.abs(Math.round(n)) % 10) ? '으로' : '로'}`;
/** 화면 글 → 읽어 줄 말 (기호를 말로, 그림 글자는 뺌) */
export function speakable(text: string): string {
  return text
    .replace(/(\d+)\s*=\s*\?/g, (_x, a) => `${nEun(+a)} 얼마일까요`)
    .replace(/(\d+)\s*=\s*/g, (_x, a) => `${nEun(+a)} `)
    .replace(/\s*×\s*/g, ' 곱하기 ').replace(/\s*÷\s*/g, ' 나누기 ').replace(/\s*\+\s*/g, ' 더하기 ').replace(/\s*[−-]\s*(?=\d)/g, ' 빼기 ')
    .replace(/(\d+):(\d\d)/g, (_x, a, b) => `${+a}시 ${+b}분`)
    .replace(/[→·…=]/g, ', ').replace(/['"()]/g, ' ')
    .replace(/[\u{1F000}-\u{1FFFF}\u{2190}-\u{21FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu, ' ')
    .replace(/\s+/g, ' ').replace(/\s+([,.?!])/g, '$1').trim();
}

const ri = (rnd: Rnd, a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
const pickOf = <T,>(rnd: Rnd, xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(rnd() * xs.length))];
function shuffled<T>(rnd: Rnd, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// ---------------- 문제 ----------------
/** 보기: h·m은 시간 읽기 보기의 시·분(힌트 고르기용), why는 그 오답이 왜 아닌지 (비어 있으면 그 문제의 다음 걸음 힌트를 대신 보여 줌) */
export interface CkOpt { label: string; ok: boolean; h?: number; m?: number; why?: string }
interface Base { kind: CkKind; step: number; tier: number; q: string; bonus?: boolean }
/** 시간 읽기: mode pick = 보기 넷 / wheel = 시·분 돌림판 */
export interface ReadTask extends Base { type: 'read'; t: number; mode: 'pick' | 'wheel'; minStep: 5 | 1; opts: CkOpt[]; ring: boolean }
/** 시계 맞추기: target(0~1439)으로, 시계는 start에서 시작 */
export interface SetTask extends Base { type: 'set'; target: number; start: number; snap: 5 | 1; ring: boolean }
/** 몇 분 후·전: delta > 0 후, < 0 전 · cross = 시가 바뀜 · ampm = 오전/오후가 붙은 문제
 *  12-03(7단계부터): mode = 시각을 쓰는 방식(없으면 예전처럼 ampm으로 — c12·ap) · ask = 'end' 도착 시각을 물음 / 'dur' 걸린 시간을 물음(시작·끝을 다 알려 줌)
 *  · qt = 문제 글의 끝부분(화면에서 시각을 색 글자로 그릴 때 — '며칠 몇 시일까요?' 등) · back = '…보다 몇 시간 전일까요?'(나중 시각 start에서 거꾸로 end까지) */
export interface ShiftTask extends Base { type: 'shift'; start: number; delta: number; end: number; ampm: boolean; cross: boolean; opts: CkOpt[]; mode?: TMode; ask?: 'end' | 'dur'; qt?: string; back?: boolean }
export type DayForm = 'day' | 'turns' | 'days' | 'mix' | 'toDays' | 'toMix' | 'one';
/** 하루와 여러 날: n일 h시간 = total시간 · eq = 처음부터 덧셈식을 보여 줌(쉬운 판)
 *  12-03: u = 단위(없으면 'd' 일·시간) — 'h' 시간·분 · 'w' 주일·일 · 'y' 년·개월 (같은 화면: 카드 + 덧셈식) · form 'one' = '1주일은 며칠?' */
export interface DayTask extends Base { type: 'day'; form: DayForm; n: number; h: number; total: number; opts: CkOpt[]; eq: boolean; u?: Unit }
/** 달력 (12-03 — 16~18단계): wd 같은 달 d0일이 w0요일일 때 d1일의 요일 · wdN 오늘(w0요일)에서 n일 후(+)·전(−)의 요일
 *  · mlen mo월의 날수 · m30/m31 30일(31일)까지 있는 달 고르기(mo = 정답 달) · dshift mo월 d0일에서 n일 후·전 → mo1월 d1일 · dspan mo월 d0일에서 며칠 후가 mo1월 d1일(n = 정답)
 *  firstW·len: 그림 달력(그 달 1일의 요일·날수) */
export type CalForm = 'wd' | 'wdN' | 'mlen' | 'm30' | 'm31' | 'dshift' | 'dspan';
export interface CalTask extends Base { type: 'cal'; form: CalForm; opts: CkOpt[]; w0: number; d0: number; d1: number; mo: number; mo1: number; n: number; firstW: number; len: number }
export type CkTask = ReadTask | SetTask | ShiftTask | DayTask | CalTask;

/** 같은 문제가 한 판에 두 번 나오지 않게 */
export function taskSig(k: CkTask): string {
  if (k.type === 'read') return `r:${mod(k.t, 720)}`;
  if (k.type === 'set') return `s:${mod(k.target, 720)}`;
  if (k.type === 'shift') return k.mode ? `x:${k.mode}:${k.ask ?? 'end'}:${k.start}:${k.delta}` : `x:${mod(k.start, 720)}:${k.delta}`;
  if (k.type === 'cal') return `c:${k.form}:${k.w0}:${k.mo}:${k.d0}:${k.d1}:${k.n}`;
  return `d:${k.u ?? 'd'}:${k.form}:${k.n}:${k.h}`;
}
/** 문제의 정답을 글로 (부모 화면·풀이) */
export function taskAnswer(k: CkTask): string {
  if (k.type === 'read') return hm(k.t);
  if (k.type === 'set') return hmAP(k.target);
  return k.opts.find(o => o.ok)!.label;
}

const readOpt = (h: number, m: number, ok = false): CkOpt => ({ label: m ? `${h}시 ${m}분` : `${h}시`, ok, h, m });
const nextH = (h: number) => (h % 12) + 1;
const prevH = (h: number) => ((h + 10) % 12) + 1;

export function makeRead(kind: CkKind, tier: number, rnd: Rnd = Math.random): ReadTask {
  const h = ri(rnd, 1, 12);
  let m = 0;
  if (kind === 'r30') m = 30;
  else if (kind === 'r15') m = 15;
  else if (kind === 'r45') m = 45;
  else if (kind === 'r5') m = pickOf(rnd, tier >= 2 ? [35, 40, 50, 55, 5, 10, 20, 25, 35, 40, 50, 55] : [5, 10, 20, 25, 35, 40, 50, 55, 15, 30, 45]);
  else if (kind === 'r1') { do { m = ri(rnd, 1, 59); } while (m % 5 === 0); }
  const t = (h % 12) * 60 + m;
  const wheel = kind === 'r5' || kind === 'r1';
  const opts: CkOpt[] = [];
  if (!wheel) {
    const cands: CkOpt[] = [];
    if (m === 0) {
      // 정각: 긴 바늘의 12를 읽는 실수 · 옆 숫자
      if (h !== 12) cands.push(readOpt(12, 0));
      cands.push(readOpt(nextH(h), 0), readOpt(prevH(h), 0));
      for (const x of shuffled(rnd, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])) cands.push(readOpt(x, 0));
    } else {
      const n = m / 5;
      const first = [
        readOpt(nextH(h), m),                               // 짧은 바늘이 다음 숫자에 가까워서 다음 시로 읽음
        readOpt(h, n),                                      // 긴 바늘의 숫자를 그대로 분으로 읽음 (6 → 6분)
        readOpt(n, (h % 12) * 5),                           // 두 바늘을 바꿔 읽음
        m === 30 ? readOpt(h, 0) : readOpt(h, 60 - m),      // 15분 ↔ 45분
      ];
      cands.push(...shuffled(rnd, first), readOpt(prevH(h), m), readOpt(nextH(h), m === 30 ? 15 : 30), readOpt(prevH(h), m === 30 ? 45 : 30));
    }
    opts.push(readOpt(h, m, true));
    for (const c of cands) if (opts.length < 4 && !opts.some(o => o.label === c.label)) opts.push(c);
  }
  return {
    type: 'read', kind, step: CK_KIND[kind].step, tier, t, mode: wheel ? 'wheel' : 'pick', minStep: kind === 'r1' ? 1 : 5,
    opts: shuffled(rnd, opts), ring: tier <= 0 && m !== 0, bonus: kind === 'r1',
    q: kind === 'r0' ? '몇 시일까요?' : '몇 시 몇 분일까요?',
  };
}

/** 시간 읽기 채점 */
export const readJudge = (k: ReadTask, h: number, m: number) => h === H12(k.t) && m === MIN(k.t);

export interface Hint { text: string; glow: 'h' | 'm' | 'both' | null; ring: boolean }
function minHintText(M: number, strong: boolean): string {
  if (M === 0) return "긴 바늘이 12를 가리켜요. 12에 딱 맞으면 '정각'이에요.";
  const n = Math.floor(M / 5), k = M % 5;
  if (k === 0) return strong ? '숫자 하나에 5분씩이에요. 바깥의 파란 숫자를 보고 긴 바늘이 가리키는 곳을 읽어 보세요.' : `긴 바늘이 ${nEul(n)} 가리켜요. ${n} × 5는 몇 분일까요?`;
  if (n === 0) return `긴 바늘이 12에서 작은 눈금 ${k}칸을 갔어요. 작은 눈금 한 칸은 1분이에요.`;
  return `긴 바늘이 ${nEul(n)} 지나 작은 눈금 ${k}칸을 더 갔어요. ${n} × 5에 ${nEul(k)} 더하면 몇 분일까요?`;
}
function hourHintText(H: number, M: number): string {
  if (M === 0) return "짧은 바늘이 가리키는 숫자를 읽어 보세요. 그 숫자가 '시'예요.";
  const nx = nextH(H);
  return M >= 40 ? `짧은 바늘이 ${nGwa(H)} ${nx} 사이에 있어요. ${nx}에 가까워도 아직 ${nx}시가 안 됐어요. 지나온 숫자가 '시'예요.`
    : `짧은 바늘이 ${nGwa(H)} ${nx} 사이에 있어요. 지나온 숫자가 '시'예요.`;
}
const SWAP_READ = "짧은 바늘이 '시', 긴 바늘이 '분'이에요. 짧은 바늘부터 다시 읽어 볼까요?";
/** 시간 읽기 오답 힌트 (nth: 이 문제에서 몇 번째 오답인가, 1부터) — 정답을 말하지 않고 틀린 쪽(시·분)을 다시 보게 한다 */
export function readHint(k: ReadTask, h: number, m: number, nth: number): Hint {
  const H = H12(k.t), M = MIN(k.t);
  const hourOk = h === H, minOk = m === M;
  const strong = nth >= 2;
  const ring = M !== 0 && (strong || k.ring);
  // 두 바늘을 바꿔 읽음: 고른 '시'가 긴 바늘의 숫자, 고른 '분'이 짧은 바늘의 숫자 × 5
  if (!hourOk && !minOk && M > 0 && h % 12 === Math.floor(M / 5) % 12 && m === (H % 12) * 5) return { text: SWAP_READ, glow: 'both', ring };
  if (hourOk && !minOk) return { text: minHintText(M, strong), glow: 'm', ring };
  if (!hourOk && minOk) return { text: hourHintText(H, M), glow: 'h', ring };
  // 둘 다 틀림: 먼저 분(긴 바늘), 그다음 시(짧은 바늘)
  return nth % 2 === 1 && M !== 0 ? { text: minHintText(M, false), glow: 'm', ring } : { text: hourHintText(H, M), glow: 'h', ring };
}
/** 시간 읽기 풀이 */
export function readExplain(k: ReadTask): string {
  const H = H12(k.t), M = MIN(k.t), n = Math.floor(M / 5), r = M % 5;
  if (M === 0) return `긴 바늘이 12 → 정각 · 짧은 바늘이 ${H} → ${H}시`;
  const hour = `짧은 바늘은 ${nGwa(H)} ${nextH(H)} 사이 → ${H}시`;
  if (r === 0) return `${hour} · 긴 바늘은 ${n} → ${n} × 5 = ${M}분`;
  return n === 0 ? `${hour} · 긴 바늘은 12에서 ${r}칸 → ${M}분` : `${hour} · 긴 바늘은 ${n}에서 ${r}칸 더 → ${n} × 5 + ${r} = ${M}분`;
}

export function makeSet(kind: CkKind, tier: number, rnd: Rnd = Math.random): SetTask {
  const h = ri(rnd, 1, 12);
  const m = kind === 's0' ? pickOf(rnd, [0, 30]) : pickOf(rnd, tier >= 2 ? [35, 40, 45, 50, 55, 25] : [5, 10, 15, 20, 25, 35, 40, 45, 50, 55]);
  // 밤 12시대(오전 12시)는 헷갈려서 내지 않는다 → 12시는 낮 12시(오후)
  const pm = h === 12 ? true : rnd() < 0.5;
  const target = (pm ? 720 : 0) + (h % 12) * 60 + m;
  // 처음 시계: 다른 시, 긴 바늘은 12에(목표가 정각이면 6에) — 두 바늘을 모두 움직여야 맞게
  let sh = h;
  while (sh === h) sh = ri(rnd, 1, 12);
  const start = (sh % 12) * 60 + (m === 0 ? 30 : 0);
  return { type: 'set', kind, step: 4, tier, target, start, snap: 5, ring: tier <= 0 && m !== 0, q: `${hmAP(target)}${m ? '으로' : '로'} 시계를 맞춰 보세요.` };
}
export const setJudge = (k: SetTask, t: number) => mod(Math.round(t), 720) === mod(k.target, 720);
const SWAP_SET = "짧은 바늘이 '시', 긴 바늘이 '분'이에요. 두 바늘이 서로 바뀌었는지 볼까요?";
/** 시계 맞추기 오답 힌트 (t: 아이가 맞춘 시각) */
export function setHint(k: SetTask, t: number, nth: number): Hint {
  const H = H12(k.target), M = MIN(k.target), h = H12(t), m = MIN(t);
  const hourOk = h === H, minOk = m === M;
  const strong = nth >= 2;
  const ring = M !== 0 && (strong || k.ring);
  if (!hourOk && !minOk && m === (H % 12) * 5 && h % 12 === Math.floor(M / 5) % 12) return { text: SWAP_SET, glow: 'both', ring };
  const minText = M === 0 ? "'정각'은 긴 바늘이 12를 가리켜요. 긴 바늘을 12로 옮겨 보세요."
    : strong ? `바깥의 파란 숫자에서 ${nEul(M)} 찾아 긴 바늘을 놓아 보세요.`
      : `${M}분은 5분씩 몇 번일까요? 12에서부터 5분씩 세면서 긴 바늘을 옮겨 보세요.`;
  if (hourOk && !minOk) return { text: minText, glow: 'm', ring };
  if (!hourOk && minOk) {
    return { text: M === 0 ? `짧은 바늘이 ${nEul(H)} 가리키게 옮겨 보세요.` : `${H}시 ${M}분은 짧은 바늘이 ${nGwa(H)} ${nextH(H)} 사이에 있어요. 짧은 바늘을 옮겨 보세요.`, glow: 'h', ring };
  }
  return strong ? { text: minText, glow: 'm', ring } : { text: "먼저 짧은 바늘로 '시'를, 그다음 긴 바늘로 '분'을 맞춰 보세요.", glow: 'both', ring };
}
/** 시계 맞추기 풀이 (바늘을 정답으로 옮기면서 보여 줌) */
export function setExplain(k: SetTask): string {
  const H = H12(k.target), M = MIN(k.target);
  return M === 0 ? `긴 바늘은 12, 짧은 바늘은 ${H}!` : `긴 바늘은 ${M % 5 === 0 ? M / 5 : `${M}분 눈금`}, 짧은 바늘은 ${nGwa(H)} ${nextH(H)} 사이!`;
}
/** 맞췄을 때: 짧은 바늘이 숫자 사이에 있는 까닭 */
export function setPraise(k: SetTask): string {
  const H = H12(k.target), M = MIN(k.target), nx = nextH(H);
  if (M === 0) return `정각이라서 짧은 바늘이 ${nEul(H)} 똑바로 가리켜요.`;
  if (M === 30) return `30분이 지나서 짧은 바늘은 ${nGwa(H)} ${nx}의 한가운데에 있어요.`;
  return M < 30 ? `${M}분이 지나서 짧은 바늘이 ${nEul(H)} 조금 지났어요.` : `${M}분이 지나서 짧은 바늘이 ${nx}에 가까워졌어요. 그래도 아직 ${H}시예요!`;
}

/** 몇 분 후·전: a1·b1 같은 시 안 / a2·b2 시가 바뀜. noon = 낮 12시를 넘는 도전 문제(오전 ↔ 오후) */
export function makeShift(kind: CkKind, tier: number, rnd: Rnd = Math.random, noon = false): ShiftTask {
  const after = kind === 'a1' || kind === 'a2', cross = kind === 'a2' || kind === 'b2';
  const easy = tier <= 0;
  let sm = 0, d = 5;
  for (let i = 0; i < 400; i++) {
    if (!cross) {
      d = pickOf(rnd, easy ? [5, 10, 15, 20] : [5, 10, 15, 20, 25, 30, 35, 40, 45]);
      sm = easy ? 10 * ri(rnd, 0, 5) : 5 * ri(rnd, 0, 11);
      if (after ? sm + d <= 55 : sm - d >= 0) break;
    } else {
      d = pickOf(rnd, easy ? [10, 15, 20, 30] : [10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
      sm = after ? pickOf(rnd, easy ? [40, 45, 50, 55] : [10, 15, 20, 25, 30, 35, 40, 45, 50, 55]) : pickOf(rnd, easy ? [0, 5, 10, 15] : [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50]);
      if (after ? sm + d >= 60 : sm - d < 0) break;
    }
  }
  const delta = after ? d : -d;
  noon = noon && cross;
  let ampm = noon || (tier >= 2 ? rnd() < 0.7 : tier === 1 ? rnd() < 0.4 : false);
  let start = 0, end = 0;
  if (noon) {
    // 낮 12시를 넘는 도전 문제: 오전 11시대에서 앞으로, 오후 12시대에서 뒤로
    start = (after ? 11 : 12) * 60 + sm;
    end = start + delta;
  } else if (ampm) {
    // 오전 1시 ~ 오후 11시대에서, 밤 12시대(0시대)는 시작·도착 모두 피하고 낮 12시도 넘지 않게
    ampm = false;
    for (let i = 0; i < 400 && !ampm; i++) {
      start = ri(rnd, 1, 23) * 60 + sm;
      end = start + delta;
      ampm = end >= 60 && end < 1440 && (start < 720) === (end < 720);
    }
  }
  if (!ampm) {
    start = (ri(rnd, 1, 12) % 12) * 60 + sm;
    end = mod(start + delta, 720);
  }
  const L = (t: number) => (ampm ? hmAP(t) : hm(t));
  const sh = start - sm;                           // 시작한 '시'의 정각
  const opts: CkOpt[] = [{ label: L(end), ok: true }];
  const cands: [string, string][] = [];
  const lab = (t: number): string | null => (ampm ? (t >= 60 && t < 1440 ? hmAP(t) : null) : hm(mod(t, 720)));
  const push = (t: number, why: string) => { const s = lab(t); if (s) cands.push([s, why]); };
  let must: [string, string][] = [];
  if (cross && after) {
    const toHour = 60 - sm, rest = d - toHour;
    const slip = rest ? `${toHour}분을 가면 정각이에요. 남은 ${rest}분을 더 가면 몇 분일까요?` : `${sm} + ${nEun(d)} 60이에요. 60분이면 딱 정각이에요.`;
    { const s = lab(end - 60); if (s) must.push([s, "긴 바늘이 12를 지나갔어요. 그러면 '시'도 하나 올라가요."]); }
    if (sm + d > 60 && rnd() < 0.6) must.push([`${ampm ? ampmOf(start) + ' ' : ''}${H12(start)}시 ${sm + d}분`, `${sm + d}분은 60분이 넘어요. 60분은 1시간이라서 '시'가 하나 올라가요.`]);
    push(end + 10, slip); if (rest >= 10) push(end - 10, slip);
    push(end + 60, "'시'는 하나만 올라가요.");
    push(start - d, "'후'는 시계 방향으로, 앞으로 가요.");
  } else if (cross) {
    const rest = d - sm;
    const slip = sm ? `${sm}분을 뒤로 가면 정각이에요. 남은 ${rest}분을 더 뒤로 가요.` : `정각에서 ${d}분을 뒤로 가요. 60 − ${nEun(d)} 얼마일까요?`;
    { const s = lab(end + 60); if (s) must.push([s, "긴 바늘이 12를 거꾸로 지나갔어요. 그러면 '시'가 하나 내려가요."]); }
    if (sm > 0) push(sh - 60 + (d - sm), `${sm}분에서 ${d}분은 뺄 수 없어요. 1시간(60분)을 빌려 와서 60 + ${sm} − ${nRo(d)} 계산해요.`);
    push(end + 10, slip); push(end - 10, slip);
    push(end - 60, "'시'는 하나만 내려가요.");
    push(start + d, "'전'은 시계 반대 방향으로, 뒤로 가요.");
  } else if (after) {
    const slip = `${sm} + ${nEul(d)} 다시 계산해 볼까요?`;
    push(start - d, "'후'는 시계 방향으로, 앞으로 가요.");
    push(end + 60, "긴 바늘이 12를 지나지 않았어요. '시'는 그대로예요.");
    if (MIN(end) + 10 < 60) push(end + 10, slip);
    if (MIN(end) - 10 >= 0) push(end - 10, slip);
    if (sm > 0) push(sh + d, `처음에 이미 ${sm}분이었어요. ${sm}분에 ${d}분을 더해요.`);
  } else {
    const slip = `${sm} − ${nEul(d)} 다시 계산해 볼까요?`;
    push(start + d, "'전'은 시계 반대 방향으로, 뒤로 가요.");
    push(end - 60, "긴 바늘이 12를 지나지 않았어요. '시'는 그대로예요.");
    if (MIN(end) + 10 < 60) push(end + 10, slip);
    if (MIN(end) - 10 >= 0) push(end - 10, slip);
  }
  const again = '다시 계산해 볼까요?';
  for (const [label, why] of [...must, ...shuffled(rnd, cands), ...[5, -5, 15, -15, 20, -20, 25].map(x => [lab(end + x) ?? '', again] as [string, string])]) {
    if (opts.length < 4 && label && label !== L(start) && !opts.some(o => o.label === label)) opts.push({ label, ok: false, why });
  }
  return {
    type: 'shift', kind, step: CK_KIND[kind].step, tier, start, delta, end, ampm, cross, opts: shuffled(rnd, opts), bonus: noon || undefined,
    q: `${L(start)}에서 ${d}분 ${after ? '후는' : '전은'} 몇 시 몇 분일까요?`,
  };
}
/** 몇 분 후·전: 고르기 전에 볼 수 있는 힌트 (첫걸음만) */
export function shiftHint(k: ShiftTask): string {
  if (k.mode) return wideHint(k);
  const d = Math.abs(k.delta), sm = MIN(k.start), after = k.delta > 0;
  const L = (t: number) => (k.ampm ? hmAP(t) : hm(t));
  if (!k.cross) {
    if (after) return sm ? `긴 바늘이 시계 방향으로 ${d}분 움직여요. ${sm} + ${nEun(d)} 얼마일까요?` : `정각에서 긴 바늘이 시계 방향으로 ${d}분 움직여요.`;
    return `긴 바늘이 시계 반대 방향으로 ${d}분 움직여요. ${sm} − ${nEun(d)} 얼마일까요?`;
  }
  if (after) {
    const toHour = 60 - sm, rest = d - toHour;
    return rest ? `${L(k.start)}에서 ${toHour}분을 가면 ${L(k.start + toHour)} 정각이에요. ${d}분 중에 몇 분이 남았을까요?` : `${sm} + ${nEun(d)} 60이에요. 60분은 몇 시간일까요?`;
  }
  return sm ? `${sm}분을 뒤로 가면 ${L(k.start - sm)} 정각이에요. ${d}분 중에 몇 분이 남았을까요?` : `정각에서 뒤로 가면 '시'가 하나 내려가요. 60 − ${nEun(d)} 얼마일까요?`;
}
/** unit(12-03): 'day' 하루(24시간)를 한 번에 — 시계는 그대로, 달력만 넘김 · 'h' 시간 · 'm' 분 (없으면 'm') */
export interface ShiftStep { from: number; to: number; text: string; hop: string; unit?: 'day' | 'h' | 'm' }
/** 몇 분 후·전 풀이: 바늘이 움직이는 차례 (시가 바뀌면 정각에서 한 번 멈춤) — from·to는 이어지는 시각(분) */
export function shiftSteps(k: ShiftTask): ShiftStep[] {
  if (k.mode) return wideSteps(k);
  const d = Math.abs(k.delta), sm = MIN(k.start), after = k.delta > 0;
  const s = k.start, e = k.start + k.delta;        // 이어지는 값 (12시간 시계에서는 넘어가도 그대로 셈)
  if (!k.cross) return [{ from: s, to: e, hop: `${after ? '+' : '−'}${d}분`, text: after ? `긴 바늘이 시계 방향으로 ${d}분 움직여요.` : `긴 바늘이 시계 반대 방향으로 ${d}분 움직여요.` }];
  if (after) {
    const toHour = 60 - sm, rest = d - toHour, mid = s + toHour;
    if (!rest) return [{ from: s, to: e, hop: `+${d}분`, text: `${d}분을 가면 딱 ${H12(e)}시 정각! 60분이 되면 '시'가 하나 올라가요.` }];
    return [
      { from: s, to: mid, hop: `+${toHour}분`, text: `${toHour}분을 가면 ${H12(mid)}시 정각! (${sm} + ${toHour} = 60분)` },
      { from: mid, to: e, hop: `+${rest}분`, text: `남은 ${rest}분을 더 가요. 긴 바늘이 12를 지나서 '시'가 바뀌었어요.` },
    ];
  }
  const mid = s - sm, rest = d - sm;
  if (!sm) return [{ from: s, to: e, hop: `−${d}분`, text: `정각에서 ${d}분을 뒤로 가요. ${H12(s)}시보다 앞이니까 ${H12(e)}시예요.` }];
  return [
    { from: s, to: mid, hop: `−${sm}분`, text: `${sm}분을 뒤로 가면 ${H12(mid)}시 정각!` },
    { from: mid, to: e, hop: `−${rest}분`, text: `남은 ${rest}분을 더 뒤로 가요. ${H12(mid)}시보다 앞이니까 ${H12(e)}시예요.` },
  ];
}

/** 몇 분 후·전 풀이를 식으로 (60분을 넘는 받아올림·빌림): '35 + 40 = 75분 · 75분은 1시간 15분 → 12시 15분' */
export function shiftExplain(k: ShiftTask): string {
  if (k.mode) return wideExplain(k);
  const d = Math.abs(k.delta), sm = MIN(k.start), after = k.delta > 0;
  const L = (t: number) => (k.ampm ? hmAP(t) : hm(t));
  const e = k.start + k.delta;
  if (!k.cross) return after ? `${sm} + ${d} = ${sm + d}분 → ${L(e)}` : `${sm} − ${d} = ${sm - d}분 → ${L(e)}`;
  if (after) {
    const tot = sm + d, rest = tot - 60;
    return rest ? `${sm} + ${d} = ${tot}분 · ${tot}분은 1시간 ${rest}분 → ${L(e)}` : `${sm} + ${d} = 60분 · 60분은 1시간 → ${L(e)}`;
  }
  // 빌림: 1시간(60분)을 빌려 와서 뺀다 — '12시 10분은 11시 70분과 같아요'
  const prev = k.start - sm - 60;
  return `${L(k.start)}${sm ? '은' : '는'} ${L(prev)} ${sm + 60}분과 같아요 · ${sm + 60} − ${d} = ${sm + 60 - d}분 → ${L(e)}`;
}

const hours = (n: number) => `${n}시간`;
export function makeDay(kind: CkKind, tier: number, rnd: Rnd = Math.random, reverse = false): DayTask {
  let form: DayForm = 'day', n = 1, h = 0, q = '', ans = '';
  const wr: [string, string][] = [];
  if (kind === 'd1') {
    form = tier >= 1 && rnd() < 0.4 ? 'turns' : 'day';
    if (form === 'day') {
      q = '하루는 몇 시간일까요?'; ans = hours(24);
      wr.push([hours(12), '12시간은 짧은 바늘이 한 바퀴 도는 시간이에요. 하루에는 두 바퀴를 돌아요.']);
      for (const [v, why] of shuffled(rnd, [[60, "60은 1시간의 '분'이에요. 하루는 오전 12시간과 오후 12시간이에요."], [30, '오전 12시간과 오후 12시간을 더해 보세요.'], [48, '48시간은 이틀이에요. 하루는 그 절반이에요.'], [10, '오전 12시간과 오후 12시간을 더해 보세요.']] as [number, string][])) wr.push([hours(v), why]);
    } else {
      q = '시계의 짧은 바늘은 하루에 몇 바퀴 돌까요?'; ans = '2바퀴';
      wr.push(['1바퀴', '한 바퀴는 12시간이에요. 하루는 24시간이라서 한 바퀴를 더 돌아요.'], ['12바퀴', '12는 시계의 숫자예요. 짧은 바늘은 12시간에 한 바퀴 돌아요.'], ['24바퀴', '24는 하루의 시간이에요. 짧은 바늘은 12시간에 한 바퀴 돌아요.']);
    }
  } else if (kind === 'd2') {
    n = tier <= 0 ? ri(rnd, 2, 3) : tier === 1 ? ri(rnd, 2, 5) : ri(rnd, 3, 7);
    const T = 24 * n;
    if (reverse) {
      form = 'toDays'; q = `${T}시간은 며칠일까요?`; ans = `${n}일`;
      for (const [v, why] of [[n - 1, '24시간을 한 번 덜 세었어요.'], [n + 1, '24시간을 한 번 더 세었어요.'], [2 * n, '12시간씩 세었어요. 하루는 24시간이에요.'], [n + 2, '24시간씩 다시 세어 보세요.']] as [number, string][]) if (v >= 1) wr.push([`${v}일`, why]);
    } else {
      form = 'days'; q = `${n}일은 몇 시간일까요?`; ans = hours(T);
      const c: [number, string][] = [
        [24 * (n - 1), `하루를 덜 세었어요. 24를 ${n}번 더해요.`], [24 * (n + 1), `하루를 더 세었어요. 24를 ${n}번만 더해요.`],
        [12 * n, '하루를 12시간으로 세었어요. 하루는 24시간이에요.'], [20 * n + 4, `20만 ${n}번 더했어요. 4도 ${n}번 더해야 해요.`],
        [T - 10, `덧셈을 다시 해 볼까요? 24를 ${n}번 더해요.`], [T + 10, `덧셈을 다시 해 볼까요? 24를 ${n}번 더해요.`],
      ];
      for (const [v, why] of shuffled(rnd, c)) wr.push([hours(v), why]);
    }
  } else {
    n = tier <= 0 ? ri(rnd, 1, 2) : tier === 1 ? ri(rnd, 1, 3) : ri(rnd, 2, 5);
    h = tier <= 0 ? ri(rnd, 1, 6) : tier === 1 ? ri(rnd, 1, 12) : ri(rnd, 1, 23);
    if (reverse) { n = ri(rnd, 1, 3); h = ri(rnd, 1, 23); }
    const T = 24 * n + h;
    if (reverse) {
      form = 'toMix'; q = `${T}시간은 며칠과 몇 시간일까요?`; ans = `${n}일 ${h}시간`;
      const c: [string, string][] = [[`${n + 1}일 ${h}시간`, '하루(24시간)를 한 번 더 세었어요.'], [`${n}일 ${h + (h > 2 ? -2 : 2)}시간`, '']];
      if (T - 20 * n < 24) c.push([`${n}일 ${T - 20 * n}시간`, '하루는 20시간이 아니라 24시간이에요.']);
      if (T % 12) c.push([`${Math.floor(T / 12)}일 ${T % 12}시간`, '12시간씩 묶었어요. 하루는 24시간이에요.']);
      c.push([`${n}일 ${h < 23 ? h + 1 : h - 1}시간`, ''], [`${n + 2}일 ${h}시간`, '하루(24시간)를 더 많이 세었어요.']);
      for (const x of shuffled(rnd, c)) wr.push(x);
    } else {
      form = 'mix'; q = `${n}일과 ${h}시간은 모두 몇 시간일까요?`; ans = hours(T);
      const c: [number, string][] = [
        [24 * n, `${h}시간을 더하는 것을 잊었어요.`], [n + h, `'일'과 '시간'은 그냥 더할 수 없어요. 먼저 ${n}일을 시간으로 바꿔요.`],
        [24 * (n + 1) + h, '하루를 한 번 더 더했어요.'], [12 * n + h, '하루를 12시간으로 세었어요. 하루는 24시간이에요.'],
        [T + 10, ''], [T - 10, ''],
      ];
      // '시간을 안 더함'은 가장 흔한 실수라 늘 보기로
      wr.push([hours(c[0][0]), c[0][1]]);
      for (const [v, why] of shuffled(rnd, c.slice(1))) if (v > 0) wr.push([hours(v), why]);
    }
  }
  const opts: CkOpt[] = [{ label: ans, ok: true }];
  for (const [label, why] of wr) if (opts.length < 4 && !opts.some(o => o.label === label)) opts.push({ label, ok: false, why });
  const total = form === 'day' || form === 'turns' ? 24 : 24 * n + h;
  return { type: 'day', kind, step: CK_KIND[kind].step, tier, form, n, h, total, opts: shuffled(rnd, opts), eq: tier <= 0 && (form === 'days' || form === 'mix'), bonus: reverse || undefined, q };
}
/** 24, 48, 72 … (n개) */
export const daySums = (n: number) => Array.from({ length: n }, (_x, i) => 24 * (i + 1));
export interface DayHint { text: string; eq: boolean; sums: boolean }
/** 하루와 여러 날 오답 힌트 (nth: 1부터) — 보기마다의 까닭(why)에 이어서 보여 줌 */
export function dayHint(k: DayTask, nth: number): DayHint {
  const first = nth <= 1;
  if (k.u && k.u !== 'd') return unitHint(k, first);
  switch (k.form) {
    case 'day': return { text: first ? '시계의 짧은 바늘이 한 바퀴 돌면 12시간이에요. 하루에는 두 바퀴를 돌아요.' : '오전 12시간에 오후 12시간을 더하면 몇 시간일까요?', eq: false, sums: false };
    case 'turns': return { text: first ? '짧은 바늘이 한 바퀴 돌면 12시간이에요. 하루는 24시간이에요.' : '24시간은 12시간이 몇 번일까요?', eq: false, sums: false };
    case 'days': return first ? { text: `달력 한 장은 하루, 하루는 24시간이에요. 24를 ${k.n}번 더해 보세요.`, eq: true, sums: false }
      : { text: `${daySums(k.n - 1).join(', ')} … 다음은 얼마일까요?`, eq: true, sums: true };
    case 'mix': return first ? { text: `먼저 ${k.n}일을 시간으로 바꿔요. ${k.n === 1 ? '하루는 24시간이에요.' : `24를 ${k.n}번 더해요.`}`, eq: true, sums: false }
      : { text: `${k.n}일은 ${24 * k.n}시간이에요. 여기에 ${k.h}시간을 더해요.`, eq: true, sums: true };
    case 'toDays': return first ? { text: `24시간이 하루예요. ${k.total}시간 안에 24시간이 몇 번 들어갈까요?`, eq: false, sums: false }
      : { text: '24, 48, 72 … 이렇게 24씩 세어 보세요.', eq: false, sums: true };
    default: return first ? { text: `${k.total}시간에서 하루(24시간)를 빼 보세요. ${k.total} − 24는 얼마일까요?`, eq: false, sums: false }
      : { text: "24시간씩 묶고 남는 시간이 '몇 시간'이에요.", eq: false, sums: true };
  }
}
/** 하루와 여러 날 풀이 */
export function dayExplain(k: DayTask): string {
  if (k.u && k.u !== 'd') return unitExplain(k);
  const T = 24 * k.n;
  switch (k.form) {
    case 'day': return '오전 12시간 + 오후 12시간 = 24시간';
    case 'turns': return '12시간 × 2바퀴 = 24시간';
    case 'days': return `${Array(k.n).fill(24).join(' + ')} = ${T} · 24 × ${k.n} = ${T}`;
    case 'mix': return k.n === 1 ? `24 + ${k.h} = ${k.total}` : `24 × ${k.n} = ${T} · ${T} + ${k.h} = ${k.total}`;
    case 'toDays': return `24 × ${k.n} = ${k.total} → ${k.n}일`;
    default: return `${k.total} − ${T} = ${k.h} → ${k.n}일 ${k.h}시간`;
  }
}

/** 그 유형의 문제 하나 (challenge: 도전 문제 — 낮 12시를 넘는 전후 계산 · 거꾸로 묻는 하루 문제) */
export function makeTask(kind: CkKind, tier: number, rnd: Rnd = Math.random, challenge = false): CkTask {
  const t = Math.max(0, Math.min(2, Math.round(tier)));
  switch (kind) {
    case 'r0': case 'r30': case 'r15': case 'r45': case 'r5': case 'r1': return makeRead(kind, t, rnd);
    case 's0': case 's5': return makeSet(kind, t, rnd);
    case 'd1': case 'd2': case 'd3': return makeDay(kind, t, rnd, challenge && kind !== 'd1');
    case 'a1': case 'b1': case 'a2': case 'b2': return makeShift(kind, t, rnd, challenge && (kind === 'a2' || kind === 'b2'));
    case 'a3': case 'b3': return makeHours(kind, t, rnd);
    case 'a4': case 'b4': return makeHM(kind, t, rnd);
    case 'o1': case 'o2': return makeNoon(kind, t, rnd);
    case 'g1': case 'g2': case 'o3': case 'v1': case 'v2': case 'v3': case 'v4': case 'q3': return makeSpan(kind, t, rnd);
    case 'w1': case 'w2': case 'w3': case 'w4': case 'q1': return makeDayShift(kind, t, rnd);
    case 'g3': case 'k1': case 'n2': return makeUnit(kind, t, rnd);
    default: return makeCal(kind, t, rnd);
  }
}

// ---------------- 한 판 (본 문제 20개 · 난이도 자동 조절 · 틀린 유형 다시) ----------------
type Weights = Partial<Record<CkKind, number>>;
/** 단계마다 [쉽게, 보통, 어렵게]일 때 본 문제 유형의 무게 */
const MIX: Record<number, [Weights, Weights, Weights]> = {
  1: [{ r0: 1 }, { r0: 1 }, { r0: 1 }],
  2: [{ r30: 3, r15: 1, r45: 1 }, { r30: 1, r15: 1, r45: 1 }, { r30: 1, r15: 2, r45: 3 }],
  3: [{ r5: 1 }, { r5: 1 }, { r5: 1 }],
  4: [{ s0: 3, s5: 1 }, { s0: 1, s5: 3 }, { s5: 1 }],
  5: [{ a1: 1, b1: 1 }, { a1: 1, b1: 1 }, { a1: 1, b1: 1 }],
  6: [{ a2: 1, b2: 1 }, { a2: 1, b2: 1 }, { a2: 1, b2: 1 }],
  // 12-03: 7단계부터
  7: [{ a3: 2, b3: 1 }, { a3: 1, b3: 1 }, { a3: 1, b3: 1 }],
  8: [{ a4: 2, b4: 1 }, { a4: 1, b4: 1 }, { a4: 1, b4: 1 }],
  9: [{ g1: 2, g2: 1, g3: 2 }, { g1: 1, g2: 2, g3: 1 }, { g1: 1, g2: 3, g3: 1 }],
  10: [{ o1: 2, o2: 1, o3: 1 }, { o1: 1, o2: 1, o3: 1 }, { o1: 1, o2: 1, o3: 2 }],
  11: [{ d1: 2, d2: 3, d3: 1 }, { d1: 1, d2: 3, d3: 3 }, { d2: 2, d3: 3 }],
  12: [{ w1: 2, w2: 1 }, { w1: 1, w2: 1 }, { w1: 1, w2: 1 }],
  13: [{ v1: 2, v2: 1 }, { v1: 1, v2: 1 }, { v1: 1, v2: 1 }],
  14: [{ w3: 2, w4: 1 }, { w3: 1, w4: 1 }, { w3: 1, w4: 1 }],
  15: [{ v3: 2, v4: 1 }, { v3: 1, v4: 1 }, { v3: 1, v4: 1 }],
  16: [{ k1: 2, k2: 2, k3: 1 }, { k1: 1, k2: 2, k3: 2 }, { k1: 1, k2: 1, k3: 2 }],
  17: [{ n1: 2, n2: 2, n3: 1 }, { n1: 1, n2: 1, n3: 2 }, { n1: 1, n2: 1, n3: 3 }],
  18: [{ q1: 1, q2: 2, q3: 1 }, { q1: 1, q2: 1, q3: 1 }, { q1: 2, q2: 1, q3: 2 }],
};
/** 도전 문제(본 문제 수·통과 판정에 안 셈): 그 단계를 '어렵게' 풀고 있을 때 가끔 */
const BONUS: Record<number, CkKind[]> = { 3: ['r1'], 6: ['a2', 'b2'], 11: ['d2', 'd3'] };
/** 모두 통과한 뒤 '골고루 복습'에 나오는 단계의 무게 (시간 계산이 더 자주) */
const MIX_STEPS: [number, number][] = [[2, 1], [3, 1], [4, 1], [5, 1], [6, 2], [7, 1], [8, 2], [9, 2], [10, 2], [11, 2], [12, 2], [13, 2], [14, 2], [15, 2], [16, 2], [17, 2], [18, 2]];

function weighted<K extends string>(rnd: Rnd, w: Partial<Record<K, number>>): K {
  const ks = Object.keys(w) as K[];
  const tot = ks.reduce((a, k) => a + (w[k] || 0), 0);
  let x = rnd() * tot;
  for (const k of ks) { x -= w[k] || 0; if (x < 0) return k; }
  return ks[ks.length - 1];
}

export type RoundMode = 'level' | 'mix' | 'review';
export type TaskTag = 'main' | 'review' | 'again' | 'bonus';
export interface RoundCfg {
  mode: RoundMode;
  step: number;                 // level: 그 단계(1~7)
  frontier?: boolean;           // 지금 통과해야 할 단계인가 (통과 판정을 함)
  review?: CkKind[];            // 시작할 때 짧게 복습할 유형 (지난번에 틀린 유형)
  tier?: number;                // 처음 난이도 (0 쉽게 · 1 보통 · 2 어렵게)
  weak?: CkKind[];              // 골고루 복습에서 더 자주 낼 유형
}
export interface RoundState {
  cfg: RoundCfg;
  tier: number;
  main: number; right: number;          // 본 문제: 푼 수 · 한 번에 맞힌 수
  solved: number; stars: number;        // 이번 판에 푼 문제 · 한 번에 맞힌 문제 (복습·다시·도전 포함)
  runRight: number; runWrong: number;   // 연속 정답 · 연속 오답 (난이도 조절)
  pending: { kind: CkKind; due: number; tag: 'review' | 'again' }[];
  bonusN: number; againN: number;
  seen: string[];
  lastTag: TaskTag | null;
  done: null | 'pass' | 'fast' | 'end';  // pass 90% 통과 · end 끝(통과 아님) · fast(처음 6문제 바로 통과)는 12-03부터 안 씀 — 20문제를 다 풂
  wrongKinds: CkKind[];                  // 이번 판에 틀린 유형
}
export interface RoundItem { task: CkTask; tag: TaskTag }

export function roundStart(cfg: RoundCfg): RoundState {
  const review = (cfg.review || []).filter(isCkKind);
  const pending = cfg.mode === 'review' ? review.flatMap(k => [{ kind: k, due: 0, tag: 'review' as const }, { kind: k, due: 0, tag: 'review' as const }]).slice(0, 8)
    : review.slice(0, 2).map(k => ({ kind: k, due: 0, tag: 'review' as const }));
  return {
    cfg, tier: Math.max(0, Math.min(2, cfg.tier ?? 1)), main: 0, right: 0, solved: 0, stars: 0, runRight: 0, runWrong: 0,
    pending, bonusN: 0, againN: 0, seen: [], lastTag: null, done: cfg.mode === 'review' && !pending.length ? 'end' : null, wrongKinds: [],
  };
}
/** 본 문제 유형 고르기 */
function mainKind(st: RoundState, rnd: Rnd): CkKind {
  if (st.cfg.mode === 'mix') {
    const weak = (st.cfg.weak || []).filter(isCkKind);
    if (weak.length && rnd() < 0.35) return pickOf(rnd, weak);
    const steps: Record<string, number> = {};
    for (const [s, w] of MIX_STEPS) steps[String(s)] = w;
    const kind = weighted(rnd, MIX[+weighted(rnd, steps)][st.tier]);
    // 골고루 복습은 통과 판정이 없으므로, 잘하고 있으면(어렵게) 5분 단위 읽기의 절반은 1분 단위 읽기로 넓힌다
    return kind === 'r5' && st.tier >= 2 && rnd() < 0.5 ? 'r1' : kind;
  }
  return weighted(rnd, MIX[Math.max(1, Math.min(CK_MAX - 1, st.cfg.step))][st.tier]);
}
/** 겹치지 않는 문제 만들기 */
function fresh(st: RoundState, make: () => CkTask): CkTask {
  let k = make();
  for (let i = 0; i < 30 && st.seen.includes(taskSig(k)); i++) k = make();
  return k;
}
/** 다음 문제 (끝났으면 null) — st.seen·st.pending을 바꾼다 */
export function roundNext(st: RoundState, rnd: Rnd = Math.random): RoundItem | null {
  if (st.done) return null;
  let item: RoundItem | null = null;
  const due = st.pending.findIndex(p => p.due <= st.main);
  if (due >= 0) {
    const p = st.pending.splice(due, 1)[0];
    // 복습·다시 한 번은 한 칸 쉽게 (도움 숫자·쉬운 수)
    item = { task: fresh(st, () => makeTask(p.kind, Math.max(0, st.tier - 1), rnd)), tag: p.tag };
  } else if (st.cfg.mode === 'review') {
    return null;
  } else if (st.cfg.mode === 'level' && st.tier >= 2 && st.lastTag === 'main' && st.bonusN < CK_BONUS_MAX && BONUS[st.cfg.step] && rnd() < 0.4) {
    const kind = pickOf(rnd, BONUS[st.cfg.step]);
    const task = fresh(st, () => makeTask(kind, 2, rnd, true));
    task.bonus = true;
    st.bonusN++;
    item = { task, tag: 'bonus' };
  } else {
    // 같은 문제만 남은 유형(하루는 몇 시간 등)이 걸리면 다른 유형으로
    for (let i = 0; i < 12; i++) {
      const kind = mainKind(st, rnd);
      const task = fresh(st, () => makeTask(kind, st.tier, rnd));
      item = { task, tag: 'main' };
      if (!st.seen.includes(taskSig(task))) break;
    }
  }
  if (!item) return null;
  // 도전 유형(1분 단위 읽기)은 통과 판정이 있는 판의 본 문제로는 내지 않는다 — MIX에 도전 유형이 없음(골고루 복습에서만 본 문제로 나옴)
  st.seen.push(taskSig(item.task));
  st.lastTag = item.tag;
  return item;
}
/** 한 문제를 푼 뒤 (ok: 한 번에 맞혔나) — 난이도 조절 · 틀린 유형 다시 넣기 · 통과 판정 */
export function roundAnswer(st: RoundState, item: RoundItem, ok: boolean): void {
  st.solved++;
  if (ok) st.stars++;
  if (item.tag === 'main') { st.main++; if (ok) st.right++; }
  if (ok) { st.runRight++; st.runWrong = 0; } else { st.runWrong++; st.runRight = 0; }
  if (st.runRight >= 3) { st.tier = Math.min(2, st.tier + 1); st.runRight = 0; }
  if (st.runWrong >= 2) { st.tier = Math.max(0, st.tier - 1); st.runWrong = 0; }
  if (!ok) {
    if (!st.wrongKinds.includes(item.task.kind)) st.wrongKinds.push(item.task.kind);
    // 틀린 유형은 두 문제 뒤에 한 번 더 (복습 판에서는 바로 뒤에)
    if (st.againN < CK_AGAIN_MAX) { st.againN++; st.pending.push({ kind: item.task.kind, due: st.cfg.mode === 'review' ? 0 : st.main + 2, tag: 'again' }); }
  }
  if (st.cfg.mode === 'review') { if (!st.pending.length) st.done = 'end'; return; }
  if (st.main >= CK_ROUND) st.done = st.cfg.mode === 'level' && st.right >= CK_PASS ? 'pass' : 'end';
}
/** 통과했나 */
export const roundPassed = (st: RoundState) => st.done === 'pass' || st.done === 'fast';

// ---------------- 기록 읽기 (State.math의 sp · solvedC · correctC — 저장 모양은 mathData.ts) ----------------
type DevMap = Record<string, number>;
type DayMap = Record<string, DevMap>;
const sum = (m: DevMap | undefined) => { let s = 0; for (const k in (m || {})) s += m![k] || 0; return s; };
export interface KindStat { kind: CkKind; solved: number; correct: number; wrongNow: boolean; rate: number }
/** 유형별 기록: 최근 days일 동안 푼 수·한 번에 맞힌 수(두 기기 합계), 지금 '틀림' 상태인가 */
export function kindStats(solvedC: DayMap, correctC: DayMap, sp: Record<string, number>, today: number, days = 30): KindStat[] {
  return CK_KINDS.map(k => {
    let solved = 0, correct = 0;
    for (let d = today - days + 1; d <= today; d++) {
      const key = `${d}:${ckDaySuffix(k.id)}`;
      solved += sum(solvedC[key]); correct += sum(correctC[key]);
    }
    return { kind: k.id, solved, correct, wrongNow: spOf(sp[ckKey(k.id)])?.st === SP_WRONG, rate: solved ? correct / solved : 1 };
  });
}
/** 지금 틀린 상태인 유형 (오래전에 틀린 것부터) — 다음 판을 시작할 때 짧게 복습 */
export function wrongKinds(sp: Record<string, number>): CkKind[] {
  return CK_KINDS.map(k => k.id).filter(k => spOf(sp[ckKey(k)])?.st === SP_WRONG).sort((a, b) => sp[ckKey(a)] - sp[ckKey(b)]);
}
/** 다음 판을 시작할 때 짧게 복습할 유형: 지금 틀린 유형(오래전에 틀린 것부터) → 틀렸다가 고친 지 이틀이 지난 유형(한 번 더 확인 — 맞춤법과 같은 규칙) */
export function reviewKinds(sp: Record<string, number>, nowMin: number): CkKind[] {
  const fixed = CK_KINDS.map(k => k.id)
    .filter(k => { const p = spOf(sp[ckKey(k)]); return !!p && p.st === SP_FIX1 && nowMin - p.min >= SP_RECHECK_MIN; })
    .sort((a, b) => sp[ckKey(a)] - sp[ckKey(b)]);
  return [...wrongKinds(sp), ...fixed];
}
/** 그 단계의 본 문제 유형 (도전 유형은 빼고) */
export const stepKinds = (step: number): CkKind[] => CK_KINDS.filter(k => k.step === step && !k.bonus).map(k => k.id);
/** 그 단계의 기록 합계 (단계 지도: 최근 정답률) */
export function stepStat(stats: KindStat[], step: number): { solved: number; correct: number; rate: number } {
  const ks = stepKinds(step);
  let solved = 0, correct = 0;
  for (const s of stats) if (ks.includes(s.kind)) { solved += s.solved; correct += s.correct; }
  return { solved, correct, rate: solved ? correct / solved : 1 };
}
/** 한 판을 시작할 난이도 (정답률에 따라 자동 조절): 처음이거나 자주 틀렸으면 쉽게(도움 숫자·쉬운 수), 잘해 왔으면 보통·어렵게 */
export function startTier(stats: KindStat[], step: number): number {
  const r = stepStat(stats, step);
  if (r.solved < 5) return 0;
  return r.rate >= 0.9 ? 2 : r.rate >= 0.7 ? 1 : 0;
}
/** 어려워하는 유형: 지금 틀린 상태이거나, 4문제 이상 풀었는데 한 번에 맞힌 것이 75%가 안 되는 유형 (낮은 것부터) */
export function weakKinds(stats: KindStat[]): KindStat[] {
  return stats.filter(s => s.wrongNow || (s.solved >= 4 && s.rate < 0.75)).sort((a, b) => a.rate - b.rate || Number(b.wrongNow) - Number(a.wrongNow));
}
/** 정해진 씨앗으로 늘 같은 난수 (부모 화면의 추천 복습 문제가 열 때마다 바뀌지 않게) */
export function seeded(seed: number): Rnd {
  let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}
/** 추천 복습 문제 (부모 화면): 그 유형의 문제를 글로 — 시계 그림 문제는 바늘 위치를 말로 */
export function sampleProblem(kind: CkKind, rnd: Rnd): { q: string; a: string; tip: string } {
  const k = makeTask(kind, 1, rnd);
  if (k.type === 'read') {
    const H = H12(k.t), M = MIN(k.t);
    const hand = M === 0 ? `짧은 바늘이 ${H}에, 긴 바늘이 12에` : `짧은 바늘이 ${nGwa(H)} ${nextH(H)} 사이에, 긴 바늘이 ${M % 5 === 0 ? M / 5 : `${Math.floor(M / 5) || 12}에서 작은 눈금 ${M % 5}칸 더 간 곳`}에`;
    return { q: `${hand} 있어요. ${k.q}`, a: hm(k.t), tip: readExplain(k) };
  }
  if (k.type === 'set') return { q: `${hmAP(k.target)}일 때 두 바늘은 어디에 있을까요?`, a: setExplain(k), tip: setPraise(k) };
  if (k.type === 'shift') return { q: k.q, a: taskAnswer(k), tip: k.mode ? shiftExplain(k) : shiftSteps(k).map(s => s.text).join(' ') };
  if (k.type === 'cal') return { q: k.q, a: taskAnswer(k), tip: calExplain(k) };
  return { q: k.q, a: taskAnswer(k), tip: dayExplain(k) };
}

// ======================================================================================================
// 7단계부터 (12-03 사용자 요청 — "몇 시간 몇 분 전후 · 24시간 넘게 전후로 며칠 몇 시 · 며칠 몇 시 사이 몇 시간 · 분까지 · 달력까지")
// ======================================================================================================

// ---------------- 날짜·시각 글 ----------------
/** 시각을 글로 쓰는 방식: c12 '3시 25분'(12시간 시계) · ap '오후 3시 25분' · day '4일 오후 3시 25분'(같은 달 안, 1일 0시 = 0)
 *  · date '5월 2일 오후 3시'(그해 1월 1일 0시 = 0, 윤년이 아닌 해) */
export type TMode = 'c12' | 'ap' | 'day' | 'date';
const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** 그 달의 날수 (2월은 28일 — 2월이 걸리는 날짜 문제는 내지 않음: 해마다 28일·29일이 달라서) */
export const monthDays = (mo: number) => MDAYS[mod(mo - 1, 12)];
/** date 시각: mo월 d일 0시부터 min분 (d가 그 달 날수를 넘으면 다음 달로 이어서 셈) */
export function dateT(mo: number, d: number, min = 0): number {
  let day = d - 1;
  for (let i = 1; i < mo; i++) day += MDAYS[i - 1];
  return day * 1440 + min;
}
/** date 시각 → 몇 월 며칠 */
export function dateOf(t: number): { mo: number; d: number } {
  let day = mod(Math.floor(Math.round(t) / 1440), 365), mo = 1;
  while (day >= MDAYS[mo - 1]) { day -= MDAYS[mo - 1]; mo++; }
  return { mo, d: day + 1 };
}
/** day 시각: d일 0시부터 min분 */
export const dayT = (d: number, min = 0) => (d - 1) * 1440 + min;
export const dayNo = (t: number) => Math.floor(Math.round(t) / 1440) + 1;
/** 날짜 부분: '4일' · '5월 2일' (c12·ap는 빈 글) */
export function datePart(t: number, mode: TMode): string {
  if (mode === 'day') return `${dayNo(t)}일`;
  if (mode === 'date') { const { mo, d } = dateOf(t); return `${mo}월 ${d}일`; }
  return '';
}
export function tLabel(t: number, mode: TMode): string {
  if (mode === 'c12') return hm(t);
  if (mode === 'ap') return hmAP(t);
  return `${datePart(t, mode)} ${hmAP(t)}`;
}
/** 걸린 시간: '3시간' · '1시간 30분' · '40분' */
export function durLabel(min: number): string {
  const h = Math.floor(min / 60), m = min % 60;
  return h && m ? `${h}시간 ${m}분` : h ? `${h}시간` : `${m}분`;
}
export const shiftMode = (k: ShiftTask): TMode => k.mode ?? (k.ampm ? 'ap' : 'c12');
export const shiftLabel = (k: ShiftTask, t: number) => tLabel(t, shiftMode(k));
/** 1~11시·13~23시 (밤 12시대·낮 12시대는 '오전 12시'·'오후 12시'가 헷갈려서 날짜 문제의 시작·도착에 안 씀) */
const okHour = (t: number) => { const h = Math.floor(mod(Math.round(t), 1440) / 60); return h !== 0 && h !== 12; };
const HOURS_OK = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
export const WD = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
export const WD1 = ['일', '월', '화', '수', '목', '금', '토'];
/** 그림 달력의 요일: 2026년 그 달 1일의 요일 (0 일요일) */
export const firstWeekday = (mo: number) => new Date(Date.UTC(2026, mo - 1, 1)).getUTCDay();

// ---------------- 조사 (글 끝 받침에 따라) ----------------
function jongOf(s: string): number {
  for (let i = s.length - 1; i >= 0; i--) {
    const c = s.charCodeAt(i);
    if (c >= 0xac00 && c <= 0xd7a3) return (c - 0xac00) % 28;
    if (c >= 48 && c <= 57) { const d = c - 48; return hasB(d) ? ([1, 7, 8].includes(d) ? 8 : 1) : 0; }
  }
  return 0;
}
/** josa('3시', '은/는') → '3시는' · '이/가' · '을/를' · '과/와' · '으로/로'(ㄹ 받침은 '로') */
export function josa(s: string, pair: string): string {
  const [a, b] = pair.split('/');
  const j = jongOf(s);
  if (a === '으로') return s + (j && j !== 8 ? a : b);
  return s + (j ? a : b);
}

// ---------------- 보기 넷 만들기 ----------------
type Cand = [string | null | undefined, string];
/** 정답 + must(늘 먼저 — 가장 흔한 실수) + cands(섞어서) + fill(모자라면) — 같은 글·정답·skip(시작 시각 등)은 건너뜀 */
function opts4(rnd: Rnd, ans: string, must: Cand[], cands: Cand[], fill: () => Cand, skip: (string | null)[] = []): CkOpt[] {
  const opts: CkOpt[] = [{ label: ans, ok: true }];
  const add = ([label, why]: Cand) => {
    if (opts.length < 4 && label && label !== ans && !skip.includes(label) && !opts.some(o => o.label === label)) opts.push({ label, ok: false, why });
  };
  must.forEach(add);
  shuffled(rnd, cands).forEach(add);
  for (let i = 0; opts.length < 4 && i < 300; i++) add(fill());
  return shuffled(rnd, opts);
}
const DIR_WHY = (after: boolean) => (after ? "'후'는 시계 방향으로, 앞으로 가요." : "'전'은 시계 반대 방향으로, 뒤로 가요.");
const COUNT_H = '한 시간씩 다시 세어 보세요.';

// ---------------- 7단계: 몇 시간 후·전 (분은 그대로) ----------------
function makeHours(kind: CkKind, tier: number, rnd: Rnd): ShiftTask {
  const after = kind === 'a3', sg = after ? 1 : -1;
  // 6시간은 앞으로 가도 뒤로 가도 같은 시각이라 안 냄
  const h = tier <= 0 ? ri(rnd, 1, 3) : tier === 1 ? ri(rnd, 1, 5) : pickOf(rnd, [3, 4, 5, 7, 8, 9]);
  const sm = tier <= 0 ? pickOf(rnd, [0, 0, 30]) : 5 * ri(rnd, 0, 11);
  const start = (ri(rnd, 1, 12) % 12) * 60 + sm;
  const delta = sg * h * 60;
  const E = start + delta;
  const count = '짧은 바늘은 한 시간에 숫자 한 칸씩 움직여요. 몇 칸인지 다시 세어 보세요.';
  const mm = sm + sg * 5 * h;     // 짧은 바늘 대신 긴 바늘을 숫자 칸만큼 옮긴 실수
  const opts = opts4(rnd, hm(E), [[hm(start - delta), DIR_WHY(after)]], [
    [hm(E + 60), count], [hm(E - 60), count],
    [mm >= 0 && mm < 60 ? hm(start - sm + mm) : null, '한 시간이 지나면 긴 바늘은 한 바퀴 돌아 제자리로 와요. 숫자 칸을 움직이는 것은 짧은 바늘이에요.'],
  ], () => [hm(E + 60 * pickOf(rnd, [2, -2, 3, -3])), count], [hm(start)]);
  return {
    type: 'shift', kind, step: CK_KIND[kind].step, tier, start, delta, end: mod(E, 720), ampm: false, cross: true, mode: 'c12', ask: 'end', opts,
    qt: `몇 시${sm ? ' 몇 분' : ''}일까요?`, q: `${hm(start)}에서 ${h}시간 ${after ? '후는' : '전은'} 몇 시${sm ? ' 몇 분' : ''}일까요?`,
  };
}

// ---------------- 8단계: 몇 시간 몇 분 후·전 ----------------
function makeHM(kind: CkKind, tier: number, rnd: Rnd): ShiftTask {
  const after = kind === 'a4', sg = after ? 1 : -1;
  const unit = tier <= 0 ? 10 : 5;
  const wantCarry = tier <= 0 ? false : tier === 1 ? rnd() < 0.5 : rnd() < 0.8;
  let dh = 1, dm = 10, sm = 0;
  for (let i = 0; i < 400; i++) {
    dh = ri(rnd, 1, tier <= 0 ? 2 : 3);
    dm = unit * ri(rnd, 1, Math.floor(55 / unit));
    sm = unit * ri(rnd, 0, Math.floor(55 / unit));
    if ((after ? sm + dm >= 60 : sm - dm < 0) === wantCarry && (after ? sm + dm !== 60 : sm !== dm)) break;
  }
  const carry = after ? sm + dm >= 60 : sm - dm < 0;
  const delta = sg * (dh * 60 + dm);
  // 어렵게: 오전/오후가 붙음 (낮 12시를 넘는 것은 10단계에서)
  let ampm = tier >= 2 && rnd() < 0.5, start = 0;
  if (ampm) {
    ampm = false;
    for (let i = 0; i < 400 && !ampm; i++) {
      start = ri(rnd, 1, 23) * 60 + sm;
      const e = start + delta;
      ampm = okHour(start) && okHour(e) && e >= 0 && e < 1440 && (start < 720) === (e < 720);
    }
  }
  if (!ampm) start = (ri(rnd, 1, 12) % 12) * 60 + sm;
  const E = start + delta;
  const Lc = (t: number): string | null => (ampm ? (t >= 0 && t < 1440 && okHour(t) ? hmAP(t) : null) : hm(t));
  const must: Cand[] = [], cands: Cand[] = [];
  if (after) {
    if (carry) must.push([Lc(E - 60), "분끼리 더해서 60분이 넘었어요. 60분은 한 시간이라서 '시'가 하나 더 올라가요."]);
    cands.push([Lc(start + dh * 60), "'분'도 더해야 해요. 시간을 먼저 더하고, 그다음 분을 더해요."]);
    cands.push([Lc(start + dm), "'시간'도 더해야 해요. 시간을 먼저 더하고, 그다음 분을 더해요."]);
  } else {
    if (carry) {
      must.push([Lc(E + 60), `${sm}분에서 ${dm}분은 뺄 수 없어요. 한 시간(60분)을 빌려 오면 '시'가 하나 줄어요.`]);
      const rev = dm - sm;   // 큰 수에서 작은 수를 거꾸로 뺀 실수
      if (rev > 0 && rev < 60) cands.push([Lc(start - dh * 60 - sm + rev), `${sm}분에서 ${dm}분을 뺄 때 거꾸로 빼면 안 돼요. 한 시간(60분)을 빌려 와요.`]);
    }
    cands.push([Lc(start - dh * 60), "'분'도 빼야 해요. 시간을 먼저 빼고, 그다음 분을 빼요."]);
    cands.push([Lc(start - dm), "'시간'도 빼야 해요. 시간을 먼저 빼고, 그다음 분을 빼요."]);
  }
  const again = '분을 다시 계산해 볼까요?';
  cands.push([Lc(E + 10), again], [Lc(E - 10), again], [Lc(E + sg * 60), "'시'를 다시 세어 보세요."], [Lc(start - delta), DIR_WHY(after)]);
  const opts = opts4(rnd, Lc(E)!, must, cands, () => [Lc(E + 5 * pickOf(rnd, [-4, -3, -2, 2, 3, 4])), again], [Lc(start)]);
  const L0 = ampm ? hmAP(start) : hm(start);
  return {
    type: 'shift', kind, step: CK_KIND[kind].step, tier, start, delta, end: ampm ? E : mod(E, 720), ampm, cross: true, mode: ampm ? 'ap' : 'c12', ask: 'end', opts,
    qt: '몇 시 몇 분일까요?', q: `${L0}에서 ${dh}시간 ${dm}분 ${after ? '후는' : '전은'} 몇 시 몇 분일까요?`,
  };
}

// ---------------- 10단계: 낮 12시를 넘어 몇 시간 후·전 (오전 ↔ 오후) ----------------
function makeNoon(kind: CkKind, tier: number, rnd: Rnd): ShiftTask {
  const after = kind === 'o1', sg = after ? 1 : -1;
  let h = 3, start = 9 * 60, E = 12 * 60;
  for (let i = 0; i < 400; i++) {
    h = tier <= 0 ? ri(rnd, 2, 4) : tier === 1 ? ri(rnd, 2, 6) : ri(rnd, 3, 8);
    const sm = tier <= 0 ? 0 : tier === 1 ? pickOf(rnd, [0, 30]) : 5 * ri(rnd, 0, 11);
    const sh = after ? ri(rnd, 13 - h, 11) : ri(rnd, 13, 11 + h);
    start = sh * 60 + sm; E = start + sg * h * 60;
    if (okHour(start) && okHour(E) && E > 0 && E < 1440 && (start < 720) !== (E < 720)) break;
  }
  const Lc = (t: number) => (t >= 60 && t < 1440 && okHour(t) ? hmAP(t) : null);
  const opts = opts4(rnd, hmAP(E), [[`${after ? '오전' : '오후'} ${hm(E)}`, after ? "낮 12시를 지나면 '오후'가 돼요." : "낮 12시보다 앞이면 '오전'이에요."]],
    [[Lc(E + 60), COUNT_H], [Lc(E - 60), COUNT_H], [Lc(start - sg * h * 60), DIR_WHY(after)]],
    () => [Lc(E + 60 * pickOf(rnd, [2, -2, 3])), COUNT_H], [hmAP(start)]);
  const tail = `몇 시${MIN(start) ? ' 몇 분' : ''}일까요?`;
  return {
    type: 'shift', kind, step: CK_KIND[kind].step, tier, start, delta: sg * h * 60, end: E, ampm: true, cross: true, mode: 'ap', ask: 'end', opts,
    qt: tail, q: `${hmAP(start)}에서 ${h}시간 ${after ? '후는' : '전은'} ${tail}`,
  };
}

// ---------------- 9·10·13·15·18단계: 걸린 시간 (시작·끝 시각을 알려 주고 몇 시간 몇 분인지) ----------------
function makeSpan(kind: CkKind, tier: number, rnd: Rnd): ShiftTask {
  let mode: TMode = 'c12', start = 0, E = 60, back = false, tail = '몇 시간일까요?';
  const must: Cand[] = [], cands: Cand[] = [];
  const lab = (min: number) => (min > 0 ? durLabel(min) : null);
  let fill: () => Cand = () => [null, ''];
  if (kind === 'g1') {
    // 몇 시간 (두 시각의 분이 같음) — 어렵게: 12시를 넘음(10시 → 1시)
    const h = tier <= 0 ? ri(rnd, 1, 4) : tier === 1 ? ri(rnd, 2, 6) : ri(rnd, 3, 8);
    const sm = tier <= 0 ? 0 : pickOf(rnd, [0, 0, 15, 30, 45, 10, 20, 40]);
    const wantCross = tier >= 2 && rnd() < 0.6;
    let sh = 1;
    for (let i = 0; i < 200; i++) { sh = ri(rnd, 1, 11); if ((sh + h > 12) === wantCross) break; }
    start = sh * 60 + sm; E = start + h * 60;
    must.push([`${h + 1}시간`, '짧은 바늘이 지나간 숫자를 모두 세면 안 돼요. 움직인 칸을 세어 보세요.']);
    cands.push([h > 1 ? `${h - 1}시간` : null, COUNT_H], [sm ? `${h}시간 ${sm}분` : null, "두 시각의 '분'이 같아요. 분은 더 지나지 않았어요."]);
    if (sh + h > 12) { const naive = sh - H12(E); if (naive > 0) cands.push([`${naive}시간`, '12시를 지나면 다시 1시부터 세요. 12시까지 몇 시간, 그다음 몇 시간인지 나눠서 세어 보세요.']); }
    fill = () => { const x = h + pickOf(rnd, [2, 3, -2]); return [x >= 1 ? `${x}시간` : null, COUNT_H]; };
  } else if (kind === 'g2') {
    // 몇 시간 몇 분 — 끝 시각의 분이 시작 시각의 분보다 작으면(빌림) 시는 시끼리·분은 분끼리 빼는 실수가 흔함
    const unit = tier <= 0 ? 10 : 5;
    const wantBorrow = tier <= 0 ? false : tier === 1 ? rnd() < 0.5 : rnd() < 0.8;
    let h = 1, dm = 10, sm = 0;
    for (let i = 0; i < 400; i++) {
      h = ri(rnd, 1, tier <= 0 ? 2 : 3); dm = unit * ri(rnd, 1, Math.floor(55 / unit)); sm = unit * ri(rnd, 0, Math.floor(55 / unit));
      if ((sm + dm > 60) === wantBorrow && sm + dm !== 60) break;
    }
    start = (ri(rnd, 1, 12) % 12) * 60 + sm; E = start + h * 60 + dm;
    tail = '몇 시간 몇 분일까요?';
    const em = MIN(E);
    if (em < sm) {
      const hd = mod(H12(E) - H12(start), 12) || 12;
      must.push([lab(hd * 60 + (sm - em)), `${hd}시간이 지나면 ${hm(start + hd * 60)}, ${josa(hm(E), '을/를')} 지나쳐요.`]);
    }
    const dur = E - start;
    cands.push([lab(dur + 10), '분을 다시 세어 보세요.'], [lab(dur - 10), '분을 다시 세어 보세요.'], [lab(dur + 60), COUNT_H], [dur > 60 ? lab(dur - 60) : null, COUNT_H]);
    fill = () => [lab(dur + 5 * pickOf(rnd, [-3, -2, 2, 3, 4])), '분을 다시 세어 보세요.'];
  } else if (kind === 'o3') {
    // 오전부터 오후까지 (낮 12시를 넘음) — '10 − 2'처럼 숫자끼리 빼는 실수
    mode = 'ap';
    for (let i = 0; i < 400; i++) {
      const sh = ri(rnd, 7, 11), eh = ri(rnd, 13, 18);
      const sm = tier <= 0 ? 0 : pickOf(rnd, [0, 30, 0, 15, 45]);
      const em = tier <= 1 ? sm : 5 * ri(rnd, 0, 11);
      start = sh * 60 + sm; E = eh * 60 + em;
      if (E - start >= 120 && E - start <= 9 * 60 && (tier <= 1 || em !== sm)) break;
    }
    const dur = E - start, sh = Math.floor(start / 60), eh12 = Math.floor(E / 60) - 12;
    tail = `몇 시간${dur % 60 ? ' 몇 분' : ''}일까요?`;
    const split = '낮 12시까지 몇 시간, 낮 12시부터 몇 시간인지 나눠서 세어 보세요.';
    if (MIN(start) === MIN(E)) {
      if (sh - eh12 > 0) must.push([`${sh - eh12}시간`, `${sh} − ${nEul(eh12)} 하면 안 돼요. ${split}`]);
      cands.push([`${sh + eh12}시간`, `숫자끼리 그냥 더하면 안 돼요. ${split}`]);
    }
    cands.push([lab(dur + 60), COUNT_H], [lab(dur - 60), COUNT_H]);
    if (dur % 60) cands.push([lab(dur + 10), '분을 다시 세어 보세요.'], [lab(dur - 10), '분을 다시 세어 보세요.']);
    fill = () => [lab(dur + 60 * pickOf(rnd, [2, -2, 3])), COUNT_H];
  } else {
    // 13·15·18단계: 며칠 몇 시(몇 분)부터 며칠 몇 시(몇 분)까지 — v2·v4는 '…보다 몇 시간 전일까요?'(나중 시각에서 거꾸로)
    const mins = kind === 'v3' || kind === 'v4';
    mode = kind === 'q3' ? 'date' : 'day';
    back = kind === 'v2' || kind === 'v4';
    const unit = tier <= 0 ? 10 : 5;
    const wantBorrow = mins && (tier <= 0 ? false : tier === 1 ? rnd() < 0.5 : rnd() < 0.8);
    let ok = false;
    for (let i = 0; i < 1500 && !ok; i++) {
      const dd = tier <= 0 ? 1 : tier === 1 ? ri(rnd, 1, 2) : ri(rnd, 1, 3);
      const sh = pickOf(rnd, HOURS_OK), eh = pickOf(rnd, HOURS_OK);
      const sm = mins ? unit * ri(rnd, 0, Math.floor(55 / unit)) : 0;
      const em = mins ? unit * ri(rnd, 0, Math.floor(55 / unit)) : 0;
      if (mode === 'day') {
        const D = ri(rnd, 2, 18);
        start = dayT(D, sh * 60 + sm); E = dayT(D + dd, eh * 60 + em);
      } else {
        // 18단계: 달이 바뀌는 날 (쉬운 판은 같은 달 안) — 2월·해 바뀜은 안 냄
        const mo = ri(rnd, 3, 11), len = monthDays(mo);
        const d0 = tier <= 0 ? ri(rnd, 3, len - 4) : len - ri(rnd, 0, dd - 1);
        start = dateT(mo, d0, sh * 60 + sm); E = dateT(mo, d0 + dd, eh * 60 + em);
        if (tier >= 1 && dateOf(E).mo === mo) continue;
      }
      const dur = E - start;
      const todLater = mod(E, 1440) > mod(start, 1440);
      ok = dur > 0 && dur % 1440 !== 0 && dur !== 720 && (!mins || dur % 60 !== 0)
        && (tier >= 2 || todLater) && (tier !== 0 || dur <= 36 * 60)
        && (!mins || (em < sm) === wantBorrow);
    }
    const dur = E - start;
    tail = `몇 시간${mins ? ' 몇 분' : ''} ${back ? '전일까요?' : '일까요?'}`;
    if (!back) tail = `몇 시간${mins ? ' 몇 분' : ''}일까요?`;
    const todDiff = mod(E, 1440) - mod(start, 1440);
    if (todDiff > 0) must.push([lab(todDiff), '날짜가 바뀌었어요. 하루가 지날 때마다 24시간이에요.']);
    if (mins && MIN(E) < MIN(start)) {
      // 분끼리 거꾸로 뺀 실수: 시간은 그대로 세고 분은 (시작 분 − 끝 분)
      const hours = Math.floor((E - MIN(E)) / 60) - Math.floor((start - MIN(start)) / 60);
      must.push([lab(hours * 60 + (MIN(start) - MIN(E))), '분끼리 뺄 수 없으면 한 시간(60분)을 빌려 와요.']);
    }
    if (mode === 'date') {
      const s = dateOf(start), len = monthDays(s.mo);
      if (dateOf(E).mo !== s.mo) must.push([lab(dur + (len === 30 ? 1440 : -1440)), `${s.mo}월은 ${len}일까지 있어요.`]);
    }
    const dayWhy = '날짜가 몇 번 바뀌었는지 다시 세어 보세요. 하루는 24시간이에요.';
    const apWhy = '오전과 오후를 잘 보세요. 오전 8시와 오후 8시는 12시간 차이예요.';
    cands.push([lab(dur + 1440), dayWhy], [lab(dur - 1440), dayWhy], [lab(dur + 720), apWhy], [lab(dur - 720), apWhy], [lab(dur + 60), COUNT_H], [lab(dur - 60), COUNT_H]);
    if (mins) cands.push([lab(dur + 10), '분을 다시 세어 보세요.'], [lab(dur - 10), '분을 다시 세어 보세요.']);
    fill = () => [lab(dur + 60 * pickOf(rnd, [2, -2, 3, -3])), COUNT_H];
  }
  const dur = E - start;
  const L = (t: number) => tLabel(t, mode);
  const opts = opts4(rnd, durLabel(dur), must, cands, fill);
  const q = back ? `${josa(L(start), '은/는')} ${L(E)}보다 ${tail}` : `${L(start)}부터 ${L(E)}까지는 ${tail}`;
  // back: 화면·풀이는 나중 시각(E)에서 거꾸로 처음 시각(start)까지 움직인다
  return back
    ? { type: 'shift', kind, step: CK_KIND[kind].step, tier, start: E, delta: -dur, end: start, ampm: true, cross: true, mode, ask: 'dur', back: true, opts, qt: tail, q }
    : { type: 'shift', kind, step: CK_KIND[kind].step, tier, start, delta: dur, end: mode === 'c12' ? mod(E, 720) : E, ampm: mode !== 'c12', cross: true, mode, ask: 'dur', opts, qt: tail, q };
}

// ---------------- 12·14·18단계: 24시간 넘게 후·전 → 며칠(몇 월 며칠) 몇 시 (몇 분) ----------------
function makeDayShift(kind: CkKind, tier: number, rnd: Rnd): ShiftTask {
  const after = kind === 'w1' || kind === 'w3' || (kind === 'q1' && rnd() < 0.6), sg = after ? 1 : -1;
  const mins = kind === 'w3' || kind === 'w4';
  const mode: TMode = kind === 'q1' ? 'date' : 'day';
  let start = 0, E = 0, dh = 25, dm = 0, ok = false;
  for (let i = 0; i < 2000 && !ok; i++) {
    const unit = tier <= 0 ? 10 : 5;
    const sm = mins ? unit * ri(rnd, 0, Math.floor(55 / unit)) : 0;
    dh = tier <= 0 ? 24 + ri(rnd, 1, 8) : tier === 1 ? ri(rnd, 25, 47) : ri(rnd, 26, 70);
    if (dh % 24 === 0) continue;
    dm = mins ? unit * ri(rnd, 1, Math.floor(55 / unit)) : 0;
    const sh = pickOf(rnd, HOURS_OK);
    if (mode === 'day') start = dayT(after ? ri(rnd, 2, 12) : ri(rnd, 8, 20), sh * 60 + sm);
    else {
      // 18단계: 후 — 그 달 끝 무렵에서 다음 달로 / 전 — 그 달 첫머리에서 전 달로 (2월·해 바뀜은 안 냄)
      const mo = after ? ri(rnd, 3, 11) : ri(rnd, 4, 12), len = monthDays(mo);
      const d0 = tier <= 0 ? ri(rnd, 5, len - 5) : after ? len - ri(rnd, 0, 1) : ri(rnd, 1, 2);
      start = dateT(mo, d0, sh * 60 + sm);
    }
    E = start + sg * (dh * 60 + dm);
    ok = E >= 0 && okHour(E);
    if (ok && tier <= 0) { const r = (dh % 24) * 60 + dm, tod = mod(start, 1440); ok = after ? tod + r < 1440 : tod - r >= 0; }   // 쉬운 판: 남은 시간이 밤 12시를 안 넘음
    if (ok && mins && tier <= 0) ok = after ? MIN(start) + dm < 60 : MIN(start) - dm >= 0;                                   // 쉬운 판: 분 받아올림 없음
    if (ok && mode === 'date') { const a = dateOf(start).mo, b = dateOf(E).mo; ok = b !== 2 && (tier <= 0 ? a === b : a !== b); }
  }
  const delta = sg * (dh * 60 + dm);
  const L = (t: number) => tLabel(t, mode);
  const Lc = (t: number) => (t >= 0 && okHour(t) && (mode !== 'date' || dateOf(t).mo !== 2) ? L(t) : null);
  const ap = (t: number) => (mod(t, 1440) < 720 ? '오전' : '오후');
  const must: Cand[] = [], cands: Cand[] = [];
  const dayWhy = '24시간이 지날 때마다 날짜가 하루씩 바뀌어요. 몇 번 바뀌는지 세어 보세요.';
  if (mode === 'date' && dateOf(start).mo !== dateOf(E).mo) {
    // 달의 날수를 잘못 안 실수 (30일 ↔ 31일)
    const pm = after ? dateOf(start).mo : dateOf(E).mo, plen = monthDays(pm);
    const off = (after ? 1 : -1) * (plen === 30 ? -1 : 1);   // 30일인 달을 31일로 알면 하루 일찍(후) · 늦게(전)
    if (after && plen === 30 && dateOf(E).d === 1) must.push([`${pm}월 31일 ${hmAP(E)}`, `${pm}월은 30일까지 있어요. ${pm}월 31일은 없어요.`]);
    else must.push([Lc(E + off * 1440), `${pm}월은 ${plen}일까지 있어요.`]);
  }
  must.push([`${datePart(start, mode)} ${hmAP(E)}`, `${dh}시간은 하루(24시간)보다 길어요. 날짜도 바뀌어요.`]);
  if (mins && (after ? MIN(start) + dm >= 60 : MIN(start) - dm < 0)) must.push([Lc(E - sg * 60), after ? '분끼리 더해서 60분이 넘으면 한 시간이 늘어요.' : '분끼리 뺄 수 없으면 한 시간(60분)을 빌려 와요.']);
  cands.push([Lc(E + 1440), dayWhy], [Lc(E - 1440), dayWhy],
    [okHour(E) ? `${datePart(E, mode)} ${ap(E) === '오전' ? '오후' : '오전'} ${hm(E)}` : null, '낮 12시나 밤 12시를 지날 때마다 오전과 오후가 바뀌어요.'],
    [Lc(E + 60), '남은 시간을 한 시간씩 다시 세어 보세요.'], [Lc(E - 60), '남은 시간을 한 시간씩 다시 세어 보세요.'], [Lc(start - delta), DIR_WHY(after)]);
  if (mins) cands.push([Lc(E + 10), '분을 다시 계산해 볼까요?'], [Lc(E - 10), '분을 다시 계산해 볼까요?']);
  const opts = opts4(rnd, L(E), must, cands, () => [Lc(E + 60 * pickOf(rnd, [2, -2, 3, -3, 24 + 1, -25])), dayWhy], [L(start)]);
  const tail = mode === 'date' ? '몇 월 며칠 몇 시일까요?' : `며칠 몇 시${mins ? ' 몇 분' : ''}일까요?`;
  return {
    type: 'shift', kind, step: CK_KIND[kind].step, tier, start, delta, end: E, ampm: true, cross: true, mode, ask: 'end', opts,
    qt: tail, q: `${L(start)}에서 ${dh}시간${mins ? ` ${dm}분` : ''} ${after ? '후는' : '전은'} ${tail}`,
  };
}

// ---------------- 7단계부터의 풀이 차례 (시계로 확인하기) ----------------
/** 하루씩(24시간 — 달력만 넘김) → 시간(1시간씩 또는 한 번에, 밤 12시를 지나면 거기서 멈춤) → 분(정각을 지나면 정각에서 멈춤) */
function wideSteps(k: ShiftTask): ShiftStep[] {
  const mode = shiftMode(k), sg = k.delta > 0 ? 1 : -1, after = sg > 0;
  const days = mode === 'day' || mode === 'date';
  const L = (t: number) => tLabel(t, mode);
  const pm = (n: number, u: string) => `${after ? '+' : '−'}${n}${u}`;
  const out: ShiftStep[] = [];
  let t = k.start, rest = Math.abs(k.delta);
  // ① 하루씩
  if (days) {
    while (rest >= 1440) {
      const to = t + sg * 1440;
      out.push({ from: t, to, unit: 'day', hop: pm(24, '시간'), text: after ? `24시간이 지나면 다음 날 같은 시각! → ${L(to)}` : `24시간 전은 전날 같은 시각! → ${L(to)}` });
      t = to; rest -= 1440;
    }
  }
  const hh = Math.floor(rest / 60), mm = rest % 60;
  /** 밤 12시(날짜가 바뀌는 곳)를 지나는가 — 지나면 그 시각, 아니면 null */
  const midnight = (a: number, b: number): number | null => {
    if (!days) return null;
    const m = after ? Math.floor(a / 1440) * 1440 + 1440 : (mod(a, 1440) === 0 ? a - 1440 : Math.floor(a / 1440) * 1440);
    return after ? (m < b ? m : null) : (m > b ? m : null);
  };
  /** 밤 12시에 멈췄을 때 한마디: 앞으로 — 날짜가 바뀜 / 거꾸로 — 더 가면 전날 */
  const midText = (m: number) => (after ? `날짜가 하루 바뀌어 ${datePart(m, mode)}이 됐어요.` : `더 거꾸로 가면 전날 ${datePart(m - 1, mode)}이에요.`);
  // ② 시간
  if (hh > 0) {
    const perHour = (k.kind === 'a3' || k.kind === 'b3') ? hh <= 4 : (k.kind === 'o1' || k.kind === 'o2' || k.kind === 'o3' || k.kind === 'g1') && hh <= 8;
    if (perHour) {
      for (let i = 0; i < hh; i++) {
        const to = t + sg * 60;
        const at = mod(to, 1440) === 720, was = mod(t, 1440) === 720;
        const noon = mode === 'ap' && !at && !was && (mod(t, 1440) < 720) !== (mod(to, 1440) < 720);
        const back12 = mode === 'ap' && was && !after;   // 낮 12시에서 거꾸로 한 시간 → 오전
        out.push({
          from: t, to, unit: 'h', hop: pm(1, '시간'),
          text: mode === 'ap' && at ? (after ? '낮 12시! 이제부터 오후예요.' : `${i + 1}시간 전 → 낮 12시`)
            : noon || back12 ? (after ? `낮 12시를 지나서 오후가 됐어요! → ${L(to)}` : `낮 12시를 거꾸로 지나서 오전이 됐어요! → ${L(to)}`)
              : `${i + 1}시간 ${after ? '후' : '전'} → ${L(to)}`,
        });
        t = to;
      }
    } else {
      const to = t + sg * hh * 60, m = midnight(t, to);
      if (m !== null && mod(t, 60) !== 0) {
        out.push({ from: t, to, unit: 'h', hop: pm(hh, '시간'), text: `${hh}시간 ${after ? '후' : '전'} → ${L(to)} · 밤 12시를 ${after ? '지나서 날짜가 하루 바뀌었어요' : '거꾸로 지나서 전날이 됐어요'}.` });
      } else if (m !== null) {
        const a = Math.abs(m - t) / 60, b = hh - a;
        out.push({ from: t, to: m, unit: 'h', hop: pm(a, '시간'), text: `${a}시간 ${after ? '후' : '전'} 밤 12시! ${midText(m)}` });
        out.push({ from: m, to, unit: 'h', hop: pm(b, '시간'), text: `남은 ${b}시간을 ${after ? '더' : '더 거꾸로'} 가요. → ${L(to)}` });
      } else out.push({ from: t, to, unit: 'h', hop: pm(hh, '시간'), text: `${hh}시간 ${after ? '후' : '전'} → ${L(to)}` });
      t = to;
    }
  }
  // ③ 분
  if (mm > 0) {
    const to = t + sg * mm;
    const mark = after ? Math.floor(t / 60) * 60 + 60 : (mod(t, 60) === 0 ? t - 60 : Math.floor(t / 60) * 60);
    if (after ? mark < to : mark > to) {
      const a = Math.abs(mark - t), b = mm - a;
      const atMid = days && mod(mark, 1440) === 0;
      out.push({
        from: t, to: mark, unit: 'm', hop: pm(a, '분'),
        text: atMid ? `${a}분 ${after ? '후' : '전'} 밤 12시! ${midText(mark)}` : `${a}분 ${after ? '후' : '전'} ${H12(mark)}시 정각!`,
      });
      out.push({ from: mark, to, unit: 'm', hop: pm(b, '분'), text: `남은 ${b}분을 ${after ? '더' : '더 거꾸로'} 가요. → ${L(to)}` });
    } else out.push({ from: t, to, unit: 'm', hop: pm(mm, '분'), text: `${mm}분 ${after ? '후' : '전'} → ${L(to)}` });
  }
  return out;
}
/** 고르기 전에 볼 수 있는 힌트 (첫걸음 — 정답은 말하지 않음) */
function wideHint(k: ShiftTask): string {
  const after = k.delta > 0, d = Math.abs(k.delta), mode = shiftMode(k), L = (t: number) => tLabel(t, mode);
  const mins = d % 60 !== 0;
  switch (k.kind) {
    case 'a3': case 'b3': return `짧은 바늘은 한 시간에 숫자 한 칸씩 ${after ? '앞으로' : '뒤로'} 가요. 긴 바늘은 한 바퀴 돌아 제자리라서 분은 그대로예요.`;
    case 'a4': case 'b4': {
      const dh = Math.floor(d / 60), dm = d % 60;
      return after ? `먼저 ${dh}시간을 더하고, 그다음 ${dm}분을 더해 보세요. 분이 60을 넘으면 한 시간이 늘어요.`
        : `먼저 ${dh}시간을 빼고, 그다음 ${dm}분을 빼 보세요. 분이 모자라면 한 시간(60분)을 빌려 와요.`;
    }
    case 'o1': case 'o2': return `한 시간씩 세어 보세요. 낮 12시를 지나면 ${after ? '오후가' : '오전이'} 돼요.`;
    case 'g1': return '짧은 바늘이 숫자 몇 칸을 움직이는지 세어 보세요. 한 칸이 한 시간이에요.';
    case 'g2': return `${L(k.start)}에서 한 시간씩 가 보세요. ${josa(L(k.end), '을/를')} 지나치기 전까지 몇 시간이고, 남은 것은 몇 분일까요?`;
    case 'o3': return '낮 12시까지 몇 시간, 낮 12시부터 몇 시간인지 나눠서 세어 보세요.';
    case 'w1': case 'w2': case 'q1': {
      const extra = mode === 'date' ? monthNote(k) : '';
      return `24시간이 지나면 날짜가 하루 ${after ? '늘고' : '줄고'} 시각은 그대로예요. ${Math.floor(d / 60)}시간에는 24시간이 몇 번 들어갈까요?${extra}`;
    }
    case 'w3': case 'w4': return `날짜 → 시간 → 분 차례로 옮겨 보세요. 24시간이 지나면 날짜가 하루 ${after ? '늘어요' : '줄어요'}.`;
    default: {
      const extra = mode === 'date' ? monthNote(k) : '';
      return `날짜가 하루 바뀔 때마다 24시간이에요. 같은 시각이 될 때까지 하루씩, 그다음 한 시간씩${mins ? ', 마지막에 분을' : ''} 세어 보세요.${extra}`;
    }
  }
}
/** 달이 바뀌는 문제: 앞 달의 날수 한 마디 */
function monthNote(k: ShiftTask): string {
  const a = dateOf(Math.min(k.start, k.end)), b = dateOf(Math.max(k.start, k.end));
  return a.mo !== b.mo ? ` ${a.mo}월은 ${monthDays(a.mo)}일까지 있어요.` : '';
}
/** 풀이 한 줄 */
function wideExplain(k: ShiftTask): string {
  const mode = shiftMode(k), L = (t: number) => tLabel(t, mode);
  const after = k.delta > 0, d = Math.abs(k.delta), E = k.start + k.delta;
  const dh = Math.floor(d / 60), dm = d % 60;
  if (k.ask === 'dur') {
    const days = mode === 'day' || mode === 'date' ? Math.floor(d / 1440) : 0;
    const hours = Math.floor((d - days * 1440) / 60);
    const parts = [days === 1 ? '24시간' : days > 1 ? `24시간 × ${days}` : '', hours ? `${hours}시간` : '', dm ? `${dm}분` : ''].filter(Boolean);
    if (k.kind === 'g1') return `${L(k.start)}에서 ${L(E)}까지 짧은 바늘이 숫자 ${hours}칸 → ${durLabel(d)}`;
    const sum = parts.length > 1 ? `${parts.join(' + ')} = ${durLabel(d)}` : durLabel(d);
    return k.back ? `${L(k.start)}에서 거꾸로 ${sum} → ${L(k.end)}` : `${L(k.start)} → ${L(E)} · ${sum}`;
  }
  switch (k.kind) {
    case 'a3': case 'b3': return `${L(k.start)}에서 짧은 바늘이 숫자 ${dh}칸 ${after ? '앞으로' : '뒤로'}, 분은 그대로 → ${L(E)}`;
    case 'a4': case 'b4': {
      const sm = MIN(k.start), s1 = k.start + (after ? 1 : -1) * dh * 60;
      if (after) return `${L(k.start)} + ${dh}시간 = ${L(s1)} · ${sm} + ${dm} = ${sm + dm}분${sm + dm >= 60 ? ` = 1시간 ${sm + dm - 60}분` : ''} → ${L(E)}`;
      return `${L(k.start)} − ${dh}시간 = ${L(s1)} · ${sm - dm < 0 ? `${sm}분에서 ${dm}분은 못 빼니 1시간을 빌려 ${sm + 60} − ${dm} = ${sm + 60 - dm}분` : `${sm} − ${dm} = ${sm - dm}분`} → ${L(E)}`;
    }
    case 'o1': case 'o2': return `${L(k.start)}에서 한 시간씩 ${dh}번 ${after ? '앞으로' : '뒤로'} · 낮 12시를 지나면 ${after ? '오후' : '오전'} → ${L(E)}`;
    default: {
      const days = Math.floor(d / 1440), rh = Math.floor((d - days * 1440) / 60);
      const s1 = k.start + (after ? 1 : -1) * days * 1440;
      const sum = `${dh}시간${dm ? ` ${dm}분` : ''} = ${days === 1 ? '24시간' : `24시간 × ${days}`} + ${rh ? `${rh}시간` : ''}${rh && dm ? ' ' : ''}${dm ? `${dm}분` : ''}`;
      return `${sum} · ${L(k.start)} → ${L(s1)} → ${L(E)}`;
    }
  }
}

// ---------------- 9·16·17단계: 단위 바꾸기 (1시간 = 60분 · 1주일 = 7일 · 1년 = 12개월) — 하루와 여러 날과 같은 화면 ----------------
export type Unit = 'd' | 'h' | 'w' | 'y';
export const UNITS: Record<Unit, { big: string; small: string; per: number; askBig: string; askSmall: string; wrongPer: number; icon: string }> = {
  d: { big: '일', small: '시간', per: 24, askBig: '며칠', askSmall: '몇 시간', wrongPer: 12, icon: '🌞🌙' },
  h: { big: '시간', small: '분', per: 60, askBig: '몇 시간', askSmall: '몇 분', wrongPer: 100, icon: '🕐' },
  w: { big: '주일', small: '일', per: 7, askBig: '몇 주일', askSmall: '며칠', wrongPer: 5, icon: '📅' },
  y: { big: '년', small: '개월', per: 12, askBig: '몇 년', askSmall: '몇 개월', wrongPer: 10, icon: '🗓️' },
};
const WRONG_PER_WHY: Record<Unit, string> = {
  d: '하루는 12시간이 아니라 24시간이에요.',
  h: '1시간은 60분이에요. 시간과 분은 100이 아니라 60마다 바뀌어요.',
  w: '1주일은 5일이 아니라 7일이에요. 토요일과 일요일도 세어요.',
  y: '1년은 10개월이 아니라 12개월이에요.',
};
const ONE_WRONG: Record<Unit, [number, string][]> = {
  d: [],
  h: [[100, '1시간은 100분이 아니에요. 긴 바늘이 한 바퀴 도는 동안 작은 눈금을 세어 보세요.'], [30, '30분은 긴 바늘이 반 바퀴 돌 때예요.'], [12, '12는 시계에 있는 숫자예요. 작은 눈금을 세어 보세요.']],
  w: [[5, '토요일과 일요일도 세어요. 일, 월, 화, 수, 목, 금, 토!'], [10, '요일을 하나씩 세어 보세요. 일, 월, 화, 수, 목, 금, 토!'], [30, '30일은 한 달쯤이에요.']],
  y: [[10, '1월부터 12월까지 모두 세어 보세요.'], [7, '7은 1주일의 날수예요.'], [24, '24개월은 2년이에요.']],
};
const ONE_HINT: Record<Unit, string> = {
  d: '', h: '긴 바늘이 한 바퀴 돌면 1시간이에요. 작은 눈금을 세어 보세요.', w: '일, 월, 화, 수, 목, 금, 토 — 요일을 하나씩 세어 보세요.', y: '1월, 2월, 3월 … 12월까지 세어 보세요.',
};
const ONE_EXPLAIN: Record<Unit, string> = {
  d: '', h: '긴 바늘 한 바퀴 = 작은 눈금 60칸 = 60분', w: '일·월·화·수·목·금·토 = 7일', y: '1월부터 12월까지 = 12개월',
};
/** per, 2per, 3per … (n개) */
export const unitSums = (per: number, n: number) => Array.from({ length: Math.max(0, n) }, (_x, i) => per * (i + 1));
function makeUnit(kind: CkKind, tier: number, rnd: Rnd): DayTask {
  const u: Unit = kind === 'g3' ? 'h' : kind === 'k1' ? 'w' : 'y';
  const U = UNITS[u];
  const form: DayForm = pickOf(rnd, tier <= 0 ? ['one', 'days', 'mix', 'days', 'mix'] : tier === 1 ? ['days', 'mix', 'toDays', 'toMix', 'mix'] : ['mix', 'toMix', 'toMix', 'toDays']);
  let n = 1, r = 0;
  if (form === 'days' || form === 'toDays') n = ri(rnd, 2, u === 'h' ? 3 : tier >= 2 ? 5 : 4);
  else if (form === 'mix' || form === 'toMix') {
    n = ri(rnd, 1, u === 'h' ? 2 : tier >= 2 ? 4 : 3);
    r = u === 'h' ? (tier <= 0 ? 10 * ri(rnd, 1, 5) : 5 * ri(rnd, 1, 11)) : u === 'y' && tier <= 0 ? 6 : ri(rnd, 1, U.per - 1);
  }
  const T = U.per * n + r;
  // 0이나 음수는 보기로 안 씀 (null → 건너뜀)
  const big = (x: number) => (x > 0 ? `${x}${U.big}` : null), small = (x: number) => (x > 0 ? `${x}${U.small}` : null), both = (a: number, b: number) => (a > 0 && b > 0 ? `${a}${U.big} ${b}${U.small}` : null);
  let q = '', ans = '';
  const must: Cand[] = [], c: Cand[] = [];
  let fill: () => Cand;
  const plus = '덧셈을 다시 해 볼까요?';
  const step = u === 'h' ? 5 : 1;
  switch (form) {
    case 'one':
      q = `${josa(`1${U.big}`, '은/는')} ${U.askSmall}일까요?`; ans = small(U.per)!;
      for (const [v, why] of ONE_WRONG[u]) c.push([small(v), why]);
      fill = () => [small(U.per + pickOf(rnd, [-2, 2, 4, -4])), ONE_HINT[u]];
      break;
    case 'days':
      q = `${josa(big(n)!, '은/는')} ${U.askSmall}일까요?`; ans = small(T)!;
      must.push([small(U.wrongPer * n), WRONG_PER_WHY[u]]);
      c.push([small(U.per * (n - 1)), `한 번 덜 세었어요. ${nEul(U.per)} ${n}번 더해요.`], [small(U.per * (n + 1)), `한 번 더 세었어요. ${nEul(U.per)} ${n}번만 더해요.`],
        [small(T + 10), plus], [small(T - 10), plus]);
      fill = () => [small(T + step * pickOf(rnd, [-3, -2, 2, 3])), plus];
      break;
    case 'mix':
      q = `${josa(both(n, r)!, '은/는')} ${U.askSmall}일까요?`; ans = small(T)!;
      must.push([small(n + r), `'${U.big}'과 '${U.small}'은 그냥 더할 수 없어요. 먼저 ${josa(big(n)!, '을/를')} ${josa(U.small, '으로/로')} 바꿔요.`]);
      c.push([small(U.per * n), `${josa(small(r)!, '을/를')} 더하는 것을 잊었어요.`], [small(U.wrongPer * n + r), WRONG_PER_WHY[u]],
        [small(U.per * (n + 1) + r), `한 번 더 세었어요. ${nEul(U.per)} ${n}번만 더해요.`], [small(T + 10), plus], [small(T - 10), plus]);
      fill = () => [small(T + step * pickOf(rnd, [-3, -2, 2, 3])), plus];
      break;
    case 'toDays':
      q = `${josa(small(T)!, '은/는')} ${U.askBig}일까요?`; ans = big(n)!;
      if (Math.floor(T / U.wrongPer) >= 1) must.push([big(Math.floor(T / U.wrongPer)), WRONG_PER_WHY[u]]);
      c.push([n > 1 ? big(n - 1) : null, `${U.per}씩 다시 세어 보세요.`], [big(n + 1), `${U.per}씩 다시 세어 보세요.`], [big(n + 2), `${U.per}씩 다시 세어 보세요.`]);
      fill = () => [big(n + pickOf(rnd, [3, 4, -2])), `${U.per}씩 다시 세어 보세요.`];
      break;
    default: {   // toMix
      q = `${josa(small(T)!, '은/는')} ${U.askBig} ${U.askSmall}일까요?`; ans = both(n, r)!;
      const wq = Math.floor(T / U.wrongPer), wr = T % U.wrongPer;
      if (wq >= 1) must.push([wr ? both(wq, wr) : big(wq), WRONG_PER_WHY[u]]);
      if (n >= 2) c.push([both(n - 1, r + U.per), `남은 것이 ${U.per}${U.small}보다 많으면 ${josa(`1${U.big}`, '으로/로')} 한 번 더 묶어요.`]);
      c.push([both(n + 1, r), `${U.per}씩 묶은 횟수를 다시 세어 보세요.`], [r > step ? both(n, r - step) : null, '남은 것을 다시 세어 보세요.'], [r + step < U.per ? both(n, r + step) : null, '남은 것을 다시 세어 보세요.']);
      fill = () => { const x = r + step * pickOf(rnd, [-2, 2, 3, -3]); return [x > 0 && x < U.per ? both(n, x) : null, '남은 것을 다시 세어 보세요.']; };
    }
  }
  const opts = opts4(rnd, ans, must, c, fill!);
  return { type: 'day', kind, step: CK_KIND[kind].step, tier, form, n, h: r, total: form === 'one' ? U.per : T, opts, eq: tier <= 0 && (form === 'days' || form === 'mix'), u, q };
}
function unitHint(k: DayTask, first: boolean): DayHint {
  const u = k.u!, U = UNITS[u], n = k.n, r = k.h, T = k.total;
  switch (k.form) {
    case 'one': return { text: ONE_HINT[u], eq: false, sums: false };
    case 'days': return first ? { text: `${josa(`1${U.big}`, '은/는')} ${U.per}${U.small}이에요. ${nEul(U.per)} ${n}번 더해 보세요.`, eq: true, sums: false }
      : { text: `${unitSums(U.per, n - 1).join(', ')} … 다음은 얼마일까요?`, eq: true, sums: true };
    case 'mix': return first ? { text: `먼저 ${josa(`${n}${U.big}`, '을/를')} ${josa(U.small, '으로/로')} 바꿔요. ${n === 1 ? `${josa(`1${U.big}`, '은/는')} ${U.per}${U.small}이에요.` : `${nEul(U.per)} ${n}번 더해요.`}`, eq: true, sums: false }
      : { text: `${josa(`${n}${U.big}`, '은/는')} ${U.per * n}${U.small}이에요. 여기에 ${josa(`${r}${U.small}`, '을/를')} 더해요.`, eq: true, sums: true };
    case 'toDays': return first ? { text: `${josa(`${U.per}${U.small}`, '이/가')} 1${U.big}이에요. ${T}${U.small} 안에 ${josa(`${U.per}${U.small}`, '이/가')} 몇 번 들어갈까요?`, eq: false, sums: false }
      : { text: `${unitSums(U.per, 3).join(', ')} … 이렇게 ${U.per}씩 세어 보세요.`, eq: false, sums: true };
    default: return first ? { text: `${T}${U.small}에서 1${U.big}(${U.per}${U.small})을 빼 보세요. ${T} − ${nEun(U.per)} 얼마일까요?`, eq: false, sums: false }
      : { text: `${U.per}${U.small}씩 묶고 남는 것이 '${U.askSmall}'이에요.`, eq: false, sums: true };
  }
}
function unitExplain(k: DayTask): string {
  const u = k.u!, U = UNITS[u], n = k.n, r = k.h, T = k.total;
  switch (k.form) {
    case 'one': return ONE_EXPLAIN[u];
    case 'days': return `${Array(n).fill(U.per).join(' + ')} = ${T} · ${U.per} × ${n} = ${T} → ${T}${U.small}`;
    case 'mix': return n === 1 ? `${U.per} + ${r} = ${T} → ${T}${U.small}` : `${U.per} × ${n} = ${U.per * n} · ${U.per * n} + ${r} = ${T} → ${T}${U.small}`;
    case 'toDays': return `${U.per} × ${n} = ${T} → ${n}${U.big}`;
    default: return `${U.per} × ${n} = ${U.per * n} · ${T} − ${U.per * n} = ${r} → ${n}${U.big} ${r}${U.small}`;
  }
}

// ---------------- 16~18단계: 달력 (요일 · 달의 날수 · 며칠 후·전 날짜 · 며칠이 지났나) ----------------
const FIST = '주먹을 쥐고 1월부터 세어 보세요. 손등의 볼록한 뼈는 31일, 오목한 곳은 30일이에요.';
function makeCal(kind: CkKind, tier: number, rnd: Rnd): CalTask {
  const base = { type: 'cal' as const, kind, step: CK_KIND[kind].step, tier, w0: 0, d0: 0, d1: 0, mo: 0, mo1: 0, n: 0, firstW: 0, len: 0 };
  if (kind === 'k2') {
    // 같은 달: d0일이 w0요일이면 d1일은? — 같은 요일은 7일마다
    const w0 = ri(rnd, 0, 6);
    let d0 = 1, d1 = 8;
    for (let i = 0; i < 300; i++) {
      if (tier <= 0) { d0 = ri(rnd, 1, 9); d1 = d0 + 7 * ri(rnd, 1, 3); }
      else if (tier === 1) { d0 = ri(rnd, 1, 9); d1 = d0 + 7 * ri(rnd, 1, 2) + pickOf(rnd, [1, 2, -1, -2, 3]); }
      else if (rnd() < 0.4) { d0 = ri(rnd, 15, 28); d1 = d0 - ri(rnd, 5, 20); }
      else { d0 = ri(rnd, 1, 9); d1 = d0 + ri(rnd, 5, 20); }
      if (d1 >= 1 && d1 <= 28 && Math.abs(d1 - d0) >= 5) break;
    }
    const ans = mod(w0 + d1 - d0, 7);
    const jump = '같은 요일은 7일마다 돌아와요. 7일씩 뛰고, 남은 날은 하루씩 세어 보세요.';
    const opts = opts4(rnd, WD[ans], [[(d1 - d0) % 7 !== 0 ? WD[w0] : null, `${d1}일은 ${d0}일에서 7일씩 뛴 날이 아니에요. 남은 날을 하루씩 세어 보세요.`]],
      [[WD[mod(ans + 1, 7)], '하루씩 다시 세어 보세요.'], [WD[mod(ans - 1, 7)], '하루씩 다시 세어 보세요.'], [WD[mod(ans + 2, 7)], jump], [WD[mod(ans - 2, 7)], jump]],
      () => [WD[ri(rnd, 0, 6)], jump]);
    return { ...base, form: 'wd', w0, d0, d1, n: d1 - d0, firstW: mod(w0 - (d0 - 1), 7), len: rnd() < 0.5 ? 30 : 31, opts, q: `이번 달 ${d0}일은 ${WD[w0]}이에요. 같은 달 ${d1}일은 무슨 요일일까요?` };
  }
  if (kind === 'k3') {
    // 오늘이 w0요일 → n일 후·전
    const w0 = ri(rnd, 0, 6);
    let n = tier <= 0 ? pickOf(rnd, [7, 14, 8, 9, 10]) : tier === 1 ? ri(rnd, 3, 13) : (rnd() < 0.4 ? -1 : 1) * ri(rnd, 5, 20);
    if (n === 0) n = 7;
    const ans = mod(w0 + n, 7), after = n > 0;
    const opts = opts4(rnd, WD[ans], [[n % 7 !== 0 ? WD[w0] : null, '7일이 지나야 같은 요일이 돌아와요.']],
      [[WD[mod(w0 - n, 7)], after ? "'후'는 날짜가 커지는 쪽으로 세어요." : "'전'은 날짜가 작아지는 쪽으로 세어요."], [WD[mod(ans + 1, 7)], '하루씩 다시 세어 보세요.'], [WD[mod(ans - 1, 7)], '하루씩 다시 세어 보세요.']],
      () => [WD[ri(rnd, 0, 6)], '7일씩 묶고, 남은 날을 하루씩 세어 보세요.']);
    return { ...base, form: 'wdN', w0, n, opts, q: `오늘은 ${WD[w0]}이에요. ${Math.abs(n)}일 ${after ? '후는' : '전은'} 무슨 요일일까요?` };
  }
  if (kind === 'n1') {
    // 달의 날수: 쉬운 판은 'N월은 며칠까지?', 그다음엔 '30일(31일)까지 있는 달은?'도 — 주먹 셈법
    const form: CalForm = tier <= 0 ? 'mlen' : pickOf(rnd, ['mlen', 'mlen', 'm30', 'm31'] as CalForm[]);
    if (form === 'mlen') {
      const mo = pickOf(rnd, [1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), len = monthDays(mo);
      const opts: CkOpt[] = [28, 29, 30, 31].map(x => (x === len ? { label: `${x}일`, ok: true } : { label: `${x}일`, ok: false, why: x < 30 ? '28일이나 29일까지 있는 달은 2월뿐이에요.' : FIST }));
      return { ...base, form, mo, len, firstW: firstWeekday(mo), opts, q: `${mo}월은 며칠까지 있을까요?` };
    }
    const want = form === 'm30' ? 30 : 31;
    const months = Array.from({ length: 12 }, (_x, i) => i + 1);
    const mo = pickOf(rnd, months.filter(m => monthDays(m) === want));
    const others = shuffled(rnd, months.filter(m => monthDays(m) !== want)).slice(0, 3);
    const opts: CkOpt[] = [{ label: `${mo}월`, ok: true }, ...others.map(m => ({ label: `${m}월`, ok: false, why: `${m}월은 ${monthDays(m)}일까지 있어요.` }))]
      .sort((a, b) => parseInt(a.label, 10) - parseInt(b.label, 10));
    return { ...base, form, mo, len: want, opts, q: `${want}일까지 있는 달은 어느 것일까요?` };
  }
  // n3 · q2: 몇 월 며칠에서 며칠 후·전 / 며칠이 지나면 — 2월과 해가 바뀌는 날은 안 냄
  const cross = tier >= 1;
  let mo = 5, d0 = 10, n = 5, t1 = 0, e = { mo: 5, d: 15 };
  for (let i = 0; i < 2000; i++) {
    const back = kind === 'n3' && tier >= 2 && rnd() < 0.6;
    mo = ri(rnd, 1, 12);
    const len = monthDays(mo);
    if (!cross) { d0 = ri(rnd, 2, len - 2); n = (back ? -1 : 1) * ri(rnd, 3, 14); }
    else if (!back) { d0 = len - ri(rnd, 0, 7); n = ri(rnd, len - d0 + 1, len - d0 + 12); }
    else { d0 = ri(rnd, 1, 7); n = -ri(rnd, d0, d0 + 12); }
    const t0 = dateT(mo, d0);
    t1 = t0 + n * 1440;
    e = dateOf(t1);
    if (t1 < 0 || t1 >= 365 * 1440 || mo === 2 || e.mo === 2) continue;
    if ((e.mo !== mo) !== cross) continue;
    if (Math.abs(e.mo - mo) > 1) continue;
    // 며칠이 지났나(q2): 정답 날수가 문제·힌트의 날짜(시작일·끝날·그 달 날수)와 같은 수면 헷갈려서 안 냄
    if (kind === 'q2' && [d0, e.d, len].includes(Math.abs(n))) continue;
    break;
  }
  const len = monthDays(mo);
  const lab = (t: number): string | null => { if (t < 0 || t >= 365 * 1440) return null; const x = dateOf(t); return x.mo === 2 ? null : `${x.mo}월 ${x.d}일`; };
  if (kind === 'n3') {
    const after = n > 0;
    const must: Cand[] = [], c: Cand[] = [];
    if (e.mo !== mo) {
      if (after) {
        must.push([`${mo}월 ${d0 + n - len}일`, `${len}일 다음 날은 다음 달 1일이에요. 달이 바뀌어요.`]);
        must.push(len === 30 && e.d === 1 ? [`${mo}월 31일`, `${mo}월은 30일까지 있어요. ${mo}월 31일은 없어요.`] : [lab(t1 + (len === 31 ? 1440 : -1440)), `${mo}월은 ${len}일까지 있어요.`]);
      } else {
        const plen = monthDays(e.mo);
        must.push([lab(t1 + (plen === 30 ? 1440 : -1440)), `${e.mo}월은 ${plen}일까지 있어요.`]);
      }
    }
    c.push([lab(t1 + 1440), '시작한 날은 세지 않아요. 다음 날부터 하루씩 세어 보세요.'], [lab(t1 - 1440), '하루씩 다시 세어 보세요.'],
      [lab(dateT(mo, d0) - n * 1440), after ? "'후'는 날짜가 커지는 쪽으로 세어요." : "'전'은 날짜가 작아지는 쪽으로 세어요."]);
    const opts = opts4(rnd, `${e.mo}월 ${e.d}일`, must, c, () => [lab(t1 + 1440 * pickOf(rnd, [2, -2, 3, -3, 7, -7])), '하루씩 다시 세어 보세요.'], [`${mo}월 ${d0}일`]);
    return { ...base, form: 'dshift', mo, d0, mo1: e.mo, d1: e.d, n, firstW: firstWeekday(mo), len, opts, q: `${mo}월 ${d0}일에서 ${Math.abs(n)}일 ${after ? '후는' : '전은'} 몇 월 며칠일까요?` };
  }
  // q2: mo월 d0일에서 며칠이 지나면 mo1월 d1일? (늘 앞으로)
  const N = Math.abs(n);
  const must: Cand[] = [], c: Cand[] = [];
  if (e.mo !== mo) {
    if (Math.abs(e.d - d0) > 0) must.push([`${Math.abs(e.d - d0)}일`, '달이 바뀌었어요. 그 달 마지막 날까지 며칠, 그다음 달 며칠인지 나눠서 세어 보세요.']);
    must.push([`${N + (len === 31 ? -1 : 1)}일`, `${mo}월은 ${len}일까지 있어요.`]);
  }
  c.push([`${N + 1}일`, '시작한 날은 세지 않아요. 다음 날부터 하루씩 세어요.'], [N > 1 ? `${N - 1}일` : null, '하루씩 다시 세어 보세요.']);
  const opts = opts4(rnd, `${N}일`, must, c, () => { const x = N + pickOf(rnd, [2, -2, 3, 7, -7]); return [x >= 1 ? `${x}일` : null, '하루씩 다시 세어 보세요.']; });
  return { ...base, form: 'dspan', mo, d0, mo1: e.mo, d1: e.d, n: N, firstW: firstWeekday(mo), len, opts, q: `${mo}월 ${d0}일에서 며칠이 지나면 ${e.mo}월 ${e.d}일이 될까요?` };
}
/** 달력 풀이 걸음: wd·wdN — 7일씩 뛰고 하루씩 / dshift·dspan — 하루씩 (달이 바뀌면 그 달 마지막 날에서 멈춤) / mlen·m30·m31 — 1월부터 차례로
 *  d: 날짜(wd) · 지난 날 수(wdN·dshift·dspan, 0부터) · 달(mlen·m30·m31) */
export interface CalStep { d: number; jump: number; mo?: number }
export function calPath(k: CalTask): CalStep[] {
  const out: CalStep[] = [];
  if (k.form === 'wd' || k.form === 'wdN') {
    const from = k.form === 'wd' ? k.d0 : 0, to = k.form === 'wd' ? k.d1 : k.n, sg = to > from ? 1 : -1;
    let cur = from;
    out.push({ d: cur, jump: 0 });
    while (cur !== to) { const j = Math.abs(to - cur) >= 7 ? 7 : 1; cur += sg * j; out.push({ d: cur, jump: j }); }
    return out;
  }
  if (k.form === 'mlen') { for (let m = 1; m <= k.mo; m++) out.push({ d: m, jump: 1 }); return out; }
  if (k.form === 'm30' || k.form === 'm31') { for (let m = 1; m <= 12; m++) out.push({ d: m, jump: 1 }); return out; }
  const t0 = dateT(k.mo, k.d0), N = Math.abs(k.n), sg = k.form === 'dshift' && k.n < 0 ? -1 : 1;
  for (let i = 0; i <= N; i++) { const x = dateOf(t0 + sg * i * 1440); out.push({ d: x.d, mo: x.mo, jump: i ? 1 : 0 }); }
  return out;
}
export function calHint(k: CalTask): string {
  switch (k.form) {
    case 'wd': return `같은 요일은 7일마다 돌아와요. ${k.d0}일에서 7일씩 뛰어 보고, 남은 날은 하루씩 세어 보세요.`;
    case 'wdN': return `7일이 지나면 같은 요일이 돌아와요. ${Math.abs(k.n)}일 안에 7일이 몇 번 들어가고, 며칠이 남을까요?`;
    case 'mlen': case 'm30': case 'm31': return `${FIST} (2월은 28일)`;
    case 'dshift': {
      if (k.mo1 === k.mo) return `${k.d0}일에서 하루씩 ${Math.abs(k.n)}번 ${k.n > 0 ? '앞으로' : '거꾸로'} 세어 보세요. 1주일씩 뛰면 빨라요.`;
      if (k.n > 0) return `${k.mo}월은 ${k.len}일까지 있어요. 먼저 ${k.len}일까지 며칠인지 세고, 남은 날을 다음 달 1일부터 세어 보세요.`;
      return `${k.mo1}월은 ${monthDays(k.mo1)}일까지 있어요. 먼저 ${k.mo}월 1일까지 며칠인지 세고, 남은 날을 전 달 끝에서부터 거꾸로 세어 보세요.`;
    }
    default: return k.mo1 === k.mo ? `${k.d0}일 다음 날부터 하루씩 세어 보세요. 1주일씩 뛰면 빨라요.`
      : `${k.mo}월은 ${k.len}일까지 있어요. ${k.len}일까지 며칠, 그다음 ${k.d1}일까지 며칠인지 나눠서 세어 보세요.`;
  }
}
export function calExplain(k: CalTask): string {
  switch (k.form) {
    case 'wd': return calPath(k).map(s => `${s.d}일 ${WD[mod(k.w0 + s.d - k.d0, 7)]}`).join(' → ');
    case 'wdN': {
      const N = Math.abs(k.n), q = Math.floor(N / 7), r = N % 7, ans = WD[mod(k.w0 + k.n, 7)];
      const dir = k.n > 0 ? '후' : '전';
      if (!r) return `${N}일 = 7일 × ${q} → 같은 요일 ${ans}`;
      return q ? `${N}일 = 7일 × ${q} + ${r}일 → ${WD[k.w0]}에서 ${r}일 ${dir} → ${ans}` : `${WD[k.w0]}에서 ${r}일 ${dir} → ${ans}`;
    }
    case 'mlen': return `${k.mo}월은 주먹의 ${k.len === 31 ? '볼록한 곳' : '오목한 곳'} → ${k.len}일`;
    case 'm30': return '30일까지 있는 달: 4월, 6월, 9월, 11월 (2월은 28일)';
    case 'm31': return '31일까지 있는 달: 1월, 3월, 5월, 7월, 8월, 10월, 12월';
    case 'dshift': {
      const N = Math.abs(k.n), after = k.n > 0;
      if (k.mo1 === k.mo) return `${k.d0} ${after ? '+' : '−'} ${N} = ${k.d1} → ${k.mo1}월 ${k.d1}일`;
      if (after) { const a = k.len - k.d0; return `${k.mo}월 ${k.d0}일 → ${k.mo}월 ${k.len}일 (${a}일) → ${k.mo1}월 ${k.d1}일 (${N - a}일 더) · ${a} + ${N - a} = ${N}`; }
      const a = k.d0 - 1;
      return `${k.mo}월 ${k.d0}일 → ${k.mo}월 1일 (${a}일) → ${k.mo1}월 ${k.d1}일 (${N - a}일 더 거꾸로) · ${a} + ${N - a} = ${N}`;
    }
    default: {
      if (k.mo1 === k.mo) return `${k.d1} − ${k.d0} = ${k.n} → ${k.n}일`;
      const a = k.len - k.d0;
      return `${k.mo}월 ${k.len}일까지 ${a}일 · ${k.mo1}월 ${k.d1}일까지 ${k.d1}일 · ${a} + ${k.d1} = ${k.n} → ${k.n}일`;
    }
  }
}
