import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAuth } from './AuthContext.jsx';
import { supabase } from '../lib/supabase.js';
import { creaChiave, cifra, decifra } from '../lib/cifratura.js';
import {
  PROFILO_VUOTO,
  erroreFile,
  normalizzaInvito,
  normalizzaProfilo,
  normalizzaTerapia,
  TIPI_DOCUMENTO,
} from '../lib/profilo.js';
import { demoCerchio, demoPatologie, demoProfili, demoTerapie } from '../lib/demoData.js';
import { erroreDb } from '../lib/accesso.js';

// Profilo esteso dell'assistito: anagrafica, patologie, terapie, documenti, cerchio familiare.
// DEMO: stato React in memoria, nulla esce dal browser.
// LIVE: tabelle del profilo esteso in supabase/schema.sql, protette da RLS.
// L'archivio documenti è cifrato nel browser e resta SOLO in demo finché non esiste
// la cifratura lato server prevista da docs/SECURITY.md.

const ProfileContext = createContext(null);

const COLONNE_PROFILO =
  'recipient_id,codice_fiscale,comune,medico_base,medico_telefono,medico_email,convivenza,capacita,isee_valore,isee_anno,legge104,invalidita_percentuale,accompagnamento';
const COLONNE_PATOLOGIA = 'id,recipient_id,nome,data_diagnosi,note,created_at';
const COLONNE_TERAPIA =
  'id,recipient_id,farmaco,principio_attivo,aic,dose,orari,indicazione,note,created_at';
const COLONNE_CERCHIO = 'id,recipient_id,nome,contatto,rapporto,permesso,stato,created_at';

const nuovoId = () => crypto.randomUUID();
const adesso = () => new Date().toISOString();

export function ProfileDataProvider({ children }) {
  const { user, isLiveMode } = useAuth();
  const [profili, setProfili] = useState({});
  const [patologie, setPatologie] = useState([]);
  const [terapie, setTerapie] = useState([]);
  const [documenti, setDocumenti] = useState([]);
  const [cerchio, setCerchio] = useState([]);
  const [assunzioni, setAssunzioni] = useState({});
  const [error, setError] = useState('');
  const chiaveRef = useRef(null);
  const cifratiRef = useRef(new Map()); // id documento → { iv, cifrato }: mai nello stato React

  const reload = useCallback(async () => {
    setDocumenti([]);
    cifratiRef.current.clear();
    chiaveRef.current = null;
    setAssunzioni({});
    if (!user) {
      setProfili({});
      setPatologie([]);
      setTerapie([]);
      setCerchio([]);
      return;
    }
    if (!isLiveMode) {
      setProfili(demoProfili);
      setPatologie(demoPatologie);
      setTerapie(demoTerapie);
      setCerchio(demoCerchio);
      return;
    }
    setError('');
    const [p, pat, ter, cer] = await Promise.all([
      supabase.from('recipient_profiles').select(COLONNE_PROFILO),
      supabase.from('recipient_conditions').select(COLONNE_PATOLOGIA).order('created_at'),
      supabase.from('recipient_therapies').select(COLONNE_TERAPIA).order('created_at'),
      supabase.from('care_circle_invites').select(COLONNE_CERCHIO).order('created_at'),
    ]);
    const fallita = [p, pat, ter, cer].find((r) => r.error);
    if (fallita) {
      setError(
        'Impossibile caricare il profilo. Hai eseguito la migrazione del profilo assistito?',
      );
      return;
    }
    setProfili(Object.fromEntries((p.data || []).map((r) => [r.recipient_id, r])));
    setPatologie(pat.data || []);
    setTerapie(ter.data || []);
    setCerchio(cer.data || []);
  }, [user?.id, isLiveMode]);

  useEffect(() => {
    reload();
  }, [reload]);

  const profiloDi = useCallback(
    (recipientId) => ({ ...PROFILO_VUOTO, ...profili[recipientId] }),
    [profili],
  );

  // ── Anagrafica ──
  async function salvaProfilo(recipientId, input) {
    const dati = normalizzaProfilo(input);
    if (isLiveMode) {
      const { data, error: e } = await supabase
        .from('recipient_profiles')
        .upsert({ recipient_id: recipientId, ...dati })
        .select(COLONNE_PROFILO)
        .single();
      if (e) throw erroreDb(e);
      setProfili((m) => ({ ...m, [recipientId]: data }));
      return data;
    }
    setProfili((m) => ({ ...m, [recipientId]: { recipient_id: recipientId, ...dati } }));
    return dati;
  }

  // ── Elenchi generici (patologie, terapie, cerchio) ──
  async function inserisci(tabella, colonne, setter, recipientId, dati) {
    if (isLiveMode) {
      const { data, error: e } = await supabase
        .from(tabella)
        .insert({ recipient_id: recipientId, ...dati })
        .select(colonne)
        .single();
      if (e) throw erroreDb(e);
      setter((items) => [...items, data]);
      return data;
    }
    const record = { id: nuovoId(), recipient_id: recipientId, ...dati, created_at: adesso() };
    setter((items) => [...items, record]);
    return record;
  }
  async function aggiorna(tabella, colonne, setter, id, dati) {
    if (isLiveMode) {
      const { data, error: e } = await supabase
        .from(tabella)
        .update(dati)
        .eq('id', id)
        .select(colonne)
        .single();
      if (e) throw erroreDb(e);
      setter((items) => items.map((i) => (i.id === id ? data : i)));
      return data;
    }
    setter((items) => items.map((i) => (i.id === id ? { ...i, ...dati } : i)));
  }
  async function rimuovi(tabella, setter, id) {
    if (isLiveMode) {
      const { error: e } = await supabase.from(tabella).delete().eq('id', id);
      if (e) throw erroreDb(e);
    }
    setter((items) => items.filter((i) => i.id !== id));
  }

  async function aggiungiPatologia(recipientId, { nome, data_diagnosi, note }) {
    if (!nome?.trim()) throw new Error('Indica la patologia.');
    return inserisci('recipient_conditions', COLONNE_PATOLOGIA, setPatologie, recipientId, {
      nome: nome.trim().slice(0, 120),
      data_diagnosi: data_diagnosi || null,
      note: (note || '').trim().slice(0, 300),
    });
  }
  const rimuoviPatologia = (id) => rimuovi('recipient_conditions', setPatologie, id);

  const aggiungiTerapia = (recipientId, input) =>
    inserisci(
      'recipient_therapies',
      COLONNE_TERAPIA,
      setTerapie,
      recipientId,
      normalizzaTerapia(input),
    );
  const modificaTerapia = (id, input) =>
    aggiorna('recipient_therapies', COLONNE_TERAPIA, setTerapie, id, normalizzaTerapia(input));
  const rimuoviTerapia = (id) => rimuovi('recipient_therapies', setTerapie, id);

  // UC-06: l'invito va all'account Carmela con quell'email e compare nella sua area;
  // l'accesso parte quando il familiare accetta. In demo resta "invitato".
  async function invitaFamiliare(recipientId, input) {
    const invito = normalizzaInvito(input);
    if (!isLiveMode)
      return inserisci('care_circle_invites', COLONNE_CERCHIO, setCerchio, recipientId, {
        ...invito,
        stato: 'invitato',
      });
    const { data: id, error: e } = await supabase.rpc('invite_circle_member', {
      target_recipient: recipientId,
      member_email: invito.contatto,
      member_name: invito.nome,
      relation: invito.rapporto,
      access_level: invito.permesso,
    });
    if (e) throw erroreDb(e);
    if (!id)
      throw new Error(
        'Nessun account caregiver con email confermata a questo indirizzo. Chiedi al familiare di registrarsi su Carmela come caregiver, poi riprova.',
      );
    const { data, error: e2 } = await supabase
      .from('care_circle_invites')
      .select(COLONNE_CERCHIO)
      .eq('id', id)
      .single();
    if (e2) throw erroreDb(e2);
    setCerchio((items) => [...items, data]);
    return data;
  }
  const cambiaPermesso = (id, permesso) =>
    aggiorna('care_circle_invites', COLONNE_CERCHIO, setCerchio, id, { permesso });
  const rimuoviFamiliare = (id) => rimuovi('care_circle_invites', setCerchio, id);

  // ── Assunzioni di oggi (promemoria RF-13): solo in memoria, per la giornata ──
  function segnaAssunzione(terapiaId, orario) {
    const chiave = `${new Date().toDateString()}|${terapiaId}|${orario}`;
    setAssunzioni((m) => ({ ...m, [chiave]: !m[chiave] }));
  }
  const assunta = useCallback(
    (terapiaId, orario) =>
      Boolean(assunzioni[`${new Date().toDateString()}|${terapiaId}|${orario}`]),
    [assunzioni],
  );

  // ── Archivio documenti cifrato ──
  async function caricaDocumento(recipientId, { file, tipo, data_documento }) {
    if (isLiveMode)
      throw new Error(
        'Con un account reale l’archivio si attiva quando sarà pronta la cifratura sul server. Per ora provalo nella demo.',
      );
    if (!file) throw new Error('Scegli un file.');
    if (!TIPI_DOCUMENTO.some((t) => t.id === tipo)) throw new Error('Scegli il tipo di documento.');
    const problema = erroreFile(file);
    if (problema) throw new Error(problema);
    chiaveRef.current ??= await creaChiave();
    const contenuto = await cifra(chiaveRef.current, new Uint8Array(await file.arrayBuffer()));
    const record = {
      id: nuovoId(),
      recipient_id: recipientId,
      tipo,
      nome_file: file.name.slice(0, 120),
      mime: file.type,
      dimensione: file.size,
      data_documento: data_documento || null,
      caricato_da: user.name,
      created_at: adesso(),
    };
    cifratiRef.current.set(record.id, contenuto);
    setDocumenti((items) => [record, ...items]);
    return record;
  }

  /** Decifra e restituisce un Blob da aprire: il file in chiaro esiste solo per l'apertura. */
  async function apriDocumento(id) {
    const doc = documenti.find((d) => d.id === id);
    const contenuto = cifratiRef.current.get(id);
    if (!doc || !contenuto || !chiaveRef.current) throw new Error('Documento non più disponibile.');
    return new Blob([await decifra(chiaveRef.current, contenuto)], { type: doc.mime });
  }

  function eliminaDocumento(id) {
    cifratiRef.current.delete(id);
    setDocumenti((items) => items.filter((d) => d.id !== id));
  }

  const value = useMemo(
    () => ({
      error,
      reload,
      profiloDi,
      salvaProfilo,
      patologie,
      aggiungiPatologia,
      rimuoviPatologia,
      terapie,
      aggiungiTerapia,
      modificaTerapia,
      rimuoviTerapia,
      segnaAssunzione,
      assunta,
      documenti,
      caricaDocumento,
      apriDocumento,
      eliminaDocumento,
      archivioDisponibile: !isLiveMode,
      cerchio,
      invitaFamiliare,
      cambiaPermesso,
      rimuoviFamiliare,
    }),
    [
      error,
      reload,
      profiloDi,
      patologie,
      terapie,
      documenti,
      cerchio,
      assunta,
      isLiveMode,
      user?.id,
    ],
  );

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfileData() {
  const context = useContext(ProfileContext);
  if (!context) throw new Error('useProfileData must be used within ProfileDataProvider');
  return context;
}
