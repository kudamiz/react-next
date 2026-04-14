# Next.js 챗봇 + React 앱 통합 매뉴얼
## iframe + postMessage 방식

---

## 목차
1. [전체 아키텍처](#1-전체-아키텍처)
2. [작동 원리](#2-작동-원리)
3. [postMessage 프로토콜](#3-postmessage-프로토콜)
4. [React 앱에 추가할 코드](#4-react-앱에-추가할-코드)
5. [Next.js 챗봇에 추가할 코드](#5-nextjs-챗봇에-추가할-코드)
6. [챗봇-모달-챗봇 왕복 구조 (단계별 독립 실행)](#6-챗봇-모달-챗봇-왕복-구조-단계별-독립-실행)
7. [다중 서버(Docker) 환경 적용 가이드](#7-다중-서버docker-환경-적용-가이드)
8. [실제 프로젝트 적용 체크리스트](#8-실제-프로젝트-적용-체크리스트)

---

## 1. 전체 아키텍처

```
┌─────────────────────────────────────────────────────┐
│  Next.js 챗봇 (예: chat.company.com)                 │
│                                                     │
│  ┌──────────────────┐   ┌────────────────────────┐  │
│  │  채팅 UI          │   │  iframe                │  │
│  │                  │   │  src="react-app-url"   │  │
│  │  🤖: 파일 확인해요 │   │  ┌──────────────────┐ │  │
│  │  👤: 확인했어요   │   │  │  React 앱         │ │  │
│  │  🤖: 분석 완료!  │   │  │  (기존 코드 그대로) │ │  │
│  │                  │   │  │  [모달 1]          │ │  │
│  └──────────────────┘   │  │  [모달 2]          │ │  │
│                         │  │  [모달 3]          │ │  │
│                         │  └──────────────────┘ │  │
│                         └────────────────────────┘  │
└─────────────────────────────────────────────────────┘
           ↕ postMessage (양방향)
┌─────────────────────────────────────────────────────┐
│  FastAPI 백엔드 (예: api.company.com)                 │
│  (React 앱이 직접 호출, 챗봇과 무관)                  │
└─────────────────────────────────────────────────────┘
```

### 핵심 개념
- **iframe**: 브라우저 안에 독립된 브라우저를 띄우는 HTML 요소
- **postMessage**: 다른 출처(origin)의 창 간에 안전하게 데이터를 주고받는 브라우저 표준 API
- React 앱은 **그 자체로 완전히 독립** 실행 — 기존 코드 수정 최소화

---

## 2. 작동 원리

```
[순서]

1. 챗봇에서 사용자가 파일 첨부 + "처리해줘" 입력
           │
2. 챗봇이 iframe을 열고 React 앱 로드
   (iframe src="https://react-app-url.com")
           │
3. React 앱이 준비되면 챗봇에 신호 전송
   React → 챗봇: postMessage({ type: 'REACT_APP_READY' })
           │
4. 챗봇이 파일을 React 앱에 전달
   챗봇 → React: postMessage({ type: 'INIT_EXCEL', file: File })
           │
5. React 앱이 기존 워크플로우 실행
   (분석 → 모달1 → 모달2 → 처리 → 모달3)
           │
6. 각 단계마다 챗봇에 이벤트 전송
   React → 챗봇: postMessage({ type: 'MODAL_1_OPEN' })
   React → 챗봇: postMessage({ type: 'MODAL_2_OPEN', columns: {...} })
   React → 챗봇: postMessage({ type: 'MODAL_3_OPEN' })
           │
7. 챗봇이 각 이벤트를 받아 대화 메시지로 안내
```

### 왜 이 방식인가?

| 방식 | React 코드 변경 | 복잡도 | 추천 여부 |
|------|----------------|--------|----------|
| **iframe + postMessage** | 최소 (30~50줄 추가) | 낮음 | ✅ 추천 |
| Module Federation | 중간 (빌드 설정 변경) | 높음 | ⚠️ |
| React 코드 직접 이전 | 많음 (전체 이전) | 매우 높음 | ❌ |

---

## 3. postMessage 프로토콜

### 챗봇 → React 앱

| 메시지 타입 | 데이터 | 시점 |
|------------|--------|------|
| `INIT_EXCEL` | `{ file: File }` | React 앱 준비 완료 후 |

### React 앱 → 챗봇

| 메시지 타입 | 데이터 | 시점 |
|------------|--------|------|
| `REACT_APP_READY` | 없음 | 앱 마운트 직후 |
| `MODAL_1_OPEN` | 없음 | 1단계 모달이 열릴 때 |
| `MODAL_2_OPEN` | `{ columns: ColumnMapping }` | 2단계 모달이 열릴 때 |
| `MODAL_3_OPEN` | 없음 | 처리 완료 모달이 열릴 때 |

> **모달이 더 많거나 다른 이름이라면?**
> 메시지 타입을 자유롭게 정의하면 됩니다.
> 예: `MODAL_UPLOAD_OPEN`, `MODAL_REVIEW_OPEN`, `MODAL_RESULT_OPEN`

---

## 4. React 앱에 추가할 코드

기존 React 앱의 **`App.tsx` (최상단 컴포넌트)에만** 아래 코드를 추가합니다.
나머지 파일(모달, 컴포넌트, API 호출 등)은 **일절 수정하지 않습니다.**

### 4-1. iframe 감지 + 메시지 수신 (useEffect 1개 추가)

```typescript
// App.tsx 상단에 추가
const isEmbedded = window.self !== window.top;  // iframe 안인지 감지

function sendToParent(data: object) {
  if (isEmbedded) window.parent.postMessage(data, '*');
  // 운영환경: '*' 대신 'https://chatbot.company.com' 으로 교체
}
```

```typescript
// App 컴포넌트 안에 추가
const readySent = useRef(false);

useEffect(() => {
  if (!isEmbedded) return;

  function handleMessage(e: MessageEvent) {
    if (e.data?.type === 'INIT_EXCEL' && e.data.file instanceof File) {
      // 챗봇으로부터 파일을 받아 기존 플로우 시작
      startWithFile(e.data.file);  // ← 기존 함수 이름으로 교체
    }
  }

  window.addEventListener('message', handleMessage);

  // 준비 완료 신호 (StrictMode 이중실행 방지용 ref)
  if (!readySent.current) {
    readySent.current = true;
    sendToParent({ type: 'REACT_APP_READY' });
  }

  return () => window.removeEventListener('message', handleMessage);
}, [startWithFile]);
```

### 4-2. 단계 변화 감지 → 챗봇에 알림 (useEffect 1개 추가)

```typescript
// 현재 step을 추적하는 ref
const prevStep = useRef(step);

useEffect(() => {
  if (!isEmbedded || step === prevStep.current) return;
  prevStep.current = step;

  // ↓ 각 프로젝트의 모달 단계에 맞게 수정
  if (step === 'modal1') {
    sendToParent({ type: 'MODAL_1_OPEN' });
  }
  if (step === 'modal2') {
    sendToParent({ type: 'MODAL_2_OPEN', columns: currentColumns });
  }
  if (step === 'modal3') {
    sendToParent({ type: 'MODAL_3_OPEN' });
  }
}, [step]);
```

### 4-3. embedded 모드 UI 분기 (선택사항)

```tsx
// embedded일 때는 파일 업로드 UI 대신 대기 화면 표시
{isEmbedded && step === 'idle' && (
  <div>파일을 가져오는 중...</div>
)}
{!isEmbedded && step === 'idle' && (
  <FileUploadComponent />  // 기존 업로드 UI
)}
```

---

## 5. Next.js 챗봇에 추가할 코드

### 5-1. EmbeddedReactModal 컴포넌트 (신규 파일)

```typescript
// components/EmbeddedReactModal.tsx
'use client';

import { useEffect, useRef } from 'react';

const REACT_APP_URL = process.env.NEXT_PUBLIC_REACT_APP_URL ?? 'http://localhost:3001';

export type ReactAppEvent =
  | { type: 'REACT_APP_READY' }
  | { type: 'MODAL_1_OPEN' }
  | { type: 'MODAL_2_OPEN'; columns: ColumnMapping }
  | { type: 'MODAL_3_OPEN' };

interface Props {
  file: File;
  onEvent: (event: ReactAppEvent) => void;
  onClose: () => void;
}

export function EmbeddedReactModal({ file, onEvent, onClose }: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    function handleMessage(e: MessageEvent) {
      const data = e.data as ReactAppEvent;
      if (!data?.type) return;

      if (data.type === 'REACT_APP_READY') {
        // 준비 완료 → 파일 전달
        iframeRef.current?.contentWindow?.postMessage(
          { type: 'INIT_EXCEL', file },
          REACT_APP_URL
        );
      }

      onEvent(data);  // 모든 이벤트를 상위(챗봇 페이지)로 전달
    }

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [file, onEvent]);

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 50 }}>
      <div style={{ /* 모달 스타일 */ }}>
        <button onClick={onClose}>닫기</button>
        <iframe
          ref={iframeRef}
          src={REACT_APP_URL}
          style={{ width: '100%', height: 400, border: 'none' }}
        />
      </div>
    </div>
  );
}
```

### 5-2. 챗봇 페이지에서 이벤트 처리

```typescript
// app/page.tsx
const handleReactEvent = useCallback((event: ReactAppEvent) => {
  switch (event.type) {
    case 'MODAL_1_OPEN':
      addMessage('📂 파일 확인 창이 열렸어요. 내용을 확인하고 다음을 눌러주세요.');
      break;

    case 'MODAL_2_OPEN':
      addMessage(
        `🗂️ 컬럼 분석 완료!\n` +
        `• 질문: ${event.columns.questionCol}\n` +
        `• 답변: ${event.columns.answerCol}\n` +
        `확인 후 처리를 시작해주세요.`
      );
      break;

    case 'MODAL_3_OPEN':
      addMessage('✅ 처리 완료! 다운로드 버튼을 눌러주세요.');
      setActiveFile(null);  // 모달 닫기
      break;
  }
}, []);

// JSX에서 사용
{activeFile && (
  <EmbeddedReactModal
    file={activeFile}
    onEvent={handleReactEvent}
    onClose={() => setActiveFile(null)}
  />
)}
```

---

## 6. 챗봇-모달-챗봇 왕복 구조 (단계별 독립 실행)

모달을 하나의 iframe 안에서 연속 실행하는 것이 아니라, **각 단계마다 iframe을 독립적으로 열고 닫으며** 그 사이에 챗봇 대화를 끼워넣는 방식입니다.

### 왜 이 방식인가?

| 방식 | 특징 |
|------|------|
| iframe 1개에 모달 N개 연속 | 단순하지만 단계 사이에 챗봇 입력 불가 |
| **단계별 독립 iframe** | 단계 사이에 사용자 입력 수집 가능, 더 자연스러운 대화 |

### 전체 흐름

```
사용자: [파일 첨부] "처리해줘"
챗봇:  "파일 받았어요. 1단계 확인 창이 열립니다"
        ↓ iframe 열림 (1단계)
        모달 1: 파일 확인
        사용자: "확인" 클릭
        ↓ STAGE_1_DONE 전송 → iframe 닫힘
챗봇:  "어떤 방식으로 처리할까요? ① 자동 ② 수동"
사용자: "자동으로 해줘"  ← 채팅창에서 직접 타이핑
챗봇:  "자동으로 진행! 컬럼 확인 창이 열립니다"
        ↓ iframe 열림 (2단계, '자동' 옵션 전달)
        모달 2: 컬럼 구조 확인
        사용자: "확인" 클릭
        ↓ STAGE_2_DONE { columns } 전송 → iframe 닫힘
챗봇:  "이 구조로 처리를 시작할까요? (네/아니오)"
사용자: "네"  ← 채팅창에서 직접 타이핑
챗봇:  "처리 시작! 완료 후 다운로드해주세요"
        ↓ iframe 열림 (3단계, columns 전달)
        모달 3: 처리 완료 + 다운로드
        ↓ STAGE_3_DONE 전송
챗봇:  "✅ 완료! 다운로드 후 창을 닫아주세요"
```

### 핵심 1: 챗봇의 상태 머신 (flowState)

각 단계 사이에 챗봇이 어떤 상태인지 추적합니다.

```typescript
// app/page.tsx
type ChatFlowState =
  | 'idle'          // 시작 전
  | 'stage1'        // [iframe 열림] 1단계 실행 중
  | 'ask_method'    // [챗봇 대기] "어떤 방식으로?" 입력 기다리는 중
  | 'stage2'        // [iframe 열림] 2단계 실행 중
  | 'ask_confirm'   // [챗봇 대기] "시작할까요?" 입력 기다리는 중
  | 'stage3'        // [iframe 열림] 3단계 실행 중
  | 'done';

const [flowState, setFlowState] = useState<ChatFlowState>('idle');
const [flowCtx, setFlowCtx] = useState<{
  file?: File;
  userChoice?: string;   // ask_method 에서 수집
  columns?: ColumnMapping; // stage2 완료 후 수집
}>({});
```

### 핵심 2: 단계 완료 처리

각 단계가 끝날 때 iframe을 닫고 다음 질문을 던집니다.

```typescript
function handleStageDone(result: StageDoneResult) {

  if (result.type === 'STAGE_1_DONE') {
    setFlowState('ask_method');        // iframe 닫힘 (iframeStage → null)
    addMessage(
      '어떤 방식으로 처리할까요?\n' +
      '① 자동 감지\n② 수동 설정\n\n번호 또는 이름을 입력해주세요.'
    );
  }

  if (result.type === 'STAGE_2_DONE') {
    setFlowCtx(prev => ({ ...prev, columns: result.columns }));
    setFlowState('ask_confirm');       // iframe 닫힘
    addMessage(`컬럼 확인 완료!\n처리를 시작할까요? (네/아니오)`);
  }

  if (result.type === 'STAGE_3_DONE') {
    setFlowState('done');              // iframe 유지 (다운로드 가능)
    addMessage('✅ 처리 완료! 다운로드 후 창을 닫아주세요.');
  }
}
```

### 핵심 3: 단계 사이 사용자 입력 처리

`handleSend` 안에서 현재 `flowState`에 따라 분기합니다.

```typescript
function handleSend(text: string, file?: File) {

  // ── 일반 시작 요청
  if (flowState === 'idle' && file) {
    setFlowCtx({ file });
    setFlowState('stage1');   // → iframe 열림
    addMessage('1단계 창이 열립니다 📂');
    return;
  }

  // ── 단계 사이 입력 1: 처리 방식
  if (flowState === 'ask_method') {
    const choice = /자동|1/i.test(text) ? '자동 감지' : '수동 설정';
    setFlowCtx(prev => ({ ...prev, userChoice: choice }));
    setFlowState('stage2');   // → iframe 열림 (choice 전달됨)
    addMessage(`"${choice}"으로 진행! 2단계 창이 열립니다 🗂️`);
    return;
  }

  // ── 단계 사이 입력 2: 최종 확인
  if (flowState === 'ask_confirm') {
    if (/네|응|yes|ok/i.test(text)) {
      setFlowState('stage3'); // → iframe 열림 (columns 전달됨)
      addMessage('처리 시작! 3단계 창이 열립니다 ⚙️');
    } else {
      setFlowState('idle');
      addMessage('취소됐습니다. 다시 시작하려면 파일을 첨부해주세요.');
    }
    return;
  }
}
```

### 핵심 4: 다음 단계 iframe에 컨텍스트 전달

이전 단계에서 수집한 데이터를 다음 단계 iframe으로 넘깁니다.

```typescript
// EmbeddedReactModal → React 앱으로 전송
iframeRef.current.contentWindow.postMessage({
  type: 'INIT_STAGE',
  stage: 2,
  file: flowCtx.file,
  context: {
    userChoice: flowCtx.userChoice,  // 1→2단계: 처리 방식
    columns: flowCtx.columns,        // 2→3단계: 컬럼 구조
  }
}, REACT_APP_URL);

// React 앱에서 수신
if (e.data?.type === 'INIT_STAGE') {
  const { stage, file, context } = e.data;
  initForStage(stage, file, context); // 해당 단계에서 바로 시작
}
```

### 모달이 N개일 때 확장하는 방법

```typescript
// 1. flowState에 새 상태 추가
type ChatFlowState = ... | 'ask_extra_input' | 'stage4';

// 2. STAGE_N_DONE 타입 추가
type StageDoneResult = ... | { type: 'STAGE_4_DONE'; extraData: ... };

// 3. handleStageDone에 케이스 추가
if (result.type === 'STAGE_3_DONE') {
  setFlowState('ask_extra_input');
  addMessage('추가 정보를 입력해주세요: ...');
}

// 4. handleSend에 분기 추가
if (flowState === 'ask_extra_input') {
  setFlowCtx(prev => ({ ...prev, extraData: text }));
  setFlowState('stage4');
}

// 5. React 앱 useExcelFlow에 stage 4 추가
if (stage === 4) { ... }
```

---

## 7. 다중 서버(Docker) 환경 적용 가이드

React, Next.js, FastAPI가 **각각 다른 도커 컨테이너**에 있어도 이 방식은 그대로 작동합니다.
postMessage는 원래 **다른 출처(cross-origin) 간 통신을 위해** 설계된 API이기 때문입니다.

### 아키텍처

```
[Docker A]  Next.js 챗봇      https://chatbot.company.com
               │  iframe 로드
               ↕  postMessage (브라우저 내부 통신, HTTP 아님)
[Docker B]  React 앱          https://react.company.com
               │  API 호출 (기존과 동일)
               ↕  HTTP
[Docker C]  FastAPI           https://api.company.com
```

> **포인트**: postMessage는 서버 간 통신이 아닙니다.
> 브라우저 탭 안에서 두 창이 직접 대화하는 것이므로 서버 구성과 무관합니다.

### Step 1: React 앱 URL 설정 (`.env` 없이)

`EmbeddedReactModal.tsx` 상단의 URL을 직접 수정합니다.

```typescript
// 변경 전 (로컬 개발)
const REACT_APP_URL = process.env.NEXT_PUBLIC_REACT_APP_URL ?? 'http://localhost:3001';

// 변경 후 (운영 배포) — 이 한 줄만 바꾸면 됨
const REACT_APP_URL = 'https://react.company.com';
```

### Step 2: React 앱 서버에서 iframe 허용

기본적으로 많은 서버가 보안상 다른 도메인의 iframe 삽입을 차단합니다.
React 앱이 올라간 **Docker B**의 nginx 설정에서 챗봇 도메인을 허용합니다.

```nginx
# Docker B: React 앱 nginx.conf
server {
    listen 80;

    # 이 헤더 하나로 iframe 허용
    add_header Content-Security-Policy "frame-ancestors 'self' https://chatbot.company.com";

    # 만약 X-Frame-Options가 설정되어 있다면 제거하거나 아래로 교체
    # add_header X-Frame-Options "SAMEORIGIN";  ← 이 줄 제거
}
```

### Step 3: 운영 환경 보안 강화 (권장)

개발 중 `'*'`로 열어둔 origin을 실제 도메인으로 좁힙니다.

```typescript
// React 앱 App.tsx - 챗봇 도메인에서 온 메시지만 수신
function handleMessage(e: MessageEvent) {
  if (e.origin !== 'https://chatbot.company.com') return; // 추가
  if (e.data?.type === 'INIT_STAGE') { ... }
}

// React 앱 App.tsx - 챗봇 도메인으로만 전송
function sendToParent(data: object) {
  if (isEmbedded) window.parent.postMessage(data, 'https://chatbot.company.com'); // '*' → 실제 도메인
}

// 챗봇 EmbeddedReactModal.tsx - React 앱 도메인으로만 전송
iframeRef.current.contentWindow.postMessage(
  { type: 'INIT_STAGE', ... },
  'https://react.company.com' // '*' → 실제 도메인
);
```

### FastAPI CORS는 그대로

챗봇 도메인을 FastAPI CORS에 추가할 필요가 없습니다.
FastAPI는 React 앱과만 통신하고, React 앱의 도메인은 기존과 동일하기 때문입니다.

```python
# FastAPI main.py — 기존 설정 그대로 유지
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://react.company.com"],  # 변경 불필요
)
```

### 환경별 URL 정리

| 환경 | React 앱 URL | 챗봇 URL |
|------|-------------|---------|
| 로컬 개발 | `http://localhost:3001` | `http://localhost:3000` |
| 스테이징 | `https://react-staging.company.com` | `https://chat-staging.company.com` |
| 운영 | `https://react.company.com` | `https://chat.company.com` |

---

## 8. 실제 프로젝트 적용 체크리스트

### React 앱 서버 설정
- [ ] `X-Frame-Options` 헤더가 `DENY`로 설정되어 있지 않은지 확인
- [ ] 필요시 CSP 헤더에 `frame-ancestors 'self' https://chatbot.company.com` 추가
  ```nginx
  # nginx 예시
  add_header Content-Security-Policy "frame-ancestors 'self' https://chatbot.company.com";
  ```

### React 앱 URL 설정 (2가지 방법 중 택 1)

**방법 A: 코드에 직접 하드코딩 (간단)**
```typescript
// EmbeddedReactModal.tsx
const REACT_APP_URL = 'https://react.company.com'; // 직접 수정
```

**방법 B: 환경변수 사용 (공유 리소스 보호)**
```bash
# nextjs-chatbot/.env.local (본인 로컬만 적용)
NEXT_PUBLIC_REACT_APP_URL=https://react.company.com
```
```typescript
// EmbeddedReactModal.tsx — 코드 수정 불필요
const REACT_APP_URL = process.env.NEXT_PUBLIC_REACT_APP_URL ?? 'http://localhost:3001';
```

### 보안: postMessage origin 검증
```typescript
// React 앱 - 운영환경에서는 origin 검증
function handleMessage(e: MessageEvent) {
  if (e.origin !== 'https://chatbot.company.com') return;  // ← 추가
  // ...
}

// 챗봇 - 파일 전송 시 target origin 명시
iframeRef.current.contentWindow.postMessage(
  { type: 'INIT_EXCEL', file },
  'https://react-app.company.com'  // '*' 대신 명시
);
```

### FastAPI CORS
- [ ] React 앱에서 챗봇 도메인으로 실행해도 FastAPI CORS가 허용되는지 확인
  ```python
  # FastAPI main.py
  app.add_middleware(
      CORSMiddleware,
      allow_origins=["https://react-app.company.com"],  # 기존 설정 유지
      # 챗봇 도메인 추가 불필요 (FastAPI는 React 앱과만 통신)
  )
  ```

### 로컬 개발 실행
```bash
# 터미널 1: React 앱
cd react-excel-app && npm run dev   # localhost:3001

# 터미널 2: Next.js 챗봇
cd nextjs-chatbot && npm run dev    # localhost:3000
```

### 배포 후 확인
- [ ] `react-app-url` 단독 접속 시 기존 기능 정상 작동
- [ ] 챗봇에서 파일 첨부 + 요청 시 iframe 모달 열림
- [ ] 각 모달 단계마다 챗봇 메시지 자동 출력
- [ ] 최종 모달에서 파일 다운로드 가능
