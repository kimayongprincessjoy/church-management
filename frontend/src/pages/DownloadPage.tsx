import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import logoBeside from "../assets/churchgate-logo-beside.png";
import logoBelow from "../assets/churchgate-logo-below.png";
import { isDesktopApp } from "../platform";
import "./DownloadPage.css";

const releasesApiUrl =
  "https://api.github.com/repos/kimayongprincessjoy/church-management/releases";
const releasesUrl =
  "https://github.com/kimayongprincessjoy/church-management/releases/latest";

type ReleaseAsset = {
  name: string;
  browser_download_url: string;
  download_count: number;
};

type Release = {
  tag_name: string;
  html_url: string;
  draft: boolean;
  prerelease: boolean;
  assets: ReleaseAsset[];
};

type Theme = "dark" | "light";
type PlatformName = "Windows" | "macOS";

const platforms = [
  {
    name: "Windows" as PlatformName,
    symbol: "▦",
    assetExtension: ".exe",
    requirement: "Windows 10+",
    fileSize: "2.1 MB",
  },
  {
    name: "macOS" as PlatformName,
    symbol: "↓",
    assetExtension: ".dmg",
    requirement: "macOS 12+",
    fileSize: "3.08 MB",
  },
];

const features = [
  {
    title: "People",
    description: "Keep member profiles, contact details, and church records organized.",
    icon: "people",
    illustration: "people",
  },
  {
    title: "Services & Events",
    description: "Coordinate weekly services, activities, ministries, and schedules.",
    icon: "calendar",
    illustration: "calendar",
  },
  {
    title: "Attendance",
    description: "Mark attendance quickly and see participation trends at a glance.",
    icon: "chart",
    illustration: "attendance",
  },
  {
    title: "Ministries",
    description: "Manage ministry rosters, leaders, and responsibilities in one place.",
    icon: "people",
    illustration: "ministry",
  },
  {
    title: "Reports",
    description: "Review clear attendance and membership reports for better decisions.",
    icon: "chart",
    illustration: "reports",
  },
  {
    title: "Volunteer Scheduling",
    description: "Plan volunteers and rotations across services and activities.",
    icon: "calendar",
    illustration: "volunteers",
    comingSoon: true,
  },
];

const faqs = [
  {
    question: "Is my data secure?",
    answer:
      "Churchgate uses authenticated access and a protected cloud database. Your church data is separated from other churches, and only authorized roles can access it.",
  },
  {
    question: "Does it work offline?",
    answer:
      "The desktop app requires internet access so it can synchronize changes, support multiple users, and keep cloud backups current.",
  },
  {
    question: "Is it free?",
    answer:
      "You can start without a credit card. Pricing details will be shown before a paid plan is required.",
  },
  {
    question: "What are the system requirements?",
    answer:
      "Windows 10 or newer and macOS 12 or newer are supported. An internet connection is required.",
  },
  {
    question: "How do I register my church?",
    answer:
      "Download and open the Churchgate desktop app, choose Register a church, enter your church details, and create the first Church Admin account.",
  },
];

function FeatureIcon({ name }: { name: string }) {
  if (name === "calendar") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="5" width="18" height="16" rx="3" />
        <path d="M8 3v4M16 3v4M3 10h18" />
      </svg>
    );
  }
  if (name === "chart") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 20V10M10 20V4M16 20v-7M22 20V7" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="9" cy="8" r="3" />
      <circle cx="18" cy="9" r="2" />
      <path d="M3 20c0-4 2.5-7 6-7s6 3 6 7M15 14c3 0 5 2 5 5" />
    </svg>
  );
}

function FeatureIllustration({ type }: { type: string }) {
  return (
    <div className={`feature-illustration feature-illustration-${type}`} aria-hidden="true">
      {type === "people" && (
        <div className="fi-list">
          <div className="fi-row"><i className="fi-avatar orange" /><div className="fi-lines"><b /><small /></div><span className="fi-pill teal" /></div>
          <div className="fi-row"><i className="fi-avatar teal" /><div className="fi-lines"><b /><small /></div><span className="fi-pill yellow" /></div>
          <div className="fi-row"><i className="fi-avatar yellow" /><div className="fi-lines"><b /><small /></div><span className="fi-pill orange" /></div>
        </div>
      )}
      {type === "calendar" && (
        <div className="fi-calendar">
          <div className="fi-cal-head"><b /><span /></div>
          <div className="fi-cal-grid">
            <i /><i className="orange" /><i /><i /><i className="teal" /><i /><i />
            <i /><i /><i className="yellow" /><i /><i /><i className="orange" /><i />
          </div>
        </div>
      )}
      {type === "attendance" && (
        <div className="fi-bars">
          {[38, 62, 52, 78, 68, 92, 82].map((h, i) => (
            <i key={i} className={i % 3 === 0 ? "orange" : i % 3 === 1 ? "teal" : "yellow"} style={{ height: `${h}%` }} />
          ))}
        </div>
      )}
      {type === "ministry" && (
        <div className="fi-grid-cards">
          <div className="fi-mini-card"><i className="fi-dot orange" /><b /><small /></div>
          <div className="fi-mini-card"><i className="fi-dot teal" /><b /><small /></div>
          <div className="fi-mini-card"><i className="fi-dot yellow" /><b /><small /></div>
        </div>
      )}
      {type === "reports" && (
        <div className="fi-report">
          <div className="fi-donut" />
          <div className="fi-report-stats">
            <div><i className="orange" /><b /></div>
            <div><i className="teal" /><b /></div>
            <div><i className="yellow" /><b /></div>
          </div>
        </div>
      )}
      {type === "volunteers" && (
        <div className="fi-schedule">
          <div className="fi-sched-row"><i className="orange" /><b /><span className="fi-tag" /></div>
          <div className="fi-sched-row"><i className="teal" /><b /><span className="fi-tag" /></div>
          <div className="fi-sched-row"><i className="yellow" /><b /><span className="fi-tag" /></div>
        </div>
      )}
    </div>
  );
}

function detectOS(): "Windows" | "macOS" {
  const value = `${navigator.userAgent} ${navigator.platform}`.toLowerCase();
  return value.includes("mac") ? "macOS" : "Windows";
}

function initialTheme(): Theme {
  const saved = localStorage.getItem("churchgate-theme");
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export default function DownloadPage() {
  const { hash } = useLocation();
  const [release, setRelease] = useState<Release | null>(null);
  const [totalDownloads, setTotalDownloads] = useState<number | null>(null);
  const [releaseError, setReleaseError] = useState(false);
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [visitorOS] = useState<PlatformName>(detectOS);

  useEffect(() => {
    if (!hash) return;
    const target = document.getElementById(hash.slice(1));
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  }, [hash]);

  useEffect(() => {
    localStorage.setItem("churchgate-theme", theme);
  }, [theme]);

  useEffect(() => {
    let active = true;

    fetch(releasesApiUrl, {
      headers: { Accept: "application/vnd.github+json" },
    })
      .then((response) => {
        if (!response.ok) throw new Error(`GitHub releases request failed (${response.status})`);
        return response.json() as Promise<Release[]>;
      })
      .then((data) => {
        if (!active) return;
        const published = data.filter((item) => !item.draft && !item.prerelease);
        setRelease(published[0] ?? data[0] ?? null);
        const total = published.reduce(
          (sum, item) =>
            sum + item.assets.reduce((assetSum, asset) => assetSum + (asset.download_count || 0), 0),
          0,
        );
        setTotalDownloads(total);
      })
      .catch(() => {
        if (active) setReleaseError(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const version = release?.tag_name.replace(/^desktop-v/, "") ?? "0.1.0";
  const formatDownloads = (count: number) =>
    `${count.toLocaleString()} ${count === 1 ? "download" : "downloads"}`;

  return (
    <div className="download-page" id="top" data-theme={theme}>
      <div className="download-header-shell">
        <header className="download-header">
          <Link className="download-brand" to="/download" aria-label="Churchgate home">
            <img className="download-header-logo" src={logoBeside} alt="Churchgate" />
          </Link>
          <nav className="download-nav" aria-label="Main navigation">
            <a href="#top">Home</a>
            <a href="#how-it-works">How it works</a>
            <a href="#manual">User manual</a>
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
            <a className="download-register-link" href="#desktop">
              Register a church
            </a>
            {isDesktopApp() ? (
              <Link className="download-header-download" to="/login">Sign in</Link>
            ) : (
              <a className="download-header-download" href="#desktop">Download</a>
            )}
          </div>
        </header>
      </div>

      <main>
        <section className="download-hero">
          <div className="download-hero-copy">
            <span className="download-eyebrow"><span /> CHURCH MANAGEMENT, SIMPLIFIED</span>
            <h1>Your church,<br />all together in <em>one place.</em></h1>
            <p className="download-subheadline">
              Save time on weekly church admin with members, services, attendance,
              ministries, and reports in one calm workspace.
            </p>
            <div className="download-hero-actions">
              <a className="download-primary-button" href="#desktop">
                Download Churchgate <span aria-hidden="true">↓</span>
              </a>
              <a className="download-secondary-button" href="#how-it-works">Explore features</a>
            </div>
            <p className="download-reassurance">Free to start · No credit card required</p>
            <div className="download-hero-note">
              <span aria-hidden="true">✓</span> Available for Windows and macOS
              {totalDownloads !== null && (
                <>
                  {" · "}
                  {formatDownloads(totalDownloads)} total
                </>
              )}
            </div>
          </div>

          <div className="download-preview" role="img" aria-label="Churchgate dashboard mockup with sample church data">
            <div className="preview-window-bar">
              <div className="preview-dots"><i /><i /><i /></div>
              <span>Churchgate <b>›</b> Overview</span>
              <div className="preview-avatar">C</div>
            </div>
            <div className="preview-window-body">
              <aside className="preview-sidebar">
                <div className="preview-sidebar-logo"><span /> Churchgate</div>
                <div className="preview-nav-item active"><i /> Overview</div>
                <div className="preview-nav-item"><i /> Members</div>
                <div className="preview-nav-item"><i /> Events</div>
                <div className="preview-nav-item"><i /> Attendance</div>
                <div className="preview-nav-item"><i /> Ministries</div>
                <div className="preview-sidebar-bottom">Your church workspace</div>
              </aside>
              <div className="preview-dashboard">
                <div className="preview-welcome">
                  <div><small>YOUR CHURCH AT A GLANCE</small><strong>Good morning</strong><span>Here’s what’s happening in your church.</span></div>
                  <div className="preview-date">This week⌄</div>
                </div>
                <div className="preview-stat-row">
                  <div><span>Members</span><strong>248</strong><i>Member directory</i></div>
                  <div><span>Upcoming events</span><strong>6</strong><i>Plan together</i></div>
                  <div><span>Attendance</span><strong>82%</strong><i>Weekly average</i></div>
                </div>
                <div className="preview-lower-row">
                  <div className="preview-panel">
                    <b>Upcoming events</b><span>Keep services and activities in view.</span>
                    <div className="preview-event"><i /> Sunday service <small>WEEKLY</small></div>
                    <div className="preview-event"><i /> Youth fellowship <small>FRIDAY</small></div>
                    <div className="preview-event"><i /> Community outreach <small>SATURDAY</small></div>
                  </div>
                  <div className="preview-panel preview-activity">
                    <b>Attendance trend</b><span>Last 7 weeks</span>
                    <div className="preview-chart">
                      {[54, 68, 61, 78, 72, 86, 82, 91, 76, 88, 94, 82].map((height, index) => (
                        <i key={index} style={{ height: `${height}%` }} />
                      ))}
                    </div>
                    <div className="preview-chart-labels"><small>WEEK 1</small><small>WEEK 4</small><small>WEEK 7</small></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="download-features" id="how-it-works">
          <div className="download-section-heading">
            <span className="download-eyebrow">MADE FOR CHURCH LIFE</span>
            <h2>Everything your team needs,<br />without the busywork.</h2>
            <p>One place to care for your community and keep the details in order.</p>
          </div>
          <div className="download-feature-grid">
            {features.map((feature) => (
              <article className="download-feature-card" key={feature.title}>
                <div className="download-feature-card-top">
                  <span className="download-feature-icon">
                    <FeatureIcon name={feature.icon} />
                  </span>
                  {feature.comingSoon && <span className="coming-soon">Coming soon</span>}
                </div>
                <FeatureIllustration type={feature.illustration} />
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="download-testimonials" aria-labelledby="testimonials-heading">
          <div className="download-section-heading">
            <span className="download-eyebrow">PLACEHOLDER TESTIMONIALS</span>
            <h2 id="testimonials-heading">Built for the people<br />who serve the church.</h2>
            <p>Replace these example quotes with verified customer stories.</p>
          </div>
          <div className="download-testimonial-grid">
            <blockquote>
              “Churchgate would give our pastoral team a clearer weekly picture of who needs care.”
              <footer><strong>Pastor Sample</strong><span>Placeholder quote</span></footer>
            </blockquote>
            <blockquote>
              “We could spend less time updating spreadsheets and more time supporting our members.”
              <footer><strong>Church Admin Sample</strong><span>Placeholder quote</span></footer>
            </blockquote>
          </div>
        </section>

        <section className="download-manual" id="manual">
          <div className="download-section-heading">
            <span className="download-eyebrow">USER MANUAL</span>
            <h2>Get started in three steps.</h2>
          </div>
          <div className="download-manual-grid">
            <article><span>01</span><h3>Download</h3><p>Choose your Windows or macOS installer.</p></article>
            <article><span>02</span><h3>Open</h3><p>Launch Churchgate and sign in to your church workspace.</p></article>
            <article><span>03</span><h3>Manage</h3><p>Add members, events, attendance, ministries, and reports.</p></article>
          </div>
          <Link className="download-manual-link" to="/manual">Read the full user manual <span aria-hidden="true">→</span></Link>
        </section>

        <section className="download-faq" aria-labelledby="faq-heading">
          <div className="download-section-heading">
            <span className="download-eyebrow">FAQ</span>
            <h2 id="faq-heading">Questions, answered.</h2>
          </div>
          <div className="download-faq-list">
            {faqs.map((faq) => (
              <details key={faq.question}>
                <summary>{faq.question}<span aria-hidden="true">+</span></summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="download-desktop" id="desktop">
          <div className="download-desktop-copy">
            <span className="download-eyebrow">DESKTOP APP</span>
            <h2>Churchgate for<br />Windows and macOS.</h2>
            <p>
              Internet access keeps your church connected through cloud sync,
              multi-user access, and automatic backups.
            </p>
            <ul className="download-requirements">
              <li>Windows 10+ or macOS 12+</li>
              <li>Internet connection required</li>
            </ul>
          </div>
          <div className="download-platforms">
            <div className="download-platform-grid">
              {platforms.map((platform) => {
                const asset = release?.assets.find((item) =>
                  item.name.toLowerCase().endsWith(platform.assetExtension),
                );
                const href = asset?.browser_download_url ?? release?.html_url ?? releasesUrl;
                const isPrimary = visitorOS === platform.name;

                return (
                  <a
                    className={`download-platform-button${isPrimary ? " is-primary" : ""}`}
                    href={href}
                    key={platform.name}
                    aria-label={`Download Churchgate for ${platform.name}${isPrimary ? ", recommended for this device" : ""}`}
                  >
                    <span className="download-platform-symbol" aria-hidden="true">{platform.symbol}</span>
                    <span className="download-platform-copy">
                      <span className="download-platform-title-row">
                        <strong>Download for {platform.name}</strong>
                        {isPrimary && <span className="recommended-label">Recommended</span>}
                      </span>
                      <small>{platform.requirement} · {platform.fileSize}</small>
                      {asset && <small className="download-platform-count">{formatDownloads(asset.download_count)}</small>}
                    </span>
                  </a>
                );
              })}
            </div>
            <div className="download-version" aria-live="polite">
              Version {version} · Updated Dec 2026
              {totalDownloads !== null && <span> · {formatDownloads(totalDownloads)} total</span>}
              {releaseError && <span> · Release information unavailable</span>}
            </div>
          </div>
        </section>
      </main>

      <footer className="download-footer">
        <div className="download-footer-grid">
          <div className="download-footer-about">
            <Link className="download-brand" to="/download">
              <img className="download-footer-logo" src={logoBelow} alt="Churchgate" />
            </Link>
            <p>Church management for your people, services, events, and attendance — together in one place.</p>
            <strong>Church life, better organized.</strong>
          </div>
          <nav className="download-footer-column" aria-label="Product">
            <h2>Product</h2>
            <a href="#top">Home</a>
            <a href="#how-it-works">How it works</a>
            <a href="#manual">User manual</a>
            <a href="#desktop">Desktop app</a>
          </nav>
          <nav className="download-footer-column" aria-label="Resources">
            <h2>Resources</h2>
            <Link to="/manual">Help & user manual</Link>
            <a href="mailto:support@churchgate.app">support@churchgate.app</a>
            <a href="#desktop">Register a church</a>
            <Link to="/privacy-policy">Privacy policy</Link>
            <Link to="/terms-of-service">Terms of service</Link>
          </nav>
          <nav className="download-footer-column download-social" aria-label="Social links">
            <h2>Follow</h2>
            <a href="https://facebook.com" target="_blank" rel="noreferrer">Facebook</a>
            <a href="https://instagram.com" target="_blank" rel="noreferrer">Instagram</a>
            <a href="https://github.com/kimayongprincessjoy/church-management" target="_blank" rel="noreferrer">GitHub</a>
          </nav>
        </div>
        <div className="download-footer-bottom">
          <span>© 2026 Churchgate. All rights reserved.</span>
          <span>Churchgate helps churches manage their communities and day-to-day operations.</span>
        </div>
      </footer>
    </div>
  );
}
