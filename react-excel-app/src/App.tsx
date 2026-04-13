import { useEffect, useRef } from 'react';
import { useExcelFlow } from './hooks/useExcelFlow';
import { ExcelUploader } from './components/ExcelUploader';
import { Modal1_FileConfirm } from './components/Modal1_FileConfirm';
import { Modal2_ColumnMap } from './components/Modal2_ColumnMap';
import { Modal3_Complete } from './components/Modal3_Complete';

const isEmbedded = window.self !== window.top;

function sendToParent(data: object) {
  if (isEmbedded) window.parent.postMessage(data, '*');
}

export default function App() {
  const {
    step, file, columns, downloadUrl,
    startWithFile, confirmFile, confirmColumns, initForStage, reset,
  } = useExcelFlow();

  const readySent = useRef(false);
  const prevStep = useRef(step);

  // ── [연동] 리스너 등록 & READY 신호 ─────────────────────────────
  useEffect(() => {
    if (!isEmbedded) return;

    function handleMessage(e: MessageEvent) {
      if (e.data?.type === 'INIT_STAGE') {
        const { stage, file: f, context } = e.data;
        if (f instanceof File) initForStage(stage, f, context);
      }
    }

    window.addEventListener('message', handleMessage);

    if (!readySent.current) {
      readySent.current = true;
      sendToParent({ type: 'REACT_APP_READY' });
    }

    return () => window.removeEventListener('message', handleMessage);
  }, [initForStage]);

  // ── [연동] step 변화 → 챗봇 알림 (단계 완료는 확인 버튼에서 직접 전송)
  useEffect(() => {
    if (!isEmbedded || step === prevStep.current) return;
    prevStep.current = step;
    // modal3이 열리면 = 처리 완료 → 챗봇에 알림
    if (step === 'modal3') sendToParent({ type: 'STAGE_3_DONE' });
  }, [step]);

  // ── 모달 확인 핸들러: Embedded vs Standalone 분기 ────────────────
  function handleModal1Confirm() {
    if (isEmbedded) {
      // embedded: 확인 결과만 보내고 종료 (부모가 iframe 닫음)
      sendToParent({ type: 'STAGE_1_DONE' });
    } else {
      // standalone: 다음 단계로 진행
      confirmFile();
    }
  }

  function handleModal2Confirm() {
    if (isEmbedded) {
      sendToParent({ type: 'STAGE_2_DONE', columns });
    } else {
      confirmColumns();
    }
  }

  return (
    <div style={{
      background: '#fff',
      minHeight: isEmbedded ? '360px' : '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      boxSizing: 'border-box',
    }}>
      <div style={{ width: '100%', maxWidth: 480 }}>

        {!isEmbedded && (
          <h1 style={{ textAlign: 'center', color: '#2d3748', marginBottom: 32, fontSize: 22 }}>
            📊 엑셀 처리 도구
          </h1>
        )}

        {isEmbedded && step === 'idle' && (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#a0aec0' }}>
            <Spinner color="#cbd5e0" />
            <p style={{ marginTop: 14, fontSize: 14 }}>준비 중...</p>
          </div>
        )}

        {!isEmbedded && step === 'idle' && <ExcelUploader onFile={startWithFile} />}

        {step === 'analyzing' && (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
            <p style={{ color: '#4a5568', fontSize: 15, margin: '0 0 16px' }}>
              <strong>{file?.name}</strong> 컬럼 구조 분석 중...
            </p>
            <Spinner />
          </div>
        )}

        {step === 'processing' && (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>⚙️</div>
            <p style={{ color: '#4a5568', fontSize: 15, margin: '0 0 16px' }}>
              백그라운드에서 처리 중...
            </p>
            <Spinner />
          </div>
        )}
      </div>

      {step === 'modal1' && file && (
        <Modal1_FileConfirm
          fileName={file.name}
          fileSize={file.size}
          onConfirm={handleModal1Confirm}
          onCancel={reset}
        />
      )}

      {step === 'modal2' && columns && file && (
        <Modal2_ColumnMap
          columns={columns}
          fileName={file.name}
          onConfirm={handleModal2Confirm}
          onCancel={reset}
        />
      )}

      {step === 'modal3' && file && downloadUrl && (
        <Modal3_Complete
          fileName={file.name}
          downloadUrl={downloadUrl}
          onReset={reset}
        />
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

function Spinner({ color = '#3182ce' }: { color?: string }) {
  return (
    <div style={{
      width: 32, height: 32,
      border: '3px solid #e2e8f0',
      borderTop: `3px solid ${color}`,
      borderRadius: '50%',
      margin: '0 auto',
      animation: 'spin 0.9s linear infinite',
    }} />
  );
}
