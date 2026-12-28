// Raspberry Pi 4 above the breadboard. The header is drawn by the board, it fills the upper part.
export function PiArt() {
  const usb = (y: number, fill: string, label: string) => <g>
    <rect x="452" y={y} width="42" height="30" rx="2" fill="#c3ced4" stroke="#687985" />
    <rect x="484" y={y + 4} width="10" height="22" fill={fill} />
    <text x="468" y={y + 19} fontSize="8" textAnchor="middle" fill="#28394a">{label}</text>
  </g>
  return <g>
    <rect x="28" y="12" width="444" height="124" rx="9" fill="#08745e" stroke="#085a49" strokeWidth="2" />
    <rect x="48" y="26" width="404" height="40" rx="2" fill="#1c2833" />
    {[[37, 21], [37, 127], [444, 127]].map(([x, y]) => <circle key={x + '-' + y} cx={x} cy={y} r="4" fill="#f3f5f7" stroke="#d7bb75" strokeWidth="2" />)}
    <rect x="150" y="87" width="42" height="42" rx="3" fill="#c6d4d7" stroke="#8fa1a9" />
    <text x="171" y="111" fontSize="8" textAnchor="middle" fill="#28394a">BCM2711</text>
    <rect x="204" y="90" width="34" height="36" rx="2" fill="#123131" />
    <text x="221" y="111" fontSize="8" textAnchor="middle" fill="white">RAM</text>
    <rect x="252" y="86" width="12" height="44" rx="1.5" fill="#efe9dc" stroke="#a49c88" />
    <path d="M255 89v38" stroke="#2c3238" strokeWidth="3" />
    <text x="246" y="108" fontSize="6" textAnchor="middle" fill="#fff" transform="rotate(-90 246 108)">CAMERA</text>
    <text x="334" y="113" fontSize="15" fontWeight="bold" textAnchor="middle" fill="#fff">Raspberry Pi 4</text>
    <rect x="62" y="124" width="24" height="14" rx="4" fill="#bbc9cf" stroke="#687985" />
    <text x="74" y="119" fontSize="8" textAnchor="middle" fill="#fff">USB-C</text>
    <rect x="98" y="126" width="16" height="12" rx="2" fill="#bbc9cf" stroke="#687985" />
    {usb(22, '#2f77bd', 'USB')}{usb(58, '#27313b', 'USB')}{usb(94, '#e0b43c', 'LAN')}
  </g>
}
