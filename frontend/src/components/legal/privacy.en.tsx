import { LegalLink, OutsideLink } from '#/components/legal/LegalPage'
import type { LegalText } from '#/components/legal/LegalPage'
import { FAIVELO_PRIVACY } from '#/components/legal/links'
import { BRAND_NAME } from '#/lib/config'

export const PRIVACY_EN: LegalText = {
  intro: (
    <>
      <p>
        This policy explains what personal data {BRAND_NAME} collects when you
        use our website, buy our products or use the services we host, and what
        we do with it. It goes together with our{' '}
        <LegalLink to="/terms">terms of service</LegalLink>.
      </p>
      <p>
        <strong>In short:</strong> you pay us for a service, not with your data.
        We do not sell your data, show you ads or use your content to train AI.
      </p>
    </>
  ),
  sections: [
    {
      id: 'what-we-collect',
      title: 'What we collect',
      body: (
        <ul>
          <li>
            <strong>Account details:</strong> your email address and a securely
            hashed password. If you sign in with Google, we receive your email
            address and basic profile from Google.
          </li>
          <li>
            <strong>Contact details:</strong> your name and phone number when
            you set up a website, and your address when you buy a domain.
          </li>
          <li>
            <strong>Orders and billing:</strong> the products you buy, invoices,
            amounts and payment status. Card and bank details are entered with
            our payment provider; we never see your full card number. If you
            save a card for automatic renewal, we keep a reference from the
            payment provider, part of the card number and its expiry date.
          </li>
          <li>
            <strong>Domains and email:</strong> the domains you buy, their DNS
            records, your mailbox addresses and how much storage they use.
          </li>
          <li>
            <strong>Support:</strong> the tickets and messages you send us, and
            any files you attach.
          </li>
          <li>
            <strong>Hosted services:</strong> the settings you enter for a
            service, and the data you or your users store in it while we host
            it.
          </li>
          <li>
            <strong>Technical data:</strong> logs such as IP address, browser
            and request times, and uptime checks of the services we host for
            you.
          </li>
        </ul>
      ),
    },
    {
      id: 'how-we-use-it',
      title: 'How we use it, and why we may',
      body: (
        <>
          <ul>
            <li>
              <strong>To give you what you bought:</strong> to run your account,
              deliver, deploy, monitor and support your services, register your
              domain, and send invoices and reminders.
            </li>
            <li>
              <strong>To keep things safe:</strong> to prevent spam, abuse and
              fraud, and to find and fix problems. This is our legitimate
              interest, and yours.
            </li>
            <li>
              <strong>Because the law requires it:</strong> for example for tax
              and accounting.
            </li>
            <li>
              <strong>Because you agreed:</strong> when we ask for your consent.
              You can withdraw it at any time.
            </li>
          </ul>
          <p>
            We may use totals that do not point to any person, such as how many
            websites we host, to improve our services.
          </p>
        </>
      ),
    },
    {
      id: 'email-content',
      title: 'Your mailbox',
      body: (
        <>
          <p>
            <strong>Who stores it.</strong> If you have email with us, our
            provider Faivelo stores your messages, contacts and calendar. It
            says it keeps them encrypted in the European Union, and that
            outgoing mail passes through a company in the United States. Its{' '}
            <OutsideLink href={FAIVELO_PRIVACY}>privacy policy</OutsideLink> has
            the details.
          </p>
          <p>
            <strong>We do not browse your email.</strong> We only access a
            mailbox when you ask us to, to investigate a report of abuse, or
            when the law requires it, and then only as far as needed.
          </p>
          <p>
            <strong>Automatic checks.</strong> Messages are checked by machines
            for spam, viruses and scams. A suspicious message, or the first one
            from someone new, can be checked by an AI model. Faivelo says this
            stays in the European Union and never trains AI. Its webmail also
            has optional AI helpers, which only work when you use them.
          </p>
          <p>
            <strong>Your account there.</strong> Faivelo gets your domain, your
            mailbox addresses and a contact address we make for you, not your
            own email address.
          </p>
        </>
      ),
    },
    {
      id: 'your-customers',
      title: 'Data of your own customers',
      body: (
        <>
          <p>
            Your website, app or mailbox can hold data of other people, such as
            orders, bookings or newsletter lists. You decide what happens with
            it. We only process it for you, to run the service.
          </p>
          <p>
            Did you get an email from one of our customers? They decided to
            contact you, not us. Ask them to stop, and{' '}
            <LegalLink to="/contact">tell us</LegalLink> if they do not. Our{' '}
            <LegalLink to="/sending-rules">sending rules</LegalLink> say what
            they may do.
          </p>
        </>
      ),
    },
    {
      id: 'who-we-share-with',
      title: 'Who we share it with',
      body: (
        <>
          <p>
            We do not sell your personal data. We share only what is needed with
            providers that help us run {BRAND_NAME}:
          </p>
          <ul>
            <li>Our payment provider, to take payments.</li>
            <li>
              The domain registrar and registry, which need the owner&rsquo;s
              name, address, phone number and email for every domain.
            </li>
            <li>Faivelo, to run mailboxes on your own domain.</li>
            <li>
              Our own email provider, to send codes, invoices and notifications.
            </li>
            <li>
              Network, DNS and hosting providers that carry traffic to the
              services we host.
            </li>
            <li>
              Google, when you choose to sign in with Google, and to load the
              fonts on our website.
            </li>
            <li>
              An AI provider that summarises support tickets when we close them.
              It gets the messages in the ticket, so do not put passwords in
              one.
            </li>
          </ul>
          <p>
            If you connect a service yourself, such as Telegram, it gets what
            you choose to send there, and its own privacy policy applies.
          </p>
          <p>
            If our business is merged or sold, your data may move with it. This
            policy then still applies, and we tell you.
          </p>
        </>
      ),
    },
    {
      id: 'other-countries',
      title: 'Data in other countries',
      body: (
        <p>
          Some of these providers work outside Indonesia, for example in the
          European Union and the United States. Your data may be stored or
          handled there. We share only what the service needs, and follow what
          the law asks for sending data abroad.
        </p>
      ),
    },
    {
      id: 'cookies',
      title: 'Cookies and local storage',
      body: (
        <p>
          We use your browser&rsquo;s storage and a cookie to keep you signed in
          and to remember small preferences, such as your language or a notice
          you dismissed. We do not use advertising or tracking cookies.
        </p>
      ),
    },
    {
      id: 'google',
      title: 'Data from Google',
      body: (
        <p>
          If you sign in with Google, we read your email address and basic
          profile, only to create your account and sign you in. We do not see
          your Google password, Gmail or files. You can disconnect us at any
          time in your Google account&rsquo;s settings.
        </p>
      ),
    },
    {
      id: 'retention',
      title: 'How long we keep it',
      body: (
        <ul>
          <li>
            <strong>Account data:</strong> while your account is open.
          </li>
          <li>
            <strong>Billing records:</strong> as long as tax and accounting law
            requires.
          </li>
          <li>
            <strong>Services that ended:</strong> the data is kept for a while
            so you can extend. We may delete it after letting you know.
          </li>
          <li>
            <strong>Email:</strong> while your email is active, and for a while
            when it is paused. Deleting a mailbox deletes its messages. They can
            stay in Faivelo&rsquo;s backups for some weeks after that.
          </li>
          <li>
            <strong>Support tickets:</strong> kept so we can refer back to them.
          </li>
        </ul>
      ),
    },
    {
      id: 'security',
      title: 'Security',
      body: (
        <>
          <p>
            Account passwords are hashed, traffic is encrypted in transit, and
            access to our systems is limited to the people who need it. We do
            not keep your mailbox passwords; Faivelo stores them encrypted.
          </p>
          <p>
            No system is perfectly secure. If a breach affects your data, we
            tell you and the authorities as the law requires. Found a weakness?
            Please <LegalLink to="/contact">tell us</LegalLink> before you make
            it public.
          </p>
        </>
      ),
    },
    {
      id: 'your-rights',
      title: 'Your rights',
      body: (
        <>
          <p>
            Under Indonesia&rsquo;s Personal Data Protection Law (UU No. 27
            Tahun 2022) and other laws that apply to you, such as the GDPR in
            Europe, you can ask us to:
          </p>
          <ul>
            <li>show you your personal data, or give you a copy;</li>
            <li>correct or delete it;</li>
            <li>stop or limit how we use it;</li>
            <li>stop using it for something you agreed to before.</li>
          </ul>
          <p>
            <LegalLink to="/contact">Contact us</LegalLink> to make a request.
            We first check that it is really you. Some data, such as billing
            records, we may have to keep. You can also complain to the data
            protection authority where you live. Our services are not meant for
            children.
          </p>
        </>
      ),
    },
    {
      id: 'legal-requests',
      title: 'Requests from the authorities',
      body: (
        <p>
          We give data to the authorities only when the law requires it. We
          check each request, give no more than it asks for, and tell you first
          when we are allowed to. We may also share data when that is needed to
          protect the rights and safety of our users, others or {BRAND_NAME}.
        </p>
      ),
    },
    {
      id: 'changes',
      title: 'Changes to this policy',
      body: (
        <p>
          If we change this policy in a way that matters, we update the date
          above and, for important changes, tell you by email or in your
          dashboard before they start.
        </p>
      ),
    },
  ],
}
