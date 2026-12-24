import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import type { Map as CarteLeaflet, Marker as Repere } from 'leaflet';
import { Icon } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { Button, Grid, Segmented, Select, Typography } from 'antd';
import { chargerEditeur, VueVille3D } from '../components/PlanTerrain';
import { comparerNoms } from '../lib/libelles';

const DUNKERQUE: [number, number] = [51.0362, 2.3771];
const ICONE = new Icon({ iconUrl: markerIcon, iconRetinaUrl: markerIcon2x, shadowUrl: markerShadow, iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41] });

/** Fonds de l'IGN, les mêmes que ceux des plans de terrain. */
const tuiles = (couche: string, format: string) =>
  `https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${couche}&STYLE=normal&FORMAT=image/${format}&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}`;
const FONDS = {
  photo: tuiles('ORTHOIMAGERY.ORTHOPHOTOS', 'jpeg'),
  plan: tuiles('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', 'png'),
};
type Fond = keyof typeof FONDS;

interface Lieu {
  nom: string;
  nature?: string;
  lat: number;
  lon: number;
}

/** Outils des plans de terrain (JavaScript non typé, voir client/public/plan-evenement/). */
interface OutilsPlan {
  Edifices: { noms: { nom: string; nature: string; x: number; y: number }[] };
  Voirie: { versDegres(x: number, y: number): [number, number]; completer(suivi: (fait: number, total: number) => void, actif: () => boolean): Promise<void> };
  LieuxIGN: { chercher(texte: string): Promise<{ nom: string; lat: number; lon: number }[]> };
}
const outils = () => window as unknown as OutilsPlan;

function Clics({ choisir }: { choisir: (l: Lieu) => void }) {
  useMapEvents({ click: (e) => choisir({ nom: 'Point choisi', lat: e.latlng.lat, lon: e.latlng.lng }) });
  return null;
}

/** La carte occupe la hauteur restante ; Leaflet doit être prévenu quand son cadre change. */
function SuivreTaille() {
  const carte = useMap();
  useEffect(() => {
    const ro = new ResizeObserver(() => carte.invalidateSize());
    ro.observe(carte.getContainer());
    return () => ro.disconnect();
  }, [carte]);
  return null;
}

/** Carte de la ville, à consulter sans événement : photo ou plan de l'IGN, recherche, et vue 3D au point voulu. */
export default function CarteVille() {
  const mobile = !Grid.useBreakpoint().md;
  const [params, setParams] = useSearchParams();
  const [carte, setCarte] = useState<CarteLeaflet | null>(null);
  const [fond, setFond] = useState<Fond>('photo');
  const [connus, setConnus] = useState<Lieu[]>([]);
  const [choisi, setChoisi] = useState<Lieu | null>(null);
  const [recherche, setRecherche] = useState('');
  const [adresses, setAdresses] = useState<Lieu[]>([]);
  const [enRecherche, setEnRecherche] = useState(false);
  const [releve, setReleve] = useState<{ fait: number; total: number } | null>(null);
  const repere = useRef<Repere>(null);

  // L'adresse porte la vue 3D ouverte : « Précédent » la referme, et le lien se partage.
  const lat = Number(params.get('lat'));
  const lon = Number(params.get('lon'));
  const en3D = params.has('lat') && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && lat !== 0;

  useEffect(() => {
    let actif = true;
    chargerEditeur()
      .then(() => {
        if (!actif) return;
        const { Edifices, Voirie } = outils();
        setConnus(Edifices.noms.map(({ nom, nature, x, y }) => { const [lo, la] = Voirie.versDegres(x, y); return { nom, nature, lat: la, lon: lo }; }));
        // Les rues que personne n'a encore ouvertes en 3D sont relevées pendant que la carte est consultée
        return Voirie.completer((fait, total) => actif && setReleve({ fait, total }), () => actif);
      })
      .catch(() => undefined); // la carte et la recherche restent utilisables sans les lieux connus
    return () => {
      actif = false;
    };
  }, []);

  // Adresses de l'IGN, une fois la frappe posée ; une réponse dépassée est ignorée
  useEffect(() => {
    const q = recherche.trim();
    setAdresses([]);
    setEnRecherche(q.length > 2);
    if (q.length < 3) return;
    let actif = true;
    const t = setTimeout(async () => {
      try {
        await chargerEditeur();
        const l = await outils().LieuxIGN.chercher(q);
        if (actif) setAdresses(l.map(({ nom, lat: la, lon: lo }) => ({ nom, lat: la, lon: lo })));
      } catch {
        // service de l'IGN muet : il reste les lieux connus
      }
      if (actif) setEnRecherche(false);
    }, 350);
    return () => {
      actif = false;
      clearTimeout(t);
    };
  }, [recherche]);

  const options = useMemo(() => {
    const cle = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const q = cle(recherche.trim());
    const lieux = connus.filter((l) => cle(`${l.nom} ${l.nature ?? ''}`).includes(q)).sort((a, b) => comparerNoms(a.nom, b.nom));
    const groupe = (label: string, l: Lieu[], prefixe: string) => (l.length ? [{ label, options: l.map((x, i) => ({ value: `${prefixe}${i}`, label: x.nom, lieu: x })) }] : []);
    return [...groupe('Lieux de Dunkerque', lieux, 'l'), ...groupe('Adresses et autres lieux', adresses, 'a')];
  }, [connus, adresses, recherche]);

  const choisir = useCallback((l: Lieu) => setChoisi(l), []);
  useEffect(() => {
    // Le temps que Leaflet pose le repère et sa bulle
    const t = setTimeout(() => repere.current?.openPopup(), 50);
    return () => clearTimeout(t);
  }, [choisi]);

  const ouvrir3D = (l: { lat: number; lon: number }) => setParams({ lat: l.lat.toFixed(6), lon: l.lon.toFixed(6) });
  const fermer3D = useCallback(() => {
    // Au retour, la 2D est centrée sur l'endroit regardé
    carte?.setView([lat, lon], Math.max(carte.getZoom(), 17), { animate: false });
    setParams({}, { replace: true });
  }, [carte, lat, lon, setParams]);

  const bouton3D = (l: Lieu) => (
    <Button type="primary" size="small" onClick={() => ouvrir3D(l)}>
      Voir en 3D ici
    </Button>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: mobile ? 'calc(100dvh - 90px)' : 'calc(100dvh - 125px)', minHeight: 420 }}>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <Select
          showSearch
          value={null}
          placeholder="Rechercher un lieu ou une adresse"
          aria-label="Rechercher un lieu ou une adresse"
          style={{ flex: '1 1 280px', maxWidth: 520 }}
          filterOption={false}
          searchValue={recherche}
          onSearch={setRecherche}
          options={options}
          notFoundContent={enRecherche ? 'Recherche…' : recherche.trim() ? 'Aucun lieu trouvé' : null}
          onSelect={(_, option) => {
            const { lieu } = option as unknown as { lieu: Lieu };
            setRecherche('');
            choisir(lieu);
            carte?.setView([lieu.lat, lieu.lon], 18);
          }}
        />
        <Segmented<Fond> value={fond} onChange={setFond} options={[{ value: 'photo', label: 'Photo' }, { value: 'plan', label: 'Plan' }]} />
        <Button type="primary" disabled={!carte} onClick={() => ouvrir3D(choisi ?? { lat: carte!.getCenter().lat, lon: carte!.getCenter().lng })}>
          Voir en 3D
        </Button>
        {!mobile && <Typography.Text type="secondary">Cliquez sur la carte pour choisir où entrer dans la 3D.</Typography.Text>}
        {releve && releve.fait < releve.total && (
          <Typography.Text type="secondary">
            Relevé des rues de l’agglomération : {releve.fait} secteurs sur {releve.total}. Il avance tant que cette page reste ouverte.
          </Typography.Text>
        )}
      </div>
      {/* isolation : les calques de Leaflet montent haut, et passeraient par-dessus la vue 3D */}
      <div style={{ flex: 1, minHeight: 0, border: '1px solid #d9d9d9', borderRadius: 8, overflow: 'hidden', isolation: 'isolate' }}>
        <MapContainer ref={setCarte} center={en3D ? [lat, lon] : DUNKERQUE} zoom={en3D ? 17 : 15} style={{ height: '100%', width: '100%' }}>
          <TileLayer key={fond} url={FONDS[fond]} attribution="© IGN, Géoplateforme" maxNativeZoom={19} maxZoom={20} />
          <SuivreTaille />
          <Clics choisir={choisir} />
          {connus.map((l) => (
            <CircleMarker key={l.nom} center={[l.lat, l.lon]} radius={7} bubblingMouseEvents={false} pathOptions={{ color: '#14202a', weight: 2, fillColor: '#ffd21f', fillOpacity: 1 }}>
              <Tooltip>{l.nom}</Tooltip>
              <Popup>
                <strong>{l.nom}</strong>
                <div style={{ margin: '2px 0 8px' }}>{l.nature}</div>
                {bouton3D(l)}
              </Popup>
            </CircleMarker>
          ))}
          {choisi && (
            <Marker ref={repere} position={[choisi.lat, choisi.lon]} icon={ICONE}>
              <Popup>
                <div style={{ marginBottom: 8 }}>
                  <strong>{choisi.nom}</strong>
                </div>
                {bouton3D(choisi)}
              </Popup>
            </Marker>
          )}
        </MapContainer>
      </div>
      {en3D && <VueVille3D lat={lat} lon={lon} titre="Carte" fermer={fermer3D} />}
    </div>
  );
}
