import { useState } from 'react';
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
  const [validationError, setValidationError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (isLoading) return;
    setValidationError('');
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form));
    const phoneVal = String(payload.phone || '').trim();
    const emailVal = String(payload.email || '').trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailVal)) {
      setValidationError('Please enter a valid email address.');
      return;
    }
    if (phoneVal && !/^[6-9]\d{9}$/.test(phoneVal.replace(/\D/g, ''))) {
      setValidationError('Please enter a valid 10-digit mobile number.');
      return;
    }

    const result = await send(payload);
    if (!result.error) form.reset();
  }

  return (
    <div className="rounded-2xl border border-[#E6D9CA] bg-white p-5 shadow-soft sm:p-6 lg:col-span-7">
      <div className="border-b border-[#EFE6DA] pb-3.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8C5F44]">
          Direct Inquiry
        </p>
        <h2 id="contact-heading" className="mt-0.5 font-serif text-xl font-semibold text-[#1E140F] sm:text-2xl">
          {copy.formHeading}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#5C463A]">
          {copy.orderSupport}
        </p>
      </div>

      <form
        onSubmit={submit}
        onInput={() => {
          if (validationError) setValidationError('');
          if (error || isSuccess) reset();
        }}
        className="mt-4 min-w-0"
        aria-labelledby="contact-heading"
      >
        <fieldset disabled={isLoading} className="min-w-0 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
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
              maxLength={10}
              pattern="[6-9][0-9]{9}"
              title="Enter a valid 10-digit mobile number"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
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
              placeholder="Sizing, order update, or bespoke request"
              required
              maxLength={120}
            />
          </div>
          <div>
            <label
              htmlFor="contact-message"
              className="mb-1 block text-xs font-medium uppercase tracking-wider text-espresso-700"
            >
              {copy.message}
            </label>
            <textarea
              id="contact-message"
              name="message"
              required
              maxLength={2000}
              rows={3}
              placeholder="Share the product name, order number, or how our atelier team can help..."
              className="block w-full resize-none rounded-xl border border-beige-200 bg-[#FCF9F5] px-4 py-2.5 text-sm text-espresso-900 placeholder:text-[#8A7568] focus:border-[#7A4928] focus:bg-white focus:outline-none"
            />
          </div>
          <Button
            type="submit"
            variant="editorial"
            size="md"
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
        {validationError && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {validationError}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error.status === 400 ? (
              error.data?.errors?.[0]?.message || error.data?.message || 'Please check your details and try again.'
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
    <div className="py-4 sm:py-5">
      <SeoHead title="Contact Us — Tummala Group" />
      <Breadcrumbs items={[{ label: copy.home, to: '/' }, { label: copy.contact }]} />

      {/* Main Split Grid */}
      <div className="mt-3.5 grid items-stretch gap-5 lg:grid-cols-12">
        {/* Left Atelier Info Card */}
        <aside className="flex flex-col justify-between rounded-2xl bg-[#241611] p-5 text-[#F7F1E7] shadow-card sm:p-6 lg:col-span-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D2B694]">
              Atelier Support
            </p>
            <h1 className="mt-1 font-serif text-xl font-semibold text-white sm:text-2xl">
              Reach Our Craft &amp; Care Team
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[#D5C9BC]">
              Personalized sizing guidance, leather conditioning tips, and order assistance directly
              from our studio.
            </p>

            {isLoading ? (
              <p className="mt-4 text-sm text-[#D5C9BC]">{copy.loadingContactDetails}</p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-3">
                  <LeatherIcon name="mail" className="mt-0.5 h-5 w-5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D2B694]">
                      {copy.email}
                    </p>
                    <a
                      className="mt-0.5 block break-all text-xs font-medium text-white hover:underline sm:text-sm"
                      href={`mailto:${email}`}
                    >
                      {email}
                    </a>
                  </div>
                </div>

                {(contact?.phone || whatsApp) && (
                  <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-3">
                    <LeatherIcon name="phone" className="mt-0.5 h-5 w-5 shrink-0" />
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D2B694]">
                        {copy.phone}
                      </p>
                      {contact?.phone && (
                        <a
                          className="block text-xs font-medium text-white hover:underline sm:text-sm"
                          href={`tel:${contact.phone}`}
                        >
                          {contact.phone}
                        </a>
                      )}
                      {whatsApp && (
                        <a
                          className="inline-flex items-center gap-1 text-[11px] text-[#D2B694] hover:text-white"
                          href={`https://wa.me/${whatsApp}?text=${encodeURIComponent('Hello Tummala Group, I would like to connect with your team.')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle className="h-3 w-3" />
                          WhatsApp
                        </a>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D2B694]" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D2B694]">
                      {copy.location}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-white/95">
                      {contact?.address || 'Hyderabad, India'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#D2B694]" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D2B694]">
                      {copy.hours}
                    </p>
                    <p className="mt-0.5 text-xs text-white/95">
                      {contact?.hours || 'Mon–Sat, 10 AM – 7 PM IST'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 border-t border-white/15 pt-4">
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
