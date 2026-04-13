import type { ColumnMapping } from '../hooks/useExcelFlow';

interface Props {
  columns: ColumnMapping;
  fileName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function Modal2_ColumnMap({ columns, fileName, onConfirm, onCancel }: Props) {
  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'rgba(0,0,0,0.45)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 100,
    }}>
      <div style={{ background: '#fff', borderRadius: 16, padding: 32, width: 440, boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ fontSize: 48, marginBottom: 8 }}>🗂️</div>
          <h2 style={{ margin: '0 0 6px', fontSize: 18, color: '#1a202c' }}>컬럼 구조 확인</h2>
          <p style={{ margin: 0, fontSize: 13, color: '#718096' }}>{fileName}</p>
        </div>

        <div style={{ background: '#f7fafc', borderRadius: 8, padding: '4px 16px', marginBottom: 16 }}>
          <Row label="질문 컬럼" value={columns.questionCol} color="#3182ce" />
          <Row label="답변 컬럼" value={columns.answerCol} color="#38a169" />
          <Row label="총 데이터" value={`${columns.totalRows}행`} color="#718096" />
        </div>

        <p style={{ fontSize: 13, color: '#718096', marginBottom: 24, textAlign: 'center' }}>
          위 구조로 처리를 진행할까요?
        </p>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button onClick={onCancel} style={{ background: '#edf2f7', color: '#4a5568', border: 'none', borderRadius: 8, padding: '10px 18px', fontSize: 14, cursor: 'pointer' }}>
            취소
          </button>
          <button onClick={onConfirm} style={{ background: '#38a169', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 18px', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
            확인 · 처리 시작 →
          </button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #e2e8f0' }}>
      <span style={{ fontSize: 13, color: '#718096' }}>{label}</span>
      <span style={{ fontSize: 13, fontWeight: 600, color }}>{value}</span>
    </div>
  );
}
