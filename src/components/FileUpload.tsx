'use client';

import { useState, useRef, useEffect } from 'react';
import { filesApi, videosApi } from '@/lib/api-services';
import type { CompleteUploadResponseData } from '@/types';
import { Upload, X, Loader2, Film } from 'lucide-react';

interface FileUploadProps {
  label: string;
  /** Current URL value (thumbnail URL, video URL, etc.) */
  value?: string;
  /** Called with the final playback URL after upload (HLS master for video when available). */
  onChange: (url: string) => void;
  /** Folder path for the upload (e.g. "courses/thumbnails", "modules/videos") */
  folder?: string;
  /** Accepted file types (e.g. "image/*", "video/*") */
  accept?: string;
  /** Hint text shown below the input */
  hint?: string;
  /**
   * When uploading video, sent to the API so transcoded HLS is written to this module’s `videoUrl` when done.
   * Use on the module edit screen (existing module id).
   */
  moduleId?: string;
  /**
   * When uploading video, sent to the API so HLS is written to this chapter’s `videoUrl` when done.
   */
  chapterId?: string;
}

const POLL_INTERVAL_MS = 2500;
const POLL_MAX_ATTEMPTS = 120; // ~5 min

function parseCompletePayload(res: unknown): CompleteUploadResponseData | null {
  const r = res as { data?: { data?: CompleteUploadResponseData } };
  const nested = r?.data?.data;
  if (nested?.fileId && nested?.file) return nested;
  const flat = (res as { data?: CompleteUploadResponseData })?.data;
  if (flat?.fileId && flat?.file) return flat;
  return null;
}

export default function FileUpload({
  label,
  value,
  onChange,
  folder,
  accept,
  hint,
  moduleId,
  chapterId,
}: FileUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [transcodeMessage, setTranscodeMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pollAbortRef = useRef<AbortController | null>(null);

  const isVideo = accept?.includes('video');

  useEffect(() => {
    return () => {
      pollAbortRef.current?.abort();
    };
  }, []);

  const pollUntilTranscodeDone = async (
    videoProcessingId: string,
    fallbackHlsUrl: string,
    signal: AbortSignal,
  ) => {
    let attempts = 0;
    while (!signal.aborted && attempts < POLL_MAX_ATTEMPTS) {
      attempts += 1;
      try {
        const res = await videosApi.getProcessing(videoProcessingId);
        const status = res.data?.data;
        if (!status) {
          await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
          continue;
        }
        if (status.status === 'completed' && status.masterPlaylistUrl) {
          onChange(status.masterPlaylistUrl);
          setTranscodeMessage(null);
          return;
        }
        if (status.status === 'failed') {
          setTranscodeMessage(
            status.errorMessage
              ? `Transcoding failed: ${status.errorMessage}`
              : 'Transcoding failed. You can keep the playlist URL and retry upload, or paste another URL.',
          );
          return;
        }
        setTranscodeMessage('Transcoding to HLS… this can take a minute. You can save the form with the URL below.');
      } catch {
        // keep polling (e.g. transient network)
      }
      await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    }
    if (!signal.aborted) {
      setTranscodeMessage(
        'Transcoding is still running. The URL below should work once the server finishes; refresh the module or poll the API if needed.',
      );
      onChange(fallbackHlsUrl);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setTranscodeMessage(null);
    pollAbortRef.current?.abort();
    pollAbortRef.current = new AbortController();
    const signal = pollAbortRef.current.signal;

    setUploading(true);

    try {
      const fd = new FormData();
      fd.append('folder', folder ?? 'uploads');
      if (moduleId) fd.append('moduleId', moduleId);
      if (chapterId) fd.append('chapterId', chapterId);
      fd.append('file', file);

      const completeRes = await filesApi.uploadDirect(fd);

      const completeData = parseCompletePayload(completeRes);
      if (!completeData?.file) {
        throw new Error('Upload completed but no file returned');
      }

      if (isVideo) {
        const hls =
          completeData.hlsMasterUrl ||
          (completeData.file.imgUrl.endsWith('.m3u8') ? completeData.file.imgUrl : undefined);
        const mp4Fallback = completeData.file.imgUrl;

        if (hls) {
          onChange(hls);
          if (completeData.videoProcessingId && !signal.aborted) {
            setTranscodeMessage('Transcoding to HLS…');
            void pollUntilTranscodeDone(completeData.videoProcessingId, hls, signal);
          } else if (completeData.videoProcessingStatus === 'failed_to_enqueue') {
            setTranscodeMessage('Could not start transcoding; using source file URL. Check server logs.');
            onChange(mp4Fallback);
          }
        } else {
          onChange(mp4Fallback);
          setTranscodeMessage('No HLS URL returned; using uploaded file URL. Ensure the API is on the latest version.');
        }
      } else {
        const fileUrl = completeData.file.imgUrl;
        if (!fileUrl) throw new Error('Upload completed but no URL returned');
        onChange(fileUrl);
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(typeof msg === 'string' ? msg : (err as Error)?.message ?? 'Upload failed');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleClear = () => {
    pollAbortRef.current?.abort();
    setTranscodeMessage(null);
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
              <a
                href={preview}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-emerald-600 hover:underline truncate max-w-md"
              >
                {preview.includes('.m3u8') ? 'HLS master playlist' : preview.split('/').pop()}
              </a>
            </div>
          ) : (
            <img
              src={preview}
              alt="Preview"
              className="h-24 w-auto rounded-lg border border-slate-200 object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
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
            ${
              uploading
                ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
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
        placeholder={
          isVideo ? 'https://api.example.com/hls/…/master.m3u8 (HLS) or direct video URL' : 'https://example.com/image.jpg'
        }
        className="w-full mt-2 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500"
      />

      {hint && <p className="text-xs text-slate-400 mt-1">{hint}</p>}
      {isVideo && (moduleId || chapterId) && (
        <p className="text-xs text-slate-500 mt-1">
          Upload is linked to this {moduleId ? 'module' : 'chapter'}; the server will set <code className="text-xs bg-slate-100 px-1 rounded">videoUrl</code> to HLS when transcoding finishes.
        </p>
      )}
      {transcodeMessage && <p className="text-xs text-amber-700 mt-1">{transcodeMessage}</p>}

      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
}
