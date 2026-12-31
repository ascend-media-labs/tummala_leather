import { useState } from 'react';

const sizes = {
  desktop: [
    1920,
    540,
    'Wide banner (32:9). Keep text and focal subject centred inside 1600 × 450 px. Displayed up to 420 px tall on desktop.',
  ],
  mobile: [
    1080,
    720,
    'Compact 3:2 mobile banner (displayed at ~260 px height). Keep focal subject centred.',
  ],
  promo: [400, 400, 'Square thumbnail for the promo strip.'],
  showroom: [
    1200,
    1200,
    'Centre the product with space around it. Match the open and closed views.',
  ],
  logo: [512, 512, 'Use a square mark with a transparent background.'],
  about: [1800, 600, 'Keep the main subject near the centre.'],
  category: [
    1200,
    1200,
    'Use a square photo for Shop by Category. Centre the product with space around it.',
  ],
  product: [1200, 1500, 'Use the same portrait ratio for the gallery and hover photo.'],
  AuthLayout: [1200, 1200, 'Keep the subject centred for the shorter mobile layout.'],
  Home: [1200, 900, 'Keep the main subject centred for the homepage story.'],
  AntigravityHero3D: [1920, 1080, 'Keep details near the centre behind the showroom.'],
  SignatureCollections: [1200, 1600, 'Portrait collection cover. Leave space for the caption.'],
  instagramShowcase: [1080, 1080, 'Square post thumbnail.'],
  imageImagesHeroHandbagJpg: [1600, 800, 'Handbag feature. Place the product on the right, keep left clear for text.'],
  imageImagesHeroEditorialBeltJpg: [1600, 800, 'Cognac belt. Place the product on the right, keep left clear for text.'],
  imageImagesHeroEditorialBeltJpg2: [1600, 800, 'Ivory belt. Place the product on the right, keep left clear for text.'],
  imageImagesHeroLaptopBagJpg: [1600, 800, 'Laptop bag. Place the product on the right, keep left clear for text.'],
  imageImagesHeroEditorialBackpackJpg: [1600, 800, 'Backpack. Place the product on the right, keep left clear for text.'],
};

function ratio(width, height) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const divisor = gcd(width, height);
  return width / divisor > 20 || height / divisor > 20
    ? (width / height).toFixed(2) + ':1'
    : width / divisor + ':' + height / divisor;
}

export function ImageSizeGuide({ kind, dimensions, original }) {
  const [width, height, tip] = sizes[kind];
  const mismatch =
    dimensions && Math.abs((dimensions.width * height) / (dimensions.height * width) - 1) > 0.01;
  const smaller = dimensions && (dimensions.width < width || dimensions.height < height);
  return (
    <div className="my-2 space-y-1 rounded-lg bg-stone-100 px-3 py-2 text-xs leading-5 text-stone-700">
      <p className="font-semibold text-stone-950">
        Recommended {width} × {height} px · {ratio(width, height)}
      </p>
      <p>{tip}</p>
      {original && dimensions && original.width !== dimensions.width && (
        <p>
          Original file {original.width} × {original.height} px
        </p>
      )}
      {dimensions && (
        <div aria-live="polite">
          <p className="font-medium">
            Current image {dimensions.width} × {dimensions.height} px ·{' '}
            {ratio(dimensions.width, dimensions.height)}
          </p>
          {mismatch ? (
            <p className="font-medium text-amber-900">
              Different proportions. Export at {width} × {height} px for the intended fit.
            </p>
          ) : smaller ? (
            <p className="text-amber-900">Correct ratio. A larger file will look sharper.</p>
          ) : (
            <p className="text-green-800">Matches the recommended ratio.</p>
          )}
        </div>
      )}
    </div>
  );
}

export function ImagePreview({ kind, src, alt = 'Image preview' }) {
  const [image, setImage] = useState(null);
  const current = image?.src === src ? image : null;
  return (
    <>
      <ImageSizeGuide kind={kind} dimensions={current?.dimensions} />
      {src &&
        (current?.failed ? (
          <p className="text-xs text-red-700">Preview unavailable. Check the image link.</p>
        ) : (
          <img
            key={src}
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            className="mt-2 h-28 w-full rounded-md bg-stone-100 object-contain"
            onLoad={({ currentTarget: img }) =>
              setImage({ src, dimensions: { width: img.naturalWidth, height: img.naturalHeight } })
            }
            onError={() => setImage({ src, failed: true })}
          />
        ))}
    </>
  );
}
