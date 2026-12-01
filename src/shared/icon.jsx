const paths = {
  spark: ["M12 2c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10Z", "M19 3v4m-2-2h4"],
  menu: ["M4 6h16M4 12h16M4 18h16"],
  pulse: ["M2 12h5l2.5-6 4.3 12 2.5-6H22"],
  book: ["M12 6v15m0-15C9 3 5 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-3-1-7-1-10 2Z"],
  heart: ["M20.8 8.6c0 5.3-8.8 10.4-8.8 10.4S3.2 13.9 3.2 8.6A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.8 1.6Z"],
  clinic: ["M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m-4 4v6m-3-3h6"],
  users: ["M3 21v-3a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v3m1-16a3 3 0 0 1 0 6m2 3a4 4 0 0 1 3 4v3"],
  pill: ["M5 12l7-7a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7-7Zm3-3 7 7"],
  clipboard: ["M4 5h5m6 0h5v16H4V5m5-2h6v4H9zm0 9h6m-6 4h4"],
  lock: ["M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"],
  arrow: ["M20 12H4m6 6-6-6 6-6"],
  diagonal: ["M17 17 7 7m0 9V7h9"],
  logout: ["M11 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5m-1-8h11m-4-4 4 4-4 4"],
  eye: ["M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"],
};

export function Icon({ name, className = "" }) {
  return (
    <svg className={`icon ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]?.map((d) => <path key={d} d={d} />)}
      {name === "grid" && [[3, 3], [14, 3], [3, 14], [14, 14]].map(([x, y]) =>
        <rect key={`${x}-${y}`} x={x} y={y} width="7" height="7" rx="1.5" />)}
      {name === "clinic" && <rect x="3" y="7" width="18" height="14" rx="3" />}
      {name === "lock" && <rect x="5" y="10" width="14" height="11" rx="2" />}
      {name === "users" && <circle cx="9" cy="8" r="3" />}
      {name === "eye" && <circle cx="12" cy="12" r="2.5" />}
    </svg>
  );
}
