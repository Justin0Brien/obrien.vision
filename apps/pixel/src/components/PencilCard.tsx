import { ArrowUpRight, Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { matchLabel, SERIES } from '../lib/colour'
import type { Match } from '../lib/colour'

export default function PencilCard({ match, index, onCopy }: { match: Match; index: number; onCopy: (text: string) => Promise<boolean> }) {
  const [copied, setCopied] = useState(false)
  const info = SERIES[match.series]
  return <article className={`pencil-card ${index === 0 ? 'best-match' : ''}`}>
    <div className="pencil-card-heading"><span>{info.brand}<i> / </i>{info.name}</span><span className={`match-status ${match.distance < 8 ? 'close' : ''}`} title={`CIEDE2000 colour difference: ${match.distance.toFixed(1)}. Lower is closer.`}><i />{matchLabel(match.distance)}</span></div>
    <div className="pencil-card-main">
      <div className="pencil-swatch" style={{ backgroundColor: match.hex }}><span className="swatch-grain" /></div>
      <div className="pencil-name"><h3>{match.name}</h3><span>No. {match.code}{match.source === 'digital-reference' && <span title="Approximate digital reference for a new 2026 colour"> · New colour</span>}</span></div>
      <button className="pencil-copy" aria-label={`Copy ${info.name} ${match.code} ${match.name}`} title="Copy pencil name and number" onClick={async () => {
        if (await onCopy(`${info.brand} ${info.name} — ${match.code} ${match.name}`)) { setCopied(true); setTimeout(() => setCopied(false), 1800) }
      }}>{copied ? <Check size={16} /> : <Copy size={15} />}</button>
    </div>
    <div className="pencil-illustration" style={{ '--pencil-colour': match.hex } as React.CSSProperties} aria-hidden="true"><span className="pencil-tip" /><span className="pencil-wood" /><span className="pencil-body"><span>{info.name.toUpperCase()}<i>{match.code}</i></span></span><span className="pencil-end" /></div>
    {index === 0 && <span className="best-match-caption">Your closest starting point <ArrowUpRight size={12} /></span>}
  </article>
}
