import { storyFor, policyFor, policies } from '../../features/customer/atelierContent.js';
import ShowroomImageField from '../../components/admin/ShowroomImageField.jsx';
import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Download, Plus, Power, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import {
  Badge,
  Button,
  Card,
  DataTable,
  Dialog,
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
  useGetAdminNewsletterQuery,
  useGetAdminPrivacyRequestsQuery,
  useGetAdminSettingsQuery,
  useUpdateAdminPrivacyRequestMutation,
  useUpdateAdminSettingsMutation,
} from '../../features/admin/adminApi.js';
import { exportToCsv } from '../../utils/exportCsv.js';

const TABS = [
  { id: 'banners', label: 'Banners' },
  { id: 'hero3d', label: '3D Hero Showroom' },
  { id: 'site', label: 'Announcement, About & Contact' },
  { id: 'social', label: 'Social & Instagram' },
  { id: 'legal', label: 'Footer & Legal' },
  { id: 'privacy', label: 'Privacy Requests' },
  { id: 'newsletter', label: 'Newsletter Subscribers' },
];

export default function AdminCmsPage({ title = 'CMS & Social Commerce' }) {
  const [uploadingImage, setUploadingImage] = useState(false);
  const [activeTab, setActiveTab] = useState('banners');
  const [modalOpen, setModalOpen] = useState(false);
  const [bannerForm, setBannerForm] = useState({});
  const [updateBanner, { isLoading: updatingBanner }] = useUpdateBannerMutation();
  const openBanner = (banner) => {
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
    setModalOpen(true);
  };

  const { data: bannerData, isLoading: loadingBanners } = useGetAdminBannersQuery();
  const [createBanner, { isLoading: creatingBanner }] = useCreateBannerMutation();
  const [toggleBanner] = useToggleBannerStatusMutation();
  const [deleteBanner] = useDeleteBannerMutation();

  const { data: settingsData, refetch: refetchSettings } = useGetAdminSettingsQuery();
  const [updateSettings, { isLoading: savingSettings }] = useUpdateAdminSettingsMutation();
  const { data: newsletterData, isLoading: loadingNewsletter } = useGetAdminNewsletterQuery();
  const {
    data: privacyReqData,
    isLoading: loadingPrivacy,
    refetch: refetchPrivacy,
  } = useGetAdminPrivacyRequestsQuery();
  const [updatePrivacyRequest] = useUpdateAdminPrivacyRequestMutation();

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
    facebookUrl: '',
    youtubeUrl: '',
    instagramUrl: '',
    whatsappNumber: '',
    footerDescription: '',
    copyrightText: '',
    privacyPolicy: '',
    termsOfService: '',
    shippingPolicy: '',
    returnPolicy: '',
    cancellationPolicy: '',
    cookiePolicy: '',
    policyVersionNote: '',
  });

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
      facebookUrl: s.socialLinks?.facebookUrl || '',
      youtubeUrl: s.socialLinks?.youtubeUrl || '',
      instagramUrl: s.socialLinks?.instagramUrl || '',
      whatsappNumber: s.socialLinks?.whatsappNumber || '',
      footerDescription: s.footerContent?.description || '',
      copyrightText: s.footerContent?.copyrightText || '',
      privacyPolicy: policyFor('privacyPolicy', s.legalPolicies?.privacyPolicy),
      termsOfService: policyFor('termsOfService', s.legalPolicies?.termsOfService),
      shippingPolicy: policyFor('shippingPolicy', s.legalPolicies?.shippingPolicy),
      returnPolicy: policyFor('returnPolicy', s.legalPolicies?.returnPolicy),
      cancellationPolicy: policyFor('cancellationPolicy', s.legalPolicies?.cancellationPolicy),
      cookiePolicy: policyFor('cookiePolicy', s.legalPolicies?.cookiePolicy),
      policyVersionNote: '',
    });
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
  const subscribers = newsletterData?.data?.subscribers || [];
  const privacyRequests = privacyReqData?.data?.requests || [];
  const policyVersions = [...(settingsData?.data?.settings?.legalPolicyVersions || [])].reverse();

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
      setModalOpen(false);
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
          facebookUrl: cms.facebookUrl,
          youtubeUrl: cms.youtubeUrl,
          instagramUrl: cms.instagramUrl,
          whatsappNumber: cms.whatsappNumber,
        },
        footerContent: {
          description: cms.footerDescription,
          copyrightText: cms.copyrightText,
        },
        ...(activeTab === 'legal' && {
          legalPolicies: Object.fromEntries(Object.keys(policies).map(key => [key, cms[key]])),
          policyVersionNote: cms.policyVersionNote || 'Updated via Admin CMS',
        }),
        hero3d: hero3dConfig,
      }).unwrap();
      refetchSettings();
      toast.success('Website CMS content saved');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to save CMS content');
    }
  };

  const bannerColumns = [
    { key: 'title', header: 'Title', render: (r) => <span className="font-semibold">{r.title}</span> },
    { key: 'placement', header: 'Placement', render: (r) => <Badge variant="tan">{r.placement}</Badge> },
    { key: 'isActive', header: 'Active', render: (r) => <Badge variant={r.isActive ? 'sage' : 'danger'}>{r.isActive ? 'Yes' : 'No'}</Badge> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex gap-1.5">
          <button type="button" onClick={() => openBanner(r)} className="text-xs underline">Edit</button>
          <button type="button" onClick={() => toggleBanner(r._id)} aria-label="Toggle banner" className="rounded-lg p-1.5 hover:bg-beige-100">
            <Power className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => deleteBanner(r._id)} aria-label="Delete banner" className="rounded-lg p-1.5 text-pastel-terracotta hover:bg-beige-100">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <SeoHead title={`${title} — Tummala Admin`} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-espresso-900">{title}</h1>
        <Link to="/admin/storefront" className="text-sm underline">Open Storefront Editor</Link>
        {activeTab === 'banners' && (
          <Button variant="primary" size="sm" onClick={() => openBanner()}>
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
        <DataTable columns={bannerColumns} data={banners} isLoading={loadingBanners} emptyTitle="No banners configured" />
      )}

      {(activeTab === 'site' || activeTab === 'social' || activeTab === 'legal' || activeTab === 'hero3d') && (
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
                      Provide a .glb/.gltf URL for true 360° 3D models, or paste an image URL or upload a photo below. Save CMS changes to publish.
                    </p>
                  </div>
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
                                onChange={(url) => setHero3dConfig(prev => ({
                                  ...prev,
                                  items: prev.items.map((entry, i) => i === idx ? { ...entry, [key]: url } : entry),
                                }))}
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
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={cms.announcementActive} onChange={e=>setCms({...cms,announcementActive:e.target.checked})}/> Show announcement bar</label>
                <Input label="Announcement Link" value={cms.announcementLink} onChange={e=>setCms({...cms,announcementLink:e.target.value})} />
                <Input label="Announcement Bar Text" value={cms.announcementText} onChange={(e) => setCms({ ...cms, announcementText: e.target.value })} />
                <Input label="Logo URL (optional override)" value={cms.logoUrl} onChange={(e) => setCms({ ...cms, logoUrl: e.target.value })} />
                <Input label="About Us Image URL" value={cms.aboutImage} onChange={(e) => setCms({ ...cms, aboutImage: e.target.value })} />
                <Input label="About Us Heading" value={cms.aboutHeading} onChange={(e) => setCms({ ...cms, aboutHeading: e.target.value })} />
                <label className="block text-sm">About Us Story<textarea rows={8} className="mt-1 w-full rounded-lg border p-3" value={cms.aboutStory} onChange={(e) => setCms({ ...cms, aboutStory: e.target.value })} /></label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Contact Email" value={cms.contactEmail} onChange={(e) => setCms({ ...cms, contactEmail: e.target.value })} />
                  <Input label="Contact Phone" value={cms.contactPhone} onChange={(e) => setCms({ ...cms, contactPhone: e.target.value })} />
                </div>
                <Input label="Business Hours" value={cms.hours} onChange={(e) => setCms({ ...cms, hours: e.target.value })} />
                <Input label="Contact Address" value={cms.contactAddress} onChange={(e) => setCms({ ...cms, contactAddress: e.target.value })} />
              </>
            )}

            {activeTab === 'social' && (
              <>
                <p className="text-sm">Paste full profile URLs including https://. Leave a field blank to hide its footer icon.</p>
                <Input label="Facebook URL" type="url" value={cms.facebookUrl} onChange={(e) => setCms({ ...cms, facebookUrl: e.target.value })} />
                <Input label="YouTube URL" type="url" value={cms.youtubeUrl} onChange={(e) => setCms({ ...cms, youtubeUrl: e.target.value })} />
                <Input label="Official Instagram URL" type="url" value={cms.instagramUrl} onChange={(e) => setCms({ ...cms, instagramUrl: e.target.value })} />
                <Input label="WhatsApp Business Number (with country code)" value={cms.whatsappNumber} onChange={(e) => setCms({ ...cms, whatsappNumber: e.target.value })} placeholder="919876543210" />
              </>
            )}

            {activeTab === 'legal' && (
              <>
                <Input label="Footer Description" value={cms.footerDescription} onChange={(e) => setCms({ ...cms, footerDescription: e.target.value })} />
                <Input label="Copyright Text" value={cms.copyrightText} onChange={(e) => setCms({ ...cms, copyrightText: e.target.value })} />
                {Object.keys(policies).map(key => (
                  <label key={key} className="block text-sm font-medium">
                    {key.replace(/([A-Z])/g, ' $1').replace(/^./, c=>c.toUpperCase())}
                    <textarea rows={8} className="mt-1 w-full rounded-lg border p-3 font-normal" value={cms[key]} onChange={e=>setCms({...cms,[key]:e.target.value})} />
                  </label>
                ))}
                <Input
                  label="Version Change Note"
                  value={cms.policyVersionNote}
                  onChange={(e) => setCms({ ...cms, policyVersionNote: e.target.value })}
                  placeholder="e.g. Updated return window & DPDP contact placeholder"
                />
              </>
            )}

            <Button type="submit" variant="primary" disabled={uploadingImage} isLoading={savingSettings}>
              Save CMS Changes
            </Button>
          </form>

          {activeTab === 'legal' && policyVersions.length > 0 && (
            <div className="mt-6 border-t border-beige-200 pt-5">
              <h3 className="text-sm font-semibold text-espresso-900">Policy Version History</h3>
              <div className="mt-3 max-h-60 space-y-2 overflow-y-auto text-xs">
                {policyVersions.slice(0, 20).map((v, idx) => (
                  <div key={`${v.policyKey}-${v.version}-${idx}`} className="flex items-center justify-between rounded-lg border border-beige-200 bg-ivory-100 px-3 py-2">
                    <div>
                      <span className="font-semibold text-espresso-900">{v.policyKey}</span>{' '}
                      <Badge variant="tan">v{v.version}</Badge>
                      {v.note && <span className="ml-2 text-espresso-700">{v.note}</span>}
                    </div>
                    <span className="text-espresso-600">
                      {new Date(v.updatedAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      {activeTab === 'privacy' && (
        <DataTable
          columns={[
            { key: 'name', header: 'Customer', render: (r) => <div><p className="font-semibold">{r.name}</p><p className="text-xs text-espresso-700">{r.email}</p></div> },
            { key: 'requestType', header: 'Type', render: (r) => <Badge variant="tan">{r.requestType}</Badge> },
            { key: 'details', header: 'Details' },
            { key: 'status', header: 'Status', render: (r) => <Badge variant={r.status === 'completed' ? 'sage' : 'espresso'}>{r.status}</Badge> },
            {
              key: 'actions',
              header: 'Actions',
              render: (r) => (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await updatePrivacyRequest({ id: r._id, status: 'in_review' }).unwrap();
                      toast.success('Marked In Review');
                      refetchPrivacy();
                    }}
                  >
                    In Review
                  </Button>
                  <Button
                    size="sm"
                    onClick={async () => {
                      await updatePrivacyRequest({ id: r._id, status: 'completed' }).unwrap();
                      toast.success('Marked Completed');
                      refetchPrivacy();
                    }}
                  >
                    Complete
                  </Button>
                </div>
              ),
            },
          ]}
          data={privacyRequests}
          isLoading={loadingPrivacy}
          emptyTitle="No privacy requests submitted"
        />
      )}

      {activeTab === 'newsletter' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button variant="secondary" size="sm" onClick={() => exportToCsv('tummala-newsletter.csv', subscribers)}>
              <Download className="h-4 w-4" />
              Export Subscribers
            </Button>
          </div>
          <DataTable
            columns={[
              { key: 'email', header: 'Email' },
              { key: 'source', header: 'Source' },
              { key: 'createdAt', header: 'Subscribed On', render: (r) => new Date(r.createdAt).toLocaleDateString('en-IN') },
            ]}
            data={subscribers}
            isLoading={loadingNewsletter}
            emptyTitle="No subscribers yet"
          />
        </div>
      )}

      <Dialog
        maxWidth="max-w-4xl"
        open={modalOpen}
        onClose={() => {
          if (!uploadingImage && !creatingBanner && !updatingBanner) setModalOpen(false);
        }}
        title={bannerForm.id ? 'Edit Storefront Banner' : 'Create Storefront Banner'}
      >
        <form onSubmit={handleSaveBanner}>
          <fieldset
            disabled={uploadingImage || creatingBanner || updatingBanner}
            className="grid max-h-[calc(100svh-13rem)] min-w-0 items-start gap-5 overflow-y-auto p-1 md:grid-cols-2"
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
              <ShowroomImageField
                label="Banner image URL"
                maxWidth={bannerForm.placement === 'promo_strip' ? undefined : 1920}
                required
                value={bannerForm.imageUrl}
                onBusy={setUploadingImage}
                onChange={(url) => setBannerForm((prev) => ({ ...prev, imageUrl: url }))}
              />
              {bannerForm.placement !== 'promo_strip' && (
                <>
                  <p className="text-xs leading-5 text-stone-600">
                    Use 1920 x 700 px for every desktop slide (JPG, sRGB, 72 dpi, under 500 KB).
                    Keep key details in the centre 1600 x 600 px, clear of the arrows and dots.
                  </p>
                  <ShowroomImageField
                    label="Mobile image URL (optional, 1080 x 1350 px)"
                    maxWidth={1080}
                    value={bannerForm.image?.mobileUrl}
                    onBusy={setUploadingImage}
                    onChange={(mobileUrl) => setBannerForm(prev => ({ ...prev, image: { ...prev.image, mobileUrl } }))}
                  />
                  <p className="text-xs text-stone-600">Leave blank to use the desktop image on mobile.</p>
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
              onClick={() => setModalOpen(false)}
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
      </Dialog>
    </div>
  );
}
