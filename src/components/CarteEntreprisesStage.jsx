'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  setDoc,
  serverTimestamp,
  orderBy,
  query,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/AuthContext';
import 'leaflet/dist/leaflet.css';

const SECTEURS_OPTIONS = [
  'Industrie', 'Automobile', 'Aéronautique', 'BTP', 'Informatique',
  'Électronique', 'Robotique', 'Médical', 'Énergie', 'Autre',
];

const FORM_INITIAL = {
  nom: '', adresse: '', secteur: SECTEURS_OPTIONS[0], secteurAutre: '',
  contact: '', telephone: '', email: '', siteWeb: '', tuteur: '', commentaires: '',
  lat: null, lng: null,
};

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export default function CarteEntreprisesStage() {
  const { userData } = useAuth();
  const isProf = userData?.role === 'PROF' || userData?.role === 'ADMIN';

  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markersLayer = useRef(null);
  const leafletRef = useRef(null);

  const [carteChargee, setCarteChargee] = useState(false);
  const [entreprises, setEntreprises] = useState([]);
  const [chargement, setChargement] = useState(true);

  // Modal ajout/édition
  const [modalFormOuvert, setModalFormOuvert] = useState(false);
  const [entrepriseEnEdition, setEntrepriseEnEdition] = useState(null);
  const [retourGestion, setRetourGestion] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [geocodage, setGeocodage] = useState(false);
  const [erreurGeo, setErreurGeo] = useState('');
  const [form, setForm] = useState(FORM_INITIAL);

  // Modal gestion
  const [modalGestionOuvert, setModalGestionOuvert] = useState(false);
  const [rechercheGestion, setRechercheGestion] = useState('');
  const [filtreSecteurGestion, setFiltreSecteurGestion] = useState('Tous');
  const [confirmSuppressionId, setConfirmSuppressionId] = useState(null);
  const [suppressionEnCours, setSuppressionEnCours] = useState(false);

  // Temps réel Firestore
  useEffect(() => {
    const q = query(collection(db, 'entreprisesStage'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setEntreprises(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setChargement(false);
      },
      (err) => {
        console.error(err);
        setChargement(false);
      }
    );
    return () => unsub();
  }, []);

  // Compteur public (statistique affichée sur la page publique /stages, sans données sensibles)
  // Auto-réparateur : se recalcule à chaque changement de la liste, corrige aussi l'historique.
  useEffect(() => {
    if (!isProf || chargement) return;
    setDoc(
      doc(db, 'statsPubliques', 'stages'),
      { nombreEntreprises: entreprises.length, updatedAt: serverTimestamp() },
      { merge: true }
    ).catch((err) => console.error('Erreur mise à jour statsPubliques :', err));
  }, [entreprises, isProf, chargement]);

  // Init carte Leaflet (client uniquement)
  useEffect(() => {
    if (mapInstance.current || !mapRef.current) return;
    let cancelled = false;

    import('leaflet').then((L) => {
      if (cancelled) return;
      leafletRef.current = L;

      const icon = L.icon({
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
      });
      L.Marker.prototype.options.icon = icon;

      const map = L.map(mapRef.current, {
        center: [46.6, 2.4],
        zoom: 5,
        scrollWheelZoom: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      markersLayer.current = L.layerGroup().addTo(map);
      mapInstance.current = map;

      setTimeout(() => map.invalidateSize(), 200);
      setCarteChargee(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Mise à jour marqueurs
  useEffect(() => {
    const L = leafletRef.current;
    if (!carteChargee || !L || !mapInstance.current || !markersLayer.current) return;

    markersLayer.current.clearLayers();
    const pts = [];

    entreprises.forEach((e) => {
      if (typeof e.lat !== 'number' || typeof e.lng !== 'number') return;
      pts.push([e.lat, e.lng]);

      const popupHtml = `
        <div style="min-width:220px;font-family:inherit">
          <div style="font-weight:600;font-size:14px;margin-bottom:4px;color:#0d1117">${escapeHtml(e.nom)}</div>
          <div style="font-size:12px;color:#57606a;margin-bottom:6px">${escapeHtml(e.secteur || '')}</div>
          <div style="font-size:12px;color:#24292f;margin-bottom:4px">📍 ${escapeHtml(e.adresse || '')}</div>
          ${e.tuteur ? `<div style="font-size:12px;color:#24292f;margin-bottom:4px">👤 Tuteur : ${escapeHtml(e.tuteur)}</div>` : ''}
          ${e.contact ? `<div style="font-size:12px;color:#24292f;margin-bottom:4px">🙋 Contact : ${escapeHtml(e.contact)}</div>` : ''}
          ${e.telephone ? `<div style="font-size:12px;color:#24292f;margin-bottom:4px">📞 ${escapeHtml(e.telephone)}</div>` : ''}
          ${e.email ? `<div style="font-size:12px;color:#24292f;margin-bottom:4px">✉️ ${escapeHtml(e.email)}</div>` : ''}
          ${e.siteWeb ? `<div style="font-size:12px;margin-bottom:4px"><a href="${escapeHtml(e.siteWeb)}" target="_blank" rel="noopener noreferrer" style="color:#00b4d8">🔗 Site web</a></div>` : ''}
          ${e.commentaires ? `<div style="font-size:12px;color:#57606a;margin-top:6px;font-style:italic">${escapeHtml(e.commentaires)}</div>` : ''}
        </div>
      `;

      L.marker([e.lat, e.lng]).bindPopup(popupHtml).addTo(markersLayer.current);
    });

    if (pts.length > 0) {
      const bounds = L.latLngBounds(pts);
      mapInstance.current.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
    }
  }, [entreprises, carteChargee]);

  const updateForm = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const resetForm = () => {
    setForm(FORM_INITIAL);
    setErreurGeo('');
  };

  // ── Ouverture des modals ──
  const ouvrirAjout = () => {
    setEntrepriseEnEdition(null);
    resetForm();
    setRetourGestion(false);
    setModalFormOuvert(true);
  };

  const ouvrirEdition = (entreprise) => {
    setEntrepriseEnEdition(entreprise);

    const secteurConnu = SECTEURS_OPTIONS.includes(entreprise.secteur);

    setForm({
      nom: entreprise.nom || '',
      adresse: entreprise.adresse || '',
      secteur: secteurConnu ? entreprise.secteur : 'Autre',
      secteurAutre: secteurConnu ? '' : (entreprise.secteur || ''),
      contact: entreprise.contact || '',
      telephone: entreprise.telephone || '',
      email: entreprise.email || '',
      siteWeb: entreprise.siteWeb || '',
      tuteur: entreprise.tuteur || '',
      commentaires: entreprise.commentaires || '',
      lat: typeof entreprise.lat === 'number' ? entreprise.lat : null,
      lng: typeof entreprise.lng === 'number' ? entreprise.lng : null,
    });
    setErreurGeo('');
    setModalGestionOuvert(false);
    setRetourGestion(true);
    setModalFormOuvert(true);
  };

  const fermerModalForm = () => {
    setModalFormOuvert(false);
    setEntrepriseEnEdition(null);
    resetForm();
    if (retourGestion) {
      setModalGestionOuvert(true);
      setRetourGestion(false);
    }
  };

  const geocoderAdresse = async () => {
    if (!form.adresse.trim()) return;
    setGeocodage(true);
    setErreurGeo('');
    try {
      const res = await fetch(`/api/geocode?adresse=${encodeURIComponent(form.adresse)}`);
      const data = await res.json();
      if (data?.lat && data?.lng) {
        updateForm('lat', data.lat);
        updateForm('lng', data.lng);
      } else {
        setErreurGeo("Adresse introuvable, vérifiez l'orthographe.");
      }
    } catch {
      setErreurGeo('Erreur lors de la géolocalisation.');
    } finally {
      setGeocodage(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nom.trim() || !form.adresse.trim()) return;

    const secteurFinal =
      form.secteur === 'Autre'
        ? (form.secteurAutre.trim() || 'Autre')
        : form.secteur;

    setEnvoi(true);
    setErreurGeo('');
    try {
      let { lat, lng } = form;

      if (lat == null || lng == null) {
        const res = await fetch(`/api/geocode?adresse=${encodeURIComponent(form.adresse)}`);
        const data = await res.json();
        if (data?.lat && data?.lng) {
          lat = data.lat;
          lng = data.lng;
        }
      }

      if (lat == null || lng == null) {
        setErreurGeo('Impossible de géolocaliser cette adresse. Vérifiez-la ou cliquez sur "Localiser".');
        setEnvoi(false);
        return;
      }

      const payload = {
        nom: form.nom.trim(),
        adresse: form.adresse.trim(),
        secteur: secteurFinal,
        contact: form.contact.trim(),
        telephone: form.telephone.trim(),
        email: form.email.trim(),
        siteWeb: form.siteWeb.trim(),
        tuteur: form.tuteur.trim(),
        commentaires: form.commentaires.trim(),
        lat,
        lng,
      };

      if (entrepriseEnEdition) {
        await updateDoc(doc(db, 'entreprisesStage', entrepriseEnEdition.id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, 'entreprisesStage'), {
          ...payload,
          profId: userData?.uid || null,
          profNom: `${userData?.prenom || ''} ${userData?.nom || ''}`.trim(),
          createdAt: serverTimestamp(),
        });
      }

      fermerModalForm();
    } catch (err) {
      console.error(err);
      setErreurGeo("Erreur lors de l'enregistrement.");
    } finally {
      setEnvoi(false);
    }
  };

  const handleSupprimer = async (id) => {
    setSuppressionEnCours(true);
    try {
      await deleteDoc(doc(db, 'entreprisesStage', id));
      setConfirmSuppressionId(null);
    } catch (err) {
      console.error(err);
    } finally {
      setSuppressionEnCours(false);
    }
  };

  const entreprisesFiltrees = useMemo(() => {
    const rechercheLower = rechercheGestion.trim().toLowerCase();
    return entreprises.filter((e) => {
      const matchSecteur = filtreSecteurGestion === 'Tous' || e.secteur === filtreSecteurGestion;
      const matchRecherche =
        !rechercheLower ||
        e.nom?.toLowerCase().includes(rechercheLower) ||
        e.adresse?.toLowerCase().includes(rechercheLower) ||
        e.tuteur?.toLowerCase().includes(rechercheLower);
      return matchSecteur && matchRecherche;
    });
  }, [entreprises, rechercheGestion, filtreSecteurGestion]);

  return (
    <section className="max-w-6xl mx-auto px-6 md:px-10 py-16 md:py-20">
      <div className="flex items-center justify-between flex-wrap gap-4 mb-8">
        <div>
          <p className="text-xs text-[#00b4d8] uppercase tracking-widest mb-3">Réseau partenaire</p>
          <h2 className="text-2xl md:text-3xl font-bold mb-2">Carte des entreprises de stage</h2>
          <p className="text-[#8b949e] text-sm max-w-xl">
            Découvrez les entreprises ayant déjà accueilli des étudiants du BTS CPI Doisneau.
          </p>
        </div>
        {isProf && (
          <div className="flex gap-3 flex-wrap">
            <button
              onClick={() => setModalGestionOuvert(true)}
              className="bg-[#0d1117] border border-[#21262d] text-[#e6edf3] font-medium text-sm px-5 py-2.5 rounded-lg hover:border-[#00b4d8]/40 transition-colors whitespace-nowrap"
            >
              ⚙️ Gérer les entreprises
            </button>
            <button
              onClick={ouvrirAjout}
              className="bg-[#00b4d8] text-[#0d1117] font-semibold text-sm px-5 py-2.5 rounded-lg hover:bg-[#0099bb] transition-colors whitespace-nowrap"
            >
              + Ajouter une entreprise
            </button>
          </div>
        )}
      </div>

      <div className="bg-[#161b22] border border-[#21262d] rounded-2xl overflow-hidden">
        <div ref={mapRef} className="w-full h-[420px] md:h-[520px]" />
      </div>

      <div className="flex items-center justify-between mt-4 text-xs text-[#8b949e]">
        <span>
          {chargement
            ? 'Chargement...'
            : `${entreprises.length} entreprise${entreprises.length > 1 ? 's' : ''} référencée${entreprises.length > 1 ? 's' : ''}`}
        </span>
        <span>Cliquez sur une épingle pour voir les détails</span>
      </div>

      {/* ══════════ MODAL GESTION — PROF/ADMIN ══════════ */}
      {modalGestionOuvert && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#161b22] border border-[#21262d] rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#21262d] sticky top-0 bg-[#161b22] z-10">
              <h3 className="text-base font-semibold text-[#e6edf3]">Gérer les entreprises</h3>
              <button
                onClick={() => setModalGestionOuvert(false)}
                className="text-[#8b949e] hover:text-[#e6edf3] text-xl leading-none"
              >
                ×
              </button>
            </div>

            <div className="p-6">
              <div className="flex flex-col sm:flex-row gap-3 mb-5">
                <input
                  value={rechercheGestion}
                  onChange={(e) => setRechercheGestion(e.target.value)}
                  placeholder="Rechercher par nom, adresse, tuteur..."
                  className="flex-1 bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2.5 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                />
                <select
                  value={filtreSecteurGestion}
                  onChange={(e) => setFiltreSecteurGestion(e.target.value)}
                  className="bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2.5 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8] sm:w-56"
                >
                  <option value="Tous">Tous les secteurs</option>
                  {SECTEURS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <p className="text-xs text-[#8b949e] mb-3">
                {entreprisesFiltrees.length} résultat{entreprisesFiltrees.length > 1 ? 's' : ''}
              </p>

              <div className="overflow-x-auto border border-[#21262d] rounded-xl">
                <table className="w-full text-sm min-w-[640px]">
                  <thead>
                    <tr className="bg-[#0d1117] text-[#8b949e] text-xs uppercase tracking-wide">
                      <th className="text-left px-4 py-3 font-medium">Nom</th>
                      <th className="text-left px-4 py-3 font-medium">Secteur</th>
                      <th className="text-left px-4 py-3 font-medium">Adresse</th>
                      <th className="text-left px-4 py-3 font-medium">Tuteur</th>
                      <th className="text-right px-4 py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entreprisesFiltrees.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center py-10 text-[#8b949e] text-sm">
                          Aucune entreprise ne correspond à votre recherche.
                        </td>
                      </tr>
                    ) : (
                      entreprisesFiltrees.map((e) => (
                        <tr key={e.id} className="border-t border-[#21262d] hover:bg-[#0d1117]/50 transition-colors">
                          <td className="px-4 py-3 text-[#e6edf3] font-medium">{e.nom}</td>
                          <td className="px-4 py-3 text-[#8b949e]">{e.secteur}</td>
                          <td className="px-4 py-3 text-[#8b949e] max-w-[200px] truncate" title={e.adresse}>
                            {e.adresse}
                          </td>
                          <td className="px-4 py-3 text-[#8b949e]">{e.tuteur || '—'}</td>
                          <td className="px-4 py-3">
                            {confirmSuppressionId === e.id ? (
                              <div className="flex items-center justify-end gap-2">
                                <span className="text-xs text-red-400">Supprimer ?</span>
                                <button
                                  onClick={() => handleSupprimer(e.id)}
                                  disabled={suppressionEnCours}
                                  className="text-xs bg-red-500/10 text-red-400 border border-red-500/30 px-2.5 py-1 rounded-md hover:bg-red-500/20 transition-colors disabled:opacity-50"
                                >
                                  {suppressionEnCours ? '...' : 'Oui'}
                                </button>
                                <button
                                  onClick={() => setConfirmSuppressionId(null)}
                                  className="text-xs border border-[#21262d] text-[#8b949e] px-2.5 py-1 rounded-md hover:border-[#8b949e] transition-colors"
                                >
                                  Non
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => ouvrirEdition(e)}
                                  className="text-xs bg-[#0d1117] border border-[#21262d] text-[#8b949e] hover:text-[#00b4d8] hover:border-[#00b4d8]/40 px-2.5 py-1.5 rounded-md transition-colors"
                                  title="Modifier"
                                >
                                  ✏️
                                </button>
                                <button
                                  onClick={() => setConfirmSuppressionId(e.id)}
                                  className="text-xs bg-[#0d1117] border border-[#21262d] text-[#8b949e] hover:text-red-400 hover:border-red-500/40 px-2.5 py-1.5 rounded-md transition-colors"
                                  title="Supprimer"
                                >
                                  🗑️
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════ MODAL AJOUT / ÉDITION — PROF/ADMIN ══════════ */}
      {modalFormOuvert && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#161b22] border border-[#21262d] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#21262d] sticky top-0 bg-[#161b22] z-10">
              <h3 className="text-base font-semibold text-[#e6edf3]">
                {entrepriseEnEdition ? "Modifier l'entreprise" : 'Ajouter une entreprise'}
              </h3>
              <button
                onClick={fermerModalForm}
                className="text-[#8b949e] hover:text-[#e6edf3] text-xl leading-none"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
              <div>
                <label className="text-xs text-[#8b949e] block mb-1.5">Nom de l'entreprise *</label>
                <input
                  required
                  value={form.nom}
                  onChange={(e) => updateForm('nom', e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                  placeholder="Ex : Dassault Systèmes"
                />
              </div>

              <div>
                <label className="text-xs text-[#8b949e] block mb-1.5">Adresse complète *</label>
                <div className="flex gap-2">
                  <input
                    required
                    value={form.adresse}
                    onChange={(e) => {
                      updateForm('adresse', e.target.value);
                      updateForm('lat', null);
                      updateForm('lng', null);
                    }}
                    className="flex-1 bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                    placeholder="10 rue de Paris, 91100 Corbeil-Essonnes"
                  />
                  <button
                    type="button"
                    onClick={geocoderAdresse}
                    disabled={geocodage || !form.adresse.trim()}
                    className="bg-[#0d1117] border border-[#21262d] text-[#8b949e] hover:text-[#00b4d8] hover:border-[#00b4d8]/40 text-xs px-3 rounded-lg transition-colors disabled:opacity-40 whitespace-nowrap"
                  >
                    {geocodage ? '...' : '📍 Localiser'}
                  </button>
                </div>
                {form.lat != null && form.lng != null && (
                  <p className="text-xs text-green-400 mt-1.5">✓ Position trouvée</p>
                )}
                {erreurGeo && <p className="text-xs text-red-400 mt-1.5">{erreurGeo}</p>}
              </div>

              <div>
                <label className="text-xs text-[#8b949e] block mb-1.5">Secteur d'activité</label>
                <select
                  value={form.secteur}
                  onChange={(e) => updateForm('secteur', e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                >
                  {SECTEURS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>

                {form.secteur === 'Autre' && (
                  <input
                    value={form.secteurAutre}
                    onChange={(e) => updateForm('secteurAutre', e.target.value)}
                    placeholder="Précisez le domaine d'activité (ex : Impression 3D, Cybersécurité...)"
                    className="w-full mt-2 bg-[#0d1117] border border-[#00b4d8]/40 rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                    autoFocus
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-[#8b949e] block mb-1.5">Nom du tuteur</label>
                  <input
                    value={form.tuteur}
                    onChange={(e) => updateForm('tuteur', e.target.value)}
                    className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                  />
                </div>
                <div>
                  <label className="text-xs text-[#8b949e] block mb-1.5">Contact</label>
                  <input
                    value={form.contact}
                    onChange={(e) => updateForm('contact', e.target.value)}
                    className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-[#8b949e] block mb-1.5">Téléphone</label>
                  <input
                    value={form.telephone}
                    onChange={(e) => updateForm('telephone', e.target.value)}
                    className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                  />
                </div>
                <div>
                  <label className="text-xs text-[#8b949e] block mb-1.5">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => updateForm('email', e.target.value)}
                    className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-[#8b949e] block mb-1.5">Site web</label>
                <input
                  value={form.siteWeb}
                  onChange={(e) => updateForm('siteWeb', e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                  placeholder="https://..."
                />
              </div>

              <div>
                <label className="text-xs text-[#8b949e] block mb-1.5">Commentaires</label>
                <textarea
                  value={form.commentaires}
                  onChange={(e) => updateForm('commentaires', e.target.value)}
                  rows={3}
                  className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8] resize-none"
                  placeholder="Ambiance, conseils, points de vigilance..."
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={fermerModalForm}
                  className="flex-1 border border-[#21262d] text-[#8b949e] text-sm py-2.5 rounded-lg hover:border-[#8b949e] transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={envoi}
                  className="flex-1 bg-[#00b4d8] text-[#0d1117] font-semibold text-sm py-2.5 rounded-lg hover:bg-[#0099bb] transition-colors disabled:opacity-50"
                >
                  {envoi ? 'Enregistrement...' : entrepriseEnEdition ? 'Mettre à jour' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}