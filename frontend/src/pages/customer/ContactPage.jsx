import { Link } from 'react-router-dom';
import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Breadcrumbs, Card, Button, Input } from '../../components/common/index.js';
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
    <form
      onSubmit={submit}
      onInput={() => {
        if (error || isSuccess) reset();
      }}
      className="min-w-0 border-t border-beige-200 pt-7 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0"
      aria-labelledby="contact-heading"
    >
      <h2 id="contact-heading" className="text-2xl font-semibold text-espresso-900">
        {copy.formHeading}
      </h2>
      <fieldset disabled={isLoading} className="mt-5 min-w-0 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label={copy.fullName} name="name" autoComplete="name" required maxLength={100} />
          <Input
            label={copy.optionalPhone}
            name="phone"
            type="tel"
            autoComplete="tel"
            maxLength={20}
          />
        </div>
        <Input
          label={copy.email}
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
        />
        <Input label={copy.subject} name="subject" required maxLength={120} />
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
            rows={4}
            className="block w-full resize-y rounded-xl border border-beige-200 bg-ivory-50 px-4 py-2.5 text-sm focus:border-leather-500 focus:outline-none"
          />
        </div>
        <Button type="submit" className="w-full" isLoading={isLoading}>
          {copy.send}
        </Button>
      </fieldset>
      {isSuccess && (
        <p role="status" className="mt-3 text-sm text-green-800">
          {copy.sent}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-800">
          {error.status === 400 ? (
            error.data?.message
          ) : error.status === 429 ? (
            copy.tooMany
          ) : (
            <>
              {copy.failed}{' '}
              <a className="break-all underline" href={'mailto:' + email}>
                {email}
              </a>
              .
            </>
          )}
        </p>
      )}
    </form>
  );
}

export default function ContactPage() {
  const copy = useStoreCopy('Contact');

  const { data, isLoading } = useGetPublicCmsQuery();
  const contact = data?.data?.contactInfo;
  const email = contact?.email || 'support@tummalagroup.com';
  const whatsApp = data?.data?.socialLinks?.whatsappNumber?.replace(/\D/g, '');

  return (
    <div className="py-10">
      <SeoHead title="Contact Us — Tummala Group" />
      <Breadcrumbs items={[{ label: copy.home, to: '/' }, { label: copy.contact }]} />

      <Card className="mt-6 grid gap-8 p-5 sm:p-8 lg:grid-cols-2 lg:gap-10 lg:p-10">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold text-espresso-900">{copy.contactAtelier}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-espresso-700">{copy.productAdvice}</p>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-espresso-700">{copy.orderSupport}</p>
          {isLoading ? (
            <p className="mt-4 text-sm text-espresso-700">{copy.loadingContactDetails}</p>
          ) : (
            <div className="mt-6 grid gap-6 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                  {copy.email}
                </p>
                <p className="mt-1 text-espresso-900">
                  <a className="break-all underline" href={`mailto:${email}`}>
                    {email}
                  </a>
                </p>
              </div>
              {(contact?.phone || whatsApp) && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider">{copy.phone}</p>
                  {contact?.phone && (
                    <a className="mt-1 block underline" href={`tel:${contact.phone}`}>
                      {contact.phone}
                    </a>
                  )}
                  {whatsApp && (
                    <a className="mt-1 block underline" href={`https://wa.me/${whatsApp}`}>
                      WhatsApp
                    </a>
                  )}
                </div>
              )}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                  {copy.location}
                </p>
                <p className="mt-1 text-espresso-900">{contact?.address || 'Hyderabad, India'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                  {copy.hours}
                </p>
                <p className="mt-1 text-espresso-900">
                  {contact?.hours || 'Mon–Sat, 10 AM – 7 PM IST'}
                </p>
              </div>
            </div>
          )}
          <div className="mt-7 flex flex-wrap gap-5 border-t border-beige-200 pt-5 text-sm underline underline-offset-4">
            <Link to="/track-order">{copy.trackOrder}</Link>
            <Link to="/returns-policy">{copy.returns}</Link>
            <Link to="/faqs">{copy.faqs}</Link>
          </div>
        </div>
        <ContactForm email={email} copy={copy} />
      </Card>
    </div>
  );
}
