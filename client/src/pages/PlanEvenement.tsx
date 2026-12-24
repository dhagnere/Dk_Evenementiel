import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { PlanPleinEcran } from '../components/PlanTerrain';

/** Plan de terrain d'un événement, en plein écran ; « Fermer » revient à la page d'où l'on vient. */
export default function PlanEvenement() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { key } = useLocation();
  // Ouverte par un lien direct, la page n'a pas de précédente dans l'application.
  const fermer = () => (key === 'default' ? navigate(id!.startsWith('test:') ? '/projets/tests' : id!.startsWith('projet:') ? `/projets/${id!.slice(7)}?onglet=plan` : `/evenement/${id}`, { replace: true }) : navigate(-1));
  return <PlanPleinEcran evenementId={id!} fermer={fermer} />;
}
