import { useEffect, useState } from 'react';
import { Download, Plus, Power, Trash2 } from 'lucide-react';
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
  { id: 'site', label: 'Announcement, About & Contact' },
  { id: 'social', label: 'Social & Instagram' },
  { id: 'legal', label: 'Footer & Legal' },
  { id: 'privacy', label: 'Privacy Requests' },
  { id: 'newsletter', label: 'Newsletter Subscribers' },
];

export default function AdminCmsPage({ title = 'CMS & Social Commerce' }) {
  const [activeTab, setActiveTab] = useState('banners');
  const [modalOpen, setModalOpen] = useState(false);
  const [bannerForm, setBannerForm] = useState({
    title: '',
    subtitle: '',
    imageUrl: '',
    ctaLabel: 'Shop Now',
    ctaLink: '/shop',
    placement: 'hero',
  });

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
    contactEmail: '',
    contactPhone: '',
    contactAddress: '',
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

  useEffect(() => {
    const s = settingsData?.data?.settings;
    if (!s) return;
    setCms({
      announcementText: s.announcementBar?.text || '',
      announcementLink: s.announcementBar?.link || '/shop',
      announcementActive: s.announcementBar?.isActive !== false,
      logoUrl: s.logo?.url || '',
      aboutHeading: s.aboutUs?.heading || '',
      aboutStory: s.aboutUs?.story || '',
      contactEmail: s.contactInfo?.email || '',
      contactPhone: s.contactInfo?.phone || '',
      contactAddress: s.contactInfo?.address || '',
      instagramUrl: s.socialLinks?.instagramUrl || '',
      whatsappNumber: s.socialLinks?.whatsappNumber || '',
      footerDescription: s.footerContent?.description || '',
      copyrightText: s.footerContent?.copyrightText || '',
      privacyPolicy: s.legalPolicies?.privacyPolicy || '',
      termsOfService: s.legalPolicies?.termsOfService || '',
      shippingPolicy: s.legalPolicies?.shippingPolicy || '',
      returnPolicy: s.legalPolicies?.returnPolicy || '',
      cancellationPolicy: s.legalPolicies?.cancellationPolicy || '',
      cookiePolicy: s.legalPolicies?.cookiePolicy || '',
      policyVersionNote: '',
    });
  }, [settingsData]);

  const banners = bannerData?.data?.banners || [];
  const subscribers = newsletterData?.data?.subscribers || [];
  const privacyRequests = privacyReqData?.data?.requests || [];
  const policyVersions = [...(settingsData?.data?.settings?.legalPolicyVersions || [])].reverse();

  const handleCreateBanner = async (e) => {
    e.preventDefault();
    try {
      await createBanner({
        title: bannerForm.title,
        subtitle: bannerForm.subtitle,
        image: { url: bannerForm.imageUrl },
        ctaLabel: bannerForm.ctaLabel,
        ctaLink: bannerForm.ctaLink,
        placement: bannerForm.placement,
      }).unwrap();
      toast.success('Banner created');
      setModalOpen(false);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to create banner');
    }
  };

  const handleSaveCms = async (e) => {
    e.preventDefault();
    try {
      await updateSettings({
        logo: { url: cms.logoUrl, alt: 'Tummala Group' },
        announcementBar: {
          text: cms.announcementText,
          link: cms.announcementLink,
          isActive: cms.announcementActive,
        },
        aboutUs: { heading: cms.aboutHeading, story: cms.aboutStory },
        contactInfo: {
          email: cms.contactEmail,
          phone: cms.contactPhone,
          address: cms.contactAddress,
        },
        socialLinks: {
          instagramUrl: cms.instagramUrl,
          whatsappNumber: cms.whatsappNumber,
        },
        footerContent: {
          description: cms.footerDescription,
          copyrightText: cms.copyrightText,
        },
        legalPolicies: {
          privacyPolicy: cms.privacyPolicy,
          termsOfService: cms.termsOfService,
          shippingPolicy: cms.shippingPolicy,
          returnPolicy: cms.returnPolicy,
          cancellationPolicy: cms.cancellationPolicy,
          cookiePolicy: cms.cookiePolicy,
        },
        policyVersionNote: cms.policyVersionNote || 'Updated via Admin CMS',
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
        {activeTab === 'banners' && (
          <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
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
            onClick={() => setActiveTab(t.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
              activeTab === t.id
                ? 'bg-espresso-900 text-ivory-50'
                : 'bg-beige-100 text-espresso-800 hover:bg-beige-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'banners' && (
        <DataTable columns={bannerColumns} data={banners} isLoading={loadingBanners} emptyTitle="No banners configured" />
      )}

      {(activeTab === 'site' || activeTab === 'social' || activeTab === 'legal') && (
        <Card className="max-w-3xl p-6">
          <form onSubmit={handleSaveCms} className="space-y-4">
            {activeTab === 'site' && (
              <>
                <Input label="Announcement Bar Text" value={cms.announcementText} onChange={(e) => setCms({ ...cms, announcementText: e.target.value })} />
                <Input label="Logo URL (optional override)" value={cms.logoUrl} onChange={(e) => setCms({ ...cms, logoUrl: e.target.value })} />
                <Input label="About Us Heading" value={cms.aboutHeading} onChange={(e) => setCms({ ...cms, aboutHeading: e.target.value })} />
                <Input label="About Us Story" value={cms.aboutStory} onChange={(e) => setCms({ ...cms, aboutStory: e.target.value })} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Contact Email" value={cms.contactEmail} onChange={(e) => setCms({ ...cms, contactEmail: e.target.value })} />
                  <Input label="Contact Phone" value={cms.contactPhone} onChange={(e) => setCms({ ...cms, contactPhone: e.target.value })} />
                </div>
                <Input label="Contact Address" value={cms.contactAddress} onChange={(e) => setCms({ ...cms, contactAddress: e.target.value })} />
              </>
            )}

            {activeTab === 'social' && (
              <>
                <Input label="Official Instagram URL" value={cms.instagramUrl} onChange={(e) => setCms({ ...cms, instagramUrl: e.target.value })} />
                <Input label="WhatsApp Business Number (with country code)" value={cms.whatsappNumber} onChange={(e) => setCms({ ...cms, whatsappNumber: e.target.value })} placeholder="919876543210" />
              </>
            )}

            {activeTab === 'legal' && (
              <>
                <Input label="Footer Description" value={cms.footerDescription} onChange={(e) => setCms({ ...cms, footerDescription: e.target.value })} />
                <Input label="Copyright Text" value={cms.copyrightText} onChange={(e) => setCms({ ...cms, copyrightText: e.target.value })} />
                <Input label="Privacy Policy" value={cms.privacyPolicy} onChange={(e) => setCms({ ...cms, privacyPolicy: e.target.value })} />
                <Input label="Terms and Conditions" value={cms.termsOfService} onChange={(e) => setCms({ ...cms, termsOfService: e.target.value })} />
                <Input label="Shipping Policy" value={cms.shippingPolicy} onChange={(e) => setCms({ ...cms, shippingPolicy: e.target.value })} />
                <Input label="Return and Refund Policy" value={cms.returnPolicy} onChange={(e) => setCms({ ...cms, returnPolicy: e.target.value })} />
                <Input label="Cancellation Policy" value={cms.cancellationPolicy} onChange={(e) => setCms({ ...cms, cancellationPolicy: e.target.value })} />
                <Input label="Cookie Policy" value={cms.cookiePolicy} onChange={(e) => setCms({ ...cms, cookiePolicy: e.target.value })} />
                <Input
                  label="Version Change Note"
                  value={cms.policyVersionNote}
                  onChange={(e) => setCms({ ...cms, policyVersionNote: e.target.value })}
                  placeholder="e.g. Updated return window & DPDP contact placeholder"
                />
              </>
            )}

            <Button type="submit" variant="primary" isLoading={savingSettings}>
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

      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} title="Create Storefront Banner">
        <form onSubmit={handleCreateBanner} className="space-y-4">
          <Input label="Title" value={bannerForm.title} onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })} required />
          <Input label="Subtitle" value={bannerForm.subtitle} onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })} />
          <Input label="Image URL" value={bannerForm.imageUrl} onChange={(e) => setBannerForm({ ...bannerForm, imageUrl: e.target.value })} required />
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
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" isLoading={creatingBanner}>Create Banner</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
