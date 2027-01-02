'use client';

// Vue « Progression » de Mes enseignements : une ligne par semaine (la plus récente en haut),
// colonnes Cours / TD / TP / Évaluations, bande de couleur par séquence, vacances grisées.
// Sur téléphone : une carte par semaine.

import { useMemo } from 'react';
import { IconLock, IconPlayerPlay } from '@tabler/icons-react';
import { COLONNES, construireProgression } from '@/lib/progression';

const SEPT_JOURS = 7 * 86400;
const PROTEGES = ['examen', 'devoir', 'corrige'];

function Document({ c, teinte, ouvrir, estNouveau }) {
  return (
    <div className="flex items-start gap-2 my-1">
      <span className="text-[0.68rem] font-bold px-1.5 py-0.5 rounded-md whitespace-nowrap mt-px"
        style={{ color: PROTEGES.includes(c.doc.type) && c.doc.type !== 'corrige' ? '#9a3b2c' : teinte[0], background: PROTEGES.includes(c.doc.type) && c.doc.type !== 'corrige' ? '#fbe7e4' : teinte[1] }}>
        {c.code}
      </span>
      <span className="leading-snug">
        <button type="button" onClick={() => ouvrir(c.doc)} className="text-left font-semibold text-cpi-navy hover:text-cpi-teal hover:underline underline-offset-2">
          {c.doc.titre}
        </button>
        {(c.doc.protege || c.doc.driveProtege) && <IconLock size={13} className="inline ml-1 -mt-0.5 text-[#9a3b2c]" aria-label="Document protégé" />}
        {c.doc.sourceType === 'youtube' && <span className="ml-1.5 inline-flex items-center gap-0.5 text-[0.68rem] font-bold text-[#c4302b]"><IconPlayerPlay size={11} />vidéo</span>}
        {estNouveau(c.doc) && <span className="ml-1.5 align-middle text-[0.58rem] font-extrabold tracking-wide bg-[#6f63d0] text-white px-1.5 py-0.5 rounded">NOUVEAU</span>}
        {c.corriges.map((k) => (
          <button key={k.id} type="button" onClick={() => ouvrir(k)}
            className="ml-1.5 align-middle text-[0.68rem] font-semibold text-cpi-teal border border-[#bfe0e8] bg-[#eef8fb] rounded px-1.5 hover:bg-[#dff1f6]">
            corrigé
          </button>
        ))}
      </span>
    </div>
  );
}

function Case({ liste, ...props }) {
  return liste.length
    ? liste.map((c) => <Document key={c.doc.id} c={c} {...props} />)
    : <span className="text-[#b3c0cc]">—</span>;
}


export default function VueProgression({ docs, ouvrir, maintenant }) {
  const { lignes } = useMemo(() => construireProgression(docs), [docs]);
  const estNouveau = (d) => d.dateCreation?.seconds && maintenant - d.dateCreation.seconds < SEPT_JOURS;

  return (
    <>
      {/* Ordinateur et tablette : tableau */}
      <div className="hidden md:block overflow-x-auto border-t border-cpi-border">
        <table className="w-full text-[0.84rem] border-separate border-spacing-0">
          <thead>
            <tr className="bg-[#f4f7fa] text-left text-[0.68rem] uppercase tracking-wider text-cpi-ink/80">
              <th className="px-4 py-3 font-semibold w-36 border-b border-cpi-border">Semaine</th>
              <th className="px-3 py-3 font-semibold w-28 border-b border-cpi-border">Séquence</th>
              {COLONNES.map((c) => <th key={c.cle} className="px-4 py-3 font-semibold border-b border-cpi-border">{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {lignes.map((l, i) => l.genre === 'vacances' ? (
              <tr key={`v${i}`}>
                <td className="px-4 py-2.5 border-b border-cpi-border font-semibold text-cpi-ink/70 whitespace-nowrap bg-[repeating-linear-gradient(135deg,#f1f4f8_0_8px,#e9eef3_8px_16px)]">{l.libelle}</td>
                <td colSpan={2 + COLONNES.length - 1} className="px-4 py-2.5 border-b border-cpi-border text-center italic text-cpi-ink/70 bg-[repeating-linear-gradient(135deg,#f1f4f8_0_8px,#e9eef3_8px_16px)]">{l.nom}</td>
              </tr>
            ) : (
              <tr key={l.lundi} className={l.courante ? 'bg-[#fffbea]' : ''}>
                <td className="px-4 py-3 align-top border-b border-cpi-border whitespace-nowrap">
                  <p className="font-bold text-cpi-navy">{l.libelle}</p>
                  <p className="text-[0.72rem] text-cpi-ink/70 mt-0.5">Semaine {l.numero}</p>
                  {l.courante && <span className="inline-block mt-1.5 text-[0.65rem] font-bold text-[#8a6d00] bg-[#ffe9a3] rounded-full px-2 py-px">Cette semaine</span>}
                </td>
                {l.rang === 0 && (
                  <td rowSpan={l.taille} className="px-2 py-3 align-top border-b border-cpi-border text-center"
                    style={{ background: l.teinte[1], borderLeft: `4px solid ${l.teinte[0]}` }}>
                    <p className="text-[0.72rem] font-extrabold leading-tight break-words" style={{ color: l.teinte[0] }}>{l.seq}</p>
                  </td>
                )}
                {COLONNES.map((c) => (
                  <td key={c.cle} className="px-4 py-2.5 align-top border-b border-l border-[#eef2f6] border-b-cpi-border">
                    <Case liste={l.cases[c.cle]} teinte={l.teinte} ouvrir={ouvrir} estNouveau={estNouveau} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Téléphone : une carte par semaine */}
      <div className="md:hidden border-t border-cpi-border p-3 flex flex-col gap-3">
        {lignes.map((l, i) => l.genre === 'vacances' ? (
          <p key={`v${i}`} className="text-center text-xs italic text-cpi-ink/70 rounded-xl py-2 bg-[repeating-linear-gradient(135deg,#f1f4f8_0_8px,#e9eef3_8px_16px)]">
            {l.nom} · {l.libelle}
          </p>
        ) : (
          <div key={l.lundi} className={`rounded-xl border border-cpi-border overflow-hidden ${l.courante ? 'bg-[#fffbea]' : 'bg-white'}`}
            style={{ borderLeft: `4px solid ${l.teinte[0]}` }}>
            <div className="flex items-center justify-between gap-2 px-3 py-2" style={{ background: l.teinte[1] }}>
              <p className="font-bold text-cpi-navy text-sm">{l.libelle} <span className="font-normal text-xs text-cpi-ink/70">· S{l.numero}</span></p>
              <p className="text-[0.68rem] font-extrabold truncate" style={{ color: l.teinte[0] }}>{l.seq}</p>
            </div>
            <div className="px-3 py-2 text-[0.84rem]">
              {COLONNES.filter((c) => l.cases[c.cle].length).map((c) => (
                <div key={c.cle} className="py-1">
                  <p className="text-[0.66rem] uppercase tracking-wider font-semibold text-cpi-ink/70">{c.label}</p>
                  <Case liste={l.cases[c.cle]} teinte={l.teinte} ouvrir={ouvrir} estNouveau={estNouveau} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
