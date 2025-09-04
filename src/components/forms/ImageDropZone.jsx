import React, { useCallback, useState } from 'react';

/**
 * Simple drag & drop image selector with preview & size validation.
 * Props:
 *  - onChange(file|null)
 *  - maxSize (bytes) default 3145728
 *  - preview (dataurl) externally controlled optional
 */
export default function ImageDropZone({ onChange, maxSize = 3*1024*1024, label = 'Photo', hint, existingUrl }) {
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(null);

  const handleFiles = useCallback((files) => {
    const file = files?.[0];
    setError('');
    if (!file) { onChange(null); setPreview(null); return; }
    if (file.size > maxSize) {
      setError(`Image exceeds ${(maxSize/1024/1024).toFixed(1)}MB limit.`);
      onChange(null); setPreview(null); return;
    }
    onChange(file);
    const reader = new FileReader();
    reader.onload = ev => setPreview(ev.target?.result || null);
    reader.readAsDataURL(file);
  }, [maxSize, onChange]);

  const onDrop = e => {
    e.preventDefault();
    e.stopPropagation();
    setDrag(false);
    handleFiles(e.dataTransfer.files);
  };

  const hasLabel = !!label;
  return (
    <div className={hasLabel ? "space-y-2" : "space-y-2"}>
  {hasLabel && <label className="block text-sm font-medium text-primary-700 dark:text-primary-300">{label}</label>}
      <div
        onDragOver={e=>{e.preventDefault(); setDrag(true);}}
        onDragLeave={e=>{e.preventDefault(); setDrag(false);}}
        onDrop={onDrop}
  className={`border-2 border-dashed rounded p-4 text-center text-xs cursor-pointer transition-colors ${drag? 'border-primary-500 bg-primary-50 dark:bg-primary-500/10' : 'border-primary-300 dark:border-primary-700 hover:border-primary-400'}`}
        onClick={() => {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = 'image/*';
          input.onchange = ev => handleFiles(ev.target.files);
          input.click();
        }}
      >
    {(preview || existingUrl) ? (
          <div className="flex flex-col items-center gap-2">
      <img src={preview || existingUrl} alt="preview" className="h-24 w-24 object-cover rounded border" />
            <div className="text-gray-500">Click / Drop to replace</div>
          </div>
        ) : (
          <div className="text-primary-700 dark:text-primary-300">
            Drag & drop or click to select image
            <div className="text-[10px] mt-1 text-primary-500 dark:text-primary-400/80">Max {(maxSize/1024/1024).toFixed(1)}MB • JPG/PNG/GIF/WEBP</div>
          </div>
        )}
      </div>
      {hint && <div className="text-[10px] text-gray-500">{hint}</div>}
      {error && <div className="text-xs text-red-600">{error}</div>}
    </div>
  );
}
