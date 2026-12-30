import { ImageSizeGuide } from './ImageSizeGuide.jsx';
import { prepareBannerImage } from './prepareBannerImage.js';
import { useEffect, useId, useRef, useState } from 'react';
import { ImagePlus, Upload, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import { useUploadShowroomImageMutation } from '../../features/admin/adminApi.js';
import { fieldError } from '../../features/customer/useStoreCopy.js';

const formats = ['image/jpeg', 'image/png', 'image/webp'];

export default function ShowroomImageField({
  label,
  value = '',
  onChange,
  onBusy,
  required = false,
  maxWidth,
  kind = 'showroom',
}) {
  const id = useId();
  const urlInput = useRef(null);
  const fileInput = useRef(null);
  const [upload] = useUploadShowroomImageMutation();
  const [busy, setBusy] = useState(false);
  const [image, setImage] = useState(null);
  const [original, setOriginal] = useState(null);
  const loadedUrl = image?.url;
  const [failedUrl, setFailedUrl] = useState('');
  const [error, setError] = useState('');
  const checkPreview = Boolean(required || maxWidth || kind === 'category');
  const invalid = value && fieldError('imageUrl', value, '');

  useEffect(() => {
    const failed = checkPreview && value && failedUrl === value;
    const waiting = checkPreview && value && value !== loadedUrl;
    urlInput.current.setCustomValidity(
      invalid ||
        (failed
          ? 'Choose an image that loads successfully.'
          : waiting
            ? 'Wait for the preview to load.'
            : '')
    );
  }, [invalid, failedUrl, loadedUrl, value, checkPreview]);

  function change(url) {
    setFailedUrl('');
    setError('');
    onChange(url.trim());
  }

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!formats.includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError('Choose a JPG, PNG or WebP file up to 5 MB.');
      return;
    }
    setBusy(true);
    onBusy(true);
    setError('');
    const local = URL.createObjectURL(file);
    try {
      const preview = new Image();
      preview.src = local;
      await preview.decode();
      const url = await upload(
        maxWidth ? await prepareBannerImage(preview, maxWidth) : file
      ).unwrap();
      if (!fileInput.current) return;
      setOriginal({ url, width: preview.naturalWidth, height: preview.naturalHeight });
      change(url);
      toast.success('Image uploaded. Save to publish.');
    } catch (err) {
      setError(err?.data?.message || 'Could not upload the image. Check the file and try again.');
    } finally {
      URL.revokeObjectURL(local);
      setBusy(false);
      if (fileInput.current) onBusy(false);
    }
  }

  return (
    <div className="min-w-0 space-y-2 rounded-xl border border-stone-200 bg-white p-3">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-semibold uppercase tracking-wider">
          {label}
        </label>
        {value && (
          <button type="button" onClick={() => change('')} className="text-xs underline">
            Clear
          </button>
        )}
      </div>
      <ImageSizeGuide
        kind={kind}
        dimensions={loadedUrl === value ? image : null}
        original={original?.url === value ? original : null}
      />
      <div className="relative flex h-40 items-center justify-center overflow-hidden rounded-lg bg-stone-100">
        {value && !invalid && failedUrl !== value ? (
          <>
            <img
              key={value}
              src={value}
              alt={label + ' preview'}
              referrerPolicy="no-referrer"
              className="h-full w-full object-contain"
              onLoad={({ currentTarget: img }) =>
                setImage({ url: value, width: img.naturalWidth, height: img.naturalHeight })
              }
              onError={() => setFailedUrl(value)}
            />
            <a
              href={value}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={'Open ' + label + ' preview'}
              className="absolute right-2 top-2 rounded-full bg-white p-2 shadow-sm"
            >
              <ExternalLink size={15} />
            </a>
          </>
        ) : (
          <div className="px-2 text-center text-xs text-stone-600">
            <ImagePlus className="mx-auto mb-2" size={24} />
            {value ? 'Preview unavailable. Check the image link.' : 'No image selected'}
          </div>
        )}
      </div>
      <input
        ref={urlInput}
        required={required}
        id={id}
        type="text"
        value={value}
        placeholder="Paste image URL or /images/…"
        className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
        onChange={(e) => change(e.target.value)}
        aria-invalid={Boolean(invalid)}
      />
      <input
        type="file"
        ref={fileInput}
        accept={formats.join(',')}
        hidden
        aria-label={'Choose ' + label}
        onChange={handleFile}
      />
      <button
        type="button"
        onClick={() => fileInput.current?.click()}
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-stone-900 px-3 py-2.5 text-xs font-semibold text-white disabled:opacity-60"
      >
        <Upload size={15} />
        {busy ? 'Uploading…' : 'Upload image'}
      </button>
      <p className="text-xs text-stone-600">JPG, PNG or WebP · Up to 5 MB</p>
      {(error || invalid) && (
        <p role="alert" className="text-xs text-red-700">
          {error || invalid}
        </p>
      )}
    </div>
  );
}
