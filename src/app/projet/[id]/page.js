// Ancienne adresse publique d'une fiche projet : la fiche est désormais dans l'espace privé.
import { redirect } from 'next/navigation';

export default async function AncienneFicheProjet({ params }) {
  const { id } = await params;
  redirect(`/dashboard/projet/fiche/${id}`);
}
