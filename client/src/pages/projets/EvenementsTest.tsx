import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, AutoComplete, Button, DatePicker, Empty, Form, Input, InputNumber, message, Modal, Popconfirm, Space, Table, Tag, Typography } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { euros, nombre } from '../../lib/chiffrage';
import { formatLong } from '../../lib/projets';

const { Text, Title } = Typography;

interface EssaiListe {
  _id: string; nom: string; debut: string | null; fin: string | null; lieu: string; latitude: number | null; longitude: number | null; jauge: number; auteurNom: string;
  plan: boolean; chiffrage: 'brouillon' | 'valide' | null; coutTotal: number | null; aPayer: number | null;
}
interface Saisie { nom: string; dates: [Dayjs, Dayjs] | null; lieu: string; jauge: number }

/** Lieux où le service monte le plus souvent, pour ouvrir le plan au bon endroit sans recherche. */
const LIEUX: { value: string; lat: number; lon: number }[] = [
  { value: 'Parc de la Marine, Dunkerque', lat: 51.03737, lon: 2.37228 },
  { value: 'Parvis de l’hôtel communautaire, Dunkerque', lat: 51.04024, lon: 2.36879 },
  { value: 'Place de la Gare, Dunkerque', lat: 51.03068, lon: 2.36862 },
  { value: 'Place Jean-Bart, Dunkerque', lat: 51.03473, lon: 2.37711 },
  { value: 'Place Turenne, Malo-les-Bains', lat: 51.05016, lon: 2.40263 },
];
interface Adresse { value: string; lat: number; lon: number }

/** Événements de test : un plan et un chiffrage pour s'entraîner, sans rien inscrire au calendrier. */
export default function EvenementsTest() {
  const navigate = useNavigate();
  const modifiable = useAuth().peut('projets', 'contribution');
  const [tests, setTests] = useState<EssaiListe[] | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [ouvert, setOuvert] = useState<EssaiListe | 'nouveau' | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [adresses, setAdresses] = useState<Adresse[]>(LIEUX);
  const [form] = Form.useForm<Saisie>();
  const lieu = Form.useWatch('lieu', form) ?? '';

  const charger = () => api.get<{ tests: EssaiListe[] }>('/plans/tests').then((d) => setTests(d.tests)).catch((err: Error) => setErreur(err.message));
  useEffect(() => { charger(); }, []);

  // Adresses de la Géoplateforme de l'IGN, comme dans le plan
  useEffect(() => {
    if (lieu.trim().length < 3 || adresses.some((a) => a.value === lieu)) return;
    const t = setTimeout(() => {
      const p = new URLSearchParams({ q: lieu.slice(0, 200), limit: '6', index: 'address,poi', lat: '51.035', lon: '2.377' });
      fetch(`https://data.geopf.fr/geocodage/search?${p}`)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((j: { features?: { properties: Record<string, unknown>; geometry: { coordinates: [number, number] } }[] }) => {
          const premier = (v: unknown) => String((Array.isArray(v) ? v[0] : v) ?? '');
          const l = (j.features ?? []).map(({ properties: q, geometry: g }) => ({ value: premier(q.label) || [premier(q.name) || premier(q.toponym), premier(q.city)].filter(Boolean).join(', '), lat: g.coordinates[1], lon: g.coordinates[0] }));
          setAdresses([...LIEUX, ...l.filter((a, i) => a.value && l.findIndex((b) => b.value === a.value) === i)]);
        })
        .catch(() => null); // sans réponse, le lieu se choisit dans le plan
    }, 350);
    return () => clearTimeout(t);
  }, [lieu, adresses]);

  const ouvrir = (t: EssaiListe | 'nouveau') => {
    form.resetFields();
    if (t !== 'nouveau') {
      form.setFieldsValue({ nom: t.nom, lieu: t.lieu, jauge: t.jauge, dates: t.debut ? [dayjs(t.debut), dayjs(t.fin ?? t.debut)] : null });
      if (t.latitude !== null && t.longitude !== null) setAdresses([...LIEUX, { value: t.lieu, lat: t.latitude, lon: t.longitude }]);
    }
    setOuvert(t);
  };
  const enregistrer = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v || !ouvert) return;
    const a = adresses.find((x) => x.value === v.lieu), corps = { nom: v.nom.trim(), debut: v.dates?.[0].format('YYYY-MM-DD') ?? null, fin: v.dates?.[1].format('YYYY-MM-DD') ?? null, lieu: v.lieu ?? '', latitude: a?.lat ?? null, longitude: a?.lon ?? null, jauge: v.jauge ?? 0 };
    setEnCours(true);
    try {
      if (ouvert === 'nouveau') {
        const res = await api.post<{ id: string }>('/plans/tests', corps);
        navigate(`/evenement/${res.id}/plan`);
      } else {
        await api.put(`/plans/tests/${ouvert._id}`, corps);
        setOuvert(null);
        charger();
      }
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Enregistrement refusé');
    } finally {
      setEnCours(false);
    }
  };

  if (erreur) return <Alert type="error" showIcon message={erreur} />;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>Événements de test</Title>
          <Text type="secondary">Pour essayer un plan et son chiffrage. Rien n’apparaît au calendrier et aucun matériel n’est réservé.</Text>
        </div>
        {modifiable && <Button type="primary" icon={<PlusOutlined />} onClick={() => ouvrir('nouveau')}>Créer un événement de test</Button>}
      </div>
      <Table
        rowKey="_id"
        loading={!tests}
        dataSource={tests ?? []}
        pagination={false}
        scroll={{ x: 860 }}
        locale={{ emptyText: <Empty description="Aucun événement de test pour l’instant." /> }}
        columns={[
          { title: 'Nom', key: 'n', render: (_, t) => <div>{t.nom}<Text type="secondary" style={{ display: 'block', fontSize: 12 }}>{t.lieu}</Text></div> },
          { title: 'Dates', key: 'd', render: (_, t) => (t.debut ? `${formatLong(t.debut)}${t.fin && t.fin !== t.debut ? ` → ${formatLong(t.fin)}` : ''}` : '—') },
          { title: 'Jauge', key: 'j', align: 'right', render: (_, t) => (t.jauge ? nombre(t.jauge) : '—') },
          { title: 'Chiffrage', key: 'c', render: (_, t) => (t.chiffrage ? <Space size={6}><Tag color={t.chiffrage === 'valide' ? 'green' : 'default'}>{t.chiffrage === 'valide' ? 'Validé' : 'Brouillon'}</Tag>{euros(t.coutTotal ?? 0)}</Space> : <Text type="secondary">{t.plan ? 'Plan commencé' : 'À commencer'}</Text>) },
          {
            title: '', key: 'a',
            render: (_, t) => (
              <Space>
                <Button type="primary" onClick={() => navigate(`/evenement/test:${t._id}/plan`)}>Plan</Button>
                <Button disabled={!t.plan} onClick={() => navigate(`/evenement/test:${t._id}/chiffrage`)}>Chiffrage</Button>
                {modifiable && <Button icon={<EditOutlined />} onClick={() => ouvrir(t)} aria-label={`Modifier ${t.nom}`} />}
                {modifiable && (
                  <Popconfirm title="Supprimer cet événement de test ?" description="Son plan et son chiffrage seront supprimés aussi." okText="Supprimer" okButtonProps={{ danger: true }} cancelText="Annuler" onConfirm={() => api.delete(`/plans/tests/${t._id}`).then(charger, (err: Error) => message.error(err.message))}>
                    <Button danger icon={<DeleteOutlined />} aria-label={`Supprimer ${t.nom}`} />
                  </Popconfirm>
                )}
              </Space>
            ),
          },
        ]}
      />
      <Modal open={ouvert !== null} title={ouvert === 'nouveau' ? 'Nouvel événement de test' : 'Modifier l’événement de test'} okText={ouvert === 'nouveau' ? 'Créer et ouvrir le plan' : 'Enregistrer'} cancelText="Annuler" confirmLoading={enCours} onOk={enregistrer} onCancel={() => setOuvert(null)} destroyOnHidden>
        <Form form={form} layout="vertical" initialValues={{ jauge: 1500, dates: [dayjs().add(180, 'day'), dayjs().add(180, 'day')], lieu: '' }}>
          <Form.Item name="nom" label="Nom" rules={[{ required: true, whitespace: true, message: 'Donnez un nom à l’événement' }]}><Input maxLength={200} placeholder="Essai concert en plein air" autoFocus /></Form.Item>
          <Form.Item name="lieu" label="Lieu" extra="Laissez vide pour le choisir sur le plan."><AutoComplete options={adresses.map((a) => ({ value: a.value }))} filterOption={(s, o) => !s || String(o?.value).toLocaleLowerCase('fr').includes(s.toLocaleLowerCase('fr')) || !LIEUX.some((l) => l.value === o?.value)} placeholder="Place Jean-Bart, une adresse…" /></Form.Item>
          <Form.Item name="dates" label="Dates"><DatePicker.RangePicker format="DD/MM/YYYY" style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="jauge" label="Public attendu" extra="La taille de l’événement en découle : petit, moyen ou gros."><InputNumber min={0} max={5000000} step={100} style={{ width: 160 }} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
