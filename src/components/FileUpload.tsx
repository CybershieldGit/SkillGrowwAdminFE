'use client';

import { useState, useRef } from 'react';
import { filesApi } from '@/lib/api-services';
import { Upload, X, Loader2, FileIcon, Film } from 'lucide-react';

interface FileUploadProps {
  label: string;
  /** Current URL value (thumbnail URL, video URL, etc.) */
  value?: string;
  /** Called with the final imgUrl after upload completes */
  onChange: (url: string) => void;
  /** Folder path for the upload (e.g. "courses/thumbnails", "modules/videos") */
  folder?: string;
  /** Accepted file types (e.g. "image/*", "video/*") */
  accept?: string;
  /** Hint text shown below the input */
  hint?: string;
}

export default function FileUpload({ label, value, onChange, folder, accept, hint }: FileUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isVideo = accept?.includes('video');

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setUploading(true);

    try {
      const initiateRes = await filesApi.initiate({
        fileName: file.name,
        mimeType: file.type,
        folder: folder ?? 'uploads',
      });

      const initData = initiateRes.data?.data ?? (initiateRes.data as unknown as { uploadId: string; fileKey: string; signedUrl: string });
      if (!initData?.uploadId || !initData?.fileKey) {
        throw new Error('Failed to initiate upload');
      }

      // In production, you'd upload to signedUrl here.
      // For now we call complete directly (placeholder storage).

      const completeRes = await filesApi.complete({
        uploadId: initData.uploadId,
        fileKey: initData.fileKey,
        fileSize: String(file.size),
      });

      const completeData = completeRes.data?.data ?? (completeRes.data as unknown as { fileId: string; file: { imgUrl: string } });
      const fileUrl = completeData?.file?.imgUrl;
      if (!fileUrl) {
        throw new Error('Upload completed but no URL returned');
      }

      onChange(fileUrl);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(typeof msg === 'string' ? msg : (err as Error)?.message ?? 'Upload failed');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleClear = () => {
    onChange('');
    if (inputRef.current) inputRef.current.value = '';
  };

  const preview = value?.trim();

  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>

      {preview ? (
        <div className="relative inline-block mb-2">
          {isVideo ? (
            <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg">
              <Film className="w-5 h-5 text-slate-500 shrink-0" />
              <a href={preview} target="_blank" rel="noopener noreferrer" className="text-sm text-emerald-600 hover:underline truncate max-w-xs">
                {preview.split('/').pop()}
              </a>
            </div>
          ) : (
            <img
              src={preview}
              alt="Preview"
              className="h-24 w-auto rounded-lg border border-slate-200 object-cover"
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
          )}
          <button
            type="button"
            onClick={handleClear}
            className="absolute -top-2 -right-2 bg-white border border-slate-300 rounded-full p-0.5 shadow-sm hover:bg-red-50"
            title="Remove"
          >
            <X className="w-3.5 h-3.5 text-red-500" />
          </button>
        </div>
      ) : null}

      <div className="flex items-center gap-3">
        <label
          className={`inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border cursor-pointer
            ${uploading
              ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'}`}
        >
          {uploading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Uploading…
            </>
          ) : (
            <>
              <Upload className="w-4 h-4" />
              {preview ? 'Replace file' : 'Choose file'}
            </>
          )}
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            onChange={handleFileSelect}
            disabled={uploading}
            className="hidden"
          />
        </label>

        <span className="text-xs text-slate-400">or paste URL below</span>
      </div>

      <input
        type="text"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={isVideo ? 'https://example.com/video.mp4' : 'https://example.com/image.jpg'}
        className="w-full mt-2 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500"
      />

      {hint && <p className="text-xs text-slate-400 mt-1">{hint}</p>}

      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
}
