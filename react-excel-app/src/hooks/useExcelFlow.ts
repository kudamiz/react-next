import { useState, useCallback } from 'react';

export type FlowStep =
  | 'idle'
  | 'modal1'       // [모달 1] 파일 확인
  | 'analyzing'    // 컬럼 분석 중
  | 'modal2'       // [모달 2] 컬럼 확인
  | 'processing'   // 처리 중
  | 'modal3';      // [모달 3] 완료 + 다운로드

export interface ColumnMapping {
  questionCol: string;
  answerCol: string;
  totalRows: number;
}

export function useExcelFlow() {
  const [step, setStep] = useState<FlowStep>('idle');
  const [file, setFile] = useState<File | null>(null);
  const [columns, setColumns] = useState<ColumnMapping | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  // ── Standalone: 파일 선택 → 1단계부터 시작
  const startWithFile = useCallback((f: File) => {
    setFile(f);
    setStep('modal1');
  }, []);

  // ── Standalone: 모달1 확인 → 분석 시작
  const confirmFile = useCallback(() => {
    setStep('analyzing');
    setTimeout(() => {
      setColumns({ questionCol: 'A열 (질문)', answerCol: 'B열 (답변)', totalRows: 42 });
      setStep('modal2');
    }, 1500);
  }, []);

  // ── Standalone: 모달2 확인 → 처리 시작
  const confirmColumns = useCallback(() => {
    setStep('processing');
    setTimeout(() => {
      const blob = new Blob(['processed excel content'], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      setDownloadUrl(URL.createObjectURL(blob));
      setStep('modal3');
    }, 2500);
  }, []);

  // ── Embedded: 챗봇이 지정한 단계에서 시작
  const initForStage = useCallback((
    stage: 1 | 2 | 3,
    f: File,
    ctx?: { columns?: ColumnMapping }
  ) => {
    setFile(f);
    if (stage === 1) {
      // 파일 확인 모달만 표시
      setStep('modal1');
    } else if (stage === 2) {
      // 바로 분석 시작 → 컬럼 확인 모달
      setStep('analyzing');
      setTimeout(() => {
        setColumns({ questionCol: 'A열 (질문)', answerCol: 'B열 (답변)', totalRows: 42 });
        setStep('modal2');
      }, 1500);
    } else if (stage === 3) {
      // 전달받은 컬럼으로 바로 처리 시작
      if (ctx?.columns) setColumns(ctx.columns);
      setStep('processing');
      setTimeout(() => {
        const blob = new Blob(['processed excel content'], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
        setDownloadUrl(URL.createObjectURL(blob));
        setStep('modal3');
      }, 2500);
    }
  }, []);

  const reset = useCallback(() => {
    setStep('idle');
    setFile(null);
    setColumns(null);
    setDownloadUrl((url) => { if (url) URL.revokeObjectURL(url); return null; });
  }, []);

  return { step, file, columns, downloadUrl, startWithFile, confirmFile, confirmColumns, initForStage, reset };
}
