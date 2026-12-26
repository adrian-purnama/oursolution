import { LegalLink, OutsideLink } from '#/components/legal/LegalPage'
import type { LegalText } from '#/components/legal/LegalPage'
import { FAIVELO_SENDING, FAIVELO_TERMS } from '#/components/legal/links'
import { BRAND_NAME } from '#/lib/config'

export const TERMS_EN: LegalText = {
  intro: (
    <>
      <p>
        These terms are an agreement between you and {BRAND_NAME}. They apply
        when you create an account, buy one of our products or use a service we
        host. Our <LegalLink to="/sending-rules">sending rules</LegalLink> are
        part of them, and our{' '}
        <LegalLink to="/privacy">privacy policy</LegalLink> explains how we
        handle personal data.
      </p>
      <p>
        If you use our services for a company or organisation, you confirm that
        you may agree to these terms for it, and &ldquo;you&rdquo; includes that
        organisation.
      </p>
    </>
  ),
  sections: [
    {
      id: 'services',
      title: 'Our services',
      body: (
        <>
          <p>
            {BRAND_NAME} offers custom software, hosted business applications,
            websites, domain names, email on your own domain, one-time products
            and the answr.id chatbot. Each product page says what is included.
          </p>
          <p>
            Custom software may also have its own written agreement. Where that
            agreement differs from these terms, it comes first.
          </p>
          <p>
            We may add, change or remove features. Something marked as a test or
            preview can change or stop at any time.
          </p>
        </>
      ),
    },
    {
      id: 'your-account',
      title: 'Your account',
      body: (
        <ul>
          <li>
            You must be at least 18, or an adult where you live. If you are
            younger, a parent or guardian must agree for you. Email on your own
            domain is for adults only.
          </li>
          <li>Give correct details, and keep your email address up to date.</li>
          <li>
            Keep your passwords safe. You are responsible for what happens in
            your account and in every mailbox you make, also when you give one
            to someone else.
          </li>
          <li>
            Tell us quickly if you think someone else got in. We are not
            responsible for losses because a password was not kept safe.
          </li>
          <li>
            We may ask you to confirm who you are before we turn on a service
            that is easily abused.
          </li>
        </ul>
      ),
    },
    {
      id: 'payment',
      title: 'Prices and payment',
      body: (
        <ul>
          <li>
            Prices are shown before you pay, in Indonesian rupiah or US dollars.
            Dollar prices are charged in rupiah, so your bank&rsquo;s exchange
            rate decides the final amount on your statement.
          </li>
          <li>
            Subscriptions, domains and email are paid in advance for a fixed
            period. You extend them by paying for another one. A subscription
            only renews by itself if you turn on automatic renewal, and you can
            turn it off again before the next charge.
          </li>
          <li>
            An invoice must be paid before it expires. A product is yours once
            its payment is confirmed.
          </li>
          <li>
            Payments are final unless the law says otherwise or we agree to a
            refund in writing. If you paid for a domain that we then cannot
            register, we refund it, together with the email bought for it.
          </li>
          <li>
            We may change prices. A new price only counts from your next period,
            and we tell you at least 30 days before.
          </li>
          <li>
            Limits such as storage are shown with the product. We may slow down
            or stop use that goes far above them.
          </li>
        </ul>
      ),
    },
    {
      id: 'expiry',
      title: 'When a subscription ends',
      body: (
        <p>
          When a subscription ends, the hosted service is turned off and its
          address goes offline. Your data is kept for a while so you can extend
          and turn it back on. If it stays unpaid, we may delete the data after
          letting you know.
        </p>
      ),
    },
    {
      id: 'domains',
      title: 'Domain names',
      body: (
        <ul>
          <li>
            We register the domain through a registrar, with the owner details
            you give us. Those details must be real and correct, and they are
            passed on because every registration requires them.
          </li>
          <li>
            You confirm that you may use the name, and that it does not pretend
            to be another person, brand or organisation. We may refuse or remove
            a name that does.
          </li>
          <li>
            You let us create and change the DNS records your website and email
            need. We are not responsible for changes made outside our service,
            or for problems at a registrar.
          </li>
          <li>
            A domain must be renewed before it expires. If it is not paid in
            time it can be lost, and someone else may register it. Your website
            then returns to its free address, and email on the domain stops.
          </li>
        </ul>
      ),
    },
    {
      id: 'email',
      title: 'Email on your own domain',
      body: (
        <>
          <p>
            <strong>Who runs it.</strong> Mailboxes are run by our email
            provider, Faivelo. By ordering email you also accept its{' '}
            <OutsideLink href={FAIVELO_TERMS}>terms</OutsideLink> and{' '}
            <OutsideLink href={FAIVELO_SENDING}>sending policy</OutsideLink>, as
            far as they are about using the mailboxes. You buy from us and pay
            us, and we help you when something is wrong.
          </p>
          <p>
            <strong>Only email people who asked for it.</strong> Newsletters and
            promotions may only go to people who agreed to receive them, and you
            must be able to show how and when they did. Bought, rented or
            collected address lists are not allowed. Neither is cold email of
            any kind, even where the law would allow it.
          </p>
          <p>
            <strong>You are the sender.</strong> You are responsible for what
            you send, for having permission from the people you send it to, and
            for following the law. Stop at once when someone asks you to. Tools
            that help you with this are not legal advice. The{' '}
            <LegalLink to="/sending-rules">sending rules</LegalLink> have the
            details.
          </p>
          <p>
            <strong>Limits.</strong> Sending is limited, checked and filtered
            automatically to protect everyone&rsquo;s email. Messages can be
            held, slowed down or stopped when too many bounce or are reported as
            spam.
          </p>
          <p>
            <strong>No promise of the inbox.</strong> The company that receives
            your message decides whether it lands in the inbox or in spam. We
            cannot promise that every message arrives, or arrives on time.
          </p>
          <p>
            <strong>When it is not paid.</strong> Email is paused when its
            period or the domain ends. While it is paused you cannot send, and
            new messages may not reach you. Your messages are kept for a while,
            and we may delete them after letting you know.
          </p>
        </>
      ),
    },
    {
      id: 'acceptable-use',
      title: 'Acceptable use',
      body: (
        <>
          <p>You agree not to use our services to:</p>
          <ul>
            <li>
              break the law, or store or share content that is unlawful, insults
              someone falsely, or harms or exploits minors;
            </li>
            <li>send spam, malware, phishing or misleading content;</li>
            <li>pretend to be another person, brand or organisation;</li>
            <li>
              attack, scan, overload or get into any system without permission,
              including ours;
            </li>
            <li>
              get around limits or safety checks, for example by switching
              between accounts, domains or mailboxes;
            </li>
            <li>mine cryptocurrency, or run a proxy or tunnel for others;</li>
            <li>
              use someone&rsquo;s work, name or personal data without the right
              to;
            </li>
            <li>resell our services without our written permission.</li>
          </ul>
          <p>
            We may look at how much a service uses and where its traffic goes,
            to keep our servers healthy.
          </p>
        </>
      ),
    },
    {
      id: 'your-content',
      title: 'Your content',
      body: (
        <>
          <p>
            Your data, messages and files stay yours. You let us store, copy,
            send and show them only as needed to run the service for you. We do
            not use them for advertising or to train AI.
          </p>
          <p>
            You are responsible for having the right to use that content, and
            for keeping your own copies of anything important. We host your
            data; we are not your archive.
          </p>
          <p>
            If you send us an idea for our products, we may use it freely and
            without paying you.
          </p>
        </>
      ),
    },
    {
      id: 'data-protection',
      title: 'Personal data of your customers',
      body: (
        <p>
          Your website, app or mailbox can hold personal data of other people,
          such as your customers. You decide why and how that data is used, and
          we process it for you, only to run the service. You confirm that you
          may give it to us, and that you told those people what the law
          requires. How we protect it is in our{' '}
          <LegalLink to="/privacy">privacy policy</LegalLink>.
        </p>
      ),
    },
    {
      id: 'intellectual-property',
      title: 'Our work and the work of others',
      body: (
        <>
          <p>
            Our software, designs, templates, name and logo belong to us or to
            those we license them from. You may use them as part of the service
            for as long as you have it. You may not copy, resell or take them
            apart, except where the law or a written agreement allows it.
          </p>
          <p>
            Some of what we host is open-source software made by others. It
            keeps its own licence. We charge for running it, and its makers have
            not endorsed us.
          </p>
          <p>
            If something we host uses your work without permission, tell us
            through the <LegalLink to="/contact">contact page</LegalLink>: which
            work, where you found it and how to reach you. We may remove it, and
            close the account of someone who keeps doing this.
          </p>
        </>
      ),
    },
    {
      id: 'third-parties',
      title: 'Services from other companies',
      body: (
        <p>
          We work with other companies for payments, domains, email, networks
          and hosting. If you connect a service of your own, such as Google or
          Telegram, that company&rsquo;s terms apply to it. We are not
          responsible for what those companies do or for their outages.
        </p>
      ),
    },
    {
      id: 'availability',
      title: 'Availability and warranty',
      body: (
        <>
          <p>
            We work to keep services running and monitor them around the clock,
            but we cannot promise they will never be interrupted. Maintenance,
            updates and problems outside our control can cause downtime.
          </p>
          <p>
            As far as the law allows, our services are provided &ldquo;as
            is&rdquo;. We do not promise that they are free of errors, fit every
            purpose, or that data can never be lost.
          </p>
        </>
      ),
    },
    {
      id: 'liability',
      title: 'Liability',
      body: (
        <>
          <p>
            As far as the law allows, {BRAND_NAME} is not liable for indirect
            losses, such as lost profit, customers, data or reputation. This
            includes losses from email that arrives late, lands in spam or does
            not arrive, and from a service we stopped because of abuse.
          </p>
          <p>
            Our total liability for a claim is limited to what you paid us for
            the service concerned in the three months before the claim. These
            limits do not apply where the law does not allow them.
          </p>
        </>
      ),
    },
    {
      id: 'claims',
      title: 'Claims caused by you',
      body: (
        <>
          <p>
            If someone makes a claim against us because of something you did,
            you cover the damage and reasonable costs that follow from it. This
            is about:
          </p>
          <ul>
            <li>content you stored, published or sent;</li>
            <li>email to people who did not agree to receive it;</li>
            <li>a domain name you had no right to use;</li>
            <li>
              breaking these terms, the law or someone else&rsquo;s rights.
            </li>
          </ul>
        </>
      ),
    },
    {
      id: 'ending',
      title: 'Pausing and closing',
      body: (
        <>
          <p>
            You can stop using our services at any time. Ask us if you want your
            account closed.
          </p>
          <p>
            We may pause or close a service at once if it is used for abuse,
            seriously breaks these terms, puts others or our systems at risk, or
            if the law requires it. For smaller problems we first tell you and
            give you time to fix them. We explain the reason when we can.
          </p>
          <p>
            If we close a service because of abuse, we do not refund what you
            already paid, as far as the law allows. In other cases we do our
            best to give you time to copy your data first.
          </p>
          <p>
            Parts that should last, such as payment, liability and claims, still
            apply afterwards.
          </p>
        </>
      ),
    },
    {
      id: 'law',
      title: 'Law and disputes',
      body: (
        <>
          <p>
            These terms follow the laws of the Republic of Indonesia. Rights
            that consumer law in your own country gives you stay yours.
          </p>
          <p>
            If there is a dispute, contact us first. Both of us will try to
            settle it directly and in good faith before going to court.
          </p>
          <p>
            You may not use our services where trade sanctions or export rules
            that apply to you, to us or to our providers forbid it.
          </p>
        </>
      ),
    },
    {
      id: 'changes',
      title: 'Changes and other rules',
      body: (
        <>
          <p>
            We may update these terms and change the date above. For important
            changes we tell you at least 14 days before, by email or in your
            dashboard. If you keep using our services after that, you accept the
            new terms.
          </p>
          <ul>
            <li>If one part turns out not to be valid, the rest still is.</li>
            <li>
              If we do not act on a broken rule once, we may still do so later.
            </li>
            <li>
              You may not pass this agreement to someone else without our
              permission. We may, if our business is merged or sold.
            </li>
            <li>
              Neither of us is responsible for delays from events outside our
              control, such as disasters or large network outages.
            </li>
          </ul>
        </>
      ),
    },
  ],
}
