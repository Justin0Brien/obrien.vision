import { ArrowUpRight, Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { describeMaterial } from '../lib/art'
import type { MaterialMatch } from '../lib/art'
import { matchLabel } from '../lib/colour'

export default function MaterialCard({ match, index, onCopy }: { match: MaterialMatch; index: number; onCopy: (text: string) => Promise<boolean> }) {
  const [copied, setCopied] = useState(false)
  return <article className={`pencil-card material-card ${index === 0 ? 'best-match' : ''}`}>
    <div className="pencil-card-heading"><span>{match.brand}<i> / </i>{match.range}</span><span className={`match-status ${match.distance < 8 ? 'close' : ''}`} title={`CIEDE2000 ΔE ${match.distance.toFixed(1)}. Lower is closer.`}>{matchLabel(match.distance)}</span></div>
    <div className="pencil-card-main">
      <div className="pencil-swatch" style={{ backgroundColor: match.hex }}><span className="swatch-grain" /></div>
      <div className="pencil-name"><h3>{match.name}</h3><span>{match.codeType === 'catalogue' ? 'Community reference' : match.code}{' · '}ΔE {match.distance.toFixed(1)}</span></div>
      <button className="pencil-copy" aria-label={`Copy ${match.range} ${match.code} ${match.name}`} title="Copy colour name and code" onClick={async () => {
        if (await onCopy(describeMaterial(match))) { setCopied(true); setTimeout(() => setCopied(false), 1800) }
      }}>{copied ? <Check size={16} /> : <Copy size={15} />}</button>
    </div>
    {(match.pigments?.length || match.opacity || match.lightfastness) && <div className="material-properties">
      {match.pigments?.length ? <span title={match.pigments.length === 1 ? 'Single-pigment paint' : 'Multi-pigment paint'}>{match.pigments.join(' · ')}<small>{match.pigments.length === 1 ? 'Single pigment' : 'Multiple pigments'}</small></span> : null}
      {match.opacity && <span>{match.opacity}</span>}{match.lightfastness && <span>{match.lightfastness}</span>}
    </div>}
    {index === 0 && <span className="best-match-caption">Your closest starting point <ArrowUpRight size={12} /></span>}
  </article>
}
