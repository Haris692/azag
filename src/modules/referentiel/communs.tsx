import type { Competence } from '@/schemas/referentiel'
import { Badge } from '@/ui/Badge'

export function BadgesEvaluation({ c }: { c: Competence }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {c.evaluationRE.msp && <Badge ton="marque">Mise en situation</Badge>}
      {c.evaluationRE.entretienTechnique && <Badge ton="info">Entretien technique</Badge>}
      {c.type === 'transversale' && <Badge>Transversale</Badge>}
    </span>
  )
}
