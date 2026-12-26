import { LegalLink, OutsideLink } from '#/components/legal/LegalPage'
import type { LegalText } from '#/components/legal/LegalPage'
import { FAIVELO_SENDING } from '#/components/legal/links'
import { BRAND_NAME } from '#/lib/config'

export const SENDING_EN: LegalText = {
  intro: (
    <>
      <p>
        These rules are for everyone who sends email from their own domain with{' '}
        {BRAND_NAME}. They are part of our{' '}
        <LegalLink to="/terms">terms of service</LegalLink>.
      </p>
      <p>
        <strong>Why there are rules:</strong> many customers share the same mail
        servers. If one of them sends spam, everyone&rsquo;s email can end up in
        the spam folder.
      </p>
    </>
  ),
  sections: [
    {
      id: 'who-you-can-email',
      title: 'Who you can email',
      body: (
        <>
          <p>
            <strong>Normal email is fine.</strong> Answer customers, send quotes
            and invoices, and write to people you work with or who contacted
            you.
          </p>
          <p>
            <strong>Newsletters and promotions need a yes first.</strong> Only
            send them to people who asked for them, such as subscribers, members
            or customers who signed up. For every address, you must be able to
            say how and when that person agreed.
          </p>
        </>
      ),
    },
    {
      id: 'no-cold-email',
      title: 'No cold email',
      body: (
        <>
          <p>
            Do not write to people who do not know you and did not ask to hear
            from you. That includes sales offers, partnership requests and
            introductions sent to a list.
          </p>
          <p>
            This applies to webmail, mail apps and every tool you connect. It
            also applies where the law would allow such email.
          </p>
        </>
      ),
    },
    {
      id: 'lists',
      title: 'Your list of addresses',
      body: (
        <ul>
          <li>
            Never use a list that was bought, rented, shared by someone else or
            collected from websites and social media.
          </li>
          <li>Remove addresses that do not work or that bounce.</li>
          <li>
            Remove everyone who asked to stop, and do not add them again unless
            they ask for it.
          </li>
        </ul>
      ),
    },
    {
      id: 'every-newsletter',
      title: 'What every newsletter needs',
      body: (
        <ul>
          <li>Your real name or business name as the sender.</li>
          <li>A subject that says honestly what is inside.</li>
          <li>
            An easy way to unsubscribe that works at once. Never hide or remove
            it.
          </li>
          <li>Your business address, which many countries require by law.</li>
        </ul>
      ),
    },
    {
      id: 'never-send',
      title: 'What you may never send',
      body: (
        <ul>
          <li>Phishing, viruses, scams or misleading messages.</li>
          <li>
            Email that pretends to come from another person, brand or domain.
          </li>
          <li>
            Anything unlawful, or that harms or exploits others, above all
            minors.
          </li>
        </ul>
      ),
    },
    {
      id: 'limits',
      title: 'Limits and automatic checks',
      body: (
        <>
          <p>
            Our email provider, Faivelo, watches how many messages bounce and
            how many are reported as spam. When there are too many, it can slow
            down or pause sending from your domain by itself. In most cases you
            can still sign in and receive email.
          </p>
          <p>
            If it looks like someone stole a mailbox password, that mailbox can
            be locked right away.
          </p>
          <p>
            Do not try to get around a limit with other mailboxes, domains or
            accounts. The exact limits can change; they are in Faivelo&rsquo;s{' '}
            <OutsideLink href={FAIVELO_SENDING}>sending policy</OutsideLink>,
            which also applies to you.
          </p>
        </>
      ),
    },
    {
      id: 'the-law',
      title: 'You follow the law',
      body: (
        <p>
          You are the sender, so you are responsible for following the email and
          privacy laws where you and your readers live, such as
          Indonesia&rsquo;s Personal Data Protection Law, the GDPR in Europe and
          CAN-SPAM in the United States. These rules are not legal advice.
        </p>
      ),
    },
    {
      id: 'breaking-the-rules',
      title: 'If the rules are broken',
      body: (
        <>
          <p>
            Depending on how serious it is, we or Faivelo can slow down, pause
            or close your email. For serious abuse this happens at once and
            without a warning, and what you paid is not refunded, as far as the
            law allows.
          </p>
          <p>
            Think it was a mistake?{' '}
            <LegalLink to="/contact">Contact us</LegalLink> and a person will
            look at it.
          </p>
        </>
      ),
    },
    {
      id: 'report',
      title: 'Report unwanted email',
      body: (
        <p>
          Did one of our customers send you email you did not ask for? Tell us
          through the <LegalLink to="/contact">contact page</LegalLink>, with
          the sender&rsquo;s address and the message if you can. We look into
          every report.
        </p>
      ),
    },
  ],
}
