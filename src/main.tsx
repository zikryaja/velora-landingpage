import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import id from './locales/id';
import en from './locales/en';
import { PublicContent } from './PublicContent';
import './styles.css';
import './public.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing application root');

type Preferences = { theme: 'light' | 'dark'; locale: 'id' | 'en' };

function PublicBrand() {
  return <a className="public-brand" href="/" aria-label="Velora Hotel home">
    <svg viewBox="0 0 48 56" aria-hidden="true"><path d="M4.5 5.5 23.5 49 42.5 5.5" /><path d="M12.5 6 23.5 31.5 34.8 6" /></svg>
    <span>Velora<small>HOTEL</small></span>
  </a>;
}

function App() {
  const documentRoot = document.documentElement;
  const [preferences, setPreferences] = useState<Preferences>(() => ({
    theme: documentRoot.dataset.theme === 'dark' ? 'dark' : 'light',
    locale: documentRoot.lang === 'en' ? 'en' : 'id',
  }));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const messages = preferences.locale === 'en' ? en : id;
  const english = preferences.locale === 'en';

  function updatePreferences(next: Preferences) {
    documentRoot.dataset.theme = next.theme;
    documentRoot.lang = next.locale;
    setPreferences(next);
    try {
      localStorage.setItem('velora.preferences', JSON.stringify(next));
    } catch {
      // Preferences still apply for the current page when storage is unavailable.
    }
  }

  return (
    <div className="public-site">
      <a className="public-skip" href="#main-content">{english ? 'Skip to content' : 'Lewati ke konten'}</a>
      <header className="public-header" data-home={window.location.pathname === '/'}>
        <PublicBrand />
        <button className="public-menu-toggle" type="button" aria-expanded={mobileMenuOpen}
          aria-controls="public-navigation" onClick={() => setMobileMenuOpen(value => !value)}>
          {mobileMenuOpen ? (english ? 'Close' : 'Tutup') : 'Menu'}
        </button>
        <nav id="public-navigation" className="public-nav" data-open={mobileMenuOpen} aria-label={english ? 'Main navigation' : 'Navigasi utama'}>
          <a href="/" onClick={() => setMobileMenuOpen(false)}>{english ? 'Home' : 'Beranda'}</a>
          <a href="/rooms" onClick={() => setMobileMenuOpen(false)}>{english ? 'Rooms' : 'Kamar'}</a>
          <a href="/#facilities" onClick={() => setMobileMenuOpen(false)}>{english ? 'Facilities' : 'Fasilitas'}</a>
          <a href="/#about" onClick={() => setMobileMenuOpen(false)}>{english ? 'About us' : 'Tentang kami'}</a>
          <a href="/track-booking" onClick={() => setMobileMenuOpen(false)}>{english ? 'Track booking' : 'Lacak reservasi'}</a>
          <a className="public-nav-login" href={import.meta.env.VITE_DASHBOARD_URL || 'http://localhost:5173/login'} onClick={() => setMobileMenuOpen(false)}>{english ? 'Sign in' : 'Masuk'}</a>
          <a className="public-nav-booking" href="/#availability" onClick={() => setMobileMenuOpen(false)}>{english ? 'Book now' : 'Booking sekarang'} <span aria-hidden="true">→</span></a>
        </nav>
        <div className="public-header-actions">
          <a className="public-login-link" href={import.meta.env.VITE_DASHBOARD_URL || 'http://localhost:5173/login'}>{english ? 'Sign in' : 'Masuk'}</a>
          <a className="public-button public-button--gold public-header-booking" href="#availability">{english ? 'Book now' : 'Booking sekarang'} <span aria-hidden="true">→</span></a>
        </div>
      </header>
      <main id="main-content" className="public-main"><PublicContent locale={preferences.locale} /></main>
      <footer className="public-footer">
        <PublicBrand />
        <p>Stay in Comfort.<br /><em>Live in Luxury.</em></p>
        <nav aria-label={english ? 'Footer navigation' : 'Navigasi footer'}>
          <a href="/rooms">{english ? 'Rooms' : 'Kamar'}</a><a href="/track-booking">{english ? 'Track booking' : 'Lacak reservasi'}</a>
        </nav>
        <div className="public-footer-preferences">
          <label><span className="sr-only">{messages.theme}</span><select aria-label={messages.theme} value={preferences.theme}
            onChange={event => updatePreferences({ ...preferences, theme: event.target.value === 'dark' ? 'dark' : 'light' })}>
            <option value="light">{messages.light}</option><option value="dark">{messages.dark}</option>
          </select></label>
          <label><span className="sr-only">{messages.language}</span><select aria-label={messages.language} value={preferences.locale}
            onChange={event => updatePreferences({ ...preferences, locale: event.target.value === 'en' ? 'en' : 'id' })}>
            <option value="id" lang="id">ID</option><option value="en" lang="en">EN</option>
          </select></label>
        </div>
        <small>© {new Date().getFullYear()} Velora Hotel</small>
      </footer>
    </div>
  );
}

createRoot(root).render(<App />);
