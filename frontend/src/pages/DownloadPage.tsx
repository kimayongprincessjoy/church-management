import { Link } from "react-router-dom";
import logo from "../assets/logo.png";
import "./DownloadPage.css";

const platforms = [
  { name: "Windows", detail: "Windows 10 and newer", symbol: "W" },
  { name: "macOS", detail: "Desktop installer in preparation", symbol: "M" },
];

export default function DownloadPage() {
  return (
    <div className="download-page">
      <header className="download-header">
        <Link className="download-brand" to="/download" aria-label="Churchgate home">
          <img src={logo} alt="" />
          <span>Churchgate</span>
        </Link>
        <nav className="download-nav" aria-label="Main navigation">
          <a href="#features">Features</a>
          <a href="#desktop">Desktop app</a>
          <Link className="download-nav-cta" to="/login">Sign in <span aria-hidden="true">→</span></Link>
        </nav>
      </header>

      <main>
        <section className="download-hero">
          <div className="download-hero-copy">
            <span className="download-eyebrow"><span /> CHURCH MANAGEMENT, SIMPLIFIED</span>
            <h1>Your church,<br />all together in <em>one place.</em></h1>
            <p>
              Keep your people, services, events, and attendance organized with a
              calmer way to manage church life.
            </p>
            <div className="download-hero-actions">
              <Link className="download-primary-button" to="/login">
                Open Churchgate <span aria-hidden="true">↗</span>
              </Link>
              <a className="download-secondary-button" href="#desktop">Explore desktop app</a>
            </div>
            <div className="download-hero-note">
              <span aria-hidden="true">✓</span> Use Churchgate in your browser today
            </div>
          </div>

          <div className="download-preview" role="img" aria-label="Illustration of the Churchgate dashboard">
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
                  <div><span>Members</span><strong>•••</strong><i>Member directory</i></div>
                  <div><span>Upcoming events</span><strong>•••</strong><i>Plan together</i></div>
                  <div><span>Attendance</span><strong>•••</strong><i>See participation</i></div>
                </div>
                <div className="preview-lower-row">
                  <div className="preview-panel">
                    <b>Upcoming events</b><span>Keep services and activities in view.</span>
                    <div className="preview-event"><i /> Sunday service <small>WEEKLY</small></div>
                    <div className="preview-event"><i /> Midweek gathering <small>THIS WEEK</small></div>
                    <div className="preview-event"><i /> Community outreach <small>UPCOMING</small></div>
                  </div>
                  <div className="preview-panel preview-activity">
                    <b>Church activity</b><span>A clearer view of your week.</span>
                    <div className="preview-chart"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
                    <div className="preview-chart-labels"><small>MON</small><small>WED</small><small>FRI</small><small>SUN</small></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="download-features" id="features">
          <div className="download-section-heading">
            <span className="download-eyebrow">MADE FOR CHURCH LIFE</span>
            <h2>Everything your team needs,<br />without the busywork.</h2>
            <p>One place to care for your community and keep the details in order.</p>
          </div>
          <div className="download-feature-grid">
            <article className="download-feature-card">
              <span className="download-feature-icon" aria-hidden="true">◎</span>
              <h3>People, thoughtfully organized</h3>
              <p>Keep member details, profiles, and church records together for the people who need them.</p>
            </article>
            <article className="download-feature-card">
              <span className="download-feature-icon" aria-hidden="true">▦</span>
              <h3>Services and events in sync</h3>
              <p>Coordinate your calendar, ministries, and schedules from one shared workspace.</p>
            </article>
            <article className="download-feature-card">
              <span className="download-feature-icon" aria-hidden="true">↗</span>
              <h3>Attendance with context</h3>
              <p>Record attendance and review reports that help your team stay connected.</p>
            </article>
          </div>
        </section>

        <section className="download-desktop" id="desktop">
          <div className="download-desktop-copy">
            <span className="download-eyebrow">COMING SOON</span>
            <h2>Churchgate on<br />your desktop.</h2>
            <p>
              We’re preparing dedicated installers for Windows and macOS. Desktop
              Churchgate will connect to your church workspace, so an internet
              connection will be required.
            </p>
            <Link className="download-secondary-button" to="/login">Continue in your browser <span aria-hidden="true">→</span></Link>
          </div>
          <div className="download-platform-grid">
            {platforms.map((platform) => (
              <article className="download-platform-card" key={platform.name}>
                <div className="download-platform-heading">
                  <span className="download-platform-symbol" aria-hidden="true">{platform.symbol}</span>
                  <span className="download-platform-status">In development</span>
                </div>
                <h3>{platform.name}</h3>
                <p>{platform.detail}</p>
                <button className="download-disabled-button" type="button" disabled>
                  Installer coming soon
                </button>
                <small>Use the web app in Chrome, Edge, or Safari for now.</small>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="download-footer">
        <div className="download-footer-grid">
          <div className="download-footer-about">
            <Link className="download-brand" to="/download">
              <img src={logo} alt="" />
              <span>Churchgate</span>
            </Link>
            <p>Church management for your people, services, events, and attendance — together in one place.</p>
            <strong>Church life, better organized.</strong>
          </div>
          <nav className="download-footer-column" aria-label="Product">
            <h2>Product</h2>
            <a href="#features">Features</a>
            <a href="#desktop">Desktop app</a>
            <Link to="/login">Sign in</Link>
          </nav>
          <nav className="download-footer-column" aria-label="For churches">
            <h2>For churches</h2>
            <a href="#features">Church administration</a>
            <a href="#features">Member portal</a>
            <a href="#features">Events and attendance</a>
          </nav>
          <nav className="download-footer-column" aria-label="Resources">
            <h2>Resources</h2>
            <a href="#desktop">Desktop downloads</a>
            <Link to="/setup?mode=register">Register a church</Link>
            <Link to="/privacy-policy">Privacy policy</Link>
            <Link to="/terms-of-service">Terms of service</Link>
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
