import React, { useCallback, useRef, useState } from 'react';

interface UploadDropzoneProps {
  onFile: (file: File) => void;
}

const UploadDropzone: React.FC<UploadDropzoneProps> = ({ onFile }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [hover, setHover] = useState(false);

  const pick = useCallback(() => inputRef.current?.click(), []);
  const onChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) onFile(f);
  }, [onFile]);

  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setHover(false);
    const f = e.dataTransfer.files?.[0];
    if (f) onFile(f);
  }, [onFile]);

  return (
    <div
      className="dropzone"
      onClick={pick}
      onDragOver={(e) => { e.preventDefault(); setHover(true); }}
      onDragLeave={() => setHover(false)}
      onDrop={onDrop}
      style={{ borderColor: hover ? '#111827' : '#e5e7eb' }}
    >
      <input ref={inputRef} type="file" accept="video/*" style={{ display: 'none' }} onChange={onChange} />
      <div className="dropzone-title">Drop video here or click to upload</div>
      <div className="dropzone-sub">MP4 recommended • Max ~200MB for demo</div>
    </div>
  );
};

export default UploadDropzone;


