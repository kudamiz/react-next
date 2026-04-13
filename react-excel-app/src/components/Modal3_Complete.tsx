interface Props {
  fileName: string;
  downloadUrl: string;
  onReset: () => void;
}

export function Modal3_Complete({ fileName, downloadUrl, onReset }: Props) {
  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'rgba(0,0,0,0.45)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 100,
    }}>
      <div style={{ background: '#fff', borderRadius: 16, padding: 32, width: 400, boxShadow: '0 20px 60px rgba(0,0,0,0.2)', textAlign: 'center' }}>
        <div style={{ fontSize: 56, marginBottom: 12 }}>✅</div>
        <h2 style={{ margin: '0 0 8px', fontSize: 20, color: '#276749' }}>처리 완료!</h2>
        <p style={{ margin: '0 0 28px', fontSize: 14, color: '#718096' }}>
          <strong>{fileName}</strong> 처리가 완료되었습니다.
        </p>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <a
            href={downloadUrl}
            download={`processed_${fileName}`}
            style={{
              background: '#38a169', color: '#fff',
              borderRadius: 8, padding: '11px 22px',
              textDecoration: 'none', fontWeight: 600, fontSize: 14,
            }}
          >
            📥 파일 다운로드
          </a>
          <button
            onClick={onReset}
            style={{ background: '#edf2f7', color: '#4a5568', border: 'none', borderRadius: 8, padding: '11px 22px', fontSize: 14, cursor: 'pointer' }}
          >
            새 파일 처리
          </button>
        </div>
      </div>
    </div>
  );
}
