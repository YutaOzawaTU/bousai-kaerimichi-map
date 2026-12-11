import { useEffect, useMemo, useRef, useState } from 'react';
import {
  MapLibreDesign,
  MapLibreMapView2D,
  useMapLibreViewState,
} from '@mapconductor/react-for-maplibre';
import {
  ColorDefaultIcon,
  createGeoPoint,
  createMapCameraPosition,
  createMarkerState,
} from '@mapconductor/js-sdk-core';
import { Markers, Polyline } from '@mapconductor/js-sdk-react';
import 'maplibre-gl/dist/maplibre-gl.css';

// 中学校の授業デモ：地震が起きたときの帰り道を考えよう
// 玉川大学から自宅方面へ徒歩帰宅、全長約7.5km
// 想定：南海トラフ巨大地震 M9.0、町田では震度5強の長い揺れ
const ROUTE: [number, number][] = [
/*__ROUTE__*/
];
const TOTAL_SEC = 110;

const CAPTIONS: [number, string][] = [
  [0, '17:40 授業終了。玉川大学を出て、玉川学園前駅へ。'],
  [8, '⚠️ 緊急地震速報。南海トラフで巨大地震。'],
  [11, '震度5強、長く大きく揺れる。まず身を守る。'],
  [25, '揺れが収まった。'],
  [30, '建物のそばを歩いている。'],
  [35, '玉川学園前駅。小田急線は運転見合わせ。'],
  [40, '電車は当分動かないようだ。'],
  [48, '歩いて帰ることにした。'],
  [56, '狭い道とブロック塀のそばを通る。'],
  [62, '恩田川の橋に来た。'],
  [68, '信号が消えた交差点に来た。'],
  [74, '町田駅周辺。帰宅困難者で混雑している。'],
  [80, '人の流れが速くなってきた。'],
  [86, '日が暮れて、暗くなってきた。'],
  [98, '境川を越えて神奈川県へ。あと少し。'],
  [103, '自宅が近づいてきた。'],
  [107, '19:35 自宅方面に到着。お疲れさまでした。'],
];

type Quiz = {
  time: number;
  question: string;
  choices: string[];
  answer: number;
  explanation: string;
};
const QUIZZES: Quiz[] = [
  {
    time: 25,
    question: '揺れが収まった。最初に確認することは？',
    choices: ['自分のけがと周りの安全', '電車の時刻表', 'SNSの投稿', 'コンビニの営業時間'],
    answer: 0,
    explanation: 'まず自分のけがと、倒れそうな物・火の元など周りの安全を確認します。余震にも注意。',
  },
  {
    time: 30,
    question: '建物のそばで特に危ないのは？',
    choices: ['自動販売機の前', 'ガラスや看板の下', '街路樹のそば', '郵便ポストの横'],
    answer: 1,
    explanation: '窓ガラスや看板、エアコンの室外機などが落ちてきます。建物から離れて歩きましょう。',
  },
  {
    time: 40,
    question: '電車が止まったら、どうやって帰る？',
    choices: ['線路を歩く', '駅でずっと待つ', '安全な道を選んで歩く', '知らない人の車に乗る'],
    answer: 2,
    explanation: '線路への立ち入りは危険で禁止です。家族に連絡し、安全なルートで歩くか、無理なら避難所へ。',
  },
  {
    time: 56,
    question: '狭い道で倒れてきそうなものは？',
    choices: ['ブロック塀', '道路に描かれた白線', 'マンホールのふた', '公園の芝生'],
    answer: 0,
    explanation: '古いブロック塀は地震で倒れやすく、過去の地震でも犠牲者が出ました。塀から離れて通りましょう。',
  },
  {
    time: 62,
    question: '橋を渡るとき気をつけることは？',
    choices: ['走って一気に渡る', '欄干に寄って景色を見る', '橋の真ん中で止まる', '余震と橋の損傷に注意して渡る'],
    answer: 3,
    explanation: '余震で揺れることがあります。橋にひびや段差がないか見て、落ち着いて渡りましょう。',
  },
  {
    time: 68,
    question: '信号が消えた交差点はどう渡る？',
    choices: ['車が来ないと思って渡る', '左右をよく見て、車と目を合わせて渡る', 'スマホを見ながら渡る', '横断歩道以外を渡る'],
    answer: 1,
    explanation: '停電で信号が消えると車も混乱します。左右確認とアイコンタクトで、安全を確かめて渡りましょう。',
  },
  {
    time: 80,
    question: '人が多い場所で気をつけることは？',
    choices: ['人を押しのけて進む', '流れに逆らって歩く', '押されないよう壁際や端を歩く', '走ってすり抜ける'],
    answer: 2,
    explanation: '群衆の中で転ぶと危険です。流れに合わせ、端の方を落ち着いて歩きましょう。',
  },
  {
    time: 86,
    question: '暗くなったら何が一番困る？',
    choices: ['足元の段差や割れたガラスが見えない', '星が見えない', '写真が撮れない', 'お店が閉まる'],
    answer: 0,
    explanation: '暗いと段差、ガラスの破片、倒れた物に気づけません。スマホのライトなどで足元を照らしましょう。',
  },
  {
    time: 103,
    question: '家に着いたら、まず何を確認する？',
    choices: ['テレビをつける', 'ガスの元栓と火の元、家族の安否', 'お風呂に入る', 'すぐに寝る'],
    answer: 1,
    explanation: 'ガス漏れや火災の危険がないか確認し、家族の安否を確かめます。余震にも備えましょう。',
  },
];
const QUESTION_TIMES = QUIZZES.map((q) => q.time);

function routeProgress(sec: number): number {
  if (sec < 10) return (sec / 10) * 0.03;
  if (sec < 40) return 0.03 + (Math.max(0, sec - 32) / 8) * 0.02;
  if (sec < 107) return 0.05 + ((sec - 40) / 67) * 0.95;
  return 1;
}

function pointAt(progress: number): [number, number] {
  const f = Math.max(0, Math.min(1, progress)) * (ROUTE.length - 1);
  const i = Math.min(ROUTE.length - 2, Math.floor(f));
  const t = f - i;
  return [
    ROUTE[i][0] + (ROUTE[i + 1][0] - ROUTE[i][0]) * t,
    ROUTE[i][1] + (ROUTE[i + 1][1] - ROUTE[i][1]) * t,
  ];
}

function clockText(sec: number): string {
  const start = 17 * 60 + 40;
  const mins = start + Math.round((sec / TOTAL_SEC) * 115);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}:${String(m).padStart(2, '0')}`;
}

export default function App() {
  const [sec, setSec] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [pausedQuestion, setPausedQuestion] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [started, setStarted] = useState(false);
  const shownRef = useRef<Set<number>>(new Set());
  // Googleマップのナビのように、視点は固定して地図が滑らかに回る
  const smoothRef = useRef({ lat: ROUTE[0][0], lng: ROUTE[0][1], bearing: -140 });
  const state = useMapLibreViewState({
    mapDesignType: MapLibreDesign.OsmBrightJa,
    cameraPosition: createMapCameraPosition({
      position: createGeoPoint({ latitude: ROUTE[0][0], longitude: ROUTE[0][1] }),
      zoom: 18.2,
      tilt: 62,
      bearing: -140,
    }),
  });

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setSec((s) => {
        const next = s + 0.1 * speed;
        const q = QUESTION_TIMES.find(
          (t) => s < t && next >= t && !shownRef.current.has(t),
        );
        if (q !== undefined) {
          shownRef.current.add(q);
          setPlaying(false);
          setPicked(null);
          setPausedQuestion(true);
          return q;
        }
        if (next >= TOTAL_SEC) {
          setPlaying(false);
          return TOTAL_SEC;
        }
        return next;
      });
    }, 100);
    return () => clearInterval(id);
  }, [playing, speed]);

  const progress = routeProgress(sec);
  const [lat, lng] = pointAt(progress);
  const [aheadLat, aheadLng] = pointAt(progress + 0.012);
  const dLat = aheadLat - lat;
  const dLng = (aheadLng - lng) * Math.cos((lat * Math.PI) / 180);
  const targetBearing = -(((Math.atan2(dLng, dLat) * 180) / Math.PI + 360) % 360);
  const shaking = sec >= 11 && sec < 25;
  const eew = sec >= 8 && sec < 25;

  useEffect(() => {
    const sm = smoothRef.current;
    sm.lat += (lat - sm.lat) * 0.35;
    sm.lng += (lng - sm.lng) * 0.35;
    let diff = targetBearing - sm.bearing;
    while (diff > 180) diff -= 360;
    while (diff < -180) diff += 360;
    sm.bearing += diff * 0.12;
    const bob = Math.sin(sec * 6) * 0.05;
    state.moveCameraTo(
      createMapCameraPosition({
        position: createGeoPoint({ latitude: sm.lat, longitude: sm.lng }),
        zoom: 18.2 + bob,
        tilt: 62,
        bearing: sm.bearing,
      }),
      220,
    );
  }, [sec]);

  const routePoints = useMemo(
    () => ROUTE.map(([la, ln]) => createGeoPoint({ latitude: la, longitude: ln })),
    [],
  );

  const currentQuiz =
    QUIZZES.find((q) => q.time === sec) ??
    [...QUIZZES].reverse().find((q) => sec >= q.time);
  const caption = [...CAPTIONS].reverse().find(([t]) => sec >= t)?.[1] ?? '';
  const remainKm = (7.45 * (1 - progress)).toFixed(1);
  const dusk = Math.max(0, Math.min(0.58, (sec - 55) / 95));

  return (
    <div className={shaking ? 'shake' : ''} style={{ position: 'relative', height: '100%' }}>
      <style>{`
        @keyframes shakeAnim {
          0%, 100% { transform: translate(0, 0) rotate(0deg); }
          20% { transform: translate(-9px, 4px) rotate(-0.6deg); }
          40% { transform: translate(8px, -5px) rotate(0.5deg); }
          60% { transform: translate(-6px, -4px) rotate(-0.4deg); }
          80% { transform: translate(6px, 5px) rotate(0.4deg); }
        }
        .shake { animation: shakeAnim 0.4s infinite; }
      `}</style>
      <MapLibreMapView2D state={state}>
        <Polyline points={routePoints} strokeColor="rgba(22,163,74,0.85)" strokeWidth={6} geodesic />
        <Markers
          states={[
            createMarkerState({
              id: 'walker',
              position: createGeoPoint({ latitude: lat, longitude: lng }),
              icon: new ColorDefaultIcon({ fillColor: '#16a34a', label: '🚶' }),
            }),
          ]}
        />
      </MapLibreMapView2D>

      <div
        style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          background: `linear-gradient(rgba(30,20,60,${dusk}), rgba(80,40,20,${dusk * 0.7}))`,
        }}
      />
      <div
        style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          boxShadow: 'inset 0 0 120px rgba(0,0,0,0.4)',
        }}
      />

      {eew && (
        <div
          style={{
            position: 'absolute', top: 0, left: 0, right: 0,
            padding: '10px 16px', background: '#b91c1c', color: '#fff',
            fontWeight: 'bold', fontSize: 16, textAlign: 'center',
          }}
        >
          ⚠️ 緊急地震速報（警報）南海トラフ巨大地震
        </div>
      )}

      <div
        style={{
          position: 'absolute', top: eew ? 52 : 12, left: 12,
          padding: '8px 12px', borderRadius: 10,
          background: 'rgba(0,0,0,0.55)', color: '#fff',
          fontSize: 13, lineHeight: 1.6,
        }}
      >
        <div style={{ fontSize: 20, fontWeight: 'bold' }}>{clockText(sec)}</div>
        <div>残り約{remainKm}km ／ 徒歩帰宅中</div>
      </div>

      <div
        style={{
          position: 'absolute', top: eew ? 52 : 12, right: 12,
          padding: '8px 12px', borderRadius: 10,
          background: 'rgba(22,101,52,0.85)', color: '#fff',
          fontSize: 12, lineHeight: 1.5, textAlign: 'right',
        }}
      >
        地震が起きたときの帰り道を考えよう
        <br />
        玉川大学 → 自宅方面（約7.5km）
      </div>

      <div
        style={{
          position: 'absolute', left: 12, right: 12, bottom: 64,
          padding: '10px 14px', borderRadius: 10,
          background: 'rgba(0,0,0,0.62)',
          color: '#fff', fontSize: 16, textAlign: 'center',
        }}
      >
        {caption}
      </div>

      {!started && (
        <div
          style={{
            position: 'absolute', left: '50%', top: '42%',
            transform: 'translate(-50%, -50%)',
            padding: '22px 30px', borderRadius: 18,
            background: 'rgba(146,64,14,0.95)', color: '#fff',
            textAlign: 'center', maxWidth: '88%',
            boxShadow: '0 12px 40px rgba(0,0,0,0.45)',
          }}
        >
          <div style={{ fontSize: 14, opacity: 0.9 }}>みんなで考えよう</div>
          <div style={{ fontSize: 26, fontWeight: 'bold', margin: '8px 0', lineHeight: 1.4 }}>
            地震が起きたときの
            <br />
            帰り道を考えよう
          </div>
          <div style={{ fontSize: 14, lineHeight: 1.7 }}>
            玉川大学から自宅方面まで、約7.5kmを歩いて帰ります。
            <br />
            途中でクイズが出るので、4択から答えてください。
          </div>
          <button
            onClick={() => {
              setStarted(true);
              setPlaying(true);
            }}
            style={{
              marginTop: 16, padding: '10px 34px', borderRadius: 999,
              border: 'none', background: '#fff', color: '#92400e',
              fontWeight: 'bold', fontSize: 17, cursor: 'pointer',
            }}
          >
            再生 ▶
          </button>
        </div>
      )}

      {pausedQuestion && currentQuiz && (
        <div
          style={{
            position: 'absolute', left: '50%', top: '46%',
            transform: 'translate(-50%, -50%)',
            padding: '18px 22px', borderRadius: 16,
            background: 'rgba(255,255,255,0.97)', color: '#1f2937',
            width: 'min(520px, 90%)',
            boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
          }}
        >
          <div style={{ fontSize: 12, color: '#92400e', fontWeight: 'bold' }}>
            クイズ ／ 正解数 {score} 問
          </div>
          <div style={{ fontSize: 20, fontWeight: 'bold', margin: '6px 0 14px' }}>
            {currentQuiz.question}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {currentQuiz.choices.map((choice, i) => {
              const isAnswer = i === currentQuiz.answer;
              const isPicked = picked === i;
              const bg =
                picked === null ? '#f3f4f6' : isAnswer ? '#bbf7d0' : isPicked ? '#fecaca' : '#f3f4f6';
              return (
                <button
                  key={i}
                  disabled={picked !== null}
                  onClick={() => {
                    setPicked(i);
                    if (isAnswer) setScore((v) => v + 1);
                  }}
                  style={{
                    padding: '12px 10px', borderRadius: 12,
                    border: '2px solid #d1d5db', background: bg,
                    fontSize: 15, cursor: 'pointer', textAlign: 'left',
                  }}
                >
                  {'ABCD'[i]}. {choice}
                </button>
              );
            })}
          </div>
          {picked !== null && (
            <div style={{ marginTop: 14 }}>
              <div
                style={{
                  fontSize: 30, fontWeight: 'bold',
                  color: picked === currentQuiz.answer ? '#16a34a' : '#dc2626',
                }}
              >
                {picked === currentQuiz.answer ? '○ 正解！' : '✖ 残念…'}
              </div>
              <div style={{ fontSize: 14, lineHeight: 1.7, margin: '6px 0 14px' }}>
                {currentQuiz.explanation}
              </div>
              <button
                onClick={() => {
                  setPausedQuestion(false);
                  setPlaying(true);
                }}
                style={{
                  padding: '9px 28px', borderRadius: 999, border: 'none',
                  background: '#16a34a', color: '#fff', fontWeight: 'bold',
                  fontSize: 16, cursor: 'pointer',
                }}
              >
                つづける ▶
              </button>
            </div>
          )}
        </div>
      )}

      <div
        style={{
          position: 'absolute', left: 12, right: 12, bottom: 12,
          display: 'flex', gap: 8, alignItems: 'center',
          padding: '8px 12px', borderRadius: 999,
          background: 'rgba(255,255,255,0.94)',
        }}
      >
        <button
          onClick={() => {
            if (sec >= TOTAL_SEC) {
              setSec(0);
              shownRef.current.clear();
              setScore(0);
            }
            setPausedQuestion(false);
            setStarted(true);
            setPlaying(!playing);
          }}
          style={{
            padding: '6px 16px', borderRadius: 999, border: 'none',
            background: '#16a34a', color: '#fff', fontWeight: 'bold',
            cursor: 'pointer',
          }}
        >
          {playing ? '一時停止' : sec >= TOTAL_SEC ? 'もう一度' : '再生'}
        </button>
        <input
          type="range" min={0} max={TOTAL_SEC} step={0.1} value={sec}
          onChange={(e) => setSec(Number(e.target.value))}
          style={{ flex: 1 }}
        />
        <button
          onClick={() => setSpeed(speed >= 4 ? 1 : speed * 2)}
          style={{
            padding: '6px 10px', borderRadius: 999,
            border: '1px solid #d0d7de', background: '#fff', cursor: 'pointer',
          }}
        >
          {speed}x
        </button>
      </div>
    </div>
  );
}
