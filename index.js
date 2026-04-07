// Updated Movie Box Scraper By EmmyHenz
// Contact; +2349125042727
// Telegram; @EmmyHenz 
// Telegram Channel; @emmyhenztech
// Tiktok; @emmyhenz
// Github; @emmyhenz
// Youtube; @EMMYHENZTECH

const express = require("express")
const axios = require("axios")
const cheerio = require("cheerio")
const { wrapper } = require("axios-cookiejar-support")
const { CookieJar } = require("tough-cookie")

const app = express()
app.set('json spaces', 2)

const PORT = process.env.PORT || 7860

// Middleware
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// CORS middleware
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*")
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization")
  if (req.method === "OPTIONS") {
    res.sendStatus(200)
  } else {
    next()
  }
})

// MovieBox API configuration
const MIRROR_HOSTS = [
  "h5.aoneroom.com",
  "movieboxapp.in",
  "moviebox.pk",
  "moviebox.ph",
  "moviebox.id",
  "v.moviebox.ph",
  "netnaija.video",
]

// Use different hosts for different endpoints - some mirrors work better for downloads
const SELECTED_HOST = process.env.MOVIEBOX_API_HOST || "h5.aoneroom.com"
const HOST_URL = `https://${SELECTED_HOST}`

// Alternative hosts for download endpoint
const DOWNLOAD_MIRRORS = ["moviebox.pk", "moviebox.ph", "moviebox.id", "v.moviebox.ph", "h5.aoneroom.com"]

// Updated headers based on mobile app traffic analysis from PCAP + region bypass
const DEFAULT_HEADERS = {
  "X-Client-Info": '{"timezone":"Africa/Nairobi"}',
  "Accept-Language": "en-US,en;q=0.5",
  Accept: "application/json",
  "User-Agent": "okhttp/4.12.0", // Mobile app user agent from PCAP
  Referer: HOST_URL,
  Host: SELECTED_HOST,
  Connection: "keep-alive",
  // Add IP spoofing headers to bypass region restrictions
  "X-Forwarded-For": "1.1.1.1",
  "CF-Connecting-IP": "1.1.1.1",
  "X-Real-IP": "1.1.1.1",
}

// Subject types
const SubjectType = {
  ALL: 0,
  MOVIES: 1,
  TV_SERIES: 2,
  MUSIC: 6,
}

// Session management - using axios cookie jar for proper session handling
const jar = new CookieJar()
const axiosInstance = wrapper(
  axios.create({
    jar,
    withCredentials: true,
    timeout: 30000,
  }),
)

let movieboxAppInfo = null
let cookiesInitialized = false

// Helper functions
function processApiResponse(response) {
  if (response.data && response.data.data) {
    return response.data.data
  }
  return response.data || response
}

async function ensureCookiesAreAssigned() {
  if (!cookiesInitialized) {
    try {
      console.log("Initializing session cookies...")
      const response = await axiosInstance.get(`${HOST_URL}/wefeed-h5-bff/app/get-latest-app-pkgs?app_name=moviebox`, {
        headers: DEFAULT_HEADERS,
      })

      movieboxAppInfo = processApiResponse(response)
      cookiesInitialized = true
      console.log("Session cookies initialized successfully")

      // Log available cookies for debugging
      if (response.headers["set-cookie"]) {
        console.log("Received cookies:", response.headers["set-cookie"])
      }
    } catch (error) {
      console.error("Failed to get app info:", error.message)
      throw error
    }
  }
  return cookiesInitialized
}

async function makeApiRequest(url, options = {}) {
  await ensureCookiesAreAssigned()

  const config = {
    url: url,
    headers: { ...DEFAULT_HEADERS, ...options.headers },
    withCredentials: true,
    ...options,
  }

  try {
    const response = await axiosInstance(config)
    return response
  } catch (error) {
    console.error(`Request to ${url} failed:`, error.response?.status, error.response?.statusText)
    throw error
  }
}

async function makeApiRequestWithCookies(url, options = {}) {
  await ensureCookiesAreAssigned()

  const config = {
    url: url,
    headers: { ...DEFAULT_HEADERS, ...options.headers },
    withCredentials: true,
    ...options,
  }

  try {
    const response = await axiosInstance(config)
    return response
  } catch (error) {
    console.error(`Request with cookies to ${url} failed:`, error.response?.status, error.response?.statusText)
    throw error
  }
}

// API Routes

// Health check
app.get("/", (req, res) => {
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>EmmyHenz API | MovieBox Developer Portal</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link href="https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;600;700;800;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <style>
        :root {
            --bg: #060608;
            --bg2: #0d0d12;
            --surface: #13131a;
            --border: #1e1e2a;
            --border-hover: #2e2e42;
            --sky: #38bdf8;
            --sky-dim: rgba(56,189,248,0.12);
            --sky-glow: rgba(56,189,248,0.25);
            --orange: #fb923c;
            --purple: #a78bfa;
            --green: #4ade80;
            --red: #f87171;
            --text: #f0f0ff;
            --muted: #6b7280;
            --muted2: #3f3f52;
        }

        * { margin: 0; padding: 0; box-sizing: border-box; }

        html { scroll-behavior: smooth; }

        body {
            background: var(--bg);
            color: var(--text);
            font-family: 'Syne', sans-serif;
            overflow-x: hidden;
            min-height: 100vh;
            letter-spacing: -0.01em;
        }

        .mono { font-family: 'Space Mono', monospace; }

        /* === ANIMATED BACKGROUND === */
        .bg-grid {
            position: fixed;
            inset: 0;
            background-image:
                linear-gradient(rgba(56,189,248,0.03) 1px, transparent 1px),
                linear-gradient(90deg, rgba(56,189,248,0.03) 1px, transparent 1px);
            background-size: 48px 48px;
            pointer-events: none;
            z-index: 0;
        }

        .bg-orb {
            position: fixed;
            border-radius: 50%;
            filter: blur(120px);
            pointer-events: none;
            z-index: 0;
            animation: orbFloat 12s ease-in-out infinite;
        }

        .bg-orb-1 {
            width: 500px; height: 500px;
            background: rgba(56,189,248,0.06);
            top: -150px; left: -150px;
            animation-delay: 0s;
        }

        .bg-orb-2 {
            width: 400px; height: 400px;
            background: rgba(167,139,250,0.05);
            bottom: -100px; right: -100px;
            animation-delay: -6s;
        }

        @keyframes orbFloat {
            0%, 100% { transform: translate(0, 0) scale(1); }
            33% { transform: translate(30px, -20px) scale(1.05); }
            66% { transform: translate(-20px, 30px) scale(0.97); }
        }

        /* === LAYOUT === */
        .layout {
            position: relative;
            z-index: 1;
            display: flex;
            height: 100vh;
        }

        /* === SIDEBAR === */
        #sidebar {
            width: 260px;
            flex-shrink: 0;
            background: rgba(13,13,18,0.95);
            border-right: 1px solid var(--border);
            display: flex;
            flex-direction: column;
            height: 100vh;
            position: fixed;
            top: 0;
            left: 0;
            z-index: 100;
            backdrop-filter: blur(20px);
            transition: transform 0.35s cubic-bezier(0.4,0,0.2,1);
        }

        .sidebar-header {
            padding: 28px 24px 20px;
            border-bottom: 1px solid var(--border);
        }

        .logo {
            font-size: 1.5rem;
            font-weight: 900;
            letter-spacing: -0.03em;
            line-height: 1;
        }

        .logo span { color: var(--sky); }

        .logo-sub {
            font-family: 'Space Mono', monospace;
            font-size: 0.6rem;
            color: var(--muted);
            letter-spacing: 0.18em;
            text-transform: uppercase;
            margin-top: 6px;
        }

        .status-badge {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            background: rgba(74,222,128,0.1);
            border: 1px solid rgba(74,222,128,0.25);
            color: var(--green);
            font-family: 'Space Mono', monospace;
            font-size: 0.6rem;
            padding: 3px 8px;
            border-radius: 20px;
            margin-top: 10px;
            letter-spacing: 0.1em;
            text-transform: uppercase;
        }

        .status-dot {
            width: 6px;
            height: 6px;
            background: var(--green);
            border-radius: 50%;
            animation: pulse-dot 2s ease-in-out infinite;
        }

        @keyframes pulse-dot {
            0%, 100% { opacity: 1; transform: scale(1); }
            50% { opacity: 0.5; transform: scale(0.8); }
        }

        .sidebar-nav {
            flex: 1;
            overflow-y: auto;
            padding: 20px 16px;
        }

        .nav-label {
            font-family: 'Space Mono', monospace;
            font-size: 0.55rem;
            color: var(--muted2);
            letter-spacing: 0.2em;
            text-transform: uppercase;
            padding: 0 8px;
            margin-bottom: 8px;
        }

        .nav-group { margin-bottom: 28px; }

        .nav-btn {
            display: flex;
            align-items: center;
            gap: 12px;
            width: 100%;
            padding: 10px 12px;
            border-radius: 10px;
            background: transparent;
            border: 1px solid transparent;
            color: var(--muted);
            font-family: 'Syne', sans-serif;
            font-size: 0.875rem;
            font-weight: 600;
            cursor: pointer;
            text-align: left;
            transition: all 0.2s ease;
            margin-bottom: 2px;
            -webkit-tap-highlight-color: transparent;
            touch-action: manipulation;
        }

        .nav-btn:hover {
            background: var(--surface);
            color: var(--text);
            border-color: var(--border);
        }

        .nav-btn.active {
            background: var(--sky-dim);
            border-color: rgba(56,189,248,0.3);
            color: var(--sky);
        }

        .nav-icon {
            width: 28px;
            height: 28px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 7px;
            background: var(--surface);
            font-size: 0.75rem;
            flex-shrink: 0;
            transition: all 0.2s;
        }

        .nav-btn.active .nav-icon { background: var(--sky-dim); }

        .sidebar-footer {
            padding: 20px 24px;
            border-top: 1px solid var(--border);
        }

        .social-links { display: flex; gap: 12px; }

        .social-link {
            width: 34px;
            height: 34px;
            display: flex;
            align-items: center;
            justify-content: center;
            border: 1px solid var(--border);
            border-radius: 8px;
            color: var(--muted);
            text-decoration: none;
            font-size: 0.85rem;
            transition: all 0.2s;
        }

        .social-link:hover {
            border-color: var(--sky);
            color: var(--sky);
            background: var(--sky-dim);
        }

        /* === MOBILE TOP BAR === */
        .mobile-bar {
            display: none;
            position: fixed;
            top: 0; left: 0; right: 0;
            z-index: 200;
            background: #060608;
            border-bottom: 1px solid var(--border);
            padding: 12px 18px;
            align-items: center;
            justify-content: space-between;
        }

        .hamburger {
            background: rgba(56,189,248,0.15);
            border: 1.5px solid rgba(56,189,248,0.5);
            color: var(--sky);
            width: 38px; height: 38px;
            border-radius: 9px;
            cursor: pointer;
            font-size: 1rem;
            display: flex; align-items: center; justify-content: center;
            transition: background 0.2s;
            -webkit-tap-highlight-color: transparent;
            touch-action: manipulation;
        }
        .hamburger:active { background: rgba(56,189,248,0.3); }

        /* === HAMBURGER DRAWER === */
        #hamburgerDrawer {
            display: none; /* JS controls visibility */
            position: fixed;
            inset: 0;
            z-index: 400;
            justify-content: flex-end;
        }
        #hamburgerDrawer.open { display: flex; }

        #drawerInner {
            width: 280px;
            max-width: 85vw;
            height: 100%;
            background: #0d0d12;
            border-left: 1px solid var(--border);
            display: flex;
            flex-direction: column;
            transform: translateX(100%);
            transition: transform 0.28s cubic-bezier(0.4,0,0.2,1);
        }
        #hamburgerDrawer.open #drawerInner { transform: translateX(0); }

        /* drawer backdrop */
        #hamburgerDrawer::before {
            content: '';
            flex: 1;
            background: rgba(0,0,0,0.55);
            cursor: pointer;
        }

        .dr-label {
            font-family: 'Space Mono', monospace;
            font-size: 0.55rem;
            color: var(--muted2);
            letter-spacing: 0.2em;
            text-transform: uppercase;
            padding: 0 8px;
            margin-bottom: 6px;
        }

        .dr-btn {
            display: flex;
            align-items: center;
            gap: 12px;
            width: 100%;
            padding: 11px 12px;
            border-radius: 10px;
            background: transparent;
            border: 1px solid transparent;
            color: var(--text);
            font-family: 'Syne', sans-serif;
            font-size: 0.85rem;
            font-weight: 600;
            cursor: pointer;
            text-align: left;
            margin-bottom: 3px;
            transition: background 0.15s, border-color 0.15s;
            -webkit-tap-highlight-color: transparent;
            touch-action: manipulation;
            letter-spacing: -0.01em;
        }
        .dr-btn:hover, .dr-btn:active {
            background: rgba(255,255,255,.06);
            border-color: var(--border);
        }
        .dr-btn i { width: 18px; text-align: center; flex-shrink: 0; font-size: 0.95rem; }

        /* === MOBILE BOTTOM TAB BAR === */
        #mobileTabBar {
            display: none; /* shown only on mobile via media query */
            position: fixed;
            bottom: 0; left: 0; right: 0;
            z-index: 300;
            background: #0d0d12;
            border-top: 1px solid var(--border);
            flex-direction: row;
            justify-content: space-around;
            align-items: stretch;
            padding-bottom: env(safe-area-inset-bottom, 0px);
        }

        .mob-tab {
            flex: 1;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 4px;
            padding: 10px 4px;
            background: none;
            border: none;
            color: var(--muted);
            font-family: 'Syne', sans-serif;
            font-size: 0.58rem;
            font-weight: 600;
            letter-spacing: 0.03em;
            cursor: pointer;
            transition: color 0.15s;
            -webkit-tap-highlight-color: transparent;
            touch-action: manipulation;
            text-transform: uppercase;
        }

        .mob-tab i {
            font-size: 1.1rem;
            line-height: 1;
        }

        .mob-tab.active {
            color: var(--sky);
        }

        .mob-tab:active {
            opacity: 0.7;
        }
        
        .test-panel-header input[type="number"] {
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: 8px;
            padding: 9px 14px;
            color: var(--text);
            font-family: 'Space Mono', monospace;
            font-size: 0.78rem;
            outline: none;
            transition: border-color 0.2s;
        }

        .test-panel-header input[type="number"]:focus {
            border-color: var(--sky);
        }

        .test-panel-header input[type="number"]::placeholder {
            color: var(--muted2);
        }

        /* === MAIN CONTENT === */
        main {
            margin-left: 260px;
            flex: 1;
            overflow-y: auto;
            height: 100vh;
        }

        /* === PAGE HEADER === */
        .page-header {
            padding: 0 40px;
            border-bottom: 1px solid var(--border);
            background: rgba(13,13,18,0.6);
            backdrop-filter: blur(16px);
            position: sticky;
            top: 0;
            z-index: 50;
            height: 60px;
            display: flex;
            align-items: center;
            justify-content: space-between;
        }

        .breadcrumb {
            display: flex;
            align-items: center;
            gap: 8px;
            font-family: 'Space Mono', monospace;
            font-size: 0.7rem;
            color: var(--muted);
        }

        .breadcrumb-sep { color: var(--muted2); }
        .breadcrumb-current { color: var(--sky); }

        .header-right {
            display: flex;
            align-items: center;
            gap: 10px;
        }

        .version-tag {
            font-family: 'Space Mono', monospace;
            font-size: 0.6rem;
            background: var(--surface);
            border: 1px solid var(--border);
            padding: 4px 10px;
            border-radius: 20px;
            color: var(--muted);
            letter-spacing: 0.1em;
        }

        /* === CONTENT AREA === */
        .content-wrap {
            max-width: 860px;
            margin: 0 auto;
            padding: 40px 40px 80px;
        }

        /* === CATEGORY VIEWS === */
        .category-view {
            display: none;
            animation: fadeSlide 0.4s cubic-bezier(0.4,0,0.2,1) forwards;
        }

        .category-view.active { display: block; }

        @keyframes fadeSlide {
            from { opacity: 0; transform: translateY(16px); }
            to   { opacity: 1; transform: translateY(0); }
        }

        /* === SECTION HEADER === */
        .section-header {
            margin-bottom: 36px;
            padding-bottom: 28px;
            border-bottom: 1px solid var(--border);
        }

        .section-eyebrow {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            font-family: 'Space Mono', monospace;
            font-size: 0.6rem;
            letter-spacing: 0.2em;
            text-transform: uppercase;
            color: var(--muted);
            margin-bottom: 14px;
        }

        .section-eyebrow::before {
            content: '';
            width: 20px;
            height: 1px;
            background: var(--sky);
        }

        .section-title {
            font-size: 2.2rem;
            font-weight: 900;
            letter-spacing: -0.02em;
            line-height: 1.1;
            margin-bottom: 12px;
            word-break: break-word;
        }

        .section-desc {
            color: var(--muted);
            font-size: 0.9rem;
            line-height: 1.7;
            max-width: 600px;
        }

        /* === METHOD BADGE === */
        .method {
            font-family: 'Space Mono', monospace;
            font-size: 0.65rem;
            font-weight: 700;
            padding: 3px 10px;
            border-radius: 5px;
            text-transform: uppercase;
            letter-spacing: 0.1em;
        }

        .method-get { background: rgba(56,189,248,0.15); color: var(--sky); border: 1px solid rgba(56,189,248,0.3); }
        .method-post { background: rgba(167,139,250,0.15); color: var(--purple); border: 1px solid rgba(167,139,250,0.3); }

        /* === DASHBOARD === */
        .dashboard-intro {
            display: grid;
            grid-template-columns: 1fr 1fr 1fr;
            gap: 16px;
            margin-bottom: 36px;
        }

        .stat-card {
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: 14px;
            padding: 20px;
            transition: all 0.25s;
        }

        .stat-card:hover { border-color: var(--border-hover); transform: translateY(-2px); }

        .stat-value {
            font-size: 1.8rem;
            font-weight: 900;
            letter-spacing: -0.04em;
            line-height: 1;
            margin-bottom: 4px;
        }

        .stat-label {
            font-family: 'Space Mono', monospace;
            font-size: 0.6rem;
            color: var(--muted);
            letter-spacing: 0.12em;
            text-transform: uppercase;
        }

        .dashboard-desc {
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: 16px;
            padding: 32px;
            margin-bottom: 36px;
            position: relative;
            overflow: hidden;
        }

        .dashboard-desc::before {
            content: '';
            position: absolute;
            top: 0; left: 0; right: 0;
            height: 1px;
            background: linear-gradient(90deg, transparent, var(--sky), transparent);
        }

        .dashboard-desc h3 {
            font-size: 1.1rem;
            font-weight: 800;
            margin-bottom: 14px;
            letter-spacing: -0.02em;
        }

        .dashboard-desc p {
            color: var(--muted);
            font-size: 0.88rem;
            line-height: 1.8;
            margin-bottom: 14px;
        }

        .dashboard-desc p:last-child { margin-bottom: 0; }

        .highlight { color: var(--sky); font-weight: 700; }
        .highlight-green { color: var(--green); font-weight: 700; }
        .highlight-purple { color: var(--purple); font-weight: 700; }
        .highlight-orange { color: var(--orange); font-weight: 700; }

        .flow-steps {
            display: flex;
            align-items: center;
            gap: 0;
            margin: 24px 0;
            flex-wrap: wrap;
            gap: 8px;
        }

        .flow-step {
            display: flex;
            align-items: center;
            gap: 10px;
            background: var(--bg2);
            border: 1px solid var(--border);
            border-radius: 10px;
            padding: 10px 16px;
            font-size: 0.8rem;
            font-weight: 700;
        }

        .flow-num {
            width: 22px;
            height: 22px;
            background: var(--sky-dim);
            border: 1px solid rgba(56,189,248,0.4);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: 'Space Mono', monospace;
            font-size: 0.6rem;
            color: var(--sky);
        }

        .flow-arrow {
            color: var(--muted2);
            font-size: 0.8rem;
        }

        /* === ENDPOINT CARDS === */
        .endpoint-grid { display: flex; flex-direction: column; gap: 20px; }

        .endpoint-card {
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: 16px;
            padding: 24px;
            transition: all 0.25s cubic-bezier(0.4,0,0.2,1);
            position: relative;
            overflow: hidden;
        }

        .endpoint-card::after {
            content: '';
            position: absolute;
            inset: 0;
            border-radius: 16px;
            opacity: 0;
            background: radial-gradient(circle at var(--mx,50%) var(--my,50%), rgba(56,189,248,0.04), transparent 60%);
            transition: opacity 0.3s;
            pointer-events: none;
        }

        .endpoint-card:hover {
            border-color: var(--border-hover);
            transform: translateY(-2px);
            box-shadow: 0 8px 32px rgba(0,0,0,0.4);
        }

        .endpoint-card:hover::after { opacity: 1; }

        .card-top {
            display: flex;
            align-items: center;
            gap: 12px;
            margin-bottom: 10px;
        }

        .card-title {
            font-size: 1rem;
            font-weight: 800;
            letter-spacing: -0.01em;
        }

        .card-desc {
            color: var(--muted);
            font-size: 0.83rem;
            line-height: 1.6;
            margin-bottom: 16px;
        }

        .code-row {
            background: var(--bg2);
            border: 1px solid var(--border);
            border-radius: 10px;
            padding: 12px 16px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
        }

        .code-row code {
            font-family: 'Space Mono', monospace;
            font-size: 0.72rem;
            color: var(--sky);
            word-break: break-all;
        }

        .copy-btn {
            background: transparent;
            border: none;
            color: var(--muted);
            cursor: pointer;
            padding: 4px 6px;
            border-radius: 6px;
            transition: all 0.2s;
            flex-shrink: 0;
            -webkit-tap-highlight-color: transparent;
            touch-action: manipulation;
        }

        .copy-btn:hover { color: var(--text); background: var(--surface); }

        .card-note {
            font-family: 'Space Mono', monospace;
            font-size: 0.6rem;
            color: var(--muted2);
            margin-top: 10px;
            letter-spacing: 0.05em;
        }

        .card-note span { color: var(--sky); }

        /* === TEST PANEL === */
        .test-panel {
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: 16px;
            overflow: hidden;
        }

        .test-panel-header {
            background: var(--bg2);
            border-bottom: 1px solid var(--border);
            padding: 16px 20px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 12px;
        }

        .panel-title {
            font-family: 'Space Mono', monospace;
            font-size: 0.65rem;
            color: var(--muted);
            letter-spacing: 0.15em;
            text-transform: uppercase;
        }

        .test-input {
            flex: 1;
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: 8px;
            padding: 9px 14px;
            color: var(--text);
            font-family: 'Space Mono', monospace;
            font-size: 0.78rem;
            outline: none;
            transition: border-color 0.2s;
            min-width: 0;
        }

        .test-input:focus { border-color: var(--sky); }
        .test-input::placeholder { color: var(--muted2); }

        .run-btn {
            padding: 9px 22px;
            border-radius: 8px;
            border: none;
            font-family: 'Syne', sans-serif;
            font-weight: 700;
            font-size: 0.8rem;
            cursor: pointer;
            transition: all 0.2s;
            flex-shrink: 0;
            -webkit-tap-highlight-color: transparent;
            touch-action: manipulation;
        }

        .run-sky { background: var(--sky); color: #040608; }
        .run-sky:hover { background: #7dd3fc; }
        .run-green { background: var(--green); color: #040608; }
        .run-green:hover { background: #86efac; }

        .test-output {
            padding: 20px;
            max-height: 340px;
            overflow-y: auto;
            position: relative;
        }

        .test-output pre {
            font-family: 'Space Mono', monospace;
            font-size: 0.72rem;
            line-height: 1.7;
            color: var(--muted);
            white-space: pre-wrap;
            word-break: break-all;
        }

        /* === COPY JSON BUTTON === */
        .copy-json-btn {
            position: absolute;
            top: 10px;
            right: 10px;
            background: var(--surface);
            border: 1px solid var(--border);
            color: var(--muted);
            font-family: 'Space Mono', monospace;
            font-size: 0.6rem;
            padding: 5px 10px;
            border-radius: 6px;
            cursor: pointer;
            transition: all 0.2s;
            letter-spacing: 0.08em;
            z-index: 10;
            -webkit-tap-highlight-color: transparent;
            touch-action: manipulation;
        }

        .copy-json-btn:hover { color: var(--sky); border-color: var(--sky); background: var(--sky-dim); }

        /* === CURL BLOCK === */
        .curl-block {
            margin-bottom: 28px;
        }

        .curl-label {
            font-family: 'Space Mono', monospace;
            font-size: 0.6rem;
            color: var(--muted2);
            text-transform: uppercase;
            letter-spacing: 0.2em;
            margin-bottom: 10px;
        }

        .curl-code {
            background: var(--bg2);
            border: 1px solid var(--border);
            border-radius: 12px;
            padding: 16px 20px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
        }

        .curl-code code {
            font-family: 'Space Mono', monospace;
            font-size: 0.75rem;
            color: var(--sky);
        }

        /* === INFO BOX === */
        .info-box {
            display: flex;
            align-items: flex-start;
            gap: 12px;
            background: rgba(56,189,248,0.06);
            border: 1px solid rgba(56,189,248,0.2);
            border-radius: 12px;
            padding: 16px 18px;
            margin-top: 28px;
        }

        .info-box i { color: var(--sky); margin-top: 2px; flex-shrink: 0; }

        .info-box p {
            font-size: 0.82rem;
            color: var(--muted);
            line-height: 1.6;
        }

        /* === SCROLLBAR === */
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: var(--muted2); }

        /* === RESPONSIVE === */
        @media (max-width: 768px) {
            html, body { max-width: 100vw; overflow-x: hidden; }
            #sidebar { display: none; }
            .mobile-bar { display: flex; }
            #mobileTabBar { display: flex; }
            main { margin-left: 0; padding-top: 60px; padding-bottom: 70px; }
            .content-wrap { padding: 20px 16px 20px; }
            .page-header { display: none; }
            .dashboard-intro { grid-template-columns: 1fr 1fr 1fr; }
            .stat-card { padding: 14px 10px; }
            .stat-value { font-size: 1.4rem; }
            .stat-label { font-size: 0.52rem; }
            .section-title { font-size: 1.65rem; letter-spacing: -0.015em; line-height: 1.15; }
            .dashboard-desc h3 { font-size: 1rem; }
            .logo { font-size: 1.25rem; letter-spacing: -0.02em; }
            .card-title { font-size: 0.95rem; }
            .section-desc { font-size: 0.84rem; }
            .flow-steps { gap: 6px; }
            .endpoint-card { padding: 18px 16px; }
            .code-row { flex-wrap: wrap; gap: 8px; }
            .code-row code { font-size: 0.65rem; word-break: break-all; flex: 1; min-width: 0; }
            .curl-code { flex-wrap: wrap; }
            .curl-code code { font-size: 0.68rem; word-break: break-all; }
        }

        /* === STAGGER ANIMATIONS === */
        .stagger-child {
            opacity: 0;
            transform: translateY(20px);
            animation: staggerIn 0.5s cubic-bezier(0.4,0,0.2,1) forwards;
        }

        @keyframes staggerIn {
            to { opacity: 1; transform: translateY(0); }
        }

        /* Shine animation on logo */
        @keyframes shimmer {
            0% { background-position: -200% center; }
            100% { background-position: 200% center; }
        }

        .logo-shine {
            background: linear-gradient(90deg, var(--text) 30%, var(--sky) 50%, var(--text) 70%);
            background-size: 200% auto;
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            animation: shimmer 4s linear infinite;
        }
    </style>
</head>
<body>

<!-- Background -->
<div class="bg-grid"></div>
<div class="bg-orb bg-orb-1"></div>
<div class="bg-orb bg-orb-2"></div>

<!-- MOBILE TOP BAR -->
<div class="mobile-bar" id="mobileTopBar">
    <div class="logo" style="font-size:1.05rem;letter-spacing:-0.02em;">EMMYHENZ<span style="color:var(--sky)">API</span></div>
    <button class="hamburger" onclick="openDrawer()"><i class="fas fa-bars"></i></button>
</div>

<!-- HAMBURGER DRAWER (slides in from right) -->
<div id="hamburgerDrawer">
    <div id="drawerInner">
        <!-- Header -->
        <div style="display:flex;align-items:center;justify-content:space-between;padding:20px 20px 16px;border-bottom:1px solid var(--border);">
            <div>
                <div class="logo" style="font-size:1.1rem;">EMMYHENZ<span style="color:var(--sky)">API</span></div>
                <div class="logo-sub">MovieBox Scraper v2.0</div>
            </div>
            <button onclick="closeDrawer()" style="background:rgba(255,255,255,.06);border:1px solid var(--border);color:var(--muted);width:32px;height:32px;border-radius:8px;cursor:pointer;font-size:.9rem;display:flex;align-items:center;justify-content:center;"><i class="fas fa-times"></i></button>
        </div>

        <div style="overflow-y:auto;flex:1;padding:16px 12px;">

            <!-- Navigate -->
            <div class="dr-label">Navigate</div>
            <button class="dr-btn" onclick="drawerGo('dashboard')"><i class="fas fa-chart-line" style="color:var(--sky)"></i> Dashboard</button>
            <button class="dr-btn" onclick="drawerGo('trending')"><i class="fas fa-fire" style="color:var(--orange)"></i> Trending Media</button>
            <button class="dr-btn" onclick="drawerGo('search')"><i class="fas fa-search" style="color:var(--sky)"></i> Search Library</button>
            <button class="dr-btn" onclick="drawerGo('info')"><i class="fas fa-info-circle" style="color:var(--purple)"></i> Media Details</button>
            <button class="dr-btn" onclick="drawerGo('sources')"><i class="fas fa-play-circle" style="color:var(--green)"></i> Stream &amp; Download</button>

            <!-- About -->
            <div class="dr-label" style="margin-top:18px;">About</div>
            <button class="dr-btn" onclick="window.open('https://cinexora.emmyhenztech.site','_blank');closeDrawer()">
                <i class="fas fa-film" style="color:var(--sky)"></i>
                <div style="display:flex;flex-direction:column;align-items:flex-start;gap:1px;">
                    <span>CineXora</span>
                    <span style="font-size:.6rem;color:var(--muted);font-weight:500;">AI-powered streaming app</span>
                </div>
            </button>
            <button class="dr-btn" onclick="closeDrawer()">
                <i class="fas fa-user-circle" style="color:var(--purple)"></i>
                <div style="display:flex;flex-direction:column;align-items:flex-start;gap:1px;">
                    <span>Created by EmmyHenz</span>
                    <span style="font-size:.6rem;color:var(--muted);font-weight:500;">Developer &amp; Founder</span>
                </div>
            </button>

            <!-- Other Projects -->
            <div class="dr-label" style="margin-top:18px;">Other Projects</div>
            <button class="dr-btn" onclick="window.open('https://emmyhenztech.site','_blank');closeDrawer()">
                <i class="fas fa-globe" style="color:var(--green)"></i>
                <div style="display:flex;flex-direction:column;align-items:flex-start;gap:1px;">
                    <span>EmmyHenz Tech</span>
                    <span style="font-size:.6rem;color:var(--muted);font-weight:500;">emmyhenztech.site</span>
                </div>
            </button>

            <!-- Community -->
            <div class="dr-label" style="margin-top:18px;">Community</div>
            <button class="dr-btn" onclick="window.open('https://whatsapp.com/channel/0029Vb9AcCa0rGiD0eJYsQ1n','_blank');closeDrawer()" style="background:rgba(37,211,102,.08);border-color:rgba(37,211,102,.2);">
                <i class="fab fa-whatsapp" style="color:#25D366;font-size:1.1rem;"></i>
                <div style="display:flex;flex-direction:column;align-items:flex-start;gap:1px;">
                    <span>Join Our Channel</span>
                    <span style="font-size:.6rem;color:var(--muted);font-weight:500;">WhatsApp updates &amp; news</span>
                </div>
            </button>

        </div>

        <!-- Footer social -->
        <div style="padding:14px 20px;border-top:1px solid var(--border);display:flex;gap:10px;">
            <a href="https://t.me/emmyhenztech" target="_blank" class="social-link" title="Telegram"><i class="fab fa-telegram"></i></a>
            <a href="https://github.com/emmyhenz" target="_blank" class="social-link" title="GitHub"><i class="fab fa-github"></i></a>
            <a href="https://youtube.com/@EMMYHENZTECH" target="_blank" class="social-link" title="YouTube"><i class="fab fa-youtube"></i></a>
            <a href="https://tiktok.com/@emmyhenz" target="_blank" class="social-link" title="TikTok"><i class="fab fa-tiktok"></i></a>
        </div>
    </div>
</div>

<!-- MOBILE BOTTOM TAB BAR -->
<nav id="mobileTabBar">
    <button class="mob-tab active" id="mtab-dashboard" onclick="mobileSwitchTab('dashboard')">
        <i class="fas fa-chart-line"></i>
        <span>Dashboard</span>
    </button>
    <button class="mob-tab" id="mtab-trending" onclick="mobileSwitchTab('trending')">
        <i class="fas fa-fire"></i>
        <span>Trending</span>
    </button>
    <button class="mob-tab" id="mtab-search" onclick="mobileSwitchTab('search')">
        <i class="fas fa-search"></i>
        <span>Search</span>
    </button>
    <button class="mob-tab" id="mtab-info" onclick="mobileSwitchTab('info')">
        <i class="fas fa-info-circle"></i>
        <span>Details</span>
    </button>
    <button class="mob-tab" id="mtab-sources" onclick="mobileSwitchTab('sources')">
        <i class="fas fa-play-circle"></i>
        <span>Sources</span>
    </button>
</nav>

<div class="layout">

    <!-- Sidebar -->
    <aside id="sidebar">
        <div class="sidebar-header">
            <div class="logo"><span class="logo-shine">EMMYHENZ</span><span style="color:var(--sky)">API</span></div>
            <div class="logo-sub">MovieBox Scraper v2.0</div>
            <div class="status-badge"><span class="status-dot"></span> API Online</div>
        </div>

        <nav class="sidebar-nav">
            <div class="nav-group">
                <div class="nav-label">Navigation</div>
                <button data-cat="dashboard" id="nav-dashboard" class="nav-btn active">
                    <span class="nav-icon"><i class="fas fa-chart-line" style="color:var(--sky)"></i></span>
                    Dashboard
                </button>
            </div>

            <div class="nav-group">
                <div class="nav-label">Endpoints</div>
                <button data-cat="trending" id="nav-trending" class="nav-btn">
                    <span class="nav-icon"><i class="fas fa-fire" style="color:var(--orange)"></i></span>
                    Trending Media
                </button>
                <button data-cat="search" id="nav-search" class="nav-btn">
                    <span class="nav-icon"><i class="fas fa-search" style="color:var(--sky)"></i></span>
                    Search Library
                </button>
                <button data-cat="info" id="nav-info" class="nav-btn">
                    <span class="nav-icon"><i class="fas fa-info-circle" style="color:var(--purple)"></i></span>
                    Media Details
                </button>
                <button data-cat="sources" id="nav-sources" class="nav-btn">
                    <span class="nav-icon"><i class="fas fa-play-circle" style="color:var(--green)"></i></span>
                    Stream & Download
                </button>
            </div>
        </nav>

        <div class="sidebar-footer">
            <div class="nav-label" style="margin-bottom:10px">Connect</div>
            <div class="social-links">
                <a href="https://t.me/emmyhenztech" class="social-link" title="Telegram"><i class="fab fa-telegram"></i></a>
                <a href="https://github.com/emmyhenz" class="social-link" title="GitHub"><i class="fab fa-github"></i></a>
                <a href="https://youtube.com/@EMMYHENZTECH" class="social-link" title="YouTube"><i class="fab fa-youtube"></i></a>
                <a href="https://tiktok.com/@emmyhenz" class="social-link" title="TikTok"><i class="fab fa-tiktok"></i></a>
            </div>
        </div>
    </aside>

    <!-- Main -->
    <main>
        <!-- Page Header -->
        <div class="page-header" id="pageHeader">
            <div class="breadcrumb">
                <span>emmyhenz api</span>
                <span class="breadcrumb-sep">›</span>
                <span class="breadcrumb-current" id="breadcrumb-text">dashboard</span>
            </div>
            <div class="header-right">
                <span class="version-tag">v2.0.0</span>
                <span class="version-tag" style="color:var(--green);border-color:rgba(74,222,128,0.3)">● Live</span>
            </div>
        </div>

        <div class="content-wrap">

            <!-- ========== DASHBOARD ========== -->
            <div id="category-dashboard" class="category-view active">

                <div class="section-header">
                    <div class="section-eyebrow">API Portal</div>
                    <h1 class="section-title">MovieBox API</h1>
                    <p class="section-desc">A high-performance scraper proxy giving you programmatic access to movies, TV series, and direct streaming sources — powering apps like CineXora.</p>
                </div>

                <!-- Stats -->
                <div class="dashboard-intro">
                    <div class="stat-card stagger-child" style="animation-delay:0.05s">
                        <div class="stat-value" style="color:var(--sky)">4</div>
                        <div class="stat-label">API Endpoints</div>
                    </div>
                    <div class="stat-card stagger-child" style="animation-delay:0.1s">
                        <div class="stat-value" style="color:var(--green)">7+</div>
                        <div class="stat-label">Mirror Hosts</div>
                    </div>
                    <div class="stat-card stagger-child" style="animation-delay:0.15s">
                        <div class="stat-value" style="color:var(--orange)">4K</div>
                        <div class="stat-label">Max Quality</div>
                    </div>
                </div>

                <!-- Description -->
                <div class="dashboard-desc stagger-child" style="animation-delay:0.2s">
                    <h3>⚡ What is the EmmyHenz MovieBox API?</h3>
                    <p>
                        This API is a <span class="highlight">reverse-engineered proxy layer</span> built on top of the MovieBox platform's internal BFF (Backend-for-Frontend) endpoints. It was crafted by analysing real mobile app traffic via PCAP captures and building a clean, developer-friendly REST interface around the raw data — so you never have to deal with sessions, cookie jars, or region locks yourself.
                    </p>
                    <p>
                        The server handles all the heavy lifting: <span class="highlight-green">session initialisation</span>, cookie management via <span class="mono" style="font-size:0.78rem;color:var(--muted)">tough-cookie</span>, IP spoofing headers, and Cloudflare bypass headers are all managed automatically on every request. What you get back is clean, structured <span class="highlight">JSON</span> — ready to drop into any frontend, mobile app, or automation pipeline.
                    </p>

                    <div class="flow-steps">
                        <div class="flow-step"><span class="flow-num">1</span> Search for title</div>
                        <span class="flow-arrow">→</span>
                        <div class="flow-step"><span class="flow-num">2</span> Get Movie ID</div>
                        <span class="flow-arrow">→</span>
                        <div class="flow-step"><span class="flow-num">3</span> Fetch metadata</div>
                        <span class="flow-arrow">→</span>
                        <div class="flow-step"><span class="flow-num">4</span> Extract stream URLs</div>
                    </div>

                    <p>
                        Stream links are returned as both <span class="highlight-green">direct CDN URLs</span> and <span class="highlight-purple">proxy URLs</span> (via <code style="font-family:'Space Mono',monospace;font-size:0.75rem;color:var(--muted)">/api/stream/</code> and <code style="font-family:'Space Mono',monospace;font-size:0.75rem;color:var(--muted)">/api/download/</code>) — giving you flexibility to stream in-browser or serve downloads without CORS issues. The proxy also supports <span class="highlight-orange">byte-range requests</span>, meaning video players can seek, scrub, and resume without re-downloading the whole file.
                    </p>
                    <p>
                        Configured with <span class="highlight">7 mirror hosts</span> and selectable via environment variables, this API degrades gracefully across regions. Whether you're building a personal media app, a bot, or just exploring the data — all you need is an HTTP client.
                    </p>
                </div>

                <!-- Endpoint Quick-ref cards -->
                <div class="nav-label" style="margin-bottom:16px">All Endpoints</div>
                <div class="endpoint-grid">

                    <div class="endpoint-card stagger-child" style="animation-delay:0.25s">
                        <div class="card-top">
                            <span class="method method-get">GET</span>
                            <span class="card-title">Trending Media</span>
                        </div>
                        <p class="card-desc">Returns a paginated list of currently trending movies and TV shows across the platform — no parameters required.</p>
                        <div class="code-row">
                            <code><span class="domain-inject"></span>/api/trending</code>
                            <button class="copy-btn" onclick="copyText(this)"><i class="fas fa-copy"></i></button>
                        </div>
                    </div>

                    <div class="endpoint-card stagger-child" style="animation-delay:0.3s">
                        <div class="card-top">
                            <span class="method method-get">GET</span>
                            <span class="card-title">Search Library</span>
                        </div>
                        <p class="card-desc">Full-text search across movies and TV series. Returns matched items with their <code style="font-family:'Space Mono',monospace;font-size:0.75rem;color:var(--sky)">movieId</code> — the key used by all other endpoints.</p>
                        <div class="code-row">
                            <code><span class="domain-inject"></span>/api/search/<span style="color:var(--purple)">{query}</span></code>
                            <button class="copy-btn" onclick="copyText(this)"><i class="fas fa-copy"></i></button>
                        </div>
                        <div class="card-note">Optional: <span>?type=1</span> (movies) · <span>?type=2</span> (series) · <span>?page=1&perPage=24</span></div>
                    </div>

                    <div class="endpoint-card stagger-child" style="animation-delay:0.35s">
                        <div class="card-top">
                            <span class="method method-get">GET</span>
                            <span class="card-title">Media Details</span>
                        </div>
                        <p class="card-desc">Full metadata for a specific title — synopsis, release year, cast, genres, ratings, and high-resolution posters.</p>
                        <div class="code-row">
                            <code><span class="domain-inject"></span>/api/info/<span style="color:var(--purple)">{movieId}</span></code>
                            <button class="copy-btn" onclick="copyText(this)"><i class="fas fa-copy"></i></button>
                        </div>
                    </div>

                    <div class="endpoint-card stagger-child" style="animation-delay:0.4s">
                        <div class="card-top">
                            <span class="method method-get">GET</span>
                            <span class="card-title">Stream & Download</span>
                        </div>
                        <p class="card-desc">Extracts direct CDN video links and wraps them in proxy URLs for seamless browser streaming and file downloads. Supports byte-range for seeking.</p>
                        <div class="code-row">
                            <code><span class="domain-inject"></span>/api/sources/<span style="color:var(--purple)">{movieId}</span></code>
                            <button class="copy-btn" onclick="copyText(this)"><i class="fas fa-copy"></i></button>
                        </div>
                        <div class="card-note">For TV: add <span>?season=1&episode=1</span></div>
                    </div>

                </div>

                <div class="info-box stagger-child" style="animation-delay:0.45s;margin-top:32px">
                    <i class="fas fa-lightbulb"></i>
                    <p>Use the sidebar to navigate to any endpoint and test it live with a built-in JSON explorer. Start with <strong style="color:var(--text)">Search Library</strong> to find a Movie ID, then pass it to <strong style="color:var(--text)">Stream & Download</strong>.</p>
                </div>
            </div>

            <!-- ========== TRENDING ========== -->
            <div id="category-trending" class="category-view">
                <div class="section-header">
                    <div class="section-eyebrow">Endpoint</div>
                    <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">
                        <span class="method method-get">GET</span>
                        <h2 class="section-title" style="margin-bottom:0">Trending Media</h2>
                    </div>
                    <p class="section-desc">Retrieve a paginated list of the most popular movies and TV series on the MovieBox platform right now. No authentication or parameters required — just hit the endpoint and get results.</p>
                </div>

                <div class="curl-block">
                    <div class="curl-label">cURL Example</div>
                    <div class="curl-code">
                        <code>curl -X GET "<span class="domain-inject"></span>/api/trending"</code>
                        <button class="copy-btn" onclick="copyText(this)"><i class="fas fa-copy"></i></button>
                    </div>
                </div>

                <div class="test-panel">
                    <div class="test-panel-header">
                        <span class="panel-title">Live Test</span>
                        <button class="run-btn run-sky" onclick="testTrending()">Fetch Trending</button>
                    </div>
                    <div class="test-output">
                        <button class="copy-json-btn" onclick="copyJSON('trending-output')">⎘ COPY JSON</button>
                        <pre id="trending-output" style="color:var(--muted2)">Hit 'Fetch Trending' to see the live JSON response...</pre>
                    </div>
                </div>
            </div>

            <!-- ========== SEARCH ========== -->
            <div id="category-search" class="category-view">
                <div class="section-header">
                    <div class="section-eyebrow">Endpoint</div>
                    <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">
                        <span class="method method-get">GET</span>
                        <h2 class="section-title" style="margin-bottom:0">Search Library</h2>
                    </div>
                    <p class="section-desc">Search the entire MovieBox catalogue by title keyword. Returns a ranked list of matching movies and TV series, each including their <code style="font-family:'Space Mono';font-size:0.8rem;color:var(--sky)">movieId</code> needed for the info and sources endpoints.</p>
                </div>

                <div class="curl-block">
                    <div class="curl-label">cURL Example</div>
                    <div class="curl-code">
                        <code>curl -X GET "<span class="domain-inject"></span>/api/search/<span style="color:var(--purple)">{query}</span>"</code>
                        <button class="copy-btn" onclick="copyText(this)"><i class="fas fa-copy"></i></button>
                    </div>
                </div>

                <div class="test-panel">
                    <div class="test-panel-header">
                        <span class="panel-title">Live Test</span>
                        <input type="text" id="search-input" class="test-input" placeholder="Enter title (e.g. Venom, Inception...)">
                        <button class="run-btn run-sky" onclick="testSearch()">Search</button>
                    </div>
                    <div class="test-output">
                        <button class="copy-json-btn" onclick="copyJSON('search-output')">⎘ COPY JSON</button>
                        <pre id="search-output" style="color:var(--muted2)">Results will appear here...</pre>
                    </div>
                </div>
            </div>

            <!-- ========== INFO ========== -->
            <div id="category-info" class="category-view">
                <div class="section-header">
                    <div class="section-eyebrow">Endpoint</div>
                    <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">
                        <span class="method method-get">GET</span>
                        <h2 class="section-title" style="margin-bottom:0">Media Details</h2>
                    </div>
                    <p class="section-desc">Get comprehensive metadata for a specific title — including plot synopsis, release date, cast members, genres, ratings, episode lists (for series), and full-resolution cover art.</p>
                </div>

                <div class="curl-block">
                    <div class="curl-label">cURL Example</div>
                    <div class="curl-code">
                        <code>curl -X GET "<span class="domain-inject"></span>/api/info/<span style="color:var(--purple)">{movieId}</span>"</code>
                        <button class="copy-btn" onclick="copyText(this)"><i class="fas fa-copy"></i></button>
                    </div>
                </div>

                <div class="test-panel">
                    <div class="test-panel-header">
                        <span class="panel-title">Live Test</span>
                        <input type="text" id="info-input" class="test-input mono" placeholder="Enter Movie ID (e.g. 12345)">
                        <button class="run-btn run-sky" onclick="testInfo()">Get Details</button>
                    </div>
                    <div class="test-output">
                        <button class="copy-json-btn" onclick="copyJSON('info-output')">⎘ COPY JSON</button>
                        <pre id="info-output" style="color:var(--muted2)">Movie details will appear here...</pre>
                    </div>
                </div>
            </div>

            <!-- ========== SOURCES ========== -->
            <div id="category-sources" class="category-view">
                <div class="section-header">
                    <div class="section-eyebrow">Endpoint</div>
                    <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">
                        <span class="method method-get">GET</span>
                        <h2 class="section-title" style="margin-bottom:0">Stream & Download</h2>
                    </div>
                    <p class="section-desc">Extract direct video links for a movie or TV episode. Returns both raw CDN URLs and proxied versions via <code style="font-family:'Space Mono';font-size:0.8rem;color:var(--sky)">/api/stream/</code> (browser streaming, supports seek) and <code style="font-family:'Space Mono';font-size:0.8rem;color:var(--sky)">/api/download/</code> (file download).</p>
                </div>

                <div class="curl-block">
                    <div class="curl-label">cURL Example</div>
                    <div class="curl-code">
                        <code>curl -X GET "<span class="domain-inject"></span>/api/sources/<span style="color:var(--purple)">{movieId}</span>"</code>
                        <button class="copy-btn" onclick="copyText(this)"><i class="fas fa-copy"></i></button>
                    </div>
                </div>

                <div class="info-box" style="margin-bottom:24px">
                    <i class="fas fa-info-circle"></i>
                    <p>For TV series, append <code style="font-family:'Space Mono',monospace;font-size:0.75rem;color:var(--sky)">?season=1&episode=1</code> to target a specific episode. Season and episode default to <code style="font-family:'Space Mono',monospace;font-size:0.75rem;color:var(--muted)">0</code> (treated as movie/first ep) if omitted.</p>
                </div>

                <div class="test-panel">
                    <div class="test-panel-header" style="flex-wrap: wrap;">
                        <span class="panel-title">Live Test</span>
                        <div style="display: flex; gap: 10px; flex-wrap: wrap; width: 100%;">
                            <input type="text" id="sources-input" class="test-input mono" placeholder="Enter Movie ID (required)" style="flex: 2; min-width: 200px;">
                            <input type="number" id="season-input" class="test-input" placeholder="Season (optional)" min="1" style="flex: 1; min-width: 100px;">
                            <input type="number" id="episode-input" class="test-input" placeholder="Episode (optional)" min="1" style="flex: 1; min-width: 100px;">
                            <button class="run-btn run-green" onclick="testSources()" style="flex-shrink: 0;">Extract Sources</button>
                        </div>
                    </div>
                    <div class="test-output">
                        <button class="copy-json-btn" onclick="copyJSON('sources-output')">⎘ COPY JSON</button>
                        <pre id="sources-output" style="color:var(--muted2)">Video sources will appear here...</pre>
                    </div>
                </div>
            </div>

        </div><!-- /content-wrap -->
    </main>
</div>

<script>
    // === Domain injection ===
    document.querySelectorAll('.domain-inject').forEach(el => {
        el.textContent = window.location.origin;
    });

    // === Sidebar ===
    function toggleSidebar() {
        document.getElementById('sidebar').classList.toggle('open');
        document.getElementById('overlay').classList.toggle('show');
    }

    function closeSidebar() {
        document.getElementById('sidebar').classList.remove('open');
        document.getElementById('overlay').classList.remove('show');
    }

    // === Category switching ===
    const categoryNames = {
        dashboard: 'dashboard',
        trending: 'trending · get /api/trending',
        search: 'search · get /api/search/{query}',
        info: 'details · get /api/info/{id}',
        sources: 'sources · get /api/sources/{id}',
    };

    function switchCategory(id) {
        // Nav buttons (desktop sidebar)
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        const navBtn = document.getElementById('nav-' + id);
        if (navBtn) navBtn.classList.add('active');

        // Mobile bottom tabs
        document.querySelectorAll('.mob-tab').forEach(t => t.classList.remove('active'));
        const mobTab = document.getElementById('mtab-' + id);
        if (mobTab) mobTab.classList.add('active');

        // Views
        document.querySelectorAll('.category-view').forEach(v => v.classList.remove('active'));
        const view = document.getElementById('category-' + id);
        if (view) {
            view.classList.add('active');
            // Trigger re-animation
            view.style.animation = 'none';
            void view.offsetHeight;
            view.style.animation = '';
        }

        // Breadcrumb
        const bc = document.getElementById('breadcrumb-text');
        if (bc) bc.textContent = categoryNames[id] || id;
    }

    // === Mobile bottom tab switching — dead simple, no overlay, no slide ===
    function mobileSwitchTab(id) {
        // Update tab active state
        document.querySelectorAll('.mob-tab').forEach(function(t) {
            t.classList.remove('active');
        });
        var activeTab = document.getElementById('mtab-' + id);
        if (activeTab) activeTab.classList.add('active');

        // Switch the content view (reuse existing switchCategory logic)
        switchCategory(id);
    }

    // === Hamburger Drawer (right slide-in) ===
    function openDrawer() {
        var d = document.getElementById('hamburgerDrawer');
        d.style.display = 'flex';
        requestAnimationFrame(function() { d.classList.add('open'); });
        document.body.style.overflow = 'hidden';
    }
    function closeDrawer() {
        var d = document.getElementById('hamburgerDrawer');
        d.classList.remove('open');
        document.body.style.overflow = '';
        setTimeout(function() { d.style.display = 'none'; }, 300);
    }
    // Tap backdrop (the ::before pseudo isn't easily clickable, so listen on drawer itself)
    document.getElementById('hamburgerDrawer').addEventListener('click', function(e) {
        if (e.target === this) closeDrawer();
    });

    // drawerGo: switch category AND close drawer
    function drawerGo(id) {
        closeDrawer();
        mobileSwitchTab(id);
    }

    // Keep these as no-ops for any legacy calls
    function toggleSidebar() {}
    function closeSidebar() {}

    // === Fetch helper ===
    async function fetchAPI(endpoint, outputId) {
        const el = document.getElementById(outputId);
        el.style.color = 'var(--sky)';
        el.textContent = '⟳  Fetching data...';

        try {
            const res = await fetch(endpoint);
            const data = await res.json();
            el.style.color = 'var(--green)';
            el.textContent = JSON.stringify(data, null, 2);
        } catch (err) {
            el.style.color = 'var(--red)';
            el.textContent = '✗  Error: ' + err.message;
        }
    }

    function testTrending() { fetchAPI('/api/trending', 'trending-output'); }

    function testSearch() {
        const q = document.getElementById('search-input').value.trim();
        if (!q) { alert('Please enter a search query.'); return; }
        fetchAPI('/api/search/' + encodeURIComponent(q), 'search-output');
    }

    function testInfo() {
        const id = document.getElementById('info-input').value.trim();
        if (!id) { alert('Please enter a Movie ID.'); return; }
        fetchAPI('/api/info/' + encodeURIComponent(id), 'info-output');
    }

    function testSources() {
        const id = document.getElementById('sources-input').value.trim();
        const season = document.getElementById('season-input').value.trim();
        const episode = document.getElementById('episode-input').value.trim();

        if (!id) {
            alert('Please enter a Movie ID.');
            return;
        }

        let url = '/api/sources/' + encodeURIComponent(id);

        if (season && episode) {
            url += '?season=' + encodeURIComponent(season) + '&episode=' + encodeURIComponent(episode);
        } else if (season || episode) {
            alert('Both season and episode are required for TV series. For movies, leave both empty.');
            return;
        }

        fetchAPI(url, 'sources-output');
    }

    async function checkAndShowSeasonFields() {
        const id = document.getElementById('sources-input').value.trim();
        if (!id) return;

        try {
            const res = await fetch('/api/info/' + encodeURIComponent(id));
            const data = await res.json();

            const isTVSeries = data.results?.subject?.episodeCount > 0 ||
                              data.results?.subject?.type === 2 ||
                              (data.results?.subject?.seasons && data.results.subject.seasons.length > 0);

            const seasonInput = document.getElementById('season-input');
            const episodeInput = document.getElementById('episode-input');

            if (isTVSeries) {
                seasonInput.placeholder = "Season *required";
                episodeInput.placeholder = "Episode *required";
                seasonInput.style.borderColor = "var(--orange)";
                episodeInput.style.borderColor = "var(--orange)";

                const panel = document.querySelector('.test-panel-header div');
                if (!document.getElementById('tv-indicator')) {
                    const indicator = document.createElement('span');
                    indicator.id = 'tv-indicator';
                    indicator.style.color = 'var(--orange)';
                    indicator.style.fontSize = '0.7rem';
                    indicator.style.marginLeft = '10px';
                    indicator.innerHTML = '📺 TV Series - Season & Episode required';
                    panel.appendChild(indicator);
                }
            } else {
                seasonInput.placeholder = "Season (optional)";
                episodeInput.placeholder = "Episode (optional)";
                seasonInput.style.borderColor = "";
                episodeInput.style.borderColor = "";

                const indicator = document.getElementById('tv-indicator');
                if (indicator) indicator.remove();
            }
        } catch (err) {
            console.log('Could not determine media type');
        }
    }

    document.getElementById('sources-input').addEventListener('blur', checkAndShowSeasonFields);

    // === Copy JSON output ===
    function copyJSON(outputId) {
        const el = document.getElementById(outputId);
        const text = el.textContent;
        const placeholders = [
            "will appear here",
            "Hit 'Fetch Trending'",
            "Results will appear",
            "Movie details will appear",
            "Video sources will appear",
            "⟳  Fetching"
        ];
        if (!text || placeholders.some(p => text.includes(p))) return;

        navigator.clipboard.writeText(text).then(() => {
            const btn = el.parentElement.querySelector('.copy-json-btn');
            const orig = btn.textContent;
            btn.textContent = '✓ COPIED';
            btn.style.color = 'var(--green)';
            btn.style.borderColor = 'var(--green)';
            setTimeout(() => {
                btn.textContent = orig;
                btn.style.color = '';
                btn.style.borderColor = '';
            }, 2000);
        });
    }

    // === Copy button ===
    function copyText(btn) {
        const codeEl = btn.closest('.code-row, .curl-code').querySelector('code');
        const text = codeEl ? codeEl.innerText : '';
        navigator.clipboard.writeText(text).then(() => {
            const icon = btn.querySelector('i');
            icon.className = 'fas fa-check';
            btn.style.color = 'var(--green)';
            setTimeout(() => {
                icon.className = 'fas fa-copy';
                btn.style.color = '';
            }, 2000);
        });
    }

    // === Mouse glow on cards ===
    document.querySelectorAll('.endpoint-card').forEach(card => {
        card.addEventListener('mousemove', e => {
            const r = card.getBoundingClientRect();
            const x = ((e.clientX - r.left) / r.width * 100).toFixed(1);
            const y = ((e.clientY - r.top) / r.height * 100).toFixed(1);
            card.style.setProperty('--mx', x + '%');
            card.style.setProperty('--my', y + '%');
        });
    });
</script>
</body>
</html>`

  res.send(html)
})

// Homepage content
app.get("/api/homepage", async (req, res) => {
  try {
    const response = await makeApiRequest(`${HOST_URL}/wefeed-h5-bff/web/home`)
    const content = processApiResponse(response)

    res.json({
      status: 200,
      success: "true",
      results: content,
    })
  } catch (error) {
    console.error("Homepage error:", error.message)
    res.status(500).json({
      status: 500,
      success: "false",
      message: "Failed to fetch homepage content",
      error: error.message,
    })
  }
})

// Trending content
app.get("/api/trending", async (req, res) => {
  try {
    const page = Number.parseInt(req.query.page) || 0
    const perPage = Number.parseInt(req.query.perPage) || 18

    const params = {
      page,
      perPage,
      uid: "5591179548772780352",
    }

    const response = await makeApiRequestWithCookies(`${HOST_URL}/wefeed-h5-bff/web/subject/trending`, {
      method: "GET",
      params,
    })

    const content = processApiResponse(response)

    res.json({
      status: 200,
      success: "true",
      results: content,
    })
  } catch (error) {
    console.error("Trending error:", error.message)
    res.status(500).json({
      status: 500,
      success: "false",
      message: "Failed to fetch trending content",
      error: error.message,
    })
  }
})

// Search movies and TV series
app.get("/api/search/:query", async (req, res) => {
  try {
    const { query } = req.params
    const page = Number.parseInt(req.query.page) || 1
    const perPage = Number.parseInt(req.query.perPage) || 24
    const subjectType = Number.parseInt(req.query.type) || SubjectType.ALL

    const payload = {
      keyword: query,
      page,
      perPage,
      subjectType,
    }

    const response = await makeApiRequestWithCookies(`${HOST_URL}/wefeed-h5-bff/web/subject/search`, {
      method: "POST",
      data: payload,
    })

    const content = processApiResponse(response)

    if (subjectType !== SubjectType.ALL && content.items) {
      content.items = content.items.filter((item) => item.subjectType === subjectType)
    }

    if (content.items) {
      content.items.forEach((item) => {
        if (item.cover && item.cover.url) {
          item.thumbnail = item.cover.url
        }
        if (item.stills && item.stills.url && !item.thumbnail) {
          item.thumbnail = item.stills.url
        }
      })
    }

    res.json({
      status: 200,
      success: "true",
      results: content,
    })
  } catch (error) {
    console.error("Search error:", error.message)
    res.status(500).json({
      status: 500,
      success: "false",
      message: "Failed to search content",
      error: error.message,
    })
  }
})

// Get movie/series detailed information
app.get("/api/info/:movieId", async (req, res) => {
  try {
    const { movieId } = req.params

    const response = await makeApiRequestWithCookies(`${HOST_URL}/wefeed-h5-bff/web/subject/detail`, {
      method: "GET",
      params: { subjectId: movieId },
    })

    const content = processApiResponse(response)

    if (content.subject) {
      if (content.subject.cover && content.subject.cover.url) {
        content.subject.thumbnail = content.subject.cover.url
      }
      if (content.subject.stills && content.subject.stills.url && !content.subject.thumbnail) {
        content.subject.thumbnail = content.subject.stills.url
      }
    }

    res.json({
      status: 200,
      success: "true",
      results: content,
    })
  } catch (error) {
    console.error("Info error:", error.message)
    res.status(500).json({
      status: 500,
      success: "false",
      message: "Failed to fetch movie/series info",
      error: error.message,
    })
  }
})

// Get streaming sources/download links
app.get("/api/sources/:movieId", async (req, res) => {
  try {
    const { movieId } = req.params
    const season = Number.parseInt(req.query.season) || 0
    const episode = Number.parseInt(req.query.episode) || 0

    console.log(`Getting sources for movieId: ${movieId}`)

    const infoResponse = await makeApiRequestWithCookies(`${HOST_URL}/wefeed-h5-bff/web/subject/detail`, {
      method: "GET",
      params: { subjectId: movieId },
    })

    const movieInfo = processApiResponse(infoResponse)
    const detailPath = movieInfo?.subject?.detailPath

    if (!detailPath) {
      throw new Error("Could not get movie detail path for referer header")
    }

    const refererUrl = `https://fmoviesunblocked.net/spa/videoPlayPage/movies/${detailPath}?id=${movieId}&type=/movie/detail`
    console.log(`Using referer: ${refererUrl}`)

    const params = {
      subjectId: movieId,
      se: season,
      ep: episode,
    }

    const response = await makeApiRequestWithCookies(`${HOST_URL}/wefeed-h5-bff/web/subject/download`, {
      method: "GET",
      params,
      headers: {
        Referer: refererUrl,
        Origin: "https://fmoviesunblocked.net",
        "X-Forwarded-For": "1.1.1.1",
        "CF-Connecting-IP": "1.1.1.1",
        "X-Real-IP": "1.1.1.1",
      },
    })

    const content = processApiResponse(response)

    const API_BASE_URL = "https://moviebox-api-production.up.railway.app"

    if (content && content.downloads) {
      const sources = content.downloads.map((file) => ({
        id: file.id,
        quality: file.resolution || "Unknown",
        directUrl: file.url,
        proxyUrl: `${API_BASE_URL}/api/download/${encodeURIComponent(file.url)}`,
        streamUrl: `${API_BASE_URL}/api/stream/${encodeURIComponent(file.url)}`,
        size: file.size,
        format: "mp4",
      }))

      content.processedSources = sources

      console.log(`Generated ${sources.length} sources with stream URLs`)
      console.log(`Example streamUrl: ${sources[0]?.streamUrl}`)
    }

    res.json({
      status: 200,
      success: "true",
      results: content,
    })
  } catch (error) {
    console.error("Sources error:", error.message)
    res.status(500).json({
      status: 500,
      success: "false",
      message: "Failed to fetch streaming sources",
      error: error.message,
    })
  }
})

// Download proxy endpoint - adds proper headers to bypass CDN restrictions
app.get("/api/download/*", async (req, res) => {
  try {
    const downloadUrl = decodeURIComponent(req.url.replace("/api/download/", ""))

    if (
      !downloadUrl ||
      (!downloadUrl.startsWith("https://bcdnw.hakunaymatata.com/") &&
      !downloadUrl.startsWith("https://bcdnxw.hakunaymatata.com/") &&
        !downloadUrl.startsWith("https://valiw.hakunaymatata.com/"))
    ) {
      return res.status(400).json({
        status: "error",
        message: "Invalid download URL",
      })
    }

    console.log(`Proxying download: ${downloadUrl}`)

    const response = await axios({
      method: "GET",
      url: downloadUrl,
      responseType: "stream",
      headers: {
        "User-Agent": "okhttp/4.12.0",
        Referer: "https://fmoviesunblocked.net/",
        Origin: "https://fmoviesunblocked.net",
      },
    })

    res.set({
      "Content-Type": response.headers["content-type"],
      "Content-Length": response.headers["content-length"],
      "Content-Disposition": `attachment; filename="movie.mp4"`,
    })

    response.data.pipe(res)
  } catch (error) {
    console.error("Download proxy error:", error.message)
    res.status(500).json({
      status: "error",
      message: "Failed to proxy download",
      error: error.message,
    })
  }
})

// Stream proxy endpoint - streams video with proper headers for in-browser playback
app.get("/api/stream/*", async (req, res) => {
  try {
    const streamUrl = decodeURIComponent(req.url.replace("/api/stream/", ""))

    if (
      !streamUrl ||
      (!streamUrl.startsWith("https://bcdnw.hakunaymatata.com/") &&
        !streamUrl.startsWith("https://valiw.hakunaymatata.com/") &&
        !streamUrl.startsWith("https://bcdnxw.hakunaymatata.com/"))
    ) {
      return res.status(400).json({
        status: "error",
        message: "Invalid stream URL",
      })
    }

    console.log(`Proxying stream: ${streamUrl}`)

    const range = req.headers.range

    const requestHeaders = {
      "User-Agent": "okhttp/4.12.0",
      Referer: "https://fmoviesunblocked.net/",
      Origin: "https://fmoviesunblocked.net",
    }

    if (range) {
      requestHeaders.Range = range
    }

    const response = await axios({
      method: "GET",
      url: streamUrl,
      responseType: "stream",
      headers: requestHeaders,
      validateStatus: (status) => status < 500,
    })

    res.set({
      "Content-Type": response.headers["content-type"] || "video/mp4",
      "Accept-Ranges": "bytes",
      "Cache-Control": "no-cache, no-store, must-revalidate",
    })

    if (response.status === 206) {
      res.status(206)
      res.set({
        "Content-Range": response.headers["content-range"],
        "Content-Length": response.headers["content-length"],
      })
    } else {
      res.set({
        "Content-Length": response.headers["content-length"],
      })
    }

    response.data.pipe(res)
  } catch (error) {
    console.error("Stream proxy error:", error.message)
    res.status(500).json({
      status: "error",
      message: "Failed to proxy stream",
      error: error.message,
    })
  }
})

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err)
  res.status(500).json({
    status: "error",
    message: "Internal server error",
    error: err.message,
  })
})

// 404 handler
app.use("*", (req, res) => {
  res.status(404).json({
    status: "error",
    message: "Endpoint not found",
    availableEndpoints: [
      "GET /api/homepage",
      "GET /api/trending",
      "GET /api/search/:query",
      "GET /api/info/:movieId",
      "GET /api/sources/:movieId",
      "GET /api/download/*",
      "GET /api/stream/*",
    ],
  })
})

app.listen(PORT, "0.0.0.0", () => {
  console.log(`MovieBox API Server running on http://0.0.0.0:${PORT}`)
})

module.exports = app
