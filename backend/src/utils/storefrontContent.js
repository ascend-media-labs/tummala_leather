import ApiError from './ApiError.js';

function check(condition, message) {
  if (!condition) throw new ApiError(400, message);
}

function validObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

function checkUrl(value, internal = false) {
  check(typeof value === 'string' && !/[\s\\"'<>]/.test(value), 'Invalid storefront URL');
  if (/^\/(?!\/)/.test(value)) return;
  check(!internal && /^https:\/\/[^/]+/i.test(value), 'Use a store path or HTTPS media URL');
  try {
    new URL(value);
  } catch {
    throw new ApiError(400, 'Invalid HTTPS URL');
  }
}

// Each submitted group replaces only its own overrides. An empty group restores defaults.
export function prepareStorefrontUpdate(update, existing) {
  if (Object.hasOwn(update, 'storefrontContent')) {
    const groups = update.storefrontContent;
    check(validObject(groups), 'Invalid storefront content');
    const next = { ...existing?.storefrontContent };
    for (const [group, fields] of Object.entries(groups)) {
      check(/^[A-Z][a-zA-Z0-9]{0,63}$/.test(group) && validObject(fields), 'Invalid section');
      check(Object.keys(fields).length <= 150, 'Too many fields');
      for (const [key, value] of Object.entries(fields)) {
        check(
          /^[a-z][a-zA-Z0-9]{0,99}$/.test(key) && !Object.hasOwn(Object.prototype, key),
          'Invalid field'
        );
        if (typeof value === 'boolean' && key.startsWith('show')) continue;
        check(
          typeof value === 'string' && value.trim() && value.length <= 3000,
          'Invalid content for ' + key
        );
        if (/^color[A-Z]/.test(key)) check(/^#[a-f0-9]{6}$/i.test(value), 'Invalid color');
        if (key.startsWith('route') || key.startsWith('image'))
          checkUrl(value, key.startsWith('route'));
      }
      if (Object.keys(fields).length) next[group] = fields;
      else delete next[group];
    }
    check(Buffer.byteLength(JSON.stringify(next)) <= 300000, 'Storefront content is too large');
    update.storefrontContent = next;
  }
  if (update.announcementBar?.link) checkUrl(update.announcementBar.link);
  if (update.socialLinks?.instagramUrl) checkUrl(update.socialLinks.instagramUrl);
  if (Array.isArray(update.hero3d?.items)) {
    for (const item of update.hero3d.items) {
      if (item?.imageUrl) checkUrl(item.imageUrl);
      if (item?.openImageUrl) checkUrl(item.openImageUrl);
    }
  }
  if (update.logo?.url) checkUrl(update.logo.url);
  if (update.aboutUs?.imageUrl) checkUrl(update.aboutUs.imageUrl);
  if (Object.hasOwn(update, 'instagramShowcase')) {
    check(
      Array.isArray(update.instagramShowcase) && update.instagramShowcase.length <= 4,
      'Use up to four posts'
    );
    for (const post of update.instagramShowcase) {
      checkUrl(post?.imageUrl);
      if (post.postUrl) checkUrl(post.postUrl);
      check(
        typeof post.caption === 'string' && post.caption.length <= 3000,
        'Invalid post caption'
      );
    }
  }
  if (Object.hasOwn(update, 'faqs')) {
    check(Array.isArray(update.faqs) && update.faqs.length <= 100, 'Use up to 100 FAQs');
    for (const faq of update.faqs) {
      check(
        [faq?.question, faq?.answer].every(
          (v) => typeof v === 'string' && v.trim() && v.length <= 3000
        ),
        'Enter each question and answer'
      );
      check(!faq.category || typeof faq.category === 'string', 'Invalid FAQ category');
    }
  }
}
