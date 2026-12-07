# WebCast P2P Streaming Platform - Comprehensive Guide

## Table of Contents
1. [Overview](#overview)
2. [Architecture & Technology Stack](#architecture--technology-stack)
3. [Feature Set](#feature-set)
4. [User Roles & Capabilities](#user-roles--capabilities)
5. [Running From Folder](#running-from-folder)
6. [UI/UX Flow](#uiux-flow)
7. [Integration Guide](#integration-guide)
8. [Authentication Integration](#authentication-integration)
9. [Replacing MediaSoup & Other Solutions](#replacing-mediasoup--other-solutions)
10. [API & Extension Points](#api--extension-points)
11. [Deployment Scenarios](#deployment-scenarios)

---

## Overview

WebCast architect and design by EyeTeaJohnny via (BeWell Industries LLC) is a **peer-to-peer WebRTC streaming platform used in our WOSTR platform which is a geo based data verification and streaming platform** that enables real-time audio/video communication with multicast-like capabilities. Unlike traditional server-based solutions (MediaSoup, Janus, etc.), WebCast uses direct peer-to-peer connections with a lightweight signaling server.

### Key Differentiators
- **Pure P2P Architecture**: Direct browser-to-browser connections (no media servers)
- **Hybrid Signaling**: WebSocket for cross-device OR BroadcastChannel for same-browser
- **Relay Capability**: Host can relay viewer streams to other viewers
- **File-Based Streaming**: Stream pre-recorded media files, not just live cameras
- **Zero Backend Processing**: No transcoding, no media server infrastructure
- **Embeddable**: Can be integrated into existing applications

---

## Architecture & Technology Stack

### Core Technologies
```
┌─────────────────────────────────────────────────────────────┐
│                      WebCast Platform                        │
├─────────────────────────────────────────────────────────────┤
│  Frontend: Pure HTML5 + JavaScript (No frameworks)          │
│  WebRTC: Peer-to-peer media streaming                       │
│  Signaling: WebSocket (cross-device) + BroadcastChannel     │
│  Media: getUserMedia, getDisplayMedia, captureStream        │
│  Storage: In-memory state (no database required)            │
└─────────────────────────────────────────────────────────────┘
```

### Architecture Diagram
```
┌──────────┐         ┌──────────┐         ┌──────────┐
│  HOST    │◄───────►│ Signaling│◄───────►│ VIEWER 1 │
│  Browser │         │  Server  │         │  Browser │
└────┬─────┘         │ (Port    │         └────┬─────┘
     │               │  3000)   │              │
     │               └──────────┘              │
     │                    ▲                    │
     │                    │                    │
     │                    ▼                    │
     │               ┌──────────┐              │
     └──────────────►│ VIEWER 2 │◄─────────────┘
        WebRTC P2P   │  Browser │   WebRTC P2P
        Direct       └──────────┘   Direct
```

### File Structure
```
webcast/
├── index.html              # Main application (self-contained)
├── signaling-server.js     # Node.js WebSocket signaling server
├── package.json           # Node dependencies (ws package)
└── README.md
```

---

## Feature Set

### 1. Host Features

#### **A. Media Source Options**
- **Camera & Microphone**: Live camera/mic streaming
- **Screen Share**: Desktop/application sharing
- **Media Files**: Stream video/audio files (MP4, MP3, WebM, etc.)
- **Mix & Match**: Video from screen, audio from mic (customizable)

#### **B. Stream Controls**
```
┌─────────────────────────────────────────────────┐
│ [⏸️ Play/Pause] [⏮️ Restart] [Timeline Scrubber] │
│ [🎤 Mic] [📹 Camera] [🔇 Monitor Audio]         │
└─────────────────────────────────────────────────┘
```
- **Playback Controls**: Pause, play, seek (for file-based streams)
- **Track Control**: Enable/disable mic or camera independently
- **Monitor Audio**: Hear your own stream locally (doesn't affect viewers)
- **Timeline Scrubbing**: Seek to specific timestamps in file playback

#### **C. Viewer Management**
- **See Connected Viewers**: Live list with names and status
- **Approve Stream Requests**: Viewers request permission to stream
- **Accept/Reject Requests**: Queue-based approval system
- **Kick Viewers**: End a viewer's stream remotely

#### **D. Relay System**
```
Host receives Viewer 3's stream
   ↓
Host clicks "📢 Relay Audio" or "📺 Relay Video"
   ↓
Viewer 1 & Viewer 2 receive Viewer 3's stream
```
- **Audio Relay**: Forward viewer's audio to all other viewers
- **Video Relay**: Forward viewer's video to all other viewers
- **Selective Relay**: Choose which tracks to relay
- **Pause/Play Relay**: Control relayed playback for all

#### **E. Multi-Viewer Tabs**
```
[📡 My Stream] [👤 Viewer1] [👤 Viewer2] [👤 Viewer3]
```
- Switch between viewing your stream and viewer streams
- Each viewer tab shows their individual stream
- Independent controls per viewer

#### **F. Session Management**
- **Session ID**: Auto-generated 8-character code
- **Copy Session ID**: Share via copy button
- **Copy Session Link**: Full URL with session ID embedded
- **Viewer Count**: Live count of connected viewers

### 2. Viewer Features

#### **A. Join Session**
- Enter Session ID or paste full URL
- Auto-extract session ID from URLs
- Random username assignment (e.g., "SwiftFox", "BoldLion")

#### **B. Receive Host Stream**
```
┌─────────────────────────────────────────────────┐
│ [▶️ Play/Pause] [🔇 Mute] [Volume] [Timeline]   │
│ [⛶ Fullscreen]                                  │
└─────────────────────────────────────────────────┘
```
- **Video/Audio Playback**: Full media controls
- **Volume Control**: Independent volume slider
- **Mute/Unmute**: Toggle audio
- **Timeline Navigation**: Seek in file-based streams
- **Fullscreen Mode**: Immersive viewing

#### **C. Request to Stream**
```
Request Form:
├── [✓] Video  [✓] Audio
├── Source: [Camera & Mic ▼]
│           [Screen Share]
│           [Media File]
└── [Submit Request]
```
- **Multi-modal Input**: Camera, screen, or files
- **Selective Tracks**: Choose audio, video, or both
- **File Upload**: Browse and select local media
- **Request Queue**: Waits for host approval

#### **D. Stream to Host**
Once approved:
```
[📡 Host Stream] [📹 My Stream] ← Tabs
```
- **Preview Your Stream**: See what host sees
- **Independent Controls**:
  - 🎤 Toggle mic (affects all receivers)
  - 📹 Toggle camera (affects all receivers)
  - 🔇 Preview audio (local only, hear yourself)
  - Volume slider for preview
- **Stop Streaming**: End your stream

#### **E. Receive Relayed Streams**
When host relays another viewer's stream:
- Automatically receives new tracks
- Toast notifications: "Received audio stream" / "Received video stream"
- Plays in the main host video player

### 3. Cross-Platform Features

#### **A. Connection Management**
- **Auto-Reconnect**: Recovers from WebSocket disconnections
- **Heartbeat/Ping**: Keeps connections alive (25s interval)
- **Page Visibility Handling**: Reconnects when page becomes visible
- **Connection Status**: Visual indicator (green pulsing dot)

#### **B. Security & Compatibility**
- **STUN/TURN Servers**: Configured for NAT traversal
- **ICE Candidates**: Queue and process candidates correctly
- **Renegotiation**: Handles adding/removing tracks dynamically
- **HTTPS Awareness**: Detects secure context for camera/mic access
- **Browser Compatibility**: Firefox, Chrome, Edge, Safari (with caveats)

#### **C. Error Handling**
- Clear error messages for common issues
- Suggests alternatives (e.g., "Use file instead of camera")
- Graceful degradation when features unavailable

---

## User Roles & Capabilities

### Host (Broadcaster)

**Primary Use Cases:**
- Company presentations
- Online classes/lectures
- Live performances
- Watch parties (host shares media file)
- Virtual events

**Capabilities Matrix:**
| Feature | Description | Control Level |
|---------|-------------|---------------|
| Stream Own Media | Share camera, screen, or files | Full control |
| See All Viewers | Real-time viewer list | Read-only |
| Manage Requests | Approve/reject viewer streams | Approve/Reject |
| View Viewer Streams | Switch between viewer tabs | View + Control |
| Relay Streams | Forward viewer media to others | Enable/Disable |
| Control Playback | Pause/play for everyone | Full control |
| Kick Viewers | Remove viewer stream | Execute |

**Limitations:**
- Cannot stream camera/mic over non-HTTPS (except localhost)
- No access to viewer's local controls (they control their own tracks)

### Viewer (Participant)

**Primary Use Cases:**
- Attend presentations
- Participate in classes
- Share screen for troubleshooting
- Contribute to watch parties
- Interactive Q&A sessions

**Capabilities Matrix:**
| Feature | Description | Control Level |
|---------|-------------|---------------|
| Receive Host Stream | Watch/listen to host | Full local control |
| Request to Stream | Ask to share own media | Request only |
| Stream Own Media | Share after approval | Full control |
| Preview Own Stream | See/hear what you send | Local preview |
| Receive Relayed Streams | Get other viewers' media | Auto-receive |
| Local Playback Control | Pause, volume, seek | Local only |

**Limitations:**
- Cannot force host to receive stream (requires approval)
- Cannot control other viewers' streams
- Cannot see other viewers' names/list
- No relay control (host decides)

---
## Running From Folder

### Ensure you have npm package manager and node installed:
### START WEBCAST signaling server directly from the WEBCAST root folder with: npm install ws && npm install && node signaling-server.js 3000 
### (Port 3000 or nay port number you choose that is free/open on your system).


## UI/UX Flow

### Host Workflow

```
1. Launch App → Choose "Host"
   ↓
2. Auto-generate Session ID (e.g., "AB12CD34")
   Display: [👤 Host HOST] [Session: AB12CD34] [👥 0 viewers]
   ↓
3. Select Media Source:
   ┌─ Video: [Camera ▼] [Screen] [File]
   └─ Audio: [Microphone ▼] [System Audio] [File]
   ↓
4. Click "Start Streaming"
   ↓
5. Viewers Join (appear in sidebar):
   ┌─ Connected Viewers
   │  ├─ SwiftFox 🟢
   │  ├─ BoldLion 🟢
   │  └─ KeenOwl 🟢
   ↓
6. Receive Stream Request from SwiftFox:
   ┌─ Stream Requests [1]
   │  ├─ SwiftFox - BOTH
   │  └─ [✓ Accept] [✗ Reject]
   ↓
7. Accept → SwiftFox's tab appears:
   [📡 My Stream] [👤 SwiftFox] ← Click to view
   ↓
8. View SwiftFox's stream:
   Controls: [⏸ Pause] [📢 Relay Audio] [📺 Relay Video] [⏹ Stop]
   ↓
9. Enable Relay:
   Click [📢 Relay Audio] → BoldLion & KeenOwl receive SwiftFox's audio
```

### Viewer Workflow

```
1. Launch App → Choose "Viewer"
   ↓
2. Enter Session ID: "AB12CD34"
   Auto-assign username: "SwiftFox"
   ↓
3. Join Session
   Display: [👤 SwiftFox VIEWER] [Session: AB12CD34] [🟢 Connected]
   ↓
4. Receive Host's Stream Automatically
   ┌─ Main Player
   │  └─ [Host's video/audio playing]
   │  └─ [▶️] [🔇] [──────●──] [⛶]
   ↓
5. Request to Stream:
   ┌─ Request to Stream
   │  ├─ [✓] Video [✓] Audio
   │  ├─ Source: [Camera & Mic ▼]
   │  └─ [Submit Request]
   ↓
6. Wait for Approval:
   "⏳ Request pending approval..."
   ↓
7. Approved → Start Streaming:
   New tab appears: [📡 Host Stream] [📹 My Stream]
   ↓
8. Preview Your Stream:
   Click [📹 My Stream] tab
   Controls: [🎤] [📹] [🔇 Preview Audio] [Volume]
   ↓
9. Receive Relayed Stream (if host enables):
   Toast: "Received audio stream from SwiftFox"
   Plays in [📡 Host Stream] tab
```

---

## Integration Guide

### Scenario 1: Embed in Existing Web App

#### **A. IFrame Integration (Simplest)**

```html
<!-- In your existing app -->
<div class="video-section">
  <iframe 
    src="https://yourserver.com/webcast/index.html?session=AUTO"
    width="100%" 
    height="800px"
    allow="camera; microphone; display-capture"
    frameborder="0">
  </iframe>
</div>
```

**Pros:**
- Zero code changes to WebCast
- Isolated environment
- Easy to deploy

**Cons:**
- Limited communication between parent and iframe
- Harder to style/theme
- Permissions require explicit iframe `allow` attribute

#### **B. JavaScript Module Integration**

Extract core functionality into modules:

```javascript
// webcast-sdk.js
class WebCastSDK {
  constructor(config) {
    this.signalingUrl = config.signalingUrl;
    this.iceServers = config.iceServers;
  }
  
  // Create a host session
  async createSession(mediaConfig) {
    const sessionId = this.generateSessionId();
    const signaling = new SignalingChannel(sessionId, 'host');
    // ... initialization logic
    return { sessionId, signaling };
  }
  
  // Join as viewer
  async joinSession(sessionId, userName) {
    const signaling = new SignalingChannel(sessionId, 'viewer');
    // ... connection logic
    return { signaling };
  }
  
  // Event emitters
  on(event, callback) {
    // 'viewer-joined', 'stream-received', 'connection-lost', etc.
  }
}

// Usage in your app
const webcast = new WebCastSDK({
  signalingUrl: 'wss://your-signaling-server.com',
  iceServers: [/* your STUN/TURN servers */]
});

webcast.on('stream-received', (stream) => {
  document.getElementById('videoPlayer').srcObject = stream;
});

const session = await webcast.createSession({
  video: true,
  audio: true
});
```

#### **C. Component Integration (React Example)**

```jsx
// WebCastHost.jsx
import { useEffect, useState, useRef } from 'react';
import { WebCastSDK } from './webcast-sdk';

export function WebCastHost({ onSessionCreated }) {
  const [sessionId, setSessionId] = useState(null);
  const [viewers, setViewers] = useState([]);
  const videoRef = useRef(null);
  const sdkRef = useRef(null);

  useEffect(() => {
    sdkRef.current = new WebCastSDK({
      signalingUrl: process.env.REACT_APP_SIGNALING_URL
    });

    sdkRef.current.on('viewer-joined', (viewer) => {
      setViewers(prev => [...prev, viewer]);
    });

    sdkRef.current.on('viewer-left', (viewerId) => {
      setViewers(prev => prev.filter(v => v.id !== viewerId));
    });
  }, []);

  const startSession = async () => {
    const session = await sdkRef.current.createSession({
      video: true,
      audio: true
    });
    setSessionId(session.sessionId);
    videoRef.current.srcObject = session.localStream;
    onSessionCreated?.(session.sessionId);
  };

  return (
    <div className="webcast-host">
      {!sessionId ? (
        <button onClick={startSession}>Start Streaming</button>
      ) : (
        <>
          <div className="session-info">
            Session: {sessionId}
            <button onClick={() => navigator.clipboard.writeText(sessionId)}>
              Copy
            </button>
          </div>
          <video ref={videoRef} autoPlay muted />
          <div className="viewers">
            <h3>Viewers ({viewers.length})</h3>
            {viewers.map(v => (
              <div key={v.id}>{v.name}</div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
```

### Scenario 2: Replace Video Chat in CMS (Joomla, WordPress)

#### **Joomla Integration**

```php
<?php
// components/com_webcast/webcast.php
defined('_JEXEC') or die;

// Get current user
$user = JFactory::getUser();
$userName = $user->name ?: 'Guest_' . substr(md5($user->id), 0, 8);

// Load component template
$document = JFactory::getDocument();
$document->addScript('components/com_webcast/assets/webcast-sdk.js');
?>

<div id="webcast-container" 
     data-user-name="<?php echo htmlspecialchars($userName); ?>"
     data-user-id="<?php echo $user->id; ?>"
     data-role="<?php echo $user->authorise('core.admin') ? 'host' : 'viewer'; ?>">
  
  <iframe 
    src="components/com_webcast/index.html"
    id="webcast-frame"
    allow="camera; microphone; display-capture">
  </iframe>
</div>

<script>
// Bridge between Joomla and WebCast
document.addEventListener('DOMContentLoaded', function() {
  const container = document.getElementById('webcast-container');
  const userName = container.dataset.userName;
  const role = container.dataset.role;
  
  // Post message to iframe with user context
  const iframe = document.getElementById('webcast-frame');
  iframe.addEventListener('load', function() {
    iframe.contentWindow.postMessage({
      type: 'init',
      userName: userName,
      role: role,
      userId: <?php echo $user->id; ?>
    }, '*');
  });
});
</script>
```

Update WebCast's `index.html` to receive messages:

```javascript
// In index.html <script> section
window.addEventListener('message', (event) => {
  if (event.data.type === 'init') {
    // Override default username
    if (event.data.role === 'viewer') {
      viewerName = event.data.userName;
    }
    // Auto-select role
    selectRole(event.data.role);
  }
});
```

---

## Authentication Integration

### 1. Database-Backed Authentication

#### **A. SQLite Integration**

```javascript
// server-side: auth-middleware.js
const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./webcast-users.db');

// Create users table
db.run(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    email TEXT UNIQUE,
    password_hash TEXT,
    role TEXT DEFAULT 'viewer',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Authentication endpoint
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  
  db.get(
    'SELECT * FROM users WHERE username = ?',
    [username],
    async (err, user) => {
      if (err || !user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      
      // Verify password (use bcrypt in production)
      const valid = await bcrypt.compare(password, user.password_hash);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      
      // Generate JWT token
      const token = jwt.sign(
        { userId: user.id, username: user.username, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );
      
      res.json({ token, user: { username: user.username, role: user.role } });
    }
  );
});

// Session creation endpoint
app.post('/api/sessions/create', authenticateJWT, async (req, res) => {
  if (req.user.role !== 'host') {
    return res.status(403).json({ error: 'Only hosts can create sessions' });
  }
  
  const sessionId = generateSessionId();
  
  db.run(
    'INSERT INTO sessions (id, host_id, created_at) VALUES (?, ?, ?)',
    [sessionId, req.user.userId, new Date().toISOString()],
    (err) => {
      if (err) return res.status(500).json({ error: 'Database error' });
      res.json({ sessionId });
    }
  );
});
```

Update WebCast client:

```javascript
// In index.html, before selecting role
async function authenticateUser() {
  const token = localStorage.getItem('webcast_token');
  if (!token) {
    window.location.href = '/login.html';
    return;
  }
  
  try {
    const response = await fetch('/api/auth/verify', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (!response.ok) throw new Error('Unauthorized');
    
    const { user } = await response.json();
    state.userName = user.username;
    state.userRole = user.role;
    
    // Auto-select role based on permission
    if (user.role === 'host') {
      document.querySelector('.role-card.host').style.display = 'block';
      document.querySelector('.role-card:not(.host)').style.display = 'none';
    }
  } catch (err) {
    localStorage.removeItem('webcast_token');
    window.location.href = '/login.html';
  }
}

// Call on page load
authenticateUser();
```

#### **B. OAuth2 / OpenID Connect Integration**

```javascript
// Using Auth0 as example
const auth0 = new auth0.WebAuth({
  domain: 'your-domain.auth0.com',
  clientID: 'your-client-id',
  redirectUri: window.location.origin + '/callback',
  responseType: 'token id_token',
  scope: 'openid profile email'
});

// Login button click
function login() {
  auth0.authorize();
}

// Handle callback
function handleAuthentication() {
  auth0.parseHash((err, authResult) => {
    if (authResult && authResult.accessToken && authResult.idToken) {
      setSession(authResult);
      
      // Get user profile
      auth0.client.userInfo(authResult.accessToken, (err, user) => {
        state.userName = user.name;
        state.userEmail = user.email;
        
        // Check role from custom claim
        state.userRole = user['https://yourapp.com/role'] || 'viewer';
        
        showScreen('roleScreen');
      });
    } else if (err) {
      console.error(err);
      alert('Error: ' + err.error);
    }
  });
}
```

### 2. Enterprise SSO Integration

#### **SAML Integration**

```javascript
// server-side: saml-config.js
const saml = require('passport-saml');

passport.use(new saml.Strategy({
  entryPoint: 'https://your-idp.com/sso/saml',
  issuer: 'webcast-app',
  callbackUrl: 'https://yourapp.com/saml/callback',
  cert: fs.readFileSync('./idp-cert.pem', 'utf8')
}, (profile, done) => {
  // Map SAML attributes to user object
  const user = {
    id: profile.nameID,
    username: profile.username || profile.email,
    email: profile.email,
    role: profile.role || 'viewer' // Map from SAML attribute
  };
  
  done(null, user);
}));

// SSO login route
app.get('/auth/saml', passport.authenticate('saml'));

// Callback route
app.post('/saml/callback',
  passport.authenticate('saml', { failureRedirect: '/login' }),
  (req, res) => {
    // Create session token
    const token = jwt.sign(
      { userId: req.user.id, username: req.user.username },
      process.env.JWT_SECRET
    );
    
    res.redirect(`/?token=${token}`);
  }
);
```

### 3. API Key / Token-Based Integration

For third-party vendor integration:

```javascript
// server-side: api-key-auth.js
app.use('/api/webcast/*', (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  
  db.get(
    'SELECT * FROM api_keys WHERE key = ? AND active = 1',
    [apiKey],
    (err, keyData) => {
      if (err || !keyData) {
        return res.status(401).json({ error: 'Invalid API key' });
      }
      
      // Check rate limits
      if (keyData.requests_today >= keyData.rate_limit) {
        return res.status(429).json({ error: 'Rate limit exceeded' });
      }
      
      // Attach vendor info to request
      req.vendor = {
        id: keyData.vendor_id,
        name: keyData.vendor_name,
        permissions: JSON.parse(keyData.permissions)
      };
      
      // Update usage
      db.run(
        'UPDATE api_keys SET requests_today = requests_today + 1 WHERE id = ?',
        [keyData.id]
      );
      
      next();
    }
  );
});

// Vendor creates a session
app.post('/api/webcast/sessions', (req, res) => {
  if (!req.vendor.permissions.includes('create_session')) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }
  
  const sessionId = generateSessionId();
  const { hostUsername, metadata } = req.body;
  
  db.run(
    `INSERT INTO sessions (id, host_username, vendor_id, metadata, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [sessionId, hostUsername, req.vendor.id, JSON.stringify(metadata), new Date()],
    (err) => {
      if (err) return res.status(500).json({ error: 'Database error' });
      
      res.json({
        sessionId,
        joinUrl: `https://yourapp.com/?session=${sessionId}`,
        embedUrl: `https://yourapp.com/embed?session=${sessionId}`
      });
    }
  );
});
```

---

## Replacing MediaSoup & Other Solutions

### Comparison: WebCast vs MediaSoup

| Feature | MediaSoup | WebCast P2P |
|---------|-----------|-------------|
| **Architecture** | SFU (Server Forward) | Peer-to-Peer |
| **Server Required** | Yes (Media server) | Minimal (Signaling only) |
| **Bandwidth** | Server-centric | Distributed |
| **Scalability** | High (100+) | Limited (5-10 peers) |
| **Latency** | ~100-500ms | ~50-200ms |
| **Infrastructure Cost** | High (CPU/bandwidth) | Very Low |
| **NAT Traversal** | Built-in | STUN/TURN needed |
| **Recording** | Server-side easy | Client-side only |
| **Transcoding** | Supported | Not supported |
| **Best For** | Large meetings | Small groups, P2P |

### When to Use WebCast Instead

✅ **USE WebCast When:**
- Small participant count (2-10 people)
- Low infrastructure budget
- Simple host→viewer broadcasting
- Privacy is paramount (no server)
- Rapid deployment needed
- File-based media streaming required

❌ **DON'T Use WebCast When:**
- Need 50+ participants
- Recording/transcoding required
- Complex layouts (Brady Bunch grid)
- Guaranteed QoS needed
- Mobile bandwidth critical

### Migration Path from MediaSoup

```javascript
// Before (MediaSoup)
const mediasoup = require('mediasoup');

const worker = await mediasoup.createWorker();
const router = await worker.createRouter({ mediaCodecs });
const transport = await router.createWebRtcTransport({ ... });
const producer = await transport.produce({ kind: 'video', rtpParameters });

// After (WebCast)
const webcast = new WebCastSDK({ signalingUrl: 'ws://localhost:3000' });

const session = await webcast.createSession({ video: true, audio: true });
// WebRTC handles codec negotiation automatically
// No producers/consumers - direct P2P connections
```

### Hybrid Approach: WebCast + MediaSoup

Use WebCast for P2P, fallback to MediaSoup for scale:

```javascript
class HybridStreamingManager {
  constructor() {
    this.webcast = new WebCastSDK({ ... });
    this.mediasoup = new MediaSoupClient({ ... });
    this.mode = 'p2p'; // or 'sfu'
  }
  
  async createSession(participantCount) {
    // Use P2P for small groups
    if (participantCount <= 5) {
      this.mode = 'p2p';
      return await this.webcast.createSession();
    }
    
    // Switch to SFU for larger groups
    this.mode = 'sfu';
    return await this.mediasoup.createSession();
  }
  
  async publishStream(stream) {
    if (this.mode === 'p2p') {
      return await this.webcast.publishStream(stream);
    } else {
      return await this.mediasoup.produce(stream);
    }
  }
}
```

---

## API & Extension Points

### Custom Event System

```javascript
// Extend WebCast with custom events
class ExtendedWebCast extends WebCastSDK {
  constructor(config) {
    super(config);
    this.plugins = [];
  }
  
  use(plugin) {
    plugin.install(this);
    this.plugins.push(plugin);
  }
}

// Analytics plugin
const analyticsPlugin = {
  install(webcast) {
    webcast.on('session-created', (sessionId) => {
      fetch('/api/analytics/session-created', {
        method: 'POST',
        body: JSON.stringify({ sessionId, timestamp: Date.now() })
      });
    });
    
    webcast.on('viewer-joined', (viewer) => {
      fetch('/api/analytics/viewer-joined', {
        method: 'POST',
        body: JSON.stringify({ viewer, timestamp: Date.now() })
      });
    });
  }
};

// Usage
const webcast = new ExtendedWebCast({ ... });
webcast.use(analyticsPlugin);
webcast.use(loggingPlugin);
webcast.use(chatPlugin);
```

### WebRTC Quality Monitoring

```javascript
// Monitor connection quality
setInterval(async () => {
  const pc = state.connections.get(viewerId);
  if (!pc) return;
  
  const stats = await pc.getStats();
  stats.forEach(report => {
    if (report.type === 'inbound-rtp' && report.kind === 'video') {
      console.log('Video stats:', {
        packetsLost: report.packetsLost,
        jitter: report.jitter,
        bytesReceived: report.bytesReceived,
        framesDecoded: report.framesDecoded,
        framesDropped: report.framesDropped
      });
      
      // Send to analytics
      sendQualityMetrics({
        sessionId: state.sessionId,
        viewerId: viewerId,
        quality: {
          packetLoss: (report.packetsLost / report.packetsReceived) * 100,
          jitter: report.jitter,
          fps: report.framesDecoded / report.timestamp
        }
      });
    }
  });
}, 5000);
```

### Custom UI Components

```javascript
// Replace default UI with custom React components
function CustomWebCastUI() {
  const { session, viewers, streamState } = useWebCast();
  
  return (
    <YourAppLayout>
      <YourHeader>
        <SessionInfo sessionId={session.id} />
        <ViewerCount count={viewers.length} />
      </YourHeader>
      
      <YourVideoPlayer stream={streamState.hostStream} />
      
      <YourSidebar>
        {viewers.map(v => (
          <YourViewerCard key={v.id} viewer={v} />
        ))}
      </YourSidebar>
    </YourAppLayout>
  );
}
```

---

## Deployment Scenarios

### Scenario 1: Corporate Intranet (Behind Firewall)

```nginx
# nginx.conf
server {
  listen 443 ssl http2;
  server_name webcast.company.internal;
  
  ssl_certificate /etc/ssl/certs/company.crt;
  ssl_certificate_key /etc/ssl/private/company.key;
  
  location / {
    root /var/www/webcast;
    index index.html;
    try_files $uri $uri/ /index.html;
  }
  
  location /ws {
    proxy_pass http://localhost:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
  }
}
```

**STUN/TURN Setup:**
```bash
# Install coturn (TURN server)
sudo apt install coturn

# /etc/turnserver.conf
listening-port=3478
fingerprint
lt-cred-mech
user=webcast:secretpassword
realm=company.internal
```

### Scenario 2: Multi-Tenant SaaS

```javascript
// Multi-tenant signaling server
const tenants = new Map(); // tenantId -> Map<sessionId, Set<connections>>

wss.on('connection', (ws, req) => {
  const tenantId = req.headers['x-tenant-id'];
  const apiKey = req.headers['x-api-key'];
  
  // Validate tenant
  if (!validateTenant(tenantId, apiKey)) {
    ws.close(4001, 'Unauthorized');
    return;
  }
  
  // Isolate tenant data
  if (!tenants.has(tenantId)) {
    tenants.set(tenantId, new Map());
  }
  
  ws.on('message', (data) => {
    const message = JSON.parse(data);
    const sessions = tenants.get(tenantId);
    
    // Route messages only within tenant
    if (message.to) {
      const targetSession = sessions.get(message.sessionId);
      const targetWs = targetSession?.get(message.to);
      if (targetWs) {
        targetWs.send(JSON.stringify(message));
      }
    }
  });
});
```

### Scenario 3: CDN-Backed Global Deployment

```javascript
// Geo-routing for signaling servers
const signalingServers = {
  'us-east': 'wss://us-east.webcast.example.com',
  'us-west': 'wss://us-west.webcast.example.com',
  'eu-west': 'wss://eu-west.webcast.example.com',
  'ap-southeast': 'wss://ap-southeast.webcast.example.com'
};

async function getOptimalSignalingServer() {
  try {
    const response = await fetch('https://api.ipgeolocation.io/ipgeo?apiKey=YOUR_KEY');
    const geo = await response.json();
    
    // Map continent to region
    const regionMap = {
      'NA': 'us-east',
      'SA': 'us-east',
      'EU': 'eu-west',
      'AS': 'ap-southeast',
      'OC': 'ap-southeast'
    };
    
    const region = regionMap[geo.continent_code] || 'us-east';
    return signalingServers[region];
  } catch (err) {
    return signalingServers['us-east']; // Fallback
  }
}

// Use in WebCast init
SIGNALING_CONFIG.wsUrl = await getOptimalSignalingServer();
```

---

## Advanced Use Cases

### 1. Interactive Virtual Classroom

```javascript
// Teacher features
class VirtualClassroom extends WebCastSDK {
  async raiseHand(studentId) {
    this.signaling.send('raise-hand', { studentId });
  }
  
  async callOnStudent(studentId) {
    // Approve stream request automatically
    this.approveStreamRequest(studentId);
    this.emit('student-called', studentId);
  }
  
  async shareWhiteboard() {
    const canvas = document.getElementById('whiteboard');
    const stream = canvas.captureStream(30); // 30 FPS
    await this.publishStream(stream);
  }
}
```

### 2. Telemedicine Consultation

```javascript
// HIPAA-compliant wrapper
class TelemedicineSession extends WebCastSDK {
  constructor(config) {
    super({
      ...config,
      encrypted: true,
      recordingDisclaimer: true
    });
  }
  
  async startConsultation(patientId, providerId) {
    // Log for audit trail
    await fetch('/api/audit/consultation-start', {
      method: 'POST',
      body: JSON.stringify({
        patientId,
        providerId,
        timestamp: new Date().toISOString()
      })
    });
    
    // Create session
    const session = await this.createSession({
      video: true,
      audio: true,
      participants: [patientId, providerId]
    });
    
    // Enable end-to-end encryption (via insertable streams API)
    this.enableE2E(session);
    
    return session;
  }
}
```

### 3. Customer Support Screen Sharing

```javascript
// Support agent dashboard
function SupportDashboard() {
  const [customers, setCustomers] = useState([]);
  const webcast = useRef(new WebCastSDK({ ... }));
  
  useEffect(() => {
    webcast.current.on('viewer-joined', (customer) => {
      setCustomers(prev => [...prev, {
        ...customer,
        ticket: customer.metadata.ticketId,
        issue: customer.metadata.issue
      }]);
    });
    
    webcast.current.on('stream-request', async (request) => {
      // Auto-approve screen share requests
      if (request.source === 'screen') {
        await webcast.current.approveRequest(request.viewerId);
        
        // Start recording
        const recorder = new MediaRecorder(request.stream);
        recorder.start();
        
        // Save for ticket
        recorder.ondataavailable = (e) => {
          saveRecordingToTicket(request.metadata.ticketId, e.data);
        };
      }
    });
  }, []);
  
  return (
    <div className="support-dashboard">
      {customers.map(c => (
        <CustomerCard key={c.id} customer={c} webcast={webcast.current} />
      ))}
    </div>
  );
}
```

---

## Security Considerations

### 1. Authentication & Authorization

```javascript
// Implement session-based access control
const sessions = new Map(); // sessionId -> { hostId, allowedViewers: Set() }

// On session creation
app.post('/api/sessions', authenticateUser, (req, res) => {
  const sessionId = generateSessionId();
  sessions.set(sessionId, {
    hostId: req.user.id,
    allowedViewers: new Set(req.body.invitedUserIds || [])
  });
  res.json({ sessionId });
});

// Validate viewer join
signaling.on('join', (data, from, ws) => {
  const session = sessions.get(data.sessionId);
  
  if (!session) {
    ws.send(JSON.stringify({ type: 'error', message: 'Invalid session' }));
    ws.close();
    return;
  }
  
  // Check if viewer is allowed
  if (session.allowedViewers.size > 0 && 
      !session.allowedViewers.has(data.userId)) {
    ws.send(JSON.stringify({ type: 'error', message: 'Unauthorized' }));
    ws.close();
    return;
  }
  
  // Allow join
  // ...
});
```

### 2. Content Security Policy

```html
<meta http-equiv="Content-Security-Policy" content="
  default-src 'self';
  connect-src 'self' wss://your-signaling-server.com;
  media-src 'self' blob:;
  script-src 'self' 'unsafe-inline';
  style-src 'self' 'unsafe-inline';
">
```

### 3. Rate Limiting

```javascript
const rateLimit = require('express-rate-limit');

const sessionCreateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 sessions per window
  message: 'Too many sessions created, please try again later'
});

app.post('/api/sessions', sessionCreateLimiter, (req, res) => {
  // ...
});
```

---

## Conclusion

WebCast provides a **lightweight, embeddable, peer-to-peer streaming solution** that can be integrated into existing applications with minimal infrastructure overhead. Its flexibility allows for:

- **Quick deployment** for small-scale streaming needs
- **Cost-effective** alternative to heavy SFU/MCU solutions
- **High customizability** through event-driven architecture
- **Easy authentication integration** with existing systems
- **Privacy-first approach** with optional signaling-only servers

While it has limitations in scalability compared to MediaSoup or Janus, WebCast excels in scenarios where **direct peer connections**, **low latency**, and **minimal server costs** are priorities.

For more information or support, refer to the source code documentation or reach out to the development team.
