import type { ColumnMapping } from '../hooks/useExcelFlow';

interface Props {
  columns: ColumnMapping;
  fileName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ColumnModal({ columns, fileName, onConfirm, onCancel }: Props) {
  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 100,
    }}>
      <div style={{
        background: '#fff',
        borderRadius: 16,
        padding: 32,
        width: 440,
        boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
      }}>
        <h2 style={{ margin: '0 0 8px', fontSize: 20, color: '#1a202c' }}>
          컬럼 구조 확인
        </h2>
        <p style={{ margin: '0 0 24px', fontSize: 13, color: '#718096' }}>
          파일: <strong>{fileName}</strong>
        </p>

        <div style={{ background: '#f7fafc', borderRadius: 8, padding: 16, marginBottom: 24 }}>
          <Row label="질문 컬럼" value={columns.questionCol} color="#3182ce" />
          <Row label="답변 컬럼" value={columns.answerCol} color="#38a169" />
          <Row label="총 데이터 행" value={`${columns.totalRows}개`} color="#718096" />
        </div>

        <p style={{ fontSize: 13, color: '#718096', marginBottom: 24 }}>
          위 구조로 엑셀을 처리하겠습니다. 계속하시겠습니까?
        </p>

        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button onClick={onCancel} style={cancelBtnStyle}>취소</button>
          <button onClick={onConfirm} style={confirmBtnStyle}>확인 · 처리 시작</button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #e2e8f0' }}>
      <span style={{ fontSize: 14, color: '#4a5568' }}>{label}</span>
      <span style={{ fontSize: 14, fontWeight: 600, color }}>{value}</span>
    </div>
  );
}

const confirmBtnStyle: React.CSSProperties = {
  background: '#3182ce', color: '#fff',
  border: 'none', borderRadius: 8,
  padding: '10px 20px', fontSize: 14,
  fontWeight: 600, cursor: 'pointer',
};

const cancelBtnStyle: React.CSSProperties = {
  background: '#edf2f7', color: '#4a5568',
  border: 'none', borderRadius: 8,
  padding: '10px 20px', fontSize: 14,
  cursor: 'pointer',
};
