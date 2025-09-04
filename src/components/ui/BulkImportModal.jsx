import React, { useState, useRef } from 'react';
import PropTypes from 'prop-types';

/**
 * Reusable BulkImportModal component.
 * Handles selecting a CSV/XLSX file, optional template download, upload progress, and result summary.
 * Styling leverages custom Tailwind theme (primary / secondary / accent palettes).
 */
export default function BulkImportModal({
  isOpen,
  onClose,
  title = 'Bulk Import',
  description,
  templateQuery,            // react-query result object (optional)
  importMut,                // react-query mutation object (required): expects .isPending, .mutate(file), .data
  accept = '.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,.xlsx',
  templateFilename = 'template.csv',
  sampleColumns = [],       // [{ name:'col', required:true|false }]
  onImported,               // optional callback after successful import
}) {
  const [importFile, setImportFile] = useState(null);
    const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const handleDownloadTemplate = () => {
    if (!templateQuery || !templateQuery.data) return;
    const blob = new Blob([templateQuery.data], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = templateFilename; a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    if (!importFile || !importMut) return;
    importMut.mutate(importFile, {
      onSuccess: () => {
        setImportFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        onImported && onImported();
      }
    });
  };

  const closeDisabled = importMut?.isPending;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-primary-900/50 dark:bg-neutral-900/70 backdrop-blur-sm" onClick={()=> !closeDisabled && onClose()} />
      <div className="relative bg-white dark:bg-neutral-800 rounded-xl shadow-2xl max-w-lg w-full p-6 space-y-6 border border-primary-200 dark:border-primary-700 ring-1 ring-primary-100/70 dark:ring-primary-700/40">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-primary-800 dark:text-primary-200">{title}</h2>
            {description && (
              <p className="text-sm mt-1 text-secondary-600 dark:text-secondary-300 leading-snug">{description}</p>
            )}
            {!description && sampleColumns.length > 0 && (
              <p className="text-sm mt-1 text-secondary-600 dark:text-secondary-300 leading-snug">
                Upload a CSV or XLSX with columns:
                {sampleColumns.map((c)=> (
                  <code key={c.name} className="mx-1 px-1 py-0.5 rounded bg-primary-50 text-primary-700 dark:bg-primary-700/30 dark:text-primary-200">{c.name}{c.required?'*':''}</code>
                ))}
              </p>
            )}
          </div>
          <button onClick={()=> !closeDisabled && onClose()} className="p-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition focus:outline-none focus:ring-2 focus:ring-primary-400 focus:ring-offset-2 dark:focus:ring-offset-neutral-800" aria-label="Close">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>
        <div className="space-y-5">
          {templateQuery && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={templateQuery.isLoading}
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md bg-primary-50 hover:bg-primary-100 text-primary-700 border border-primary-200 shadow-sm disabled:opacity-50"
              >
                {templateQuery.isLoading && <span className="h-3 w-3 border-2 border-primary-400 border-t-transparent rounded-full animate-spin" />}
                <span>Download Template</span>
              </button>
              {templateQuery.isError && <span className="text-xs text-red-600">Template failed</span>}
            </div>
          )}
          <div
            onDragOver={(e)=> { e.preventDefault(); e.dataTransfer.dropEffect='copy'; }}
            onDrop={(e)=> { e.preventDefault(); if (e.dataTransfer.files?.[0]) setImportFile(e.dataTransfer.files[0]); }}
            className="relative border-2 border-dashed rounded-lg p-5 text-center transition-colors bg-primary-50/40 dark:bg-primary-900/20 border-primary-300 dark:border-primary-600 hover:border-primary-500 dark:hover:border-primary-400"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept={accept}
              onChange={(e)=> setImportFile(e.target.files?.[0] || null)}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            {!importFile && (
              <div className="space-y-1">
                <p className="text-sm text-primary-800 dark:text-primary-200 font-medium">Drag & drop file or click to browse</p>
                <p className="text-[11px] text-secondary-600 dark:text-secondary-300">Max ~2MB • {sampleColumns.map(c=> c.name).join(', ')}</p>
              </div>
            )}
            {importFile && (
              <div className="flex items-center justify-center gap-2 text-sm text-primary-800 dark:text-primary-200 font-medium">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-primary-600 dark:text-primary-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="m5 12 5 5L20 7"/></svg>
                <span className="truncate max-w-[12rem]" title={importFile.name}>{importFile.name}</span>
                <button
                  type="button"
                  onClick={()=> { setImportFile(null); if (fileInputRef.current) fileInputRef.current.value=''; }}
                  className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 focus:outline-none focus:ring-2 focus:ring-red-300 focus:ring-offset-1 dark:bg-red-900/20 dark:text-red-300 dark:hover:bg-red-900/30 dark:border-red-800"
                >Remove</button>
              </div>
            )}
          </div>
          {importMut?.isPending && (
            <div className="w-full h-2 rounded bg-primary-100 dark:bg-primary-900/40 overflow-hidden">
              <div className="h-full bg-primary-600 dark:bg-primary-400 animate-[progress_1.2s_ease-in-out_infinite] origin-left" style={{width:'75%'}} />
            </div>
          )}
          {importMut?.data && (
            <div className="text-xs bg-secondary-50 dark:bg-secondary-900/20 rounded p-3 space-y-1 border border-secondary-200 dark:border-secondary-600">
              <div><span className="font-semibold text-primary-700 dark:text-primary-300">Created:</span> {importMut.data.created}</div>
              <div><span className="font-semibold text-primary-700 dark:text-primary-300">Skipped:</span> {importMut.data.skipped}</div>
              {importMut.data.errors?.length > 0 && (
                <div className="max-h-28 overflow-auto space-y-0.5 mt-1">
                  {importMut.data.errors.map(er => <div key={er.line} className="text-red-600">Line {er.line}: {er.error}</div>)}
                </div>
              )}
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-primary-100 dark:border-primary-700/50">
          <button
            type="button"
            onClick={()=> !closeDisabled && onClose()}
            className="px-3 py-1.5 text-sm font-medium rounded-md bg-secondary-100 hover:bg-secondary-200 text-secondary-700 dark:bg-secondary-800 dark:hover:bg-secondary-700 dark:text-secondary-200"
          >Close</button>
          <button
            type="button"
            disabled={!importFile || importMut?.isPending}
            onClick={handleImport}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md shadow-sm bg-primary-600 hover:bg-primary-700 text-white disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-primary-500"
          >
            {importMut?.isPending && <span className="h-4 w-4 border-2 border-white/60 border-t-transparent rounded-full animate-spin" />}
            <span>{importMut?.isPending ? 'Importing...' : 'Import'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

BulkImportModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  title: PropTypes.string,
  description: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
  templateQuery: PropTypes.object,
  importMut: PropTypes.object.isRequired,
  accept: PropTypes.string,
  templateFilename: PropTypes.string,
  sampleColumns: PropTypes.array,
  onImported: PropTypes.func,
};
