-- =============================================================================
-- Carmela — dati demo per gli account di prova (SOLO dati inventati).
--
-- Come si usa: dopo schema.sql, SQL Editor → incolla tutto → Run. È rieseguibile:
-- ogni volta cancella i dati degli account di prova e li ricrea con date relative
-- a oggi. Lanciarlo prima del pitch riporta la demo allo stato iniziale, anche se
-- qualcuno ha modificato i dati usando le credenziali pubbliche.
--
-- Prima, da Authentication → Users → Add user → Create new user (con "Auto
-- Confirm User"), creare: caregiver@carmela.test, paziente@carmela.test,
-- medico@carmela.test. La password è quella solo-demo di VITE_DEMO_PASSWORD
-- (mai nel repo). Gli utenti che non esistono vengono saltati.
-- Facoltativo: familiare@carmela.test (Luca), per mostrare il cerchio familiare.
--
-- Storia della demo: Maria assiste il papà Antonio (Campania, 1948, ipertensione
-- e diabete) e la zia Lucia (Lazio). Maria aveva creato il profilo di Antonio;
-- Antonio si è registrato come paziente e ha approvato il collegamento, quindi il
-- profilo ora è suo e Maria lo segue con permesso completo. Luca, il fratello, è
-- nel cerchio di Antonio con il permesso "terapie". Lucia non ha un account: il
-- suo profilo resta di Maria. Il Dott. Marco D. usa l'area dottore.
-- =============================================================================

begin;

-- Nomi e ruoli. Il ruolo professional si assegna solo da qui, mai dal browser.
update public.profiles p set role = 'caregiver', full_name = 'Maria'
  from auth.users u where u.id = p.id and u.email = 'caregiver@carmela.test';
update public.profiles p set role = 'patient', full_name = 'Antonio'
  from auth.users u where u.id = p.id and u.email = 'paziente@carmela.test';
update public.profiles p set role = 'professional', full_name = 'Dott. Marco D.'
  from auth.users u where u.id = p.id and u.email = 'medico@carmela.test';
update public.profiles p set role = 'caregiver', full_name = 'Luca'
  from auth.users u where u.id = p.id and u.email = 'familiare@carmela.test';

do $$
declare
  maria uuid := (select id from auth.users where email = 'caregiver@carmela.test');
  paziente uuid := (select id from auth.users where email = 'paziente@carmela.test');
  luca uuid := (select id from auth.users where email = 'familiare@carmela.test');
  oggi date := (now() at time zone 'Europe/Rome')::date;
  antonio uuid;
  lucia uuid;
  r_farmaco_a uuid; r_colazione uuid; r_pranzo uuid; r_farmaco_b uuid;
begin
  if maria is null then
    raise notice 'caregiver@carmela.test non esiste: dati demo non creati.';
    return;
  end if;

  -- Si riparte da zero: la cancellazione degli assistiti porta via a cascata
  -- attività, profilo esteso, patologie, terapie, cerchio, registro e calendario.
  -- Si tolgono anche i profili del paziente (compreso quello di Antonio, che dopo
  -- il passaggio è suo).
  delete from public.care_connections where caregiver_id = maria or patient_id = paziente;
  delete from public.care_recipients where caregiver_id = maria or caregiver_id = paziente;

  insert into public.care_recipients (caregiver_id, nickname, relationship, regione, anno_nascita, sesso)
    values (maria, 'Antonio', 'Papà', 'Campania', 1948, 'm') returning id into antonio;
  insert into public.care_recipients (caregiver_id, nickname, relationship, regione, anno_nascita, sesso)
    values (maria, 'Lucia', 'Zia', 'Lazio', null, 'f') returning id into lucia;

  -- Profilo esteso, patologie, terapie e cerchio di Antonio.
  insert into public.recipient_profiles (recipient_id, caregiver_id, comune, medico_base, medico_telefono,
      medico_email, convivenza, capacita, isee_valore, isee_anno, legge104, accompagnamento)
    values (antonio, maria, 'Caserta', 'Dott.ssa Esempio', '0823 000000', 'studio@esempio.example',
      'caregiver', 'capace', 14200, 2026, 'in_corso', false);

  insert into public.recipient_conditions (caregiver_id, recipient_id, nome, data_diagnosi, note) values
    (maria, antonio, 'Ipertensione', '2015-03-01', ''),
    (maria, antonio, 'Diabete di tipo 2', '2019-06-01', 'Controllo glicemia al mattino');

  insert into public.recipient_therapies (caregiver_id, recipient_id, farmaco, principio_attivo, aic, dose, orari, indicazione, note) values
    (maria, antonio, 'Ramipril 5 mg compresse', 'Ramipril', '026089025', '1 compressa', array['08:00'], 'Pressione', ''),
    (maria, antonio, 'Metformina 500 mg compresse', 'Metformina cloridrato', '029112016', '1 compressa', array['08:00', '20:00'], 'Diabete', 'Durante i pasti');

  -- Il cerchio richiede un account vero: senza familiare@carmela.test resta vuoto.
  if luca is not null then
    insert into public.care_circle_invites (caregiver_id, recipient_id, member_id, nome, contatto, rapporto, permesso, stato, decided_at, relazione)
      values (maria, antonio, luca, 'Luca', 'familiare@carmela.test', 'Figlio/a', 'terapie', 'attivo', now() - interval '2 days', 'Papà');
  end if;

  -- Registro quotidiano: routine fisse e cosa è successo ieri e oggi.
  insert into public.daily_routines (caregiver_id, recipient_id, category, title, dosage_or_details,
      scheduled_time, responsible_name, assigned_to_name, priority)
    values (maria, antonio, 'terapia', 'Ramipril 5 mg — 1 compressa', 'Prima di colazione con un bicchiere d’acqua',
      '08:00', 'Maria (Caregiver)', 'Marco (Figlio)', 'urgent') returning id into r_farmaco_a;
  insert into public.daily_routines (caregiver_id, recipient_id, category, title, dosage_or_details,
      scheduled_time, responsible_name, assigned_to_name, priority)
    values (maria, antonio, 'alimentazione', 'Colazione e idratazione', 'Annotare cosa mangia e liquidi assunti',
      '08:30', 'Maria (Caregiver)', 'Marco (Figlio)', 'normal') returning id into r_colazione;
  insert into public.daily_routines (caregiver_id, recipient_id, category, title, dosage_or_details,
      scheduled_time, responsible_name, assigned_to_name, priority)
    values (maria, antonio, 'alimentazione', 'Pranzo', 'Pasto principale + acqua',
      '12:30', 'Maria (Caregiver)', 'Maria (Caregiver)', 'normal') returning id into r_pranzo;
  insert into public.daily_routines (caregiver_id, recipient_id, category, title, dosage_or_details,
      scheduled_time, responsible_name, assigned_to_name, priority)
    values (maria, antonio, 'terapia', 'Metformina 500 mg — 1 compressa', 'Dopo cena',
      '20:00', 'Maria (Caregiver)', 'Elena (Nipote)', 'important') returning id into r_farmaco_b;
  insert into public.daily_routines (caregiver_id, recipient_id, category, title, dosage_or_details,
      scheduled_time, responsible_name, assigned_to_name)
    values (maria, lucia, 'igiene', 'Igiene mattutina e cambio', 'Controllo cute e idratazione',
      '09:00', 'Maria (Caregiver)', 'Elena (Nipote)');

  -- Firma (schema.sql, sezione 1): le voci le ha registrate l'account di Maria;
  -- performed_by_name è chi le ha svolte, se diverso da lei (Marco ed Elena non
  -- hanno un account).
  insert into public.daily_activity_logs (caregiver_id, recipient_id, routine_id, log_date, category, title,
      dosage_or_details, scheduled_time, responsible_name, assigned_to_name, status,
      created_by, completed_by, completed_by_name, performed_by_name, completed_at, notes) values
    (maria, antonio, r_farmaco_a, oggi, 'terapia', 'Ramipril 5 mg — 1 compressa', 'Prima di colazione con un bicchiere d’acqua',
      '08:00', 'Maria (Caregiver)', 'Marco (Figlio)', 'done', maria, maria, 'Maria', 'Marco (Figlio)',
      (oggi + time '08:07') at time zone 'Europe/Rome', 'Assunta puntualmente prima della colazione.'),
    (maria, antonio, r_colazione, oggi, 'alimentazione', 'Colazione e idratazione', 'Annotare cosa mangia e liquidi assunti',
      '08:30', 'Maria (Caregiver)', 'Marco (Figlio)', 'done', maria, maria, 'Maria', 'Marco (Figlio)',
      (oggi + time '08:45') at time zone 'Europe/Rome', 'Tè leggero, 3 fette biscottate e 1 yogurt.'),
    (maria, antonio, r_farmaco_a, oggi - 1, 'terapia', 'Ramipril 5 mg — 1 compressa', 'Prima di colazione con un bicchiere d’acqua',
      '08:00', 'Maria (Caregiver)', 'Marco (Figlio)', 'done', maria, maria, 'Maria', '',
      (oggi - 1 + time '08:15') at time zone 'Europe/Rome', 'Marco era fuori sede, somministrata da Maria.'),
    (maria, antonio, r_pranzo, oggi - 1, 'alimentazione', 'Pranzo', 'Pasto principale + acqua',
      '12:30', 'Maria (Caregiver)', 'Maria (Caregiver)', 'done', maria, maria, 'Maria', '',
      (oggi - 1 + time '13:10') at time zone 'Europe/Rome', 'Pastina in brodo, zucchine lesse e mela cotta. Bevuto 2 bicchieri d’acqua.'),
    (maria, antonio, r_farmaco_b, oggi - 1, 'terapia', 'Metformina 500 mg — 1 compressa', 'Dopo cena',
      '20:00', 'Maria (Caregiver)', 'Elena (Nipote)', 'missed', maria, maria, 'Maria', 'Elena (Nipote)',
      (oggi - 1 + time '20:30') at time zone 'Europe/Rome', 'Assistito già addormentato con lieve nausea, dose saltata da segnalare al medico.');

  -- Una settimana di storia per la vista settimanale del registro: le routine
  -- esistono da 8 giorni e, da 6 a 2 giorni fa, quelle di Antonio sono state
  -- svolte a turno da Marco, Maria ed Elena (registrate dall'account di Maria),
  -- con una dose serale saltata 4 giorni fa.
  update public.daily_routines set created_at = now() - interval '8 days'
   where recipient_id in (antonio, lucia);
  insert into public.daily_activity_logs (caregiver_id, recipient_id, routine_id, log_date, category, title,
      dosage_or_details, scheduled_time, responsible_name, assigned_to_name, status,
      created_by, completed_by, completed_by_name, performed_by_name, completed_at, notes)
  select maria, antonio, r.id, oggi - g, r.category, r.title, r.dosage_or_details, r.scheduled_time,
      r.responsible_name, r.assigned_to_name,
      case when g = 4 and r.scheduled_time = '20:00' then 'missed' else 'done' end,
      maria, maria, 'Maria',
      (array['Marco (Figlio)', '', 'Elena (Nipote)'])[1 + (g + r.n) % 3],
      ((oggi - g) + r.scheduled_time::time + make_interval(mins => (3 + (g * 7 + r.n * 5) % 25)::int)) at time zone 'Europe/Rome',
      case when g = 4 and r.scheduled_time = '20:00' then 'Dose saltata: si era addormentato presto, avvisato il medico.' else '' end
    from generate_series(2, 6) as g,
         (select d.*, row_number() over (order by d.scheduled_time) as n
            from public.daily_routines d where d.recipient_id = antonio) as r;

  -- Calendario: visita tra 2 giorni, scadenza 104 tra 5, prelievo di Lucia oggi (fatto).
  insert into public.care_calendar_events (caregiver_id, recipient_id, event_type, title, event_date, event_time,
      location, responsible_name, priority, notes, done) values
    (maria, antonio, 'visita', 'Visita geriatrica di controllo', oggi + 2, '10:30', 'Distretto Sanitario (esempio)',
      'Maria (Caregiver)', 'important', 'Portare il PDF esportato del registro farmaci e alimentazione.', false),
    (maria, antonio, 'scadenza', 'Scadenza rinnovo piano terapeutico / pratica 104', oggi + 5, '09:00', 'Patronato / Portale INPS',
      'Marco (Figlio)', 'urgent', 'Verificare documenti nell’archivio prima della scadenza.', false),
    (maria, lucia, 'visita', 'Prelievo ematico di controllo', oggi, '08:15', 'Laboratorio analisi',
      'Elena (Nipote)', 'normal', 'A digiuno prima della colazione.', true);

  insert into public.care_tasks (caregiver_id, recipient_id, title, due_at, done) values
    (maria, antonio, 'Ritirare i documenti', (oggi + time '15:00') at time zone 'Europe/Rome', false),
    (maria, antonio, 'Telefonare allo sportello informazioni', (oggi + 1 + time '10:30') at time zone 'Europe/Rome', false),
    (maria, lucia, 'Organizzare il trasporto', (oggi - 1 + time '09:00') at time zone 'Europe/Rome', true);

  -- Antonio ha approvato il collegamento con Maria: lo stesso esito di
  -- update_care_connection('approve'), fatto qui a mano perché dal SQL Editor non
  -- c'è un utente collegato. Il profilo passa ad Antonio con tutti i dati (on update
  -- cascade, anche l'invito di Luca) e Maria entra nel cerchio con 'completo'.
  if paziente is not null then
    update public.care_recipients set caregiver_id = paziente where id = antonio;
    insert into public.care_circle_invites (caregiver_id, recipient_id, member_id, nome, contatto, rapporto, permesso, stato, decided_at, relazione)
      values (paziente, antonio, maria, 'Maria', 'caregiver@carmela.test', 'Figlia', 'completo', 'attivo', now() - interval '1 day', 'Papà');
    insert into public.care_connections (caregiver_id, patient_id, recipient_id, status, created_at, decided_at)
      values (maria, paziente, antonio, 'approved', now() - interval '1 day', now() - interval '1 day');
  end if;
end $$;

commit;

-- Controllo: account di prova, ruolo e quanti dati ha ciascuno.
select u.email, p.role, p.full_name, u.email_confirmed_at is not null as email_confermata,
  (select count(*) from public.care_recipients r where r.caregiver_id = u.id) as assistiti,
  (select count(*) from public.daily_routines d where d.caregiver_id = u.id) as routine,
  (select count(*) from public.care_calendar_events e where e.caregiver_id = u.id) as eventi,
  (select count(*) from public.care_connections c where u.id in (c.caregiver_id, c.patient_id) and c.status = 'approved') as collegamenti
  from auth.users u join public.profiles p on p.id = u.id
 where u.email like '%@carmela.test'
 order by u.email;
