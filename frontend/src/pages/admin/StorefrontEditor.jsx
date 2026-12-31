import { ImagePreview } from '../../components/admin/ImageSizeGuide.jsx';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  useGetAdminSettingsQuery,
  useUpdateAdminSettingsMutation,
} from '../../features/admin/adminApi.js';
import fields from '../../features/customer/storefrontFields.json';
import { DEFAULT_FAQS } from '../../features/customer/defaultFaqs.js';
import { fieldError, resolveCopy } from '../../features/customer/useStoreCopy.js';

const names = {
  Home: 'Homepage',
  Theme: 'Store colors',
  BrandLogo: 'Logo text',
  CustomerLayout: 'Navigation',
  AuthLayout: 'Sign-in photo & layout',
  AccountLayout: 'Account menu',
  EditorialBagsBelts: 'Elements of Style (Tummala Atelier)',
  AntigravityHero3D: 'Showroom',
  StorefrontFooter: 'Footer',
  Faq: 'FAQ page',
  faqs: 'Questions & answers',
  instagramShowcase: 'Instagram posts',
};
const lists = {
  faqs: { category: '', question: '', answer: '' },
  instagramShowcase: { imageUrl: '', postUrl: '', caption: '' },
};
const groups = [...new Set([...Object.keys(names), ...Object.keys(fields)])];
const words = (key) =>
  key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());
const title = (group) => names[group] || words(group);
const matches = (value, term) => String(value).toLowerCase().includes(term);

function initial(group, settings) {
  if (group === 'faqs') return settings.faqs?.length ? settings.faqs : DEFAULT_FAQS;
  if (group === 'instagramShowcase') return settings.instagramShowcase || [];
  return resolveCopy(group, settings.storefrontContent?.[group]);
}

function labelFor(key, value) {
  if (typeof value === 'boolean') return words(key).replace(/^Show /, 'Show: ');
  if (/^color[A-Z]/.test(key)) return `Color: ${words(key.slice(5))}`;
  if (key.startsWith('image')) {
    const clean = key.replace(/^imageImages(Hero)?/, '').replace(/^image/, '');
    return clean ? `Image URL (${words(clean)})` : 'Image URL';
  }
  if (key === 'postUrl') return 'Post URL (optional)';
  if (key.startsWith('route')) {
    const clean = words(key.slice(5));
    return clean ? `Link: ${clean}` : `Store Link (${value})`;
  }
  if (key.startsWith('alt')) return `Image Alt Text (${words(key.slice(3))})`;
  return words(key);
}

function Field({ group, name, original, value, onChange, reset }) {
  const label = labelFor(name, original);
  if (typeof original === 'boolean') {
    return (
      <label className="flex items-center gap-3 rounded-lg bg-stone-100 p-3 text-sm">
        <input
          className="size-4"
          type="checkbox"
          checked={value}
          onChange={(e) => onChange(e.target.checked)}
        />
        {label}
      </label>
    );
  }
  const image = name.startsWith('image');
  const error = original || image ? fieldError(name, value, original) : '';
  const Control = name === 'answer' || original.length > 65 ? 'textarea' : 'input';
  return (
    <div className={Control === 'textarea' ? 'sm:col-span-2' : ''}>
      <label className="block text-xs font-medium text-stone-700">
        {label}
        {/^color[A-Z]/.test(name) && (
          <input
            type="color"
            className="ml-3 align-middle"
            value={error ? original : value}
            onChange={(e) => onChange(e.target.value)}
          />
        )}
        <Control
          className="mt-2 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm font-normal text-stone-950"
          rows={Control === 'textarea' ? 4 : undefined}
          maxLength={3000}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
      {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
      {reset && value !== original && (
        <button
          onClick={reset}
          className="mt-1 inline-flex items-center gap-1 text-xs text-stone-600"
        >
          <RotateCcw size={12} /> Restore default
        </button>
      )}
      {image && (
        <ImagePreview
          kind={group === 'EditorialBagsBelts' ? name : group}
          src={error ? '' : value}
        />
      )}
    </div>
  );
}

function ListEditor({ group, rows, onChange }) {
  const faq = group === 'faqs';
  return (
    <div className="space-y-4">
      {rows.map((row, index) => (
        <div key={index} className="space-y-3 rounded-lg border border-stone-200 p-4">
          <div className="flex justify-between text-sm font-medium">
            {faq ? 'FAQ' : 'Post'} {index + 1}
            <button
              className="text-red-800"
              onClick={() => onChange(rows.filter((_, i) => i !== index))}
            >
              Remove
            </button>
          </div>
          {Object.keys(lists[group]).map((key) => (
            <Field
              group={group}
              key={key}
              name={key}
              original=""
              value={row[key] || ''}
              onChange={(v) => onChange(rows.map((r, i) => (i === index ? { ...r, [key]: v } : r)))}
            />
          ))}
        </div>
      ))}
      {rows.length < (faq ? 100 : 4) && (
        <button className="btn-secondary" onClick={() => onChange([...rows, lists[group]])}>
          {faq ? 'Add FAQ' : 'Add post'}
        </button>
      )}
      {faq && (
        <p className="text-xs text-stone-600">
          Publishing an empty list restores the original questions.
        </p>
      )}
    </div>
  );
}

export default function StorefrontEditor() {
  const { data, isLoading, isError, refetch } = useGetAdminSettingsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [update, { isLoading: saving }] = useUpdateAdminSettingsMutation();
  const [selected, select] = useState('Home');
  const [query, search] = useState('');
  const [drafts, setDrafts] = useState({});
  if (isLoading) return <p>Loading storefront settings…</p>;
  if (isError)
    return (
      <button className="btn-secondary" onClick={refetch}>
        Retry loading settings
      </button>
    );
  const settings = data?.data?.settings || {};
  const values = (key) => drafts[key] ?? initial(key, settings);
  const term = query.trim().toLowerCase();
  const visible = (key) => {
    const content = values(key);
    const all = matches(title(key), term);
    return Object.entries(fields[key] || {}).filter(
      ([id, original]) =>
        all ||
        matches(labelFor(id, original), term) ||
        matches(original, term) ||
        matches(content[id], term)
    );
  };
  const filtered = groups.filter(
    (key) =>
      !term ||
      visible(key).length ||
      (lists[key] && (matches(title(key), term) || matches(JSON.stringify(values(key)), term)))
  );
  const group = filtered.includes(selected) ? selected : filtered[0];
  const current = group && values(group);
  const change = (next) => setDrafts((prev) => ({ ...prev, [group]: next }));
  const dirty = Object.keys(drafts);
  async function publish() {
    const payload = {};
    for (const section of dirty) {
      const draft = drafts[section];
      if (lists[section]) {
        if (section === 'faqs' && draft.some((row) => !row.question?.trim() || !row.answer?.trim()))
          return toast.error('Complete each FAQ before publishing');
        if (
          section === 'instagramShowcase' &&
          draft.some(
            (row) =>
              fieldError('imageUrl', row.imageUrl, '') ||
              (row.postUrl && fieldError('imageUrl', row.postUrl, ''))
          )
        )
          return toast.error('Check Instagram post and image URLs');
        payload[section] = draft;
        continue;
      }
      const overrides = {};
      for (const [key, original] of Object.entries(fields[section])) {
        const value = typeof draft[key] === 'string' ? draft[key].trim() : draft[key];
        const error = fieldError(key, value, original);
        if (error) {
          select(section);
          search('');
          return toast.error(title(section) + ' · ' + labelFor(key, original) + ' — ' + error);
        }
        if (value !== original) overrides[key] = value;
      }
      payload.storefrontContent ??= {};
      payload.storefrontContent[section] = overrides;
    }
    try {
      await update(payload).unwrap();
      await refetch();
      setDrafts({});
      toast.success('Storefront changes published');
    } catch (err) {
      toast.error(err?.data?.message || 'Could not publish. Your edits are still here.');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Storefront Editor</h1>
          <p className="mt-1 text-sm text-stone-600">
            Edit customer pages, images and navigation. Publish to apply your changes.
          </p>
        </div>
        <Link
          className="inline-flex items-center gap-1 text-sm"
          to="/"
          target="_blank"
          rel="noopener"
        >
          View store <ArrowUpRight size={16} />
        </Link>
      </div>
      <div className="flex flex-wrap gap-4 text-sm underline underline-offset-4">
        <Link to="/admin/cms">Logo, announcements, hero, banners & policies</Link>
        <Link to="/admin/products">Products & prices</Link>
        <Link to="/admin/categories">Categories</Link>
        <Link to="/admin/settings">Store settings</Link>
      </div>
      <div className="sticky top-16 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-white p-3 shadow-sm">
        <input
          type="search"
          aria-label="Find content"
          placeholder="Find a page or text…"
          value={query}
          onChange={(e) => {
            search(e.target.value);
            const match = groups.find(
              (k) => title(k).toLowerCase() === e.target.value.trim().toLowerCase()
            );
            if (match) select(match);
          }}
          className="min-w-0 flex-1 basis-44 rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />
        {dirty.length > 0 && (
          <button disabled={saving} className="text-xs" onClick={() => setDrafts({})}>
            Discard edits
          </button>
        )}
        <button className="btn-primary" disabled={!dirty.length || saving} onClick={publish}>
          {saving ? 'Publishing…' : 'Publish changes'}
          {dirty.length > 0 && ' (' + dirty.length + ')'}
        </button>
      </div>
      {!group ? (
        <p>No matching content.</p>
      ) : (
        <fieldset
          disabled={saving}
          className="grid min-w-0 gap-5 lg:grid-cols-[220px_minmax(0,1fr)]"
        >
          <select
            aria-label="Page or section"
            className="rounded-lg border p-3 lg:hidden"
            value={group}
            onChange={(e) => select(e.target.value)}
          >
            {filtered.map((k) => (
              <option key={k} value={k}>
                {title(k)}
              </option>
            ))}
          </select>
          <div className="sticky top-40 hidden max-h-[calc(100vh-11rem)] space-y-1 overflow-auto self-start lg:block">
            {filtered.map((k) => (
              <button
                key={k}
                className={
                  'block w-full rounded-lg px-3 py-2 text-left text-sm ' +
                  (group === k ? 'bg-stone-900 text-white' : 'hover:bg-stone-100')
                }
                onClick={() => {
                  select(k);
                  window.scrollTo({ top: 0, behavior: 'instant' });
                }}
              >
                {title(k)}
                {drafts[k] && ' •'}
              </button>
            ))}
          </div>
          <section className="min-w-0 rounded-xl border border-stone-200 bg-white p-5">
            <div className="mb-5 flex flex-wrap justify-between gap-2">
              <h2 className="text-xl font-semibold">{title(group)}</h2>
              {!lists[group] && (
                <button className="text-xs underline" onClick={() => change(fields[group])}>
                  Restore section defaults
                </button>
              )}
            </div>
            {lists[group] ? (
              <ListEditor group={group} rows={current} onChange={change} />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                {visible(group)
                  .sort(
                    (a, b) => Number(typeof b[1] === 'boolean') - Number(typeof a[1] === 'boolean')
                  )
                  .map(([key, original]) => (
                    <Field
                      group={group}
                      key={key}
                      name={key}
                      original={original}
                      value={current[key]}
                      reset={() => change({ ...current, [key]: original })}
                      onChange={(v) => change({ ...current, [key]: v })}
                    />
                  ))}
              </div>
            )}
          </section>
        </fieldset>
      )}
    </div>
  );
}
