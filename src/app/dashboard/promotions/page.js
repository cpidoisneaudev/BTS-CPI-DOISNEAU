'use client';

// Page « Nos promotions » (comptes connectés) : photo de classe et résultats de chaque promotion.
// Les données sont saisies par l'admin dans /admin/promotions (collection Firestore « promotions »).

import { useEffect, useMemo, useState } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/AuthContext';
import {
  IconChevronLeft, IconChevronRight, IconSchool, IconUsers, IconCalculator, IconAward, IconArrowRight, IconPhoto,
} from '@tabler/icons-react';
import { POURSUITE, APRES, calculer, pct } from '@/lib/promotions';

const nombre = (v) => (v === undefined || v === null || v === '' ? null : Number(v));
const fr = (v) => String(v).replace('.', ',');

function Anneau({ valeurs }) {
  // Graphique en anneau en SVG : une portion d'arc par catégorie
  const r = 70, c = 2 * Math.PI * r;
  const total = APRES.reduce((s, a) => s + (valeurs[a.cle] || 0), 0) || 1;
  const etudes = valeurs.etudes || 0;
  // Début de chaque portion = somme des portions précédentes
  const parts = APRES.map((a) => ((valeurs[a.cle] || 0) / total) * c);
  const debuts = parts.map((_, i) => parts.slice(0, i).reduce((s, x) => s + x, 0));
  return (
    <svg viewBox="0 0 200 200" className="w-44 h-44 shrink-0" role="img" aria-label={`${etudes} % de poursuite d'études`}>
      <circle cx="100" cy="100" r={r} fill="none" stroke="#e8eef4" strokeWidth="26" />
      {APRES.map((a, i) => (
        <circle key={a.cle} cx="100" cy="100" r={r} fill="none" stroke={a.couleur} strokeWidth="26"
          strokeDasharray={`${parts[i]} ${c - parts[i]}`} strokeDashoffset={-debuts[i]} transform="rotate(-90 100 100)" />
      ))}
      <text x="100" y="98" textAnchor="middle" className="fill-cpi-navy font-display" fontSize="30" fontWeight="900">{etudes} %</text>
      <text x="100" y="120" textAnchor="middle" className="fill-cpi-ink" fontSize="12">Poursuite</text>
      <text x="100" y="135" textAnchor="middle" className="fill-cpi-ink" fontSize="12">d&apos;études</text>
    </svg>
  );
}

export default function PromotionsPage() {
  const { user } = useAuth();
  const [promos, setPromos] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [annee, setAnnee] = useState(null);

  useEffect(() => {
    if (!user) return;
    getDocs(collection(db, 'promotions'))
      .then((snap) => {
        const liste = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => b.annee - a.annee);
        setPromos(liste);
        setAnnee(liste[0]?.annee ?? null);
      })
      .catch((e) => console.error(e))
      .finally(() => setChargement(false));
  }, [user]);

  const index = promos.findIndex((p) => p.annee === annee);
  const p = promos[index];
  // Les nombres saisis par l'admin ; les pourcentages sont calculés (voir src/lib/promotions.js)
  const c = useMemo(() => calculer(p), [p]);
  const poursuite = c.poursuite;
  const apresPct = useMemo(() => Object.fromEntries(APRES.map((x) => [x.cle, pct(c.apres[x.cle], c.diplomes)])), [c]);

  // Barres à l'échelle de la plus grande valeur (comme la maquette), pour qu'elles restent lisibles
  const maxPoursuite = Math.max(...Object.values(poursuite), 1);

  if (chargement) {
    return <div className="min-h-[60vh] flex items-center justify-center text-cpi-ink text-sm">Chargement…</div>;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-8 md:py-10">
      {/* En-tête + choix de la promotion (les plus récentes d'abord : « précédent » = plus ancienne) */}
      <div className="flex flex-col md:flex-row md:items-end gap-4 justify-between mb-6">
        <div>
          <h1 className="font-display font-black text-3xl md:text-4xl text-cpi-navy">Nos promotions</h1>
          <p className="text-cpi-ink mt-1">Retrouvez les promotions du BTS CPI, leurs résultats et leurs parcours.</p>
        </div>
        {promos.length > 0 && (
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Promotion précédente" disabled={index >= promos.length - 1}
              onClick={() => setAnnee(promos[index + 1].annee)}
              className="w-10 h-10 rounded-lg border border-cpi-border bg-white flex items-center justify-center text-cpi-navy hover:border-cpi-teal disabled:opacity-40">
              <IconChevronLeft size={18} />
            </button>
            <select value={annee ?? ''} onChange={(e) => setAnnee(Number(e.target.value))} aria-label="Choisir une promotion"
              className="h-10 min-w-48 rounded-lg border border-cpi-border bg-white px-3 font-semibold text-cpi-navy">
              {promos.map((x) => <option key={x.id} value={x.annee}>Promotion {x.annee}</option>)}
            </select>
            <button type="button" aria-label="Promotion suivante" disabled={index <= 0}
              onClick={() => setAnnee(promos[index - 1].annee)}
              className="w-10 h-10 rounded-lg border border-cpi-border bg-white flex items-center justify-center text-cpi-navy hover:border-cpi-teal disabled:opacity-40">
              <IconChevronRight size={18} />
            </button>
          </div>
        )}
      </div>

      {!p ? (
        <div className="bg-white border border-cpi-border rounded-2xl p-10 text-center text-cpi-ink">
          Aucune promotion n&apos;a encore été publiée.
        </div>
      ) : (
        <>
          {/* Photo + taux de réussite */}
          <section className="grid lg:grid-cols-[1fr_360px] rounded-2xl overflow-hidden shadow-sm bg-cpi-navy">
            <div className="relative aspect-[16/8] lg:aspect-auto lg:min-h-[300px] bg-cpi-band">
              {p.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.photoUrl} alt={`Photo de la promotion ${p.annee}`} className="absolute inset-0 w-full h-full object-cover" />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-white/60"><IconPhoto size={48} /></div>
              )}
            </div>
            <div className="text-white p-7 md:p-8 flex flex-col">
              <h2 className="font-display font-black text-3xl md:text-4xl">Promotion {p.annee}</h2>
              <p className="text-white/80 mt-1">BTS CPI · {p.debut || p.annee - 2}–{p.annee}</p>
              <div className="h-px bg-white/25 my-5" />
              {c.taux !== null && (
                <>
                  <p className="font-display font-black text-5xl md:text-6xl">{fr(c.taux)} %</p>
                  <p className="text-white/85 mt-1">Taux de réussite · {c.diplomes} diplômés sur {c.effectif}</p>
                </>
              )}
              {p.photoUrl && (
                <a href={p.photoUrl} target="_blank" rel="noopener noreferrer" className="mt-auto pt-6 underline underline-offset-4 hover:text-[#8fd3e3] w-fit">
                  Voir la photo
                </a>
              )}
            </div>
          </section>

          {/* Chiffres clés */}
          <section className="mt-5 bg-white border border-cpi-border rounded-2xl p-6 grid sm:grid-cols-2 lg:grid-cols-5 gap-6 items-center">
            <h3 className="font-display font-bold text-xl text-cpi-navy">Résultats de la promotion</h3>
            {[
              { icon: IconUsers, label: 'Effectif', val: c.effectif || null, cls: 'bg-[#eef0f8] text-[#3f4a8a]' },
              { icon: IconSchool, label: 'Diplômés', val: c.effectif ? c.diplomes : null, cls: 'bg-[#e4f1f8] text-cpi-teal' },
              { icon: IconCalculator, label: 'Moyenne générale', val: nombre(p.moyenne) !== null ? `${fr(p.moyenne)}/20` : null, cls: 'bg-[#e3f4ec] text-[#1f6b4f]' },
              { icon: IconAward, label: 'Meilleure moyenne', val: nombre(p.meilleureMoyenne) !== null ? `${fr(p.meilleureMoyenne)}/20` : null, cls: 'bg-[#e4ecf8] text-[#2c5a94]' },
            ].map(({ icon: Icon, label, val, cls }) => (
              <div key={label} className="flex items-center gap-4 lg:border-l lg:border-cpi-border lg:pl-6">
                <span className={`w-12 h-12 rounded-xl flex items-center justify-center ${cls}`}><Icon size={24} /></span>
                <div>
                  <p className="text-sm text-cpi-ink">{label}</p>
                  <p className="font-display font-bold text-2xl text-cpi-navy">{val ?? '—'}</p>
                </div>
              </div>
            ))}
          </section>

          <div className="mt-5 grid lg:grid-cols-2 gap-5">
            {/* Poursuite d'études : barres */}
            <section className="bg-white border border-cpi-border rounded-2xl p-6">
              <h3 className="font-display font-bold text-xl text-cpi-navy">Poursuite d&apos;études</h3>
              <p className="text-sm text-cpi-ink mt-1 mb-5">Répartition des <b>{c.etudes}</b> diplômés qui poursuivent des études.</p>
              <div className="flex flex-col gap-4">
                {POURSUITE.map((x) => (
                  <div key={x.cle} className="grid grid-cols-[130px_1fr_auto] sm:grid-cols-[160px_1fr_auto] items-center gap-3">
                    <span className="text-sm text-cpi-navy">{x.label}</span>
                    <div className="h-5 rounded bg-[#edf2f7] overflow-hidden">
                      <div className="h-full rounded" style={{ width: `${(poursuite[x.cle] / maxPoursuite) * 100}%`, backgroundColor: x.couleur }} />
                    </div>
                    <span className="text-sm text-cpi-navy text-right whitespace-nowrap"><b>{poursuite[x.cle]}</b> · {pct(poursuite[x.cle], c.etudes)} %</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Après le BTS : anneau */}
            <section className="bg-white border border-cpi-border rounded-2xl p-6">
              <h3 className="font-display font-bold text-xl text-cpi-navy">Après le BTS</h3>
              <p className="text-sm text-cpi-ink mt-1 mb-4">Situation des <b>{c.diplomes}</b> diplômés à l&apos;issue de la formation.</p>
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <Anneau valeurs={apresPct} />
                <ul className="flex flex-col gap-3">
                  {APRES.map((x) => (
                    <li key={x.cle} className="flex items-start gap-3 text-cpi-navy">
                      <span className="w-4 h-4 rounded mt-0.5 shrink-0" style={{ backgroundColor: x.couleur }} />
                      <span>
                        {x.label}
                        <span className="block text-sm text-cpi-ink whitespace-nowrap"><b className="text-cpi-navy">{c.apres[x.cle]}</b> diplômés · <b className="text-cpi-navy">{apresPct[x.cle]} %</b></span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>

          {index < promos.length - 1 && (
            <div className="mt-5 text-right">
              <button type="button" onClick={() => setAnnee(promos[index + 1].annee)}
                className="inline-flex items-center gap-1.5 text-cpi-teal font-semibold hover:underline">
                Voir la promotion précédente <IconArrowRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
