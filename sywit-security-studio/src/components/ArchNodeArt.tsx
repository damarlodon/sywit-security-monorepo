import type { SecurityMode } from '../data/architecture';

interface ArtProps {
  id: string;
  w: number;
  h: number;
  securityMode: SecurityMode;
}

/**
 * Hand-crafted industrial-blueprint vector hardware/infrastructure illustrations
 * scaled cleanly inside each node's artwork slot on the cutting-mat canvas.
 */
export default function ArchNodeArt({ id, w, h, securityMode }: ArtProps) {
  const cx = w / 2;
  const cy = h / 2;

  switch (id) {
    case 'host-browser':
      // Realistic laptop / client browser with miniature dashboard screen
      return (
        <g transform={`translate(${cx - 42}, ${cy - 22})`}>
          {/* Screen lid */}
          <rect x="10" y="2" width="64" height="36" rx="4" fill="#0d1719" stroke="#4DA3E8" strokeWidth="1.5" />
          {/* Browser chrome bar */}
          <rect x="13" y="5" width="58" height="7" rx="1.5" fill="#1c2f36" />
          <circle cx="17" cy="8.5" r="1.4" fill="#E85656" />
          <circle cx="21.5" cy="8.5" r="1.4" fill="#E5A93C" />
          <circle cx="26" cy="8.5" r="1.4" fill="#2CC27E" />
          {/* URL bar */}
          <rect x="30" y="6.8" width="38" height="3.4" rx="1" fill="#0f1b1f" />
          {/* Mini Sywit dashboard inside screen */}
          <rect x="13" y="14" width="13" height="21" rx="1" fill="#183244" />
          <rect x="15" y="17" width="9" height="2.4" rx="0.8" fill="#4DA3E8" />
          <rect x="15" y="22" width="7" height="1.8" rx="0.6" fill="#5e7f91" />
          <rect x="15" y="26" width="8" height="1.8" rx="0.6" fill="#5e7f91" />
          <rect x="29" y="14" width="19" height="9" rx="1" fill="#152b35" />
          <rect x="51" y="14" width="19" height="9" rx="1" fill="#152b35" />
          <rect x="29" y="25" width="41" height="10" rx="1" fill="#152b35" />
          <rect x="32" y="30" width="5" height="4" fill="#4DA3E8" />
          <rect x="39" y="28" width="5" height="6" fill="#2CC27E" />
          <rect x="46" y="29" width="5" height="5" fill="#4DA3E8" />
          <rect x="53" y="26.5" width="5" height="7.5" fill="#2CC27E" />
          <rect x="60" y="28" width="5" height="6" fill="#4DA3E8" />
          {/* Keyboard base */}
          <path d="M 2 40 L 82 40 L 76 46 L 8 46 Z" fill="#273d42" stroke="#4DA3E8" strokeWidth="1.2" />
          <line x1="34" y1="42" x2="50" y2="42" stroke="#6d8f99" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );

    case 'wireguard-vpn':
      // Encrypted VPN tunnel padlock + ESP32-style wireless waves
      return (
        <g transform={`translate(${cx - 42}, ${cy - 22})`}>
          {/* Antenna signal rings */}
          <path d="M 16 14 Q 6 24 16 34" fill="none" stroke="#9B87F5" strokeWidth="1.5" strokeOpacity="0.45" strokeLinecap="round" />
          <path d="M 21 17 Q 14 24 21 31" fill="none" stroke="#9B87F5" strokeWidth="1.5" strokeOpacity="0.85" strokeLinecap="round" />
          {/* Tunnel arch */}
          <path d="M 26 36 C 26 10, 62 10, 62 36" fill="none" stroke="#9B87F5" strokeWidth="2.2" strokeDasharray="4 2" />
          {/* Padlock body */}
          <rect x="32" y="22" width="24" height="19" rx="3" fill="#231c3d" stroke="#9B87F5" strokeWidth="1.6" />
          <path d="M 38 22 V 16 A 6 6 0 0 1 50 16 V 22" fill="none" stroke="#c8beff" strokeWidth="2" />
          <circle cx="44" cy="30" r="2.5" fill={securityMode === 'secure' ? '#E85656' : '#9B87F5'} />
          <line x1="44" y1="32" x2="44" y2="36" stroke={securityMode === 'secure' ? '#E85656' : '#9B87F5'} strokeWidth="1.8" strokeLinecap="round" />
          {/* Right chip pins */}
          <rect x="65" y="18" width="12" height="16" rx="1.5" fill="#182729" stroke="#9B87F5" strokeWidth="1.2" />
          <line x1="68" y1="22" x2="74" y2="22" stroke="#9B87F5" strokeWidth="1" />
          <line x1="68" y1="26" x2="74" y2="26" stroke="#9B87F5" strokeWidth="1" />
          <line x1="68" y1="30" x2="74" y2="30" stroke="#9B87F5" strokeWidth="1" />
        </g>
      );

    case 'cloudflare-tunnel':
      // Edge cloud with proxy shield & downward encrypted pipe
      return (
        <g transform={`translate(${cx - 42}, ${cy - 22})`}>
          <path
            d="M 22 36 H 66 C 74 36 78 30 76 23 C 74 16 66 14 61 16 C 58 6 44 2 35 9 C 28 5 18 10 18 19 C 10 20 8 36 22 36 Z"
            fill="#2b2618"
            stroke="#E5A93C"
            strokeWidth="1.6"
          />
          {/* Inner proxy nodes */}
          <circle cx="34" cy="23" r="3" fill="#E5A93C" />
          <circle cx="48" cy="18" r="2.6" fill="#f3cd7e" />
          <circle cx="58" cy="26" r="3" fill="#E5A93C" />
          <line x1="34" y1="23" x2="48" y2="18" stroke="#E5A93C" strokeWidth="1.2" />
          <line x1="48" y1="18" x2="58" y2="26" stroke="#E5A93C" strokeWidth="1.2" />
          <line x1="34" y1="23" x2="58" y2="26" stroke="#E5A93C" strokeWidth="1" strokeDasharray="2 2" />
          {/* Encrypted pipe downward */}
          <rect x="38" y="36" width="12" height="9" rx="1" fill="#18221e" stroke="#E5A93C" strokeWidth="1.2" />
          <line x1="44" y1="36" x2="44" y2="45" stroke="#2CC27E" strokeWidth="1.5" strokeDasharray="2 1.5" />
        </g>
      );

    case 'ext-bots':
      // Cluster of 4 external bot attacker terminals with crimson alert LEDs
      return (
        <g transform={`translate(${cx - 46}, ${cy - 22})`}>
          {[0, 1, 2, 3].map((i) => {
            const ox = (i % 2) * 48;
            const oy = Math.floor(i / 2) * 24;
            return (
              <g key={i} transform={`translate(${ox}, ${oy})`}>
                <rect x="0" y="0" width="42" height="19" rx="2.5" fill="#2b1718" stroke="#E85656" strokeWidth="1.3" />
                <circle cx="7" cy="9.5" r="2.3" fill="#E85656" />
                <line x1="13" y1="6" x2="31" y2="6" stroke="#f09999" strokeWidth="1.5" strokeLinecap="round" />
                <line x1="13" y1="11" x2="25" y2="11" stroke="#b35454" strokeWidth="1.5" strokeLinecap="round" />
                <text x="36" y="13" textAnchor="end" fill="#E85656" fontFamily="JetBrains Mono" fontSize="6.5" fontWeight="700">
                  B{i + 1}
                </text>
              </g>
            );
          })}
        </g>
      );

    case 'int-bots':
      // 4 office workstation PCs with amber infected warning screens
      return (
        <g transform={`translate(${cx - 46}, ${cy - 22})`}>
          {[0, 1, 2, 3].map((i) => {
            const ox = i * 24;
            return (
              <g key={i} transform={`translate(${ox}, 4)`}>
                <rect x="0" y="0" width="20" height="17" rx="2" fill="#292112" stroke="#E5A93C" strokeWidth="1.3" />
                {/* Warning triangle inside screen */}
                <path d="M 10 4 L 14.5 12.5 H 5.5 Z" fill="#E5A93C" />
                <line x1="10" y1="7" x2="10" y2="10" stroke="#182019" strokeWidth="1.2" />
                <circle cx="10" cy="11.4" r="0.6" fill="#182019" />
                {/* Stand */}
                <rect x="8.5" y="17" width="3" height="4" fill="#8f7036" />
                <rect x="4" y="21" width="12" height="2.4" rx="1" fill="#E5A93C" opacity="0.85" />
                {/* Mini keyboard */}
                <rect x="1" y="27" width="18" height="4" rx="1" fill="#273234" stroke="rgba(229,169,60,0.45)" strokeWidth="0.9" />
                <text x="10" y="38.5" textAnchor="middle" fill="#E5A93C" fontFamily="JetBrains Mono" fontSize="6.2">
                  PC{i + 1}
                </text>
              </g>
            );
          })}
        </g>
      );

    case 'locust-master':
      // Command console / oscilloscope controller with 4 worker indicators
      return (
        <g transform={`translate(${cx - 46}, ${cy - 22})`}>
          <rect x="2" y="2" width="88" height="39" rx="3" fill="#111a1b" stroke="#E5A93C" strokeWidth="1.4" />
          {/* Oscilloscope waveform screen */}
          <rect x="8" y="8" width="54" height="27" rx="2" fill="#0d201c" stroke="rgba(44,194,126,0.45)" strokeWidth="1" />
          <path
            d="M 10 26 L 16 26 L 20 14 L 25 30 L 30 16 L 35 28 L 41 12 L 46 26 L 52 19 L 60 22"
            fill="none"
            stroke="#E5A93C"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          {/* 4 worker LED dials on right */}
          {[0, 1, 2, 3].map((i) => (
            <g key={i} transform={`translate(68, ${9 + i * 7})`}>
              <circle cx="3" cy="2.5" r="2.2" fill="#2CC27E" />
              <line x1="8" y1="2.5" x2="17" y2="2.5" stroke="#9EB3AD" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          ))}
        </g>
      );

    case 'nginx-gateway':
      // Industrial firewall rack appliance with glowing shield emblem & LED array
      return (
        <g transform={`translate(${cx - 56}, ${cy - 26})`}>
          {/* Rack ears */}
          <rect x="0" y="6" width="6" height="40" rx="1" fill="#2b4240" stroke="#537975" strokeWidth="1" />
          <rect x="106" y="6" width="6" height="40" rx="1" fill="#2b4240" stroke="#537975" strokeWidth="1" />
          {/* Main chassis */}
          <rect
            x="6"
            y="4"
            width="100"
            height="44"
            rx="3"
            fill="#0f1f1d"
            stroke={securityMode === 'secure' ? '#2CC27E' : '#E85656'}
            strokeWidth="1.8"
          />
          {/* Vent slots left */}
          {[0, 1, 2, 3, 4].map((v) => (
            <line key={v} x1="14" y1={13 + v * 6} x2="34" y2={13 + v * 6} stroke="rgba(214,232,224,0.25)" strokeWidth="2" strokeLinecap="round" />
          ))}
          {/* Center security shield */}
          <path
            d="M 56 10 L 70 15 V 27 C 70 35 63 40 56 43 C 49 40 42 35 42 27 V 15 Z"
            fill={securityMode === 'secure' ? 'rgba(44,194,126,0.22)' : 'rgba(232,86,86,0.22)'}
            stroke={securityMode === 'secure' ? '#2CC27E' : '#E85656'}
            strokeWidth="1.8"
          />
          {securityMode === 'secure' ? (
            <path d="M 50 26 L 54.5 30.5 L 62.5 21.5" fill="none" stroke="#2CC27E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            <path d="M 51 21 L 61 31 M 61 21 L 51 31" fill="none" stroke="#E85656" strokeWidth="2.4" strokeLinecap="round" />
          )}
          {/* Status LEDs & Ethernet ports right */}
          <circle cx="80" cy="14" r="2.2" fill="#2CC27E" />
          <circle cx="88" cy="14" r="2.2" fill={securityMode === 'secure' ? '#E5A93C' : '#E85656'} />
          <circle cx="96" cy="14" r="2.2" fill={securityMode === 'secure' ? '#2CC27E' : '#E85656'} />
          <rect x="78" y="23" width="8" height="7" rx="1" fill="#1b3030" stroke="#7c9c97" strokeWidth="1" />
          <rect x="89" y="23" width="8" height="7" rx="1" fill="#1b3030" stroke="#7c9c97" strokeWidth="1" />
          <rect x="78" y="33" width="8" height="7" rx="1" fill="#1b3030" stroke="#7c9c97" strokeWidth="1" />
          <rect x="89" y="33" width="8" height="7" rx="1" fill="#1b3030" stroke="#7c9c97" strokeWidth="1" />
        </g>
      );

    case 'sywit-web':
      // 2U Application Server rack blades with LED strips & drive bays
      return (
        <g transform={`translate(${cx - 56}, ${cy - 26})`}>
          {/* Blade 1 */}
          <rect x="4" y="4" width="104" height="20" rx="2.5" fill="#122229" stroke="#4DA3E8" strokeWidth="1.5" />
          <rect x="11" y="9" width="22" height="10" rx="1" fill="#1a3442" stroke="rgba(77,163,232,0.45)" strokeWidth="0.8" />
          <rect x="37" y="9" width="22" height="10" rx="1" fill="#1a3442" stroke="rgba(77,163,232,0.45)" strokeWidth="0.8" />
          <rect x="63" y="9" width="22" height="10" rx="1" fill="#1a3442" stroke="rgba(77,163,232,0.45)" strokeWidth="0.8" />
          <circle cx="94" cy="12" r="2" fill="#2CC27E" />
          <circle cx="94" cy="17.5" r="2" fill="#4DA3E8" />
          <circle cx="101" cy="14" r="1.8" fill="#4DA3E8" />
          {/* Blade 2 */}
          <rect x="4" y="28" width="104" height="20" rx="2.5" fill="#122229" stroke="#4DA3E8" strokeWidth="1.5" />
          <rect x="11" y="33" width="38" height="10" rx="1" fill="#0d1b22" />
          <line x1="15" y1="36.5" x2="43" y2="36.5" stroke="#4DA3E8" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="15" y1="40" x2="33" y2="40" stroke="#2CC27E" strokeWidth="1.5" strokeLinecap="round" />
          {/* Mini graph badge */}
          <rect x="54" y="33" width="31" height="10" rx="1" fill="#0d1b22" />
          <rect x="57" y="38" width="3.5" height="4" fill="#4DA3E8" />
          <rect x="63" y="36" width="3.5" height="6" fill="#2CC27E" />
          <rect x="69" y="35" width="3.5" height="7" fill="#4DA3E8" />
          <rect x="75" y="34" width="3.5" height="8" fill="#2CC27E" />
          <circle cx="94" cy="38" r="2.2" fill="#2CC27E" />
          <circle cx="101" cy="38" r="1.8" fill="#E5A93C" />
        </g>
      );

    case 'sywit-db':
      // 3-tier cylindrical PostgreSQL storage vault
      return (
        <g transform={`translate(${cx - 42}, ${cy - 24})`}>
          {/* Bottom platter */}
          <path d="M 10 34 V 42 A 32 7 0 0 0 74 42 V 34 Z" fill="#122623" stroke="#2CC27E" strokeWidth="1.4" />
          <circle cx="62" cy="41" r="1.8" fill="#2CC27E" />
          {/* Middle platter */}
          <path d="M 10 22 V 30 A 32 7 0 0 0 74 30 V 22 Z" fill="#162e2a" stroke="#2CC27E" strokeWidth="1.4" />
          <circle cx="62" cy="29" r="1.8" fill="#2CC27E" />
          {/* Top platter */}
          <path d="M 10 10 V 18 A 32 7 0 0 0 74 18 V 10 Z" fill="#1b3933" stroke="#2CC27E" strokeWidth="1.4" />
          <ellipse cx="42" cy="10" rx="32" ry="7" fill="#20473f" stroke="#2CC27E" strokeWidth="1.6" />
          {/* Table rows highlight */}
          <line x1="20" y1="20" x2="40" y2="20" stroke="#7de8b7" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="20" y1="32" x2="46" y2="32" stroke="#7de8b7" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="62" cy="17" r="1.8" fill="#2CC27E" />
        </g>
      );

    case 'azure-cloud':
      // Cloud datacenter with Blob file cabinet + managed DB cylinder
      return (
        <g transform={`translate(${cx - 48}, ${cy - 25})`}>
          <path
            d="M 18 44 H 78 C 89 44 95 36 91 26 C 88 18 79 15 72 17 C 68 5 50 0 38 9 C 28 5 16 12 16 22 C 6 24 4 44 18 44 Z"
            fill="#14293a"
            stroke="#4DA3E8"
            strokeWidth="1.7"
          />
          {/* Mini Blob file icons */}
          <rect x="26" y="23" width="16" height="15" rx="2" fill="#1d3c56" stroke="#8ec7f5" strokeWidth="1.1" />
          <line x1="29" y1="27" x2="39" y2="27" stroke="#8ec7f5" strokeWidth="1.2" />
          <line x1="29" y1="31" x2="39" y2="31" stroke="#8ec7f5" strokeWidth="1.2" />
          <line x1="29" y1="35" x2="35" y2="35" stroke="#2CC27E" strokeWidth="1.2" />
          {/* Mini managed DB */}
          <path d="M 52 25 V 36 A 10 3 0 0 0 72 36 V 25 Z" fill="#183649" stroke="#2CC27E" strokeWidth="1.2" />
          <ellipse cx="62" cy="25" rx="10" ry="3" fill="#204a61" stroke="#2CC27E" strokeWidth="1.2" />
        </g>
      );

    default:
      return null;
  }
}
