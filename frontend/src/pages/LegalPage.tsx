import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth";
import Layout from "../components/Layout";
import ConsoleLayout from "./console/ConsoleLayout";
import PortalLayout from "./portal/PortalLayout";
import logoBeside from "../assets/churchgate-logo-beside.png";
import "./DownloadPage.css";

type LegalDocument = "privacy" | "terms";
type Theme = "dark" | "light";

function initialTheme(): Theme {
  const saved = localStorage.getItem("churchgate-theme");
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

const DOCUMENTS: Record<LegalDocument, {
  title: string;
  intro: string;
  sections: { heading: string; text: string }[];
}> = {
  privacy: {
    title: "Privacy Policy",
    intro: "Last updated December 10, 2026. This policy explains how information is handled in Churchgate. Each church and deployment operator decides what information to enter and may provide additional notices for its own practices.",
    sections: [
      {
        heading: "Who is responsible",
        text: "Your church manages its workspace and decides how to use the information it enters. The operator of the Churchgate deployment maintains the service. System administrators may have platform-wide access to operate and support the service. Contact your church administrator first with questions about your church records.",
      },
      {
        heading: "Information the service handles",
        text: "Depending on the features your church uses, information can include church details; account names, usernames, email addresses, roles, and profile photos; member names, contact details, birthdays, addresses, emergency contacts, membership status, notes, and photos; and ministry, event, schedule, and attendance records. The service also handles invitation details and account-recovery information when those features are used.",
      },
      {
        heading: "How information is used",
        text: "Information is used to sign users in, manage church accounts and membership, organize ministries and events, record attendance, provide member portal features, manage invitations, and support account recovery. Public church listings may show a church name so people can find it during registration.",
      },
      {
        heading: "Access and service providers",
        text: "Access depends on the role assigned to an account. Church administrators and other authorized users can access records needed for their work; system administrators may have broader access. The deployment operator may use hosting, database, storage, or email services to operate the service. If password-reset email is enabled, the configured email provider processes the address and reset message. Invitation links are shared manually and are not emailed by Churchgate.",
      },
      {
        heading: "Photos and account security",
        text: "Passwords are stored as password hashes rather than readable passwords. A signed-in browser stores an authentication token in local storage until the user signs out or the token is removed. Uploaded profile photos may be available through a direct image URL in some deployments; do not upload a photo that must remain private unless your deployment operator confirms that access is restricted.",
      },
      {
        heading: "Retention and deletion",
        text: "Church records remain in the deployment until the church or operator changes or deletes them. The service does not set a universal retention period. Deleted records may remain in backups for a period determined by the deployment operator. Ask your church administrator about access, correction, or deletion requests and the operator about hosting or backup practices.",
      },
      {
        heading: "Your choices and responsibilities",
        text: "You may ask your church administrator to correct or remove information, subject to the church's legal and operational obligations. Churches should collect only information they need, provide any notices required by law, obtain required permissions, and take particular care with children's information and other sensitive details.",
      },
      {
        heading: "Changes and questions",
        text: "Your church or deployment operator may update this policy to reflect changes in its practices. Contact your church administrator for church records or the deployment operator for questions about the service.",
      },
    ],
  },
  terms: {
    title: "Terms of Service",
    intro: "Last updated December 10, 2026. These terms describe basic rules for using Churchgate. Your church or deployment operator may provide additional terms for its own service.",
    sections: [
      {
        heading: "Access and authorization",
        text: "Use Churchgate only if you are authorized by your church or the system operator. Access and available features depend on your account role. Public church registration and member sign-up are available only where enabled by the church; private church registration may require an invitation code.",
      },
      {
        heading: "Your account",
        text: "Provide accurate account information, use your own account, and keep your password and sign-in link private. Sign out on shared devices. Notify your church administrator promptly if you suspect unauthorized access. Administrators may change roles, disable accounts, or remove access when appropriate.",
      },
      {
        heading: "Church and member information",
        text: "Enter only information you are authorized to manage and use it for legitimate church purposes. Churches are responsible for having appropriate permission to collect and use member information, keeping records reasonably accurate, and responding to requests about those records. Avoid entering sensitive information that is not needed for the service.",
      },
      {
        heading: "Invitation links",
        text: "Invitation links are bearer links: anyone who has an unused link may be able to accept it. Share a link only with the intended recipient. Links expire after seven days, can be used once, and may be revoked by a church administrator. If a link is shared with the wrong person, ask an administrator to revoke it.",
      },
      {
        heading: "Acceptable use",
        text: "Do not access another person's account or church data without authorization, attempt to bypass access controls, disrupt the service, upload malicious content, or use Churchgate unlawfully. Do not share information from the system except as authorized by your church and applicable law.",
      },
      {
        heading: "Service operation",
        text: "Churchgate is provided as a management tool; users and churches remain responsible for verifying important records and decisions. Availability, backups, support, and data retention depend on the deployment operator. The service may be updated, interrupted, or changed to maintain or improve it.",
      },
      {
        heading: "Suspension and ending access",
        text: "Your church or the system operator may suspend or end access if an account is no longer authorized or these terms are violated. Ending access does not automatically delete church records; contact the church administrator about record handling.",
      },
      {
        heading: "Applicable rights",
        text: "These terms do not remove rights that cannot be excluded under applicable law. Church-specific policies and the deployment operator's terms may also apply. Contact your church administrator or deployment operator with questions.",
      },
    ],
  },
};

export default function LegalPage({ document }: { document: LegalDocument }) {
  const content = DOCUMENTS[document];
  const auth = useAuth();
  const user = auth?.user ?? null;
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    localStorage.setItem("churchgate-theme", theme);
  }, [theme]);

  if (user) {
    const returnPath = user.role === "system_admin" ? "/console" : "/";
    const Shell = user.role === "system_admin" ? ConsoleLayout : user.role === "member" ? PortalLayout : Layout;
    return (
      <Shell>
        <div className="page-header">
          <h2>{content.title}</h2>
          <Link className="btn btn-ghost btn-sm" to={returnPath}>← Back</Link>
        </div>
        <article className="card legal-document">
          <p className="legal-draft-notice">{content.intro}</p>
          {content.sections.map((section) => (
            <section key={section.heading}>
              <h3>{section.heading}</h3>
              <p>{section.text}</p>
            </section>
          ))}
        </article>
      </Shell>
    );
  }

  return (
    <div className="download-page manual-page legal-website-page" data-theme={theme}>
      <div className="download-header-shell">
        <header className="download-header">
          <Link className="download-brand" to="/download" aria-label="Churchgate home">
            <img className="download-header-logo" src={logoBeside} alt="Churchgate" />
          </Link>
          <nav className="download-nav" aria-label="Main navigation">
            <Link to="/download">Home</Link>
            <Link to="/download#how-it-works">How it works</Link>
            <Link to="/manual">User manual</Link>
          </nav>
          <div className="download-header-actions">
            <button
              className="theme-toggle"
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              aria-pressed={theme === "light"}
            >
              {theme === "dark" ? "☀" : "☾"}
            </button>
            <Link className="download-register-link" to="/download#desktop">
              Register a church
            </Link>
            <Link className="download-header-download" to="/download#desktop">
              Download
            </Link>
          </div>
        </header>
      </div>

      <main className="legal-website-main">
        <div className="legal-website-header">
          <span className="download-eyebrow">
            <span /> {document === "privacy" ? "PRIVACY POLICY" : "TERMS OF SERVICE"}
          </span>
          <h1>{content.title}</h1>
          <p className="legal-website-notice">{content.intro}</p>
        </div>

        {content.sections.map((section) => (
          <section className="manual-section legal-website-section" key={section.heading}>
            <h2>{section.heading}</h2>
            <p>{section.text}</p>
          </section>
        ))}

        <div className="legal-website-footer-action">
          <Link className="manual-back-link" to="/download">← Back to Churchgate</Link>
        </div>
      </main>
    </div>
  );
}
