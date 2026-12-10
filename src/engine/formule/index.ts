/**
 * Formules de calcul des questions « calcul » (prise en charge, reste à charge…).
 *
 * Grammaire volontairement réduite (aucun eval) :
 *   expression := terme (('+' | '-') terme)*
 *   terme      := facteur (('*' | '/') facteur)*
 *   facteur    := nombre | variable | reg:<id> | fonction '(' args ')' | '(' expression ')' | '-' facteur
 *   fonctions  : min(a, b, …), max(a, b, …), arrondi(x) (2 décimales) ou arrondi(x, n)
 *
 * Les valeurs réglementaires sont lues dans reglementaire.json (« reg:<id> », jamais un chiffre
 * en dur) ; les données du cas viennent des « variables » de la question.
 * Séparer le signe moins par des espaces : « reg:a - 2 » (un tiret colle à un identifiant).
 */

export interface ContexteFormule {
  variables: Readonly<Record<string, number>>
  reg: ReadonlyMap<string, { valeur: number }>
}

type Jeton =
  | { t: 'nombre'; v: number }
  | { t: 'var'; v: string }
  | { t: 'reg'; v: string }
  | { t: 'op'; v: '+' | '-' | '*' | '/' }
  | { t: '(' }
  | { t: ')' }
  | { t: ',' }

export class ErreurFormule extends Error {}

function decouper(source: string): Jeton[] {
  const jetons: Jeton[] = []
  let i = 0
  while (i < source.length) {
    const c = source[i] as string
    if (/\s/.test(c)) {
      i++
    } else if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(source[i + 1] ?? ''))) {
      const m = /^\d+(\.\d+)?|^\.\d+/.exec(source.slice(i))
      if (!m) throw new ErreurFormule(`Nombre invalide à la position ${i}`)
      jetons.push({ t: 'nombre', v: Number(m[0]) })
      i += m[0].length
    } else if (source.startsWith('reg:', i)) {
      const m = /^[a-z0-9]+(?:[.-][a-z0-9]+)*/.exec(source.slice(i + 4))
      if (!m)
        throw new ErreurFormule(`Identifiant réglementaire manquant après « reg: » (position ${i})`)
      jetons.push({ t: 'reg', v: m[0] })
      i += 4 + m[0].length
    } else if (/[a-zA-Z_]/.test(c)) {
      const m = /^[a-zA-Z_][a-zA-Z0-9_]*/.exec(source.slice(i)) as RegExpExecArray
      jetons.push({ t: 'var', v: m[0] })
      i += m[0].length
    } else if (c === '+' || c === '-' || c === '*' || c === '/') {
      jetons.push({ t: 'op', v: c })
      i++
    } else if (c === '(' || c === ')' || c === ',') {
      jetons.push({ t: c })
      i++
    } else {
      throw new ErreurFormule(`Caractère inattendu « ${c} » (position ${i})`)
    }
  }
  return jetons
}

const FONCTIONS: Record<string, (args: number[]) => number> = {
  min: (a) => {
    if (a.length < 1) throw new ErreurFormule('min() attend au moins un argument')
    return Math.min(...a)
  },
  max: (a) => {
    if (a.length < 1) throw new ErreurFormule('max() attend au moins un argument')
    return Math.max(...a)
  },
  arrondi: (a) => {
    const [x, n = 2] = a
    if (x === undefined || a.length > 2)
      throw new ErreurFormule('arrondi() attend 1 ou 2 arguments')
    const f = 10 ** n
    return Math.round((x + Number.EPSILON) * f) / f
  },
}

/** Évalue une formule ; lève ErreurFormule si elle est invalide ou cite une valeur inconnue. */
export function evaluer(formule: string, ctx: ContexteFormule): number {
  const jetons = decouper(formule)
  let pos = 0
  const voir = () => jetons[pos]
  const prendre = () => jetons[pos++]

  const expression = (): number => {
    let v = terme()
    for (let j = voir(); j?.t === 'op' && (j.v === '+' || j.v === '-'); j = voir()) {
      prendre()
      v = j.v === '+' ? v + terme() : v - terme()
    }
    return v
  }
  const terme = (): number => {
    let v = facteur()
    for (let j = voir(); j?.t === 'op' && (j.v === '*' || j.v === '/'); j = voir()) {
      prendre()
      const d = facteur()
      if (j.v === '/' && d === 0) throw new ErreurFormule('Division par zéro')
      v = j.v === '*' ? v * d : v / d
    }
    return v
  }
  const facteur = (): number => {
    const j = prendre()
    if (!j) throw new ErreurFormule('Formule incomplète')
    switch (j.t) {
      case 'nombre':
        return j.v
      case 'reg': {
        const r = ctx.reg.get(j.v)
        if (!r) throw new ErreurFormule(`Valeur réglementaire inconnue : reg:${j.v}`)
        return r.valeur
      }
      case 'var': {
        if (voir()?.t === '(') {
          const f = FONCTIONS[j.v]
          if (!f) throw new ErreurFormule(`Fonction inconnue : ${j.v}()`)
          prendre()
          const args: number[] = []
          if (voir()?.t !== ')') {
            args.push(expression())
            while (voir()?.t === ',') {
              prendre()
              args.push(expression())
            }
          }
          if (prendre()?.t !== ')')
            throw new ErreurFormule(`Parenthèse fermante manquante après ${j.v}(…)`)
          return f(args)
        }
        const v = ctx.variables[j.v]
        if (v === undefined) throw new ErreurFormule(`Variable inconnue : ${j.v}`)
        return v
      }
      case 'op':
        if (j.v === '-') return -facteur()
        if (j.v === '+') return facteur()
        throw new ErreurFormule(`Opérateur « ${j.v} » inattendu`)
      case '(': {
        const v = expression()
        if (prendre()?.t !== ')') throw new ErreurFormule('Parenthèse fermante manquante')
        return v
      }
      default:
        throw new ErreurFormule(`« ${j.t} » inattendu`)
    }
  }

  const resultat = expression()
  if (pos < jetons.length) throw new ErreurFormule('Éléments en trop à la fin de la formule')
  if (!Number.isFinite(resultat)) throw new ErreurFormule('Résultat non fini')
  return resultat
}

/** Compare une réponse saisie au résultat attendu, avec tolérance. */
export function reponseCorrecte(saisie: number, attendu: number, tolerance = 0.01): boolean {
  return Math.abs(saisie - attendu) <= tolerance + 1e-9
}

/** Lit un nombre saisi à la française (« 12,50 », « 12.5 », « 1 234,5 € »). */
export function lireNombre(saisie: string): number | null {
  const propre = saisie.replace(/[\s\u00a0\u202f€%]/g, '').replace(',', '.')
  if (!/^-?\d+(\.\d+)?$/.test(propre)) return null
  return Number(propre)
}
