interface Props {
  fileName: string;
  fileSize: number;
  onConfirm: () => void;
  onCancel: () => void;
}

export function Modal1_FileConfirm({ fileName, fileSize, onConfirm, onCancel }: Props) {
  const sizeKB = (fileSize / 1024).toFixed(1);

  return (
    <Overlay>
      <div style={modalStyle}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ fontSize: 48, marginBottom: 8 }}>📂</div>
          <h2 style={titleStyle}>파일 처리 확인</h2>
          <p style={subtitleStyle}>다음 파일을 처리하시겠습니까?</p>
        </div>

        <div style={infoBoxStyle}>
          <InfoRow label="파일명" value={fileName} />
          <InfoRow label="크기" value={`${sizeKB} KB`} />
          <InfoRow label="형식" value="Excel (.xlsx / .xls)" />
        </div>

        <div style={btnRowStyle}>
          <button onClick={onCancel} style={cancelBtn}>취소</button>
          <button onClick={onConfirm} style={confirmBtn}>확인 · 분석 시작 →</button>
        </div>
      </div>
    </Overlay>
  );
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'rgba(0,0,0,0.45)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 100,
    }}>
      {children}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #e2e8f0' }}>
      <span style={{ fontSize: 13, color: '#718096' }}>{label}</span>
      <span style={{ fontSize: 13, fontWeight: 600, color: '#2d3748', maxWidth: 200, textAlign: 'right', wordBreak: 'break-all' }}>{value}</span>
    </div>
  );
}

const modalStyle: React.CSSProperties = {
  background: '#fff', borderRadius: 16, padding: 32,
  width: 400, boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
};
const titleStyle: React.CSSProperties = { margin: '0 0 6px', fontSize: 18, color: '#1a202c' };
const subtitleStyle: React.CSSProperties = { margin: 0, fontSize: 13, color: '#718096' };
const infoBoxStyle: React.CSSProperties = { background: '#f7fafc', borderRadius: 8, padding: '4px 16px', marginBottom: 24 };
const btnRowStyle: React.CSSProperties = { display: 'flex', gap: 10, justifyContent: 'flex-end' };
const confirmBtn: React.CSSProperties = { background: '#3182ce', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 18px', fontSize: 14, fontWeight: 600, cursor: 'pointer' };
const cancelBtn: React.CSSProperties = { background: '#edf2f7', color: '#4a5568', border: 'none', borderRadius: 8, padding: '10px 18px', fontSize: 14, cursor: 'pointer' };
