interface ProcessingProps {
  fileName: string;
}

interface DoneProps {
  fileName: string;
  downloadUrl: string;
  onReset: () => void;
  isEmbedded: boolean;
}

export function ProcessingView({ fileName }: ProcessingProps) {
  return (
    <div style={{ textAlign: 'center', padding: '40px 0' }}>
      <div style={{ fontSize: 40, marginBottom: 12 }}>⚙️</div>
      <p style={{ fontSize: 16, fontWeight: 600, color: '#2d3748', marginBottom: 6, marginTop: 0 }}>
        처리 중...
      </p>
      <p style={{ fontSize: 13, color: '#718096', margin: 0 }}>
        <strong>{fileName}</strong> 을(를) 처리하고 있습니다.
      </p>
      <div style={{
        width: 32, height: 32,
        border: '3px solid #e2e8f0',
        borderTop: '3px solid #3182ce',
        borderRadius: '50%',
        margin: '16px auto 0',
        animation: 'spin 1s linear infinite',
      }} />
    </div>
  );
}

export function DoneView({ fileName, downloadUrl, onReset, isEmbedded }: DoneProps) {
  return (
    <div style={{ textAlign: 'center', padding: '40px 0' }}>
      <div style={{ fontSize: 40, marginBottom: 12 }}>✅</div>
      <p style={{ fontSize: 16, fontWeight: 600, color: '#276749', marginBottom: 6, marginTop: 0 }}>
        처리 완료!
      </p>
      <p style={{ fontSize: 13, color: '#718096', marginBottom: 28, marginTop: 0 }}>
        <strong>{fileName}</strong> 처리가 완료되었습니다.
      </p>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
        <a
          href={downloadUrl}
          download={`processed_${fileName}`}
          style={{
            background: '#38a169', color: '#fff',
            borderRadius: 8, padding: '10px 20px',
            textDecoration: 'none', fontWeight: 600, fontSize: 14,
          }}
        >
          📥 다운로드
        </a>
        {!isEmbedded && (
          <button
            onClick={onReset}
            style={{
              background: '#edf2f7', color: '#4a5568',
              border: 'none', borderRadius: 8,
              padding: '10px 20px', fontSize: 14, cursor: 'pointer',
            }}
          >
            새 파일 처리
          </button>
        )}
      </div>
    </div>
  );
}
