const paths = {
  settings: 'M12 8.7a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6ZM10.3 3h3.4l.5 2.6 1.7 1 2.5-.9 1.7 2.9-2 1.8v2l2 1.8-1.7 2.9-2.5-.9-1.7 1-.5 2.6h-3.4l-.5-2.6-1.7-1-2.5.9-1.7-2.9 2-1.8v-2l-2-1.8 1.7-2.9 2.5.9 1.7-1Z',
  car: 'M3 14v-3l3-1 2-4h7l3 4 3 1v3M3 14v2h2M21 14v2h-2M9 16h6M7 14a2 2 0 1 1 0 4 2 2 0 0 1 0-4ZM17 14a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z',
  report: 'M4 4h16v12h-9l-5 4v-4H4ZM12 7v4M12 13.500h.01',
  leftPanel:'M3 4H21V20H3ZM9 4V20M6 7V17',
  rightPanel:'M3 4H21V20H3ZM15 4V20M18 7V17',
  new: 'M12 5v14M5 12h14',
  save: 'M4 3h12l5 5v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM8 3v6h8V3M7 21v-8h10v8',
  screen: 'M4 4h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM12 17v4M8 21h8',
  expand: 'M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6',
  restore: 'M10 4v6H4M20 10h-6V4M14 20v-6h6M4 14h6v6',
  filter: 'M3 5h18l-7 8v5l-4 2v-7Z',
  eye: 'M2 12c2.8-4 6.1-6 10-6s7.2 2 10 6c-2.8 4-6.1 6-10 6s-7.2-2-10-6Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  gamepad: 'M7 6h10q4 0 5 7t-1 6q-2 1-5-4H8q-3 5-5 4t-1-6q1-7 5-7ZM7 9v4M5 11h4M16 10h.01M18 12h.01',
  phone: 'M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1ZM10.500 18.500h3',
  edit: 'M4 20l1-4L16 5l3 3L8 19ZM14 7l3 3',
  layout: 'M3 4h18v16H3ZM9 4v16M9 12h12',
  close: 'M6 6l12 12M18 6L6 18',
  pi: 'M2 8q1-3 4-3h16M9 5Q9 17 6 20M16 5v12q0 5 5 2',
  pi4: 'M3 5h18v14H3ZM6 8h1M9 8h1M12 8h1M15 8h1M8 12h5v4H8ZM17 11h4M17 15h4',
  play: 'M5 3 21 12 5 21Z',
  stop: 'M5 5H19V19H5Z',
  step: 'M4 14C0 7 4 1 8 3c3 2 1 6 2 10Zm1 3 5-1c2 6-4 8-5 1ZM14 9c1-5 0-8 4-8s5 5 2 9Zm0 3 5 1c-1 6-7 5-5-1Z',
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
}

export function Icon({ name }: { name: keyof typeof paths }) {
  const solid = ['play', 'stop', 'step', 'pause'].includes(name)
  return <svg className="toolbarIcon" aria-hidden="true" width="14" height="14" viewBox="0 0 24 24"
    fill={solid ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={solid ? 0.6 : 1.5}
    strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>
}
