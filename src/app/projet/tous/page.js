// Ancienne liste « tous les projets » : remplacée par la galerie de /dashboard/projet (bouton « Voir tous »).
import { redirect } from 'next/navigation';

export default function AnciensTousProjets() {
  redirect('/dashboard/projet?tous=1');
}
