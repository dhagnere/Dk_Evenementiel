import { useEffect, useState } from 'react';
import dayjs, { type Dayjs } from 'dayjs';
import { Alert, Button, Card, Checkbox, DatePicker, Drawer, Grid, Input, InputNumber, Segmented, Space, Typography } from 'antd';
import { api } from '../../api';
import { SelecteurEvenement } from '../../components/SelecteurEvenement';
import { lancer } from '../../lib/actionStock';
import { formatLong, useReferentiels, useSimulation } from '../../lib/projets';
import type { ResumeEvenementCalendrier } from '../../types';
import { ApercuSimulation, CaracteristiquesEvenement } from './Caracteristiques';

const { Text } = Typography;

function Champ({ libelle, children }: { libelle: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: '#595959', marginBottom: 4 }}>{libelle}</div>
      {children}
    </div>
  );
}

/**
 * Crée le suivi d'un événement depuis le calendrier opérationnel : soit pour un événement choisi dans
 * le calendrier général, soit pour un nouvel événement. Dans les deux cas, un projet est créé et son
 * rétroplanning généré ; ses étapes prennent aussitôt place au calendrier opérationnel.
 */
export function CreerSuivi({
  ouvert,
  jour,
  onFerme,
  onCree,
}: {
  ouvert: boolean;
  /** Jour J proposé pour un nouvel événement (AAAA-MM-JJ), quand on part d'une case du calendrier. */
  jour: string | null;
  onFerme: () => void;
  onCree: (projetId: string, dateJour: string) => void;
}) {
  const ref = useReferentiels();
  const mobile = !Grid.useBreakpoint().md;
  const [origine, setOrigine] = useState<'calendrier' | 'nouveau'>('calendrier');
  const [evenement, setEvenement] = useState<ResumeEvenementCalendrier | null>(null);
  const [titre, setTitre] = useState('');
  const [dates, setDates] = useState<[Dayjs | null, Dayjs | null]>([null, null]);
  const [lieu, setLieu] = useState('');
  const [inscrire, setInscrire] = useState(true);
  const [jauge, setJauge] = useState<number | null>(null);
  const [criteres, setCriteres] = useState<string[]>([]);
  const [envoi, setEnvoi] = useState(false);

  // Formulaire vierge à chaque ouverture ; partir d'une case du calendrier propose un nouvel événement à cette date.
  useEffect(() => {
    if (!ouvert) return;
    setOrigine(jour ? 'nouveau' : 'calendrier');
    setEvenement(null);
    setTitre('');
    setDates([jour ? dayjs(jour) : null, null]);
    setLieu('');
    setInscrire(true);
    setJauge(null);
    setCriteres([]);
  }, [ouvert, jour]);

  const depuisCalendrier = origine === 'calendrier';
  const dateJour = depuisCalendrier
    ? evenement?.dateDeDebut
      ? dayjs(evenement.dateDeDebut).format('YYYY-MM-DD')
      : null
    : (dates[0]?.format('YYYY-MM-DD') ?? null);
  const simulation = useSimulation(ouvert ? dateJour : null, jauge, criteres);
  const pret = !!dateJour && (depuisCalendrier ? !!evenement : !!titre.trim());

  const creer = async () => {
    if (!dateJour) return;
    setEnvoi(true);
    try {
      let projetId: string | undefined;
      const appel = depuisCalendrier
        ? api
            .post<{ ok: boolean; message: string; projetId?: string }>(`/liaisons/evenement/${evenement!._id}/projet`, { jauge, criteres })
            .then((r) => ((projetId = r.projetId), r))
        : api
            .post<{ ok: boolean; message: string; projet?: { _id: string } }>('/projets', {
              titre,
              dateJour,
              dateFin: dates[1] && !dates[1].isSame(dates[0], 'day') ? dates[1].format('YYYY-MM-DD') : null,
              lieu,
              jauge,
              criteres,
              inscrireCalendrier: inscrire,
            })
            .then((r) => ((projetId = r.projet?._id), r));
      if ((await lancer(appel)) && projetId) onCree(projetId, dateJour);
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <Drawer
      title="Créer un suivi"
      open={ouvert}
      onClose={onFerme}
      width={mobile ? '100%' : 640}
      extra={
        <Space>
          <Button onClick={onFerme}>Annuler</Button>
          <Button type="primary" loading={envoi} disabled={!pret} onClick={creer}>
            Créer le suivi
          </Button>
        </Space>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Segmented
          block
          value={origine}
          onChange={(v) => setOrigine(v as typeof origine)}
          options={[
            { value: 'calendrier', label: 'Événement du calendrier' },
            { value: 'nouveau', label: 'Nouvel événement' },
          ]}
        />

        {depuisCalendrier ? (
          <Champ libelle="Événement à suivre">
            <SelecteurEvenement valeur={evenement?._id ?? null} onChange={(_, e) => setEvenement(e)} />
            {evenement && !dateJour && (
              <Alert style={{ marginTop: 8 }} type="warning" showIcon message="Cet événement n'a pas de date au calendrier : renseignez-la avant de créer son suivi." />
            )}
          </Champ>
        ) : (
          <>
            <Champ libelle="Intitulé">
              <Input value={titre} onChange={(e) => setTitre(e.target.value)} aria-label="Intitulé" placeholder="Ex. Fête de la musique, quartier de Malo" />
            </Champ>
            <Champ libelle="Jour J (et fin si plusieurs jours)">
              <DatePicker.RangePicker
                format="DD/MM/YYYY"
                allowEmpty={[false, true]}
                value={dates}
                onChange={(v) => setDates([v?.[0] ?? null, v?.[1] ?? null])}
                style={{ width: '100%' }}
              />
            </Champ>
            <Champ libelle="Lieu">
              <Input value={lieu} onChange={(e) => setLieu(e.target.value)} aria-label="Lieu" />
            </Champ>
            <Checkbox checked={inscrire} onChange={(e) => setInscrire(e.target.checked)}>
              Inscrire aussi au calendrier général (statut « À valider »)
            </Checkbox>
          </>
        )}

        <Champ libelle="Jauge prévisionnelle">
          <InputNumber min={0} value={jauge} onChange={(v) => setJauge(v === null ? null : Number(v))} style={{ width: '100%' }} aria-label="Jauge prévisionnelle" />
        </Champ>
        {ref && (
          <Champ libelle="L'événement comprend…">
            <CaracteristiquesEvenement referentiel={ref.referentiel} criteres={criteres} onChange={setCriteres} />
          </Champ>
        )}
        {simulation && ref && (
          <Card size="small" style={{ background: '#fafafa' }}>
            {simulation.restant < ref.delaiInscriptionJours && (
              <Text type="warning" style={{ display: 'block', marginBottom: 8 }}>
                Jour J le {formatLong(dateJour)}, dans {simulation.restant} jours : le délai des 6 mois n'est pas tenu. Les étapes déjà passées
                apparaîtront en retard.
              </Text>
            )}
            <ApercuSimulation simulation={simulation} referentiel={ref.referentiel} />
          </Card>
        )}
      </div>
    </Drawer>
  );
}
