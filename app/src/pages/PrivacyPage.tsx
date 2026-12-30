import { Link } from 'react-router'
import { Icon } from '../ui/Icon'
import { PageHeader } from '../ui/PageHeader'
import styles from './PrivacyPage.module.css'

const SUPPORT_URL = 'https://github.com/Atik-Shahriar007/EasyFlow/issues'

export function PrivacyPage() {
  return (
    <>
      <Link to="/settings" className={styles.backLink}>
        <Icon name="chevron-right" size={14} className={styles.backIcon} />
        Back to settings
      </Link>

      <PageHeader
        eyebrow="Privacy and support"
        title="Privacy & support"
        description="A plain-language summary of what EasyFlow stores, where it goes, and how to get help."
      />

      <div className={styles.stack}>
        <section className={styles.section} aria-labelledby="summary-heading">
          <h2 id="summary-heading" className={styles.sectionTitle}>
            The short version
          </h2>
          <p className={styles.sectionText}>
            EasyFlow is a personal task, notes, and focus workspace. You can use it without
            an account: in that mode everything stays in your browser. If you choose to
            sign in, your workspace syncs through a Supabase project operated for this
            deployment. There are no advertising trackers, analytics scripts, or
            third-party data sales.
          </p>
        </section>

        <section className={styles.section} aria-labelledby="local-heading">
          <h2 id="local-heading" className={styles.sectionTitle}>
            Local mode (no account)
          </h2>
          <ul className={styles.list}>
            <li>
              Tasks, notes, projects, and focus sessions are stored only in this browser
              profile using local storage.
            </li>
            <li>
              Your theme preference, search/filter state, and a local backup are also kept
              in this browser. Nothing is sent to EasyFlow servers.
            </li>
            <li>
              Clearing site data or using a different browser/device starts an empty local
              workspace. Export a backup from Settings if you want a portable copy.
            </li>
          </ul>
        </section>

        <section className={styles.section} aria-labelledby="account-heading">
          <h2 id="account-heading" className={styles.sectionTitle}>
            Signed-in account
          </h2>
          <p className={styles.sectionText}>
            Signing in uses a one-time email magic link (no EasyFlow password is created or
            stored). For signed-in accounts, EasyFlow stores:
          </p>
          <ul className={styles.list}>
            <li>
              Your email address for sign-in and account recovery, plus a profile record
              with your display name and timezone.
            </li>
            <li>
              Your synced workspace content: tasks (including due dates, planned days,
              importance, estimates, recurrence), notes, projects, and focus sessions.
            </li>
            <li>
              Local browser storage for the session token, cached workspace data for
              offline reading, your theme preference, and local migration choices.
            </li>
          </ul>
          <p className={styles.sectionText}>
            Account data is stored in a Supabase PostgreSQL project, and the web app is
            hosted on Vercel. Traffic uses HTTPS. Row-Level Security in the database limits
            each signed-in user to their own rows. EasyFlow does not implement end-to-end
            encryption: data is protected by access controls in transit and at rest, but
            infrastructure operators could technically access it. Do not store highly
            sensitive secrets such as passwords, recovery codes, or financial details.
          </p>
          <p className={styles.sectionText}>
            Magic-link emails are delivered by Supabase&apos;s email service (or a custom
            mail provider configured for the project).
          </p>
        </section>

        <section className={styles.section} aria-labelledby="control-heading">
          <h2 id="control-heading" className={styles.sectionTitle}>
            Your controls
          </h2>
          <ul className={styles.list}>
            <li>
              <strong>Export:</strong> download a versioned JSON backup from Settings at
              any time.
            </li>
            <li>
              <strong>Erase workspace:</strong> remove tasks, notes, projects, and focus
              sessions from the active workspace (browser or account).
            </li>
            <li>
              <strong>Delete account:</strong> permanently deletes your sign-in account and
              all synced data for it. A local workspace copy in this browser is not
              deleted by account deletion; erase it separately in local mode if desired.
            </li>
            <li>
              <strong>Sign out:</strong> removes cached signed-in workspace data from this
              browser and returns to local mode.
            </li>
          </ul>
        </section>

        <section className={styles.section} aria-labelledby="storage-heading">
          <h2 id="storage-heading" className={styles.sectionTitle}>
            Cookies and tracking
          </h2>
          <p className={styles.sectionText}>
            EasyFlow sets no advertising or analytics cookies and loads no third-party
            tracking scripts or external font services. Browser storage is used only for
            essential sign-in sessions, preferences, and offline workspace caching.
          </p>
        </section>

        <section className={styles.section} aria-labelledby="support-heading">
          <h2 id="support-heading" className={styles.sectionTitle}>
            Support and feedback
          </h2>
          <p className={styles.sectionText}>
            EasyFlow is an independent project. Report bugs, accessibility issues, or
            feature requests through GitHub Issues:
          </p>
          <p className={styles.sectionText}>
            <a
              className={styles.inlineLink}
              href={SUPPORT_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              github.com/Atik-Shahriar007/EasyFlow/issues
            </a>
          </p>
          <p className={styles.sectionText}>
            Please do not post passwords, access tokens, or private workspace content in a
            public issue.
          </p>
        </section>

        <section className={styles.section} aria-labelledby="changes-heading">
          <h2 id="changes-heading" className={styles.sectionTitle}>
            Changes to this page
          </h2>
          <p className={styles.sectionText}>
            This summary is updated when data handling changes. Last updated: December 30,
            2026. It is a plain-language description, not legal advice.
          </p>
        </section>
      </div>
    </>
  )
}
