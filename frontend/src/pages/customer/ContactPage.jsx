import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, MapPin, MessageCircle } from 'lucide-react';
import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Breadcrumbs, Button, Input } from '../../components/common/index.js';
import LeatherIcon from '../../components/common/LeatherIcon.jsx';
import {
  useGetPublicCmsQuery,
  useSendContactMessageMutation,
} from '../../features/customer/storefrontApi.js';

function ContactForm({ copy, email }) {
  const [send, { isLoading, isSuccess, error, reset }] = useSendContactMessageMutation();

  async function submit(event) {
    event.preventDefault();
    if (isLoading) return;
    const form = event.currentTarget;
    const result = await send(Object.fromEntries(new FormData(form)));
    if (!result.error) form.reset();
  }

  return (
    <div className="rounded-2xl border border-[#E6D9CA] bg-white p-6 shadow-soft sm:p-8 lg:col-span-7 lg:p-10">
      <div className="border-b border-[#EFE6DA] pb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8C5F44]">
          Direct Inquiry
        </p>
        <h2 id="contact-heading" className="mt-1 font-serif text-2xl font-semibold text-[#1E140F]">
          {copy.formHeading}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#5C463A]">
          {copy.orderSupport}
        </p>
      </div>

      <form
        onSubmit={submit}
        onInput={() => {
          if (error || isSuccess) reset();
        }}
        className="mt-6 min-w-0"
        aria-labelledby="contact-heading"
      >
        <fieldset disabled={isLoading} className="min-w-0 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={copy.fullName}
              name="name"
              autoComplete="name"
              placeholder="Ananya Reddy"
              required
              maxLength={100}
            />
            <Input
              label={copy.optionalPhone}
              name="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              placeholder="9876543210"
              maxLength={20}
            />
          </div>
          <Input
            label={copy.email}
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            maxLength={254}
          />
          <Input
            label={copy.subject}
            name="subject"
            placeholder="Product sizing, order update, or bespoke request"
            required
            maxLength={120}
          />
          <div>
            <label
              htmlFor="contact-message"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-espresso-700"
            >
              {copy.message}
            </label>
            <textarea
              id="contact-message"
              name="message"
              required
              maxLength={2000}
              rows={5}
              placeholder="Share the product name, order number, or how our atelier team can help..."
              className="block w-full resize-y rounded-xl border border-beige-200 bg-[#FCF9F5] px-4 py-3 text-sm text-espresso-900 placeholder:text-[#8A7568] focus:border-[#7A4928] focus:bg-white focus:outline-none"
            />
          </div>
          <Button
            type="submit"
            variant="editorial"
            size="lg"
            className="w-full justify-center"
            isLoading={isLoading}
          >
            {copy.send}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </fieldset>

        {isSuccess && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-green-700" />
            <span>{copy.sent}</span>
          </div>
        )}
        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error.status === 400 ? (
              error.data?.message
            ) : error.status === 429 ? (
              copy.tooMany
            ) : (
              <>
                {copy.failed}{' '}
                <a className="break-all font-medium underline" href={'mailto:' + email}>
                  {email}
                </a>
                .
              </>
            )}
          </p>
        )}
      </form>
    </div>
  );
}

export default function ContactPage() {
  const copy = useStoreCopy('Contact');

  const { data, isLoading } = useGetPublicCmsQuery();
  const contact = data?.data?.contactInfo;
  const email = contact?.email || 'support@tummalagroup.com';
  const whatsApp = data?.data?.socialLinks?.whatsappNumber?.replace(/\D/g, '');

  return (
    <div className="py-8 sm:py-10">
      <SeoHead title="Contact Us — Tummala Group" />
      <Breadcrumbs items={[{ label: copy.home, to: '/' }, { label: copy.contact }]} />

      {/* Editorial Header Banner */}
      <div className="mt-5 rounded-2xl border border-[#E6D9CA] bg-gradient-to-r from-[#FAF4EC] via-[#F6ECE0] to-[#EFE2D2] px-6 py-8 sm:px-10 sm:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#8C5F44]">
              Tummala Leather Concierge
            </p>
            <h1 className="mt-1.5 font-serif text-3xl font-semibold text-[#1E140F] sm:text-4xl">
              {copy.contactAtelier}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#4A372D] sm:text-base">
              {copy.productAdvice}
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-[#3D281F]/20 bg-white/80 px-4 py-1.5 text-xs font-medium text-[#241611] shadow-xs">
            <Clock className="h-3.5 w-3.5 text-[#7A4928]" />
            Typical response within 24 hours
          </span>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-12">
        {/* Left Atelier Info Card */}
        <aside className="rounded-2xl bg-[#241611] p-6 text-[#F7F1E7] shadow-card sm:p-8 lg:col-span-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D2B694]">
            Atelier Support
          </p>
          <h2 className="mt-1.5 font-serif text-2xl font-semibold text-white">
            Reach Our Craft &amp; Care Team
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#D5C9BC]">
            Personalized sizing guidance, leather conditioning tips, and order assistance directly
            from our studio.
          </p>

          {isLoading ? (
            <p className="mt-6 text-sm text-[#D5C9BC]">{copy.loadingContactDetails}</p>
          ) : (
            <div className="mt-6 space-y-4">
              <div className="flex items-start gap-3.5 rounded-xl border border-white/10 bg-white/5 p-3.5">
                <LeatherIcon name="mail" className="mt-0.5 h-6 w-6 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D2B694]">
                    {copy.email}
                  </p>
                  <a
                    className="mt-0.5 block break-all text-sm font-medium text-white hover:underline"
                    href={`mailto:${email}`}
                  >
                    {email}
                  </a>
                </div>
              </div>

              {(contact?.phone || whatsApp) && (
                <div className="flex items-start gap-3.5 rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <LeatherIcon name="phone" className="mt-0.5 h-6 w-6 shrink-0" />
                  <div className="min-w-0 space-y-1">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D2B694]">
                      {copy.phone}
                    </p>
                    {contact?.phone && (
                      <a
                        className="block text-sm font-medium text-white hover:underline"
                        href={`tel:${contact.phone}`}
                      >
                        {contact.phone}
                      </a>
                    )}
                    {whatsApp && (
                      <a
                        className="inline-flex items-center gap-1.5 text-xs text-[#D2B694] hover:text-white"
                        href={`https://wa.me/${whatsApp}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Chat on WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3.5 rounded-xl border border-white/10 bg-white/5 p-3.5">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#D2B694]" />
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D2B694]">
                    {copy.location}
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed text-white/95">
                    {contact?.address || 'Hyderabad, India'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-xl border border-white/10 bg-white/5 p-3.5">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#D2B694]" />
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D2B694]">
                    {copy.hours}
                  </p>
                  <p className="mt-0.5 text-sm text-white/95">
                    {contact?.hours || 'Mon–Sat, 10 AM – 7 PM IST'}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="mt-6 border-t border-white/15 pt-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D2B694]">
              Quick Help
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                to="/track-order"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-xs text-[#F7F1E7] transition-colors hover:bg-white hover:text-[#241611]"
              >
                {copy.trackOrder}
                <ArrowRight className="h-3 w-3" />
              </Link>
              <Link
                to="/policies/returns"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-xs text-[#F7F1E7] transition-colors hover:bg-white hover:text-[#241611]"
              >
                {copy.returns}
                <ArrowRight className="h-3 w-3" />
              </Link>
              <Link
                to="/faq"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-xs text-[#F7F1E7] transition-colors hover:bg-white hover:text-[#241611]"
              >
                {copy.faqs}
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </aside>

        <ContactForm email={email} copy={copy} />
      </div>
    </div>
  );
}
