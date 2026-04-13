# Next.js 챗봇 + React 앱 통합 매뉴얼
## iframe + postMessage 방식

---

## 목차
1. [전체 아키텍처](#1-전체-아키텍처)
2. [작동 원리](#2-작동-원리)
3. [postMessage 프로토콜](#3-postmessage-프로토콜)
4. [React 앱에 추가할 코드](#4-react-앱에-추가할-코드)
5. [Next.js 챗봇에 추가할 코드](#5-nextjs-챗봇에-추가할-코드)
6. [순차 모달 소환 구조](#6-순차-모달-소환-구조)
7. [실제 프로젝트 적용 체크리스트](#7-실제-프로젝트-적용-체크리스트)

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

## 6. 순차 모달 소환 구조

### 전체 흐름 다이어그램

```
챗봇 대화창                    React 앱 (iframe)
─────────────────────────────────────────────────

사용자: "처리해줘" + 파일 첨부
챗봇: "파일 받았어요!"
         │
         │ ← iframe 열림
         │
         │                  [대기 화면]
         │                  REACT_APP_READY ──────→ 챗봇이 파일 전달
         │                       ↓
         │                  [모달 1 열림] ─────────→ MODAL_1_OPEN
챗봇: "[1단계] 파일 확인 창이 열렸어요"              ↓
                              사용자가 "확인" 클릭
                                   ↓
                              [분석 중 로딩]
                                   ↓
                              [모달 2 열림] ─────────→ MODAL_2_OPEN
챗봇: "[2단계] 컬럼 분석 완료!"                      ↓
                              사용자가 "확인" 클릭
                                   ↓
                              [처리 중 로딩]
                                   ↓
                              [모달 3 열림] ─────────→ MODAL_3_OPEN
챗봇: "[3단계] 처리 완료! 다운로드하세요"
         │
         └ iframe 닫힘
```

### 모달이 N개일 때 확장하는 방법

```typescript
// React 앱 useExcelFlow.ts - step 타입만 추가
export type FlowStep =
  | 'idle'
  | 'modal1'   // 1단계 모달
  | 'loading1' // 로딩
  | 'modal2'   // 2단계 모달
  | 'loading2' // 로딩
  | 'modal3'   // N단계 모달
  | 'done';

// App.tsx - 해당 step에서 postMessage 추가
if (step === 'modal3') sendToParent({ type: 'MODAL_3_OPEN', data: ... });

// 챗봇 handleReactEvent - case 추가
case 'MODAL_3_OPEN':
  addMessage('...');
  break;
```

---

## 7. 실제 프로젝트 적용 체크리스트

### React 앱 서버 설정
- [ ] `X-Frame-Options` 헤더가 `DENY`로 설정되어 있지 않은지 확인
- [ ] 필요시 CSP 헤더에 `frame-ancestors 'self' https://chatbot.company.com` 추가
  ```nginx
  # nginx 예시
  add_header Content-Security-Policy "frame-ancestors 'self' https://chatbot.company.com";
  ```

### 환경변수
- [ ] Next.js 챗봇에 `.env.local` 추가
  ```
  NEXT_PUBLIC_REACT_APP_URL=https://react-app.company.com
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
