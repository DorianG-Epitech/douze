export function AbstractMark({ id, className = "h-8 w-8" }: { id: string; className?: string }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      {id === "cercle" && <circle cx="16" cy="16" r="8" {...common} />}
      {id === "carre" && <rect x="8" y="8" width="16" height="16" rx="1.5" {...common} />}
      {id === "triangle" && <path d="M16 7 L26 25 H6 Z" {...common} />}
      {id === "vague" && <path d="M5 18c3-6 6-6 9 0s6 6 9 0 6-6 4 0" {...common} />}
      {id === "etoile" && <path d="M16 6l2.4 6.6H25l-5.4 4 2 6.6L16 19.8 10.4 23l2-6.6L7 12.6h6.6Z" {...common} />}
      {id === "lune" && <path d="M20 8a8 8 0 1 0 4 14 7 7 0 1 1-4-14Z" {...common} />}
      {id === "oeil" && <><ellipse cx="16" cy="16" rx="10" ry="6" {...common} /><circle cx="16" cy="16" r="2.2" fill="currentColor" /></>}
      {id === "cle" && <><circle cx="12" cy="14" r="4" {...common} /><path d="M15.5 16.5 L24 24 M20 21 l3-1 M22 23 l2 2" {...common} /></>}
      {id === "flamme" && <path d="M16 6c4 5 8 7 8 13a8 8 0 0 1-16 0c0-4 3-6 4-9 1 3 2 4 4 4 0-3 0-6 0-8Z" {...common} />}
      {id === "goutte" && <path d="M16 6c5 7 8 10 8 14a8 8 0 0 1-16 0c0-4 3-7 8-14Z" {...common} />}
      {id === "montagne" && <path d="M4 25 L13 10 L18 18 L21 14 L28 25Z" {...common} />}
      {id === "chemin" && <path d="M8 26 C12 18 12 14 8 6 M16 26 C16 16 22 14 24 6 M14 16 H22" {...common} />}
      {id === "coeur" && <path d="M16 26s-8-5-10-10 2-8 6-6 4 4 4 4 0-6 4-4 8 1 6 6-10 10-10 10Z" {...common} />}
      {id === "eclair" && <path d="M18 5 L10 18 h6 l-2 9 10-14 h-6Z" {...common} />}
      {id === "spirale" && <path d="M16 16c2 0 3 2 2 4s-4 2-6 0-2-7 3-8 8 3 8 8-6 8-11 6" {...common} />}
      {id === "points" && (
        <g fill="currentColor">
          <circle cx="10" cy="12" r="1.6" />
          <circle cx="16" cy="12" r="1.6" />
          <circle cx="22" cy="12" r="1.6" />
          <circle cx="13" cy="19" r="1.6" />
          <circle cx="19" cy="19" r="1.6" />
        </g>
      )}
    </svg>
  );
}

export function ObjectIcon({ id, className = "h-6 w-6" }: { id: string; className?: string }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      {id === "ancre" && <path d="M16 6v16 M12 10h8 M10 22a6 6 0 0 0 12 0 M16 22v4" {...p} />}
      {id === "cle" && <><circle cx="12" cy="14" r="4" {...p} /><path d="M15 17l9 7 M20 21l3-1" {...p} /></>}
      {id === "lune" && <path d="M20 7a9 9 0 1 0 5 15 8 8 0 1 1-5-15Z" {...p} />}
      {id === "etoile" && <path d="M16 5l2.6 7H26l-6 4.4 2.2 7L16 19.8 9.8 23.4 12 16.4 6 12h7.4Z" {...p} />}
      {id === "flamme" && <path d="M16 5c4 6 9 8 9 14a9 9 0 0 1-18 0c0-5 3-7 5-10 1 3 2 4 4 4V5Z" {...p} />}
      {id === "goutte" && <path d="M16 5c6 8 9 11 9 15a9 9 0 0 1-18 0c0-4 3-7 9-15Z" {...p} />}
      {id === "montagne" && <path d="M3 26 L13 9 l6 9 4-5 8 13Z" {...p} />}
      {id === "oeil" && <><path d="M4 16s4-7 12-7 12 7 12 7-4 7-12 7S4 16 4 16Z" {...p} /><circle cx="16" cy="16" r="2.4" fill="currentColor" /></>}
      {id === "livre" && <path d="M7 8h8a4 4 0 0 1 4 4v12H11a4 4 0 0 0-4 4V8Z M16 12h9v16h-9" {...p} />}
      {id === "cloche" && <path d="M16 6v2 M10 24h12 M12 14a4 4 0 0 1 8 0c2 4 3 6 4 8H8c1-2 2-4 4-8Z" {...p} />}
      {id === "coquillage" && <path d="M8 22c6-12 12-12 16 0 M12 20c2-5 6-6 8 0 M16 12v8" {...p} />}
      {id === "boussole" && <><circle cx="16" cy="16" r="9" {...p} /><path d="M16 10l2 6-6 2 4-8Z" {...p} /></>}
      {id === "couronne" && <path d="M6 22 L8 12 l4 5 4-8 4 8 4-5 2 10Z" {...p} />}
      {id === "feuille" && <path d="M8 24 C10 12 18 8 26 8 C24 18 16 24 8 24Z M12 20 C16 16 20 12 24 10" {...p} />}
      {id === "eclair" && <path d="M18 4 L9 18 h7 l-2 10 12-15 h-7Z" {...p} />}
      {id === "tasse" && <path d="M9 12 h12 v6 a6 6 0 0 1-12 0Z M21 14 h3 a3 3 0 0 1 0 6 h-3 M10 26 h12" {...p} />}
      {id === "masque" && <><path d="M6 14c2-6 18-6 20 0 0 8-4 12-10 12S6 22 6 14Z" {...p} /><circle cx="12" cy="15" r="1.3" fill="currentColor" /><circle cx="20" cy="15" r="1.3" fill="currentColor" /></>}
      {id === "poisson" && <path d="M6 16c6-6 12-6 16 0-4 6-10 6-16 0Z M22 16 l5-4 v8Z M12 16 h.1" {...p} />}
      {id === "soleil" && <><circle cx="16" cy="16" r="5" {...p} /><path d="M16 4v3 M16 25v3 M4 16h3 M25 16h3 M7 7l2 2 M23 23l2 2 M25 7l-2 2 M9 23l-2 2" {...p} /></>}
      {id === "pont" && <path d="M4 22 h24 M6 22 V16 M26 22 V16 M6 16 h20 M8 16 a8 8 0 0 1 16 0" {...p} />}
    </svg>
  );
}

export function SoundMark({ id, className = "h-8 w-10" }: { id: string; className?: string }) {
  const bar = (x: number, h: number, w = 3) => (
    <rect key={x} x={x} y={16 - h / 2} width={w} height={h} rx="1.2" fill="currentColor" />
  );
  return (
    <svg viewBox="0 0 36 32" className={className} aria-hidden>
      {id === "silence" && <path d="M6 16h24" stroke="currentColor" strokeDasharray="2 4" strokeWidth="2" />}
      {id === "court" && bar(16, 10, 4)}
      {id === "long" && bar(8, 8, 20)}
      {id === "grave" && <rect x="12" y="10" width="10" height="12" rx="2" fill="currentColor" />}
      {id === "tenue" && <rect x="6" y="11" width="24" height="10" rx="2" fill="currentColor" />}
      {id === "rafale" && (
        <>
          {bar(8, 8, 3)}
          {bar(16, 14, 3)}
          {bar(24, 8, 3)}
        </>
      )}
    </svg>
  );
}
