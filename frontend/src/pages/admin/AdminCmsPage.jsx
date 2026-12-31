import { ImagePreview } from '../../components/admin/ImageSizeGuide.jsx';
import ActionPage, {
  useActionPage,
  usePageDraft,
  RecordUnavailable,
} from '../../components/common/ActionPage.jsx';
import { storyFor } from '../../features/customer/atelierContent.js';
import ShowroomImageField from '../../components/admin/ShowroomImageField.jsx';
import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Power, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import {
  Badge,
  Button,
  Card,
  DataTable,
  Input,
  SelectDropdown,
} from '../../components/common/index.js';
import {
  useCreateBannerMutation,
  useUpdateBannerMutation,
  useDeleteBannerMutation,
  useGetAdminBannersQuery,
  useToggleBannerStatusMutation,
} from '../../features/customer/storefrontApi.js';
import {
  useGetAdminCategoriesQuery,
  useGetAdminProductsQuery,
  useGetAdminSettingsQuery,
  useUpdateAdminCategoryMutation,
  useUpdateAdminProductMutation,
  useUpdateAdminSettingsMutation,
} from '../../features/admin/adminApi.js';
import { DEFAULT_FAQS } from '../../features/customer/defaultFaqs.js';

const TABS = [
  { id: 'banners', label: 'Banners' },
  { id: 'hero3d', label: '3D Hero Showroom' },
  { id: 'site', label: 'Announcement, About & Contact' },
  { id: 'social_seo', label: 'Social & SEO' },
  { id: 'policies', label: 'Legal Policies' },
  { id: 'faqs', label: 'FAQs' },
  { id: 'merchandising', label: 'Featured & Sections' },
];

export default function AdminCmsPage({ title = 'CMS & Storefront Banners' }) {
  const [uploadingImage, setUploadingImage] = useState(false);
  const [activeTab, setActiveTab] = useState('banners');
  const { action, id, openPage, back } = useActionPage();
  const [bannerForm, setBannerForm] = useState({});
  const [updateBanner, { isLoading: updatingBanner }] = useUpdateBannerMutation();
  const initializeBanner = (banner) => {
    setBannerForm({
      id: banner?._id,
      title: banner?.title || '',
      subtitle: banner?.subtitle || '',
      image: banner?.image,
      imageUrl: banner?.image?.url || '',
      ctaLabel: banner?.ctaLabel ?? 'Shop Now',
      ctaLink: banner?.ctaLink ?? '/shop',
      placement: banner?.placement || 'collection',
      sortOrder: banner?.sortOrder ?? 0,
    });
  };

  const { data: bannerData, isLoading: loadingBanners } = useGetAdminBannersQuery();
  const [createBanner, { isLoading: creatingBanner }] = useCreateBannerMutation();
  const [toggleBanner] = useToggleBannerStatusMutation();
  const [deleteBanner] = useDeleteBannerMutation();

  const { data: settingsData, refetch: refetchSettings } = useGetAdminSettingsQuery();
  const { data: catData } = useGetAdminCategoriesQuery();
  const { data: prodData } = useGetAdminProductsQuery({ page: 1, limit: 100 });
  const [updateSettings, { isLoading: savingSettings }] = useUpdateAdminSettingsMutation();
  const [updateCategory] = useUpdateAdminCategoryMutation();
  const [updateProduct] = useUpdateAdminProductMutation();
  const [cms, setCms] = useState({
    announcementText: '',
    announcementLink: '/shop',
    announcementActive: true,
    logoUrl: '',
    aboutHeading: '',
    aboutStory: '',
    aboutImage: '',
    hours: '',
    contactEmail: '',
    contactPhone: '',
    contactAddress: '',
    instagramUrl: '',
    whatsappNumber: '',
    facebookUrl: '',
    youtubeUrl: '',
    seoTitle: '',
    seoDescription: '',
    seoKeywords: '',
    seoOgImageUrl: '',
    privacyPolicy: '',
    termsOfService: '',
    shippingPolicy: '',
    returnPolicy: '',
    cancellationPolicy: '',
    cookiePolicy: '',
  });
  const [faqs, setFaqs] = useState([]);

  const [hero3dConfig, setHero3dConfig] = useState({
    enabled: true,
    rotationSpeed: 0.35,
    transitionDurationMs: 5000,
    items: [],
  });

  useEffect(() => {
    const s = settingsData?.data?.settings;
    if (!s) return;
    setCms({
      announcementText: s.announcementBar?.text || '',
      announcementLink: s.announcementBar?.link || '/shop',
      announcementActive: s.announcementBar?.isActive !== false,
      logoUrl: s.logo?.url || '',
      aboutHeading: s.aboutUs?.heading || '',
      aboutStory: storyFor(s.aboutUs),
      aboutImage: s.aboutUs?.imageUrl || '',
      hours: s.contactInfo?.hours || '',
      contactEmail: s.contactInfo?.email || '',
      contactPhone: s.contactInfo?.phone || '',
      contactAddress: s.contactInfo?.address || '',
      instagramUrl: s.socialLinks?.instagramUrl || '',
      whatsappNumber: s.socialLinks?.whatsappNumber || '',
      facebookUrl: s.socialLinks?.facebookUrl || '',
      youtubeUrl: s.socialLinks?.youtubeUrl || '',
      seoTitle: s.seoDefaults?.siteTitle || '',
      seoDescription: s.seoDefaults?.metaDescription || '',
      seoKeywords: s.seoDefaults?.keywords || '',
      seoOgImageUrl: s.seoDefaults?.ogImageUrl || '',
      privacyPolicy: s.legalPolicies?.privacyPolicy || '',
      termsOfService: s.legalPolicies?.termsOfService || '',
      shippingPolicy: s.legalPolicies?.shippingPolicy || '',
      returnPolicy: s.legalPolicies?.returnPolicy || '',
      cancellationPolicy: s.legalPolicies?.cancellationPolicy || '',
      cookiePolicy: s.legalPolicies?.cookiePolicy || '',
    });
    setFaqs(s.faqs?.length ? s.faqs : DEFAULT_FAQS);
    if (s.hero3d) {
      setHero3dConfig({
        enabled: s.hero3d.enabled !== false,
        rotationSpeed: Number(s.hero3d.rotationSpeed ?? 0.35),
        transitionDurationMs: Number(s.hero3d.transitionDurationMs ?? 5000),
        items: Array.isArray(s.hero3d.items) ? s.hero3d.items : [],
      });
    }
  }, [settingsData]);

  const banners = bannerData?.data?.banners || [];

  const handleSaveBanner = async (e) => {
    e.preventDefault();
    if (uploadingImage || creatingBanner || updatingBanner) return;
    try {
      const payload = {
        title: bannerForm.title,
        subtitle: bannerForm.subtitle,
        image: { ...bannerForm.image, url: bannerForm.imageUrl },
        sortOrder: Number(bannerForm.sortOrder),
        ctaLabel: bannerForm.ctaLabel,
        ctaLink: bannerForm.ctaLink,
        placement: bannerForm.placement,
      };
      if (bannerForm.id) await updateBanner({ id: bannerForm.id, ...payload }).unwrap();
      else await createBanner(payload).unwrap();
      toast.success('Banner saved');
      back();
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to save banner');
    }
  };

  const handleSaveCms = async (e) => {
    e.preventDefault();
    if (uploadingImage) return;
    try {
      await updateSettings({
        logo: { url: cms.logoUrl, alt: 'Tummala Group' },
        announcementBar: {
          text: cms.announcementText,
          link: cms.announcementLink,
          isActive: cms.announcementActive,
        },
        aboutUs: { heading: cms.aboutHeading, story: cms.aboutStory, imageUrl: cms.aboutImage },
        contactInfo: {
          email: cms.contactEmail,
          phone: cms.contactPhone,
          address: cms.contactAddress,
          hours: cms.hours,
        },
        socialLinks: {
          instagramUrl: cms.instagramUrl,
          whatsappNumber: cms.whatsappNumber,
          facebookUrl: cms.facebookUrl,
          youtubeUrl: cms.youtubeUrl,
        },
        seoDefaults: {
          siteTitle: cms.seoTitle,
          metaDescription: cms.seoDescription,
          keywords: cms.seoKeywords,
          ogImageUrl: cms.seoOgImageUrl,
        },
        legalPolicies: {
          privacyPolicy: cms.privacyPolicy,
          termsOfService: cms.termsOfService,
          shippingPolicy: cms.shippingPolicy,
          returnPolicy: cms.returnPolicy,
          cancellationPolicy: cms.cancellationPolicy,
          cookiePolicy: cms.cookiePolicy,
        },
        faqs: faqs.filter((f) => f.question?.trim() && f.answer?.trim()),
        hero3d: hero3dConfig,
      }).unwrap();
      refetchSettings();
      toast.success('Website CMS content saved');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to save CMS content');
    }
  };

  const bannerColumns = [
    {
      key: 'preview',
      header: 'Preview',
      render: (r) =>
        r.image?.url ? (
          <img
            src={r.image.url}
            alt={r.title || 'Banner'}
            className="h-12 w-28 rounded border border-beige-200 bg-stone-100 object-cover"
          />
        ) : (
          <span className="text-xs text-stone-400">No image</span>
        ),
    },
    {
      key: 'title',
      header: 'Title',
      render: (r) => <span className="font-semibold">{r.title}</span>,
    },
    {
      key: 'placement',
      header: 'Placement & Size',
      render: (r) => (
        <div className="space-y-1">
          <Badge variant="tan">{r.placement}</Badge>
          <p className="text-[11px] text-stone-500">
            {r.placement === 'promo_strip' ? '400 × 400 px (1:1)' : '1920 × 540 px (32:9)'}
          </p>
        </div>
      ),
    },
    {
      key: 'isActive',
      header: 'Active',
      render: (r) => (
        <Badge variant={r.isActive ? 'sage' : 'danger'}>{r.isActive ? 'Yes' : 'No'}</Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => openPage('edit', r._id)}
            className="text-xs underline"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => toggleBanner(r._id)}
            aria-label="Toggle banner"
            className="rounded-lg p-1.5 hover:bg-beige-100"
          >
            <Power className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => deleteBanner(r._id)}
            aria-label="Delete banner"
            className="rounded-lg p-1.5 text-pastel-terracotta hover:bg-beige-100"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  const banner = banners.find((item) => String(item._id) === id);
  usePageDraft(action, id, banner, initializeBanner);
  if (action === 'edit' && !banner)
    return <RecordUnavailable loading={loadingBanners} back={back} />;
  if (action === 'add' || action === 'edit')
    return (
      <ActionPage
        onBack={back}
        disabled={uploadingImage || creatingBanner || updatingBanner}
        title={bannerForm.id ? 'Edit Storefront Banner' : 'Create Storefront Banner'}
      >
        <form onSubmit={handleSaveBanner}>
          <fieldset
            disabled={uploadingImage || creatingBanner || updatingBanner}
            className="grid min-w-0 items-start gap-5 p-1 md:grid-cols-2"
          >
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input
                  label="Title"
                  value={bannerForm.title}
                  onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
                  required
                />
              </div>
              <Input
                label="Button label"
                value={bannerForm.ctaLabel}
                onChange={(e) => setBannerForm({ ...bannerForm, ctaLabel: e.target.value })}
              />
              <Input
                label="Button link"
                value={bannerForm.ctaLink}
                onChange={(e) => setBannerForm({ ...bannerForm, ctaLink: e.target.value })}
              />
              <div className="sm:col-span-2">
                <Input
                  label="Subtitle"
                  value={bannerForm.subtitle}
                  onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })}
                />
              </div>
              <Input
                label="Display order"
                type="number"
                value={bannerForm.sortOrder}
                onChange={(e) => setBannerForm({ ...bannerForm, sortOrder: e.target.value })}
              />

              <SelectDropdown
                label="Placement"
                value={bannerForm.placement}
                onChange={(e) => setBannerForm({ ...bannerForm, placement: e.target.value })}
                options={[
                  { value: 'hero', label: 'Hero' },
                  { value: 'collection', label: 'Collection' },
                  { value: 'promo_strip', label: 'Promo Strip' },
                ]}
              />
            </div>
            <div className="min-w-0 space-y-2">
              <div className="rounded-xl border border-beige-200 bg-ivory-50 px-3.5 py-2.5 text-xs text-espresso-700">
                <p className="font-semibold text-espresso-900">
                  Banner Dimensions Guide
                </p>
                {bannerForm.placement === 'promo_strip' ? (
                  <p className="mt-0.5">
                    Promo Strip thumbnail: <strong>400 × 400 px</strong> (1:1 square).
                  </p>
                ) : (
                  <p className="mt-0.5">
                    Desktop: <strong>1920 × 540 px</strong> (32:9, max height 420 px) · Mobile:{' '}
                    <strong>1080 × 720 px</strong> (3:2, height 260 px).
                  </p>
                )}
              </div>
              <ShowroomImageField
                label="Banner image URL"
                kind={bannerForm.placement === 'promo_strip' ? 'promo' : 'desktop'}
                maxWidth={bannerForm.placement === 'promo_strip' ? undefined : 1920}
                required
                value={bannerForm.imageUrl}
                onBusy={setUploadingImage}
                onChange={(url) => setBannerForm((prev) => ({ ...prev, imageUrl: url }))}
              />
              {bannerForm.placement !== 'promo_strip' && (
                <>
                  <p className="text-xs leading-5 text-stone-600">
                    Recommended 1920 × 540 px (32:9) in JPG/PNG/WebP under 500 KB. Desktop uploads
                    are resized to a maximum width of 1920 px.
                  </p>
                  <ShowroomImageField
                    label="Mobile image URL (optional)"
                    kind="mobile"
                    maxWidth={1080}
                    value={bannerForm.image?.mobileUrl}
                    onBusy={setUploadingImage}
                    onChange={(mobileUrl) =>
                      setBannerForm((prev) => ({ ...prev, image: { ...prev.image, mobileUrl } }))
                    }
                  />
                  <p className="text-xs text-stone-600">
                    Leave blank to use the desktop image on mobile.
                  </p>
                </>
              )}
              {bannerForm.placement !== 'collection' && (
                <p className="text-xs text-stone-600">
                  Enable hero banners and promo strips in Storefront Editor under Homepage.
                </p>
              )}
            </div>
          </fieldset>
          <div className="mt-4 flex justify-end gap-2">
            <Button
              variant="secondary"
              disabled={uploadingImage || creatingBanner || updatingBanner}
              onClick={() => back()}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={uploadingImage}
              isLoading={creatingBanner || updatingBanner}
            >
              Save Banner
            </Button>
          </div>
        </form>
      </ActionPage>
    );

  return (
    <div className="space-y-6">
      <SeoHead title={`${title} — Tummala Admin`} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-espresso-900">{title}</h1>
        <Link to="/admin/storefront" className="text-sm underline">
          Open Storefront Editor
        </Link>
        {activeTab === 'banners' && (
          <Button variant="primary" size="sm" onClick={() => openPage('add')}>
            <Plus className="h-4 w-4" />
            Add Banner
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-b border-beige-200 pb-3">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            disabled={uploadingImage}
            onClick={() => setActiveTab(t.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
              activeTab === t.id
                ? 'bg-espresso-900 text-ivory-50'
                : 'bg-beige-100 text-espresso-800 hover:ring-1 hover:ring-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'banners' && (
        <DataTable
          columns={bannerColumns}
          data={banners}
          isLoading={loadingBanners}
          emptyTitle="No banners configured"
        />
      )}

      {(activeTab === 'site' || activeTab === 'hero3d') && (
        <Card className="max-w-4xl p-6">
          <form onSubmit={handleSaveCms} className="space-y-4">
            {activeTab === 'hero3d' && (
              <fieldset disabled={uploadingImage || savingSettings} className="min-w-0 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-beige-200 bg-ivory-100 p-3.5">
                  <div>
                    <p className="text-sm font-semibold text-espresso-900">
                      3D Antigravity Hero Showroom
                    </p>
                    <p className="text-xs text-espresso-700">
                      Provide a .glb/.gltf URL for true 360° 3D models, or paste an image URL or
                      upload a photo below. Save CMS changes to publish.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-espresso-900">
                      <input
                        type="checkbox"
                        checked={hero3dConfig.enabled !== false}
                        onChange={(e) =>
                          setHero3dConfig({ ...hero3dConfig, enabled: e.target.checked })
                        }
                        className="h-4 w-4 accent-leather-600"
                      />
                      Enabled on Homepage
                    </label>
                    <Button
                      type="submit"
                      size="sm"
                      variant="primary"
                      disabled={uploadingImage}
                      isLoading={savingSettings}
                    >
                      Save Changes
                    </Button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Rotation Speed (rad/s)"
                    type="number"
                    step="0.05"
                    min="0"
                    max="2"
                    value={hero3dConfig.rotationSpeed}
                    onChange={(e) =>
                      setHero3dConfig({ ...hero3dConfig, rotationSpeed: Number(e.target.value) })
                    }
                  />
                  <Input
                    label="Transition Duration (ms)"
                    type="number"
                    step="500"
                    min="2500"
                    max="15000"
                    value={hero3dConfig.transitionDurationMs}
                    onChange={(e) =>
                      setHero3dConfig({
                        ...hero3dConfig,
                        transitionDurationMs: Number(e.target.value),
                      })
                    }
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-espresso-800">
                    3D Showroom Categories ({hero3dConfig.items.length})
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setHero3dConfig((prev) => ({
                        ...prev,
                        items: [
                          ...prev.items,
                          {
                            categorySlug: `category-${prev.items.length + 1}`,
                            categoryName: 'New Leather Category',
                            headline: 'Handcrafted in India',
                            tagline: 'Full-grain leather craftsmanship.',
                            ctaLabel: 'Shop Collection',
                            ctaLink: '/shop',
                            shapePreset: 'handbag',
                            leatherColor: '#ffffff',
                            modelUrl: '',
                            imageUrl: '',
                            sortOrder: prev.items.length + 1,
                            isActive: true,
                          },
                        ],
                      }))
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add 3D Item
                  </Button>
                </div>

                <div className="space-y-4">
                  {[...hero3dConfig.items].reverse().map((item, displayIndex) => {
                    // Keep edits and saved positions in storefront order.
                    const idx = hero3dConfig.items.length - 1 - displayIndex;
                    const moveItem = (dir) => {
                      const target = idx - dir;
                      if (target < 0 || target >= hero3dConfig.items.length) return;
                      const next = [...hero3dConfig.items];
                      const [moved] = next.splice(idx, 1);
                      next.splice(target, 0, moved);
                      const reindexed = next.map((entry, i) => ({ ...entry, sortOrder: i + 1 }));
                      setHero3dConfig({ ...hero3dConfig, items: reindexed });
                    };
                    return (
                      <div
                        key={item.categorySlug || idx}
                        className="space-y-3 rounded-xl border border-beige-200 bg-ivory-100 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-espresso-900">
                              #{idx + 1} — {item.categoryName || 'Untitled'}
                            </span>
                            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-espresso-700">
                              <input
                                type="checkbox"
                                checked={item.isActive !== false}
                                onChange={(e) => {
                                  const next = [...hero3dConfig.items];
                                  next[idx] = { ...next[idx], isActive: e.target.checked };
                                  setHero3dConfig({ ...hero3dConfig, items: next });
                                }}
                                className="h-3.5 w-3.5 accent-leather-600"
                              />
                              Active
                            </label>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => moveItem(-1)}
                              disabled={displayIndex === 0}
                              aria-label="Move item up"
                              className="rounded-md border border-beige-300 bg-ivory-50 p-1 text-espresso-800 hover:bg-beige-100 disabled:opacity-40"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveItem(1)}
                              disabled={displayIndex === hero3dConfig.items.length - 1}
                              aria-label="Move item down"
                              className="rounded-md border border-beige-300 bg-ivory-50 p-1 text-espresso-800 hover:bg-beige-100 disabled:opacity-40"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setHero3dConfig((prev) => ({
                                  ...prev,
                                  items: prev.items
                                    .filter((_, i) => i !== idx)
                                    .map((entry, i) => ({ ...entry, sortOrder: i + 1 })),
                                }))
                              }
                              className="ml-2 text-xs text-pastel-terracotta hover:underline"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-4">
                          <Input
                            label="Category Name"
                            value={item.categoryName || ''}
                            onChange={(e) => {
                              const next = [...hero3dConfig.items];
                              next[idx] = { ...next[idx], categoryName: e.target.value };
                              setHero3dConfig({ ...hero3dConfig, items: next });
                            }}
                          />
                          <Input
                            label="Category Slug"
                            value={item.categorySlug || ''}
                            onChange={(e) => {
                              const next = [...hero3dConfig.items];
                              next[idx] = { ...next[idx], categorySlug: e.target.value };
                              setHero3dConfig({ ...hero3dConfig, items: next });
                            }}
                          />
                          <Input
                            label="Headline"
                            value={item.headline || ''}
                            onChange={(e) => {
                              const next = [...hero3dConfig.items];
                              next[idx] = { ...next[idx], headline: e.target.value };
                              setHero3dConfig({ ...hero3dConfig, items: next });
                            }}
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <Input
                              label="CTA Label"
                              value={item.ctaLabel || 'Shop Collection'}
                              onChange={(e) => {
                                const next = [...hero3dConfig.items];
                                next[idx] = { ...next[idx], ctaLabel: e.target.value };
                                setHero3dConfig({ ...hero3dConfig, items: next });
                              }}
                            />
                            <Input
                              label="CTA Link"
                              value={item.ctaLink || ''}
                              onChange={(e) => {
                                const next = [...hero3dConfig.items];
                                next[idx] = { ...next[idx], ctaLink: e.target.value };
                                setHero3dConfig({ ...hero3dConfig, items: next });
                              }}
                            />
                          </div>
                        </div>
                        <Input
                          label="Tagline"
                          value={item.tagline || ''}
                          onChange={(e) => {
                            const next = [...hero3dConfig.items];
                            next[idx] = { ...next[idx], tagline: e.target.value };
                            setHero3dConfig({ ...hero3dConfig, items: next });
                          }}
                        />
                        <div className="grid gap-3 sm:grid-cols-4">
                          <SelectDropdown
                            label="3D Shape Preset"
                            value={item.shapePreset || 'handbag'}
                            onChange={(e) => {
                              const next = [...hero3dConfig.items];
                              next[idx] = { ...next[idx], shapePreset: e.target.value };
                              setHero3dConfig({ ...hero3dConfig, items: next });
                            }}
                            options={[
                              { value: 'handbag', label: 'Handbag' },
                              { value: 'wallet', label: 'Wallet' },
                              { value: 'belt', label: 'Belt' },
                              { value: 'backpack', label: 'Backpack' },
                              { value: 'laptop_bag', label: 'Laptop Bag' },
                              { value: 'travel_bag', label: 'Travel Bag' },
                              { value: 'footwear', label: 'Footwear' },
                              { value: 'jacket', label: 'Jacket' },
                            ]}
                          />
                          <div>
                            <label className="mb-1 block text-xs font-medium text-espresso-800">
                              Leather Color
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={item.leatherColor || '#ffffff'}
                                onChange={(e) => {
                                  const next = [...hero3dConfig.items];
                                  next[idx] = { ...next[idx], leatherColor: e.target.value };
                                  setHero3dConfig({ ...hero3dConfig, items: next });
                                }}
                                aria-label="Pick leather color"
                                className="h-10 w-10 shrink-0 cursor-pointer rounded-lg border border-beige-300 bg-ivory-50 p-1"
                              />
                              <input
                                type="text"
                                value={item.leatherColor || '#ffffff'}
                                onChange={(e) => {
                                  const next = [...hero3dConfig.items];
                                  next[idx] = { ...next[idx], leatherColor: e.target.value };
                                  setHero3dConfig({ ...hero3dConfig, items: next });
                                }}
                                className="w-full rounded-xl border border-beige-300 bg-ivory-50 px-3 py-2 text-sm text-espresso-900"
                              />
                            </div>
                          </div>
                          <Input
                            label="3D Model URL (.glb/.gltf)"
                            value={item.modelUrl || ''}
                            onChange={(e) => {
                              const next = [...hero3dConfig.items];
                              next[idx] = { ...next[idx], modelUrl: e.target.value };
                              setHero3dConfig({ ...hero3dConfig, items: next });
                            }}
                            placeholder="Optional GLB URL"
                          />
                          <div className="grid min-w-0 gap-3 sm:col-span-4 sm:grid-cols-2">
                            {['imageUrl', 'openImageUrl'].map((key) => (
                              <ShowroomImageField
                                key={key}
                                label={key === 'imageUrl' ? 'Fallback image' : 'Open-state image'}
                                value={item[key] || ''}
                                onBusy={setUploadingImage}
                                onChange={(url) =>
                                  setHero3dConfig((prev) => ({
                                    ...prev,
                                    items: prev.items.map((entry, i) =>
                                      i === idx ? { ...entry, [key]: url } : entry
                                    ),
                                  }))
                                }
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </fieldset>
            )}
            {activeTab === 'site' && (
              <>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={cms.announcementActive}
                    onChange={(e) => setCms({ ...cms, announcementActive: e.target.checked })}
                  />{' '}
                  Show announcement bar
                </label>
                <Input
                  label="Announcement Link"
                  value={cms.announcementLink}
                  onChange={(e) => setCms({ ...cms, announcementLink: e.target.value })}
                />
                <Input
                  label="Announcement Bar Text"
                  value={cms.announcementText}
                  onChange={(e) => setCms({ ...cms, announcementText: e.target.value })}
                />
                <Input
                  label="Logo URL (optional override)"
                  value={cms.logoUrl}
                  onChange={(e) => setCms({ ...cms, logoUrl: e.target.value })}
                />
                <ImagePreview
                  kind="logo"
                  src={/^\/(?!\/)|^https:\/\//i.test(cms.logoUrl) ? cms.logoUrl : ''}
                />
                <Input
                  label="About Us Image URL"
                  value={cms.aboutImage}
                  onChange={(e) => setCms({ ...cms, aboutImage: e.target.value })}
                />
                <ImagePreview
                  kind="about"
                  src={/^\/(?!\/)|^https:\/\//i.test(cms.aboutImage) ? cms.aboutImage : ''}
                />
                <Input
                  label="About Us Heading"
                  value={cms.aboutHeading}
                  onChange={(e) => setCms({ ...cms, aboutHeading: e.target.value })}
                />
                <label className="block text-sm">
                  About Us Story
                  <textarea
                    rows={8}
                    className="mt-1 w-full rounded-lg border p-3"
                    value={cms.aboutStory}
                    onChange={(e) => setCms({ ...cms, aboutStory: e.target.value })}
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Contact Email"
                    value={cms.contactEmail}
                    onChange={(e) => setCms({ ...cms, contactEmail: e.target.value })}
                  />
                  <Input
                    label="Contact Phone"
                    value={cms.contactPhone}
                    onChange={(e) => setCms({ ...cms, contactPhone: e.target.value })}
                  />
                </div>
                <Input
                  label="Business Hours"
                  value={cms.hours}
                  onChange={(e) => setCms({ ...cms, hours: e.target.value })}
                />
                <Input
                  label="Contact Address"
                  value={cms.contactAddress}
                  onChange={(e) => setCms({ ...cms, contactAddress: e.target.value })}
                />
              </>
            )}

            {activeTab === 'social_seo' && (
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-espresso-900">Social Media Links</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Instagram URL"
                    value={cms.instagramUrl}
                    onChange={(e) => setCms({ ...cms, instagramUrl: e.target.value })}
                    placeholder="https://instagram.com/tummalagroup"
                  />
                  <Input
                    label="WhatsApp Number"
                    value={cms.whatsappNumber}
                    onChange={(e) => setCms({ ...cms, whatsappNumber: e.target.value })}
                    placeholder="919876543210"
                  />
                  <Input
                    label="Facebook URL"
                    value={cms.facebookUrl}
                    onChange={(e) => setCms({ ...cms, facebookUrl: e.target.value })}
                  />
                  <Input
                    label="YouTube URL"
                    value={cms.youtubeUrl}
                    onChange={(e) => setCms({ ...cms, youtubeUrl: e.target.value })}
                  />
                </div>
                <h3 className="pt-2 text-sm font-semibold text-espresso-900">
                  Global SEO Settings
                </h3>
                <Input
                  label="Default Site SEO Title"
                  value={cms.seoTitle}
                  onChange={(e) => setCms({ ...cms, seoTitle: e.target.value })}
                  placeholder="Tummala Group — Handcrafted Full-Grain Leather Goods"
                />
                <Input
                  label="Default Meta Description"
                  value={cms.seoDescription}
                  onChange={(e) => setCms({ ...cms, seoDescription: e.target.value })}
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="SEO Keywords (Comma-separated)"
                    value={cms.seoKeywords}
                    onChange={(e) => setCms({ ...cms, seoKeywords: e.target.value })}
                  />
                  <Input
                    label="Default OG Share Image URL"
                    value={cms.seoOgImageUrl}
                    onChange={(e) => setCms({ ...cms, seoOgImageUrl: e.target.value })}
                  />
                </div>
              </div>
            )}

            {activeTab === 'policies' && (
              <div className="space-y-4">
                {[
                  { key: 'privacyPolicy', label: 'Privacy Policy' },
                  { key: 'termsOfService', label: 'Terms & Conditions' },
                  { key: 'shippingPolicy', label: 'Shipping Policy' },
                  { key: 'returnPolicy', label: 'Return & Refund Policy' },
                  { key: 'cancellationPolicy', label: 'Cancellation Policy' },
                  { key: 'cookiePolicy', label: 'Cookie Policy' },
                ].map((pol) => (
                  <label key={pol.key} className="block text-xs font-medium text-espresso-800">
                    {pol.label}
                    <textarea
                      rows={4}
                      className="mt-1.5 w-full rounded-xl border border-beige-300 bg-white p-3 text-sm font-normal text-espresso-900"
                      value={cms[pol.key]}
                      onChange={(e) => setCms({ ...cms, [pol.key]: e.target.value })}
                    />
                  </label>
                ))}
              </div>
            )}

            {activeTab === 'faqs' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-espresso-900">
                    Storefront FAQs ({faqs.length})
                  </h3>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setFaqs((prev) => [...prev, { category: 'General', question: '', answer: '' }])
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add FAQ
                  </Button>
                </div>
                {faqs.map((faq, idx) => (
                  <div key={idx} className="space-y-2 rounded-xl border border-beige-200 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-espresso-800">FAQ #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => setFaqs((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-xs text-red-700 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Input
                        label="Category"
                        value={faq.category || ''}
                        onChange={(e) =>
                          setFaqs((prev) =>
                            prev.map((f, i) => (i === idx ? { ...f, category: e.target.value } : f))
                          )
                        }
                      />
                      <Input
                        label="Question"
                        value={faq.question || ''}
                        onChange={(e) =>
                          setFaqs((prev) =>
                            prev.map((f, i) => (i === idx ? { ...f, question: e.target.value } : f))
                          )
                        }
                      />
                    </div>
                    <Input
                      label="Answer"
                      value={faq.answer || ''}
                      onChange={(e) =>
                        setFaqs((prev) =>
                          prev.map((f, i) => (i === idx ? { ...f, answer: e.target.value } : f))
                        )
                      }
                    />
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'merchandising' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-beige-200 bg-beige-50/50 p-3">
                  <div>
                    <p className="text-sm font-semibold text-espresso-900">
                      Homepage Sections &amp; Copy Editor
                    </p>
                    <p className="text-xs text-espresso-700">
                      Customize every homepage section headline, navigation label, and footer block.
                    </p>
                  </div>
                  <Link to="/admin/storefront">
                    <Button type="button" variant="secondary" size="sm">
                      Open Storefront Text Editor
                    </Button>
                  </Link>
                </div>

                <div>
                  <h3 className="mb-2 text-sm font-semibold text-espresso-900">
                    Featured Categories
                  </h3>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {(catData?.data?.categories || []).map((c) => (
                      <label
                        key={c._id}
                        className="flex items-center justify-between rounded-xl border border-beige-200 p-2.5 text-xs"
                      >
                        <span className="font-medium text-espresso-900">{c.name}</span>
                        <input
                          type="checkbox"
                          checked={Boolean(c.isFeatured)}
                          onChange={async (e) => {
                            await updateCategory({
                              id: c._id,
                              isFeatured: e.target.checked,
                            }).unwrap();
                            toast.success(`Updated ${c.name}`);
                          }}
                          className="h-4 w-4 rounded border-beige-300"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="mb-2 text-sm font-semibold text-espresso-900">
                    Featured, Trending &amp; New Arrival Products
                  </h3>
                  <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl border border-beige-200 p-3 text-xs">
                    {(prodData?.data?.products || []).map((p) => (
                      <div
                        key={p._id}
                        className="flex flex-wrap items-center justify-between gap-2 border-b border-beige-100 py-1.5"
                      >
                        <span className="font-medium text-espresso-900">{p.name}</span>
                        <div className="flex items-center gap-4">
                          {[
                            { key: 'isFeatured', label: 'Featured' },
                            { key: 'isTrending', label: 'Trending' },
                            { key: 'isNewArrival', label: 'New Arrival' },
                          ].map((flag) => (
                            <label key={flag.key} className="flex items-center gap-1">
                              <input
                                type="checkbox"
                                checked={Boolean(p[flag.key])}
                                onChange={async (e) => {
                                  await updateProduct({
                                    id: p._id,
                                    [flag.key]: e.target.checked,
                                  }).unwrap();
                                  toast.success(`Updated ${p.name}`);
                                }}
                                className="h-3.5 w-3.5 rounded border-beige-300"
                              />
                              {flag.label}
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-beige-200 bg-ivory-50/95 px-4 py-3 shadow-card backdrop-blur-sm">
              <p className="text-xs text-espresso-700">
                Save your changes to publish updates to the live storefront.
              </p>
              <Button
                type="submit"
                variant="primary"
                disabled={uploadingImage}
                isLoading={savingSettings}
              >
                Save CMS Changes
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
