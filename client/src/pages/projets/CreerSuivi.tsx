import { useEffect, useState } from 'react';
import dayjs, { type Dayjs } from 'dayjs';
import { Button, Card, DatePicker, Drawer, Grid, Input, InputNumber, Space, Typography } from 'antd';
import { api } from '../../api';
import { lancer } from '../../lib/actionStock';
import { formatLong, useReferentiels, useSimulation } from '../../lib/projets';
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
 * Crée le suivi d'un événement depuis le calendrier opérationnel. Un projet est créé et son rétroplanning généré ; ses étapes prennent
 * aussitôt place au calendrier opérationnel, et là seulement. Un événement qui y figure déjà est ouvert, jamais doublé.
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
  const [titre, setTitre] = useState('');
  const [dates, setDates] = useState<[Dayjs | null, Dayjs | null]>([null, null]);
  const [lieu, setLieu] = useState('');
  const [jauge, setJauge] = useState<number | null>(null);
  const [criteres, setCriteres] = useState<string[]>([]);
  const [envoi, setEnvoi] = useState(false);

  // Formulaire vierge à chaque ouverture ; partir d'une case du calendrier propose sa date.
  useEffect(() => {
    if (!ouvert) return;
    setTitre('');
    setDates([jour ? dayjs(jour) : null, null]);
    setLieu('');
    setJauge(null);
    setCriteres([]);
  }, [ouvert, jour]);

  const dateJour = dates[0]?.format('YYYY-MM-DD') ?? null;
  const simulation = useSimulation(ouvert ? dateJour : null, jauge, criteres);
  const pret = !!dateJour && !!titre.trim();

  const creer = async () => {
    if (!dateJour) return;
    setEnvoi(true);
    try {
      let projetId: string | undefined;
      const appel = api
        .post<{ ok: boolean; message: string; projet?: { _id: string } }>('/projets', {
          titre,
          dateJour,
          dateFin: dates[1] && !dates[1].isSame(dates[0], 'day') ? dates[1].format('YYYY-MM-DD') : null,
          lieu,
          jauge,
          criteres,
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
