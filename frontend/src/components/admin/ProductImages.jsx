import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Trash2, Upload } from 'lucide-react';
import { useUploadShowroomImageMutation } from '../../features/admin/adminApi.js';
import { fieldError } from '../../features/customer/useStoreCopy.js';
import { ImageSizeGuide } from './ImageSizeGuide.jsx';

const formats = ['image/jpeg', 'image/png', 'image/webp'];
const limit = 4;

function Photo({ photo, index, count, move, remove }) {
  const [dimensions, setDimensions] = useState(null);
  const [failed, setFailed] = useState(false);
  const label = ['Main photo', 'Hover photo'][index] || 'Photo ' + (index + 1);
  return (
    <li className="min-w-0 space-y-2 rounded-xl border border-stone-200 bg-white p-2">
      <p className="text-xs font-semibold">{label}</p>
      {failed ? (
        <p className="text-xs text-red-800">Preview unavailable</p>
      ) : (
        <img
          src={photo.url}
          alt={label}
          className="h-32 w-full rounded-lg bg-stone-100 object-contain"
          onLoad={({ currentTarget: img }) => setDimensions([img.naturalWidth, img.naturalHeight])}
          onError={() => setFailed(true)}
        />
      )}
      {dimensions && (
        <p className="text-xs text-stone-600">
          {dimensions[0]} × {dimensions[1]} px
          {Math.abs(dimensions[0] / dimensions[1] - 0.8) > 0.01 && (
            <span className="block text-amber-800">Use 4:5 for the best fit</span>
          )}
        </p>
      )}
      <div className="flex flex-wrap justify-between">
        <button
          type="button"
          className="p-2 disabled:opacity-25"
          aria-label={'Move ' + label + ' earlier'}
          disabled={!index}
          onClick={() => move(-1)}
        >
          <ArrowLeft size={16} />
        </button>
        <button
          type="button"
          className="p-2 disabled:opacity-25"
          aria-label={'Move ' + label + ' later'}
          disabled={index === count - 1}
          onClick={() => move(1)}
        >
          <ArrowRight size={16} />
        </button>
        <button
          type="button"
          className="p-2 text-red-800"
          aria-label={'Remove ' + label}
          onClick={remove}
        >
          <Trash2 size={16} />
        </button>
      </div>
    </li>
  );
}

export default function ProductImages({
  images,
  onChange,
  busy,
  onBusy,
  fallbackImage = '',
}) {
  const picker = useRef(null);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [upload] = useUploadShowroomImageMutation();
  const full = images.length >= limit;

  function update(list) {
    onChange(list.map((photo, index) => ({ ...photo, isPrimary: index === 0 })));
  }
  function move(index, step) {
    const list = [...images];
    list.splice(index + step, 0, list.splice(index, 1)[0]);
    update(list);
  }

  async function append(files, link) {
    if (busy || (!files.length && !link)) return;
    if (images.length + (link ? 1 : files.length) > limit) {
      setError('Choose up to ' + (limit - images.length) + ' more photos.');
      return;
    }
    const input = picker.current;
    const next = [...images];
    const errors = [];
    onBusy(true);
    setError('');
    try {
      for (const file of link ? [null] : files) {
        if (!input?.isConnected) return;
        if (file && (!formats.includes(file.type) || file.size > 5 * 1024 * 1024)) {
          errors.push(file.name + ' must be a JPG, PNG or WebP up to 5 MB.');
          continue;
        }
        const src = file ? URL.createObjectURL(file) : link;
        try {
          const preview = new Image();
          preview.src = src;
          await preview.decode();
          const saved = file ? await upload(file).unwrap() : link;
          if (next.some((photo) => photo.url === saved))
            errors.push('This photo is already in the gallery.');
          else next.push({ url: saved });
          if (link) setUrl('');
        } catch (err) {
          errors.push(
            err?.data?.message ||
              'Unable to load ' + (file?.name || 'this URL') + '. Try another image.'
          );
        } finally {
          if (file) URL.revokeObjectURL(src);
        }
      }
      if (!input?.isConnected) return;
      if (next.length > images.length) update(next);
      setError(errors.join(' '));
    } finally {
      if (input?.isConnected) onBusy(false);
    }
  }
  function addLink() {
    const link = url.trim();
    const problem = fieldError('imageUrl', link, '');
    if (problem) setError(problem);
    else append([], link);
  }

  return (
    <fieldset disabled={busy} className="min-w-0 space-y-3 rounded-xl border border-stone-200 p-4">
      <legend className="px-1 text-sm font-semibold">
        Product images ({images.length}/{limit})
      </legend>
      <ImageSizeGuide kind="product" />
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={picker}
          hidden
          multiple
          type="file"
          accept={formats.join(',')}
          aria-label="Choose product images"
          onChange={(e) => {
            const files = Array.from(e.target.files);
            e.target.value = '';
            append(files);
          }}
        />
        <button
          type="button"
          disabled={full || Boolean(url.trim())}
          onClick={() => picker.current.click()}
          className="inline-flex items-center gap-2 rounded-lg bg-stone-950 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          <Upload size={16} />
          {busy ? 'Adding photos…' : 'Upload Images'}
        </button>
        <span className="text-xs text-stone-600">JPG, PNG or WebP · 5 MB per photo</span>
      </div>
      {!full && (
        <div className="flex flex-wrap gap-2">
          <input
            aria-label="Product image URL"
            placeholder="Paste image URL or /images/…"
            value={url}
            ref={(el) =>
              el?.setCustomValidity(
                url.trim() ? 'Click Add URL or clear the image link before saving.' : ''
              )
            }
            onChange={(e) => {
              setUrl(e.target.value);
              setError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addLink();
              }
            }}
            className="min-w-0 flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          <button
            type="button"
            disabled={!url.trim()}
            onClick={addLink}
            className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
          >
            Add URL
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-xs text-red-800">
          {error}
        </p>
      )}
      {url.trim() && (
        <div className="flex items-center gap-3 rounded-xl border border-dashed border-stone-300 bg-stone-50 p-2.5">
          <img
            src={url.trim()}
            alt="URL preview"
            className="h-16 w-16 shrink-0 rounded-lg border border-stone-200 bg-white object-contain p-1"
            onError={(e) => {
              e.currentTarget.style.opacity = '0.25';
            }}
            onLoad={(e) => {
              e.currentTarget.style.opacity = '1';
            }}
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-stone-800">Image URL Preview</p>
            <p className="truncate text-xs text-stone-600">
              Click &ldquo;Add URL&rdquo; to attach this photo to the product gallery.
            </p>
          </div>
        </div>
      )}
      {images.length === 0 && fallbackImage && (
        <div className="flex items-center gap-3 rounded-xl border border-stone-200 bg-ivory-50/70 p-3">
          <img
            src={fallbackImage}
            alt="Current storefront preview"
            className="h-20 w-20 shrink-0 rounded-lg border border-stone-200 bg-white object-contain p-1.5"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-espresso-900">
              Current Storefront Preview
            </p>
            <p className="truncate text-xs text-espresso-700">{fallbackImage}</p>
            <p className="mt-0.5 text-[11px] text-stone-600">
              Default category photo shown until you upload custom gallery photos.
            </p>
          </div>
        </div>
      )}
      {images.length > 0 && (
        <ol className="grid gap-3 grid-cols-2 md:grid-cols-4">
          {images.map((photo, i) => (
            <Photo
              key={photo.url + '-' + i}
              photo={photo}
              index={i}
              count={images.length}
              move={(step) => move(i, step)}
              remove={() => {
                setError('');
                update(images.filter((_, index) => index !== i));
              }}
            />
          ))}
        </ol>
      )}
      <p className="text-xs text-stone-600">
        The first photo appears in the shop. The second appears on hover. Save the product to
        publish changes.
      </p>
    </fieldset>
  );
}
