import { useRef, DragEvent } from 'react';

interface Props {
  onFile: (file: File) => void;
}

export function ExcelUploader({ onFile }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleDrop(e: DragEvent) {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) onFile(f);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) onFile(f);
  }

  return (
    <div
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
      onClick={() => inputRef.current?.click()}
      style={{
        border: '2px dashed #4f8ef7',
        borderRadius: 12,
        padding: '48px 32px',
        textAlign: 'center',
        cursor: 'pointer',
        background: '#f0f6ff',
        transition: 'background 0.2s',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = '#deeaff')}
      onMouseLeave={(e) => (e.currentTarget.style.background = '#f0f6ff')}
    >
      <div style={{ fontSize: 48, marginBottom: 12 }}>📊</div>
      <p style={{ fontSize: 16, color: '#2c5282', fontWeight: 600, marginBottom: 4 }}>
        엑셀 파일을 드래그하거나 클릭하여 업로드
      </p>
      <p style={{ fontSize: 13, color: '#718096' }}>.xlsx, .xls 파일 지원</p>
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls"
        style={{ display: 'none' }}
        onChange={handleChange}
      />
    </div>
  );
}
