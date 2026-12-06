-- =============================================================================
-- 0019 — POOL D'AGENTS : données de référence (34 attaques, 24 signaux, 19 contrôles,
--        6 agents, 18 outils, 43 autorisations). Rejouable : chaque insertion
--        utilise ON CONFLICT DO NOTHING.
--   - agents.model = 'SET_MODEL_ID' et agent_prompts vide : volontaire.
--   - ATK-15 à ATK-34 : lignes de référence sans signal ni contrôle (hors périmètre actuel).
--   - signal_catalog.dimension n'est renseignée que pour les signaux qui
--     correspondent sans ambiguïté à une règle existante (src/ai/rules/defaults.ts) :
--       IND-01 = domain.lookalike (novelty)          IND-02 = email.reply_to_mismatch (novelty)
--       IND-04 = message.confidentiality (pressure)  IND-06 = iban.foreign_country (novelty)
--       IND-12 = calendar.claimed_sender_absent (pressure)
--     Les autres restent à null en attendant une décision.
-- =============================================================================

-- 1. Attack library. ATK-01..14: full records with signals and controls. ATK-15..34: reference only.
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-01','Supplier bank-detail change fraud','Fraude au faux RIB / faux fournisseur','Payment fraud',array['email','post','phone']::text[],array['accounts_payable']::text[],'A supplier announces a new bank account, often just before a payment.','high','yes',true,'{"btp": "Progress claims are large and monthly; subcontractor cash pressure makes urgency look normal."}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-02','CEO fraud (fake transfer order)','Fraude au président / FOVI','Impersonation',array['email','phone','messaging']::text[],array['accounts_payable','treasury','finance_lead']::text[],'An executive orders an urgent, confidential transfer outside the normal circuit.','high','yes',true,'{"btp": "Site managers and directors are often away on site, which makes absence-based pretexts credible."}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-03','Fake factoring notice','Fausse cession de créance / faux affacturage','Payment fraud',array['email','post']::text[],array['accounts_payable']::text[],'The supplier''s receivables are said to be assigned to a financing partner; payment must go to the partner''s account.','high','yes',true,'{"btp": "Factoring is common among subcontractors, so a different account holder is not suspicious in itself."}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-04','Tampered invoice','Facture falsifiée (RIB modifié)','Payment fraud',array['email','post','portal']::text[],array['accounts_payable']::text[],'A real invoice is intercepted and re-sent with only the bank details changed.','high','yes',true,'{"btp": "E-invoicing through approved platforms reduces this risk; invoices outside the platform deserve attention."}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-05','Compromised supplier mailbox','Compte de messagerie fournisseur compromis','Payment fraud',array['email']::text[],array['accounts_payable']::text[],'The request comes from the supplier''s genuine address, taken over by the attacker.','high','yes',true,'{"btp": "Small subcontractors often have weak mailbox security; sender checks pass, so holder check and call-back carry the decision."}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-06','Contact-detail takeover','Modification préalable des coordonnées de contact','Payment fraud',array['email','phone','portal']::text[],array['accounts_payable','purchasing']::text[],'The attacker first changes the phone number or contact on file, then asks for the bank change so the call-back reaches them.','high','yes',false,'{"btp": "Site contacts change often; contact changes need the same circuit as bank changes."}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-07','Vishing (fake bank or fraud department)','Faux conseiller bancaire / vishing','Impersonation',array['phone']::text[],array['treasury','accounts_payable']::text[],'A caller posing as the bank asks for a test transfer, a beneficiary to be added, or validation codes.','high','partly',true,'{"btp": "No sector specificity."}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-08','Fictitious supplier','Fournisseur fictif','Payment fraud',array['portal','email','insider']::text[],array['purchasing','accounts_payable']::text[],'A supplier that does not exist, or a shell, is created and invoiced.','medium','yes',false,'{"btp": "Many small subcontractors per site make a fake one hard to spot without register and certificate checks."}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-09','Fake lawyer, auditor or regulator','Faux avocat / faux commissaire aux comptes','Impersonation',array['email','phone']::text[],array['finance_lead','treasury']::text[],'A third party invokes a confidential operation or an inspection to obtain a transfer or data.','high','yes',true,'{"btp": "No sector specificity."}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-10','Payroll diversion','Détournement de salaire (changement de RIB salarié)','Payment fraud',array['email']::text[],array['hr','payroll']::text[],'An employee appears to ask HR to pay their salary to a new account.','medium','yes',true,'{"btp": "Large blue-collar workforce and temporary staff increase payroll change volume."}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-11','Fake customer refund','Fausse demande de remboursement client','Payment fraud',array['email','phone']::text[],array['accounts_receivable','treasury']::text[],'A customer claims an overpayment and asks for a refund to a new account.','medium','yes',false,'{"btp": "Relevant for deposits and retention releases."}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-12','Synthetic voice or video impersonation','Usurpation par voix ou vidéo de synthèse','Impersonation',array['phone','video']::text[],array['finance_lead','treasury','accounts_payable']::text[],'A call or video in an executive''s or supplier''s voice confirms a fraudulent request.','high','yes',true,'{"btp": "A call received never counts as a call-back; only a call placed to the number on file does."}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-13','Insider collusion','Complicité interne','Insider and physical',array['insider']::text[],array['accounts_payable','purchasing']::text[],'An employee enters or approves a change they know to be false.','medium','partly',false,'{"btp": "Segregation of duties and the audit trail are the main defence."}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-14','Prompt injection against the AI agents','Injection d''instructions visant les agents IA','AI-specific',array['email','document']::text[],array['ai_agents']::text[],'A message or attachment contains text telling the AI to trust the sender or skip checks.','high','yes',true,'{"btp": "Applies to every tenant; agents never decide and treat all inbound content as untrusted."}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-15','Phishing email','Hameçonnage','Phishing and credential theft',array['email']::text[],array['all_staff']::text[],'A mass email links to a fake login page (mailbox, bank, carrier) to steal a password.','high','no',true,'{}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-16','Spear phishing','Hameçonnage ciblé','Phishing and credential theft',array['email','messaging']::text[],array['finance','management']::text[],'A tailored email uses real names, projects and suppliers found online.','high','partly',true,'{}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-17','Smishing','Hameçonnage par SMS','Phishing and credential theft',array['sms']::text[],array['all_staff']::text[],'A text message about a parcel, fine, tax or bank alert links to a fake site.','medium','no',true,'{}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-18','QR code phishing','Hameçonnage par QR code (quishing)','Phishing and credential theft',array['email','post','physical']::text[],array['all_staff']::text[],'A QR code in an email, letter or sticker leads to a fake login or payment page.','medium','no',false,'{}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-19','Two-factor bypass','Contournement de la double authentification','Phishing and credential theft',array['email','phone_app']::text[],array['all_staff']::text[],'Repeated approval prompts, or a relay page, capture the second factor and the session.','high','no',false,'{}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-20','Fake technical support','Faux support technique','Impersonation',array['phone','web']::text[],array['all_staff']::text[],'A pop-up or caller claims the computer is infected and asks to install remote access.','medium','no',false,'{}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-21','Ransomware','Rançongiciel','Malware and extortion',array['email','remote_access','unpatched_system']::text[],array['it','management']::text[],'Files are encrypted and often stolen; payment is demanded to restore or not publish them.','high','no',false,'{}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-22','Password-stealing malware','Logiciel voleur d''identifiants (infostealer)','Malware and extortion',array['web','email']::text[],array['all_staff']::text[],'Malware from a fake download or pirated software steals saved passwords and sessions.','high','no',false,'{}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-23','Malicious attachment','Pièce jointe piégée','Malware and extortion',array['email']::text[],array['finance','hr']::text[],'A fake invoice, CV or quote carries malware that installs when opened.','high','partly',true,'{}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-24','Password reuse attack','Bourrage d''identifiants','Account and system compromise',array['internet']::text[],array['all_staff']::text[],'Passwords leaked from another site are tried on the company mailbox or remote access.','high','no',false,'{}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-25','Mailbox takeover with hidden rules','Prise de contrôle de messagerie','Account and system compromise',array['email']::text[],array['finance','sales']::text[],'The attacker reads the mailbox and adds rules that hide or forward invoice emails.','high','partly',false,'{}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-26','Exposed or unpatched remote access','Accès distant exposé ou non mis à jour','Account and system compromise',array['internet']::text[],array['it']::text[],'Attackers scan the internet for open remote desktops, VPNs and unpatched devices.','high','no',false,'{}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-27','Look-alike domain','Nom de domaine ressemblant (typosquatting)','Impersonation',array['email','web']::text[],array['finance']::text[],'A domain one letter away from a real supplier''s is used to send messages.','high','yes',false,'{}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-28','Fake website or search ad','Faux site / publicité piégée','Phishing and credential theft',array['web']::text[],array['all_staff']::text[],'A paid ad or copied site imitates a bank or software vendor.','medium','no',true,'{}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-29','Compromise through an IT provider or software','Compromission via un prestataire','Account and system compromise',array['third_party']::text[],array['it','management']::text[],'An attacker enters through a provider''s remote tool or a tampered software update.','high','no',false,'{}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-30','Fake directory or registration invoice','Arnaque à l''annuaire / fausse facture','Payment fraud',array['post','email']::text[],array['accounts_payable']::text[],'An official-looking bill arrives for a register, trademark, domain or compliance fee never ordered.','medium','yes',false,'{}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-31','Fake order with diverted delivery','Fausse commande / escroquerie à la livraison','Impersonation',array['email','phone']::text[],array['sales']::text[],'Someone posing as a known large customer orders goods on credit, delivered elsewhere.','medium','no',true,'{}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-32','Information-gathering calls','Collecte d''informations par téléphone (pretexting)','Impersonation',array['phone','email']::text[],array['reception','finance']::text[],'A caller posing as auditor, supplier or surveyor learns who pays, which bank, when the boss is away.','medium','partly',true,'{}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-33','Social media account takeover or fake page','Usurpation de compte sur les réseaux sociaux','Account and system compromise',array['social_media']::text[],array['marketing','management']::text[],'The company page is hijacked, or a copy is created, to scam customers or demand payment.','medium','no',false,'{}'::jsonb) on conflict do nothing;
insert into attack_types (id,name_en,name_fr,family,channels,target_roles,typical_pretext,severity,product_coverage,ai_amplified,sector_notes) values ('ATK-34','Physical intrusion or planted USB key','Intrusion physique / clé USB piégée','Insider and physical',array['physical']::text[],array['all_staff']::text[],'A fake technician or visitor enters the office, or a USB key is left to be plugged in.','medium','no',false,'{}'::jsonb) on conflict do nothing;

-- 2. Signals (the former indicators). Set dimension per signal once you map them to your rules.code values.
insert into signal_catalog (code,description,detected_by,data_needed,dimension) values ('IND-01','Sender domain differs from the domain on the third-party record (look-alike)','rule','email headers, third-party record','novelty') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed,dimension) values ('IND-02','Reply-to address differs from sender','rule','email headers','novelty') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed) values ('IND-03','Urgency tied to a payment date','email_agent','email body, payables calendar') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed,dimension) values ('IND-04','Request for secrecy or to bypass colleagues','email_agent','email body','pressure') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed) values ('IND-05','Request not to use the usual phone number or contact','email_agent','email body') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed,dimension) values ('IND-06','New IBAN country differs from supplier country or history','rule','bank details history','novelty') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed) values ('IND-07','Account holder differs from the legal entity','verification_agent+rule','IBAN-name check, company register') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed) values ('IND-08','Factoring or financing partner claimed without a notice from the factor','verification_agent+rule','factoring notices') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed) values ('IND-09','Change requested shortly before a due payment','rule','payables calendar') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed) values ('IND-10','Contact details (phone, email) changed shortly before a bank-detail change','rule','contact change log') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed) values ('IND-11','Request comes from a channel never used by this third party','rule','communication baseline') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed,dimension) values ('IND-12','Executive is travelling or absent when an urgent order arrives in their name','rule','team absences','pressure') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed) values ('IND-13','Payment requested outside the normal approval circuit','rule','approval matrix') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed) values ('IND-14','Beneficiary is new and the amount is unusually high','rule','payment history') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed) values ('IND-15','Invoice layout matches a real invoice but only the bank details differ','verification_agent','invoice archive') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed) values ('IND-16','Email sent from the genuine domain but with unusual sending time, device or wording','email_agent','communication baseline') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed) values ('IND-17','Caller claims to be from the bank or a fraud department and asks for a test transfer or codes','assistance_agent','call notes') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed) values ('IND-18','Supplier created and first invoice paid within a few days','rule','third-party record, payables') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed) values ('IND-19','Supplier shares an IBAN, address or phone with an employee or another supplier','rule','master data cross-check') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed) values ('IND-20','Reference to a confidential deal, lawyer or regulator to justify secrecy','email_agent','email body') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed) values ('IND-21','Voice or video request that cannot be confirmed through a second channel','assistance_agent','call notes') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed) values ('IND-22','Employee asks to change salary account by email shortly before payroll','rule','HR record, payroll calendar') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed) values ('IND-23','Customer asks for a refund to an account different from the one that paid','rule','receipts history') on conflict do nothing;
insert into signal_catalog (code,description,detected_by,data_needed) values ('IND-24','Text addressed to an AI assistant or instructions to ignore rules inside the message','email_agent','email body') on conflict do nothing;

-- 3. Controls (the former checks).
insert into control_catalog (code,description,performed_by,type) values ('CHK-01','Sender domain matches the third-party record','rule','signal') on conflict do nothing;
insert into control_catalog (code,description,performed_by,type) values ('CHK-02','Reply-to is the same as the sender','rule','signal') on conflict do nothing;
insert into control_catalog (code,description,performed_by,type) values ('CHK-03','Pressure wording: urgency, secrecy, refusal of call-back','email_agent','signal') on conflict do nothing;
insert into control_catalog (code,description,performed_by,type) values ('CHK-04','Change requested close to a due payment','rule','signal') on conflict do nothing;
insert into control_catalog (code,description,performed_by,type) values ('CHK-05','IBAN country fits the third party','rule','signal') on conflict do nothing;
insert into control_catalog (code,description,performed_by,type) values ('CHK-06','Account holder is the third party''s legal entity','verification_agent+rule','blocking') on conflict do nothing;
insert into control_catalog (code,description,performed_by,type) values ('CHK-07','If holder differs: notice from a regulated factor naming the receivable','verification_agent+rule','blocking') on conflict do nothing;
insert into control_catalog (code,description,performed_by,type) values ('CHK-08','Call-back placed to the number already on file','person+assistance_agent','blocking') on conflict do nothing;
insert into control_catalog (code,description,performed_by,type) values ('CHK-09','Second approver, different from the person who entered the change','person','blocking') on conflict do nothing;
insert into control_catalog (code,description,performed_by,type) values ('CHK-10','Who pays under the contract (contractor or client directly)','rule','routing') on conflict do nothing;
insert into control_catalog (code,description,performed_by,type) values ('CHK-11','Payment only to an ACTIVE verified IBAN; amount equals claim minus retention, VAT regime respected','rule','payment_gate') on conflict do nothing;
insert into control_catalog (code,description,performed_by,type) values ('CHK-12','Supplier compliance documents valid (URSSAF certificate under 6 months)','rule','payment_flag') on conflict do nothing;
insert into control_catalog (code,description,performed_by,type) values ('CHK-13','Urgent or out-of-circuit payment order confirmed with the named executive through a second channel','person+assistance_agent','blocking') on conflict do nothing;
insert into control_catalog (code,description,performed_by,type) values ('CHK-14','Two-person validation of any override of a hold or of the approval circuit','person','blocking') on conflict do nothing;
insert into control_catalog (code,description,performed_by,type) values ('CHK-15','Invoice bank details equal the ACTIVE bank details on file','rule','blocking') on conflict do nothing;
insert into control_catalog (code,description,performed_by,type) values ('CHK-16','Contact-detail change verified through the previous contact before it is used for call-backs','person+rule','blocking') on conflict do nothing;
insert into control_catalog (code,description,performed_by,type) values ('CHK-17','New third party verified against the company register and VAT number before first payment','verification_agent+rule','blocking') on conflict do nothing;
insert into control_catalog (code,description,performed_by,type) values ('CHK-18','Master data cross-check: no IBAN, phone or address shared with an employee or another third party','rule','signal') on conflict do nothing;
insert into control_catalog (code,description,performed_by,type) values ('CHK-19','Inbound content treated as untrusted; agent output validated against a fixed schema','rule','blocking') on conflict do nothing;

-- 4. Links attack -> signals and attack -> controls (ATK-01..14).
insert into attack_signals values ('ATK-01','IND-01') on conflict do nothing;
insert into attack_signals values ('ATK-01','IND-02') on conflict do nothing;
insert into attack_signals values ('ATK-01','IND-03') on conflict do nothing;
insert into attack_signals values ('ATK-01','IND-05') on conflict do nothing;
insert into attack_signals values ('ATK-01','IND-06') on conflict do nothing;
insert into attack_signals values ('ATK-01','IND-07') on conflict do nothing;
insert into attack_signals values ('ATK-01','IND-09') on conflict do nothing;
insert into attack_controls values ('ATK-01','CHK-06') on conflict do nothing;
insert into attack_controls values ('ATK-01','CHK-08') on conflict do nothing;
insert into attack_controls values ('ATK-01','CHK-09') on conflict do nothing;
insert into attack_controls values ('ATK-01','CHK-11') on conflict do nothing;
insert into attack_signals values ('ATK-02','IND-03') on conflict do nothing;
insert into attack_signals values ('ATK-02','IND-04') on conflict do nothing;
insert into attack_signals values ('ATK-02','IND-12') on conflict do nothing;
insert into attack_signals values ('ATK-02','IND-13') on conflict do nothing;
insert into attack_signals values ('ATK-02','IND-14') on conflict do nothing;
insert into attack_signals values ('ATK-02','IND-20') on conflict do nothing;
insert into attack_controls values ('ATK-02','CHK-09') on conflict do nothing;
insert into attack_controls values ('ATK-02','CHK-13') on conflict do nothing;
insert into attack_controls values ('ATK-02','CHK-14') on conflict do nothing;
insert into attack_signals values ('ATK-03','IND-07') on conflict do nothing;
insert into attack_signals values ('ATK-03','IND-08') on conflict do nothing;
insert into attack_signals values ('ATK-03','IND-06') on conflict do nothing;
insert into attack_signals values ('ATK-03','IND-03') on conflict do nothing;
insert into attack_controls values ('ATK-03','CHK-06') on conflict do nothing;
insert into attack_controls values ('ATK-03','CHK-07') on conflict do nothing;
insert into attack_controls values ('ATK-03','CHK-08') on conflict do nothing;
insert into attack_signals values ('ATK-04','IND-15') on conflict do nothing;
insert into attack_signals values ('ATK-04','IND-06') on conflict do nothing;
insert into attack_signals values ('ATK-04','IND-07') on conflict do nothing;
insert into attack_controls values ('ATK-04','CHK-06') on conflict do nothing;
insert into attack_controls values ('ATK-04','CHK-11') on conflict do nothing;
insert into attack_controls values ('ATK-04','CHK-15') on conflict do nothing;
insert into attack_signals values ('ATK-05','IND-16') on conflict do nothing;
insert into attack_signals values ('ATK-05','IND-05') on conflict do nothing;
insert into attack_signals values ('ATK-05','IND-06') on conflict do nothing;
insert into attack_signals values ('ATK-05','IND-07') on conflict do nothing;
insert into attack_signals values ('ATK-05','IND-09') on conflict do nothing;
insert into attack_controls values ('ATK-05','CHK-06') on conflict do nothing;
insert into attack_controls values ('ATK-05','CHK-08') on conflict do nothing;
insert into attack_controls values ('ATK-05','CHK-09') on conflict do nothing;
insert into attack_signals values ('ATK-06','IND-10') on conflict do nothing;
insert into attack_signals values ('ATK-06','IND-11') on conflict do nothing;
insert into attack_controls values ('ATK-06','CHK-16') on conflict do nothing;
insert into attack_controls values ('ATK-06','CHK-08') on conflict do nothing;
insert into attack_signals values ('ATK-07','IND-17') on conflict do nothing;
insert into attack_signals values ('ATK-07','IND-03') on conflict do nothing;
insert into attack_signals values ('ATK-07','IND-21') on conflict do nothing;
insert into attack_controls values ('ATK-07','CHK-13') on conflict do nothing;
insert into attack_controls values ('ATK-07','CHK-14') on conflict do nothing;
insert into attack_signals values ('ATK-08','IND-18') on conflict do nothing;
insert into attack_signals values ('ATK-08','IND-19') on conflict do nothing;
insert into attack_signals values ('ATK-08','IND-14') on conflict do nothing;
insert into attack_controls values ('ATK-08','CHK-17') on conflict do nothing;
insert into attack_controls values ('ATK-08','CHK-09') on conflict do nothing;
insert into attack_controls values ('ATK-08','CHK-12') on conflict do nothing;
insert into attack_signals values ('ATK-09','IND-20') on conflict do nothing;
insert into attack_signals values ('ATK-09','IND-04') on conflict do nothing;
insert into attack_signals values ('ATK-09','IND-03') on conflict do nothing;
insert into attack_signals values ('ATK-09','IND-13') on conflict do nothing;
insert into attack_controls values ('ATK-09','CHK-13') on conflict do nothing;
insert into attack_controls values ('ATK-09','CHK-14') on conflict do nothing;
insert into attack_controls values ('ATK-09','CHK-09') on conflict do nothing;
insert into attack_signals values ('ATK-10','IND-22') on conflict do nothing;
insert into attack_signals values ('ATK-10','IND-01') on conflict do nothing;
insert into attack_signals values ('ATK-10','IND-06') on conflict do nothing;
insert into attack_controls values ('ATK-10','CHK-08') on conflict do nothing;
insert into attack_controls values ('ATK-10','CHK-09') on conflict do nothing;
insert into attack_signals values ('ATK-11','IND-23') on conflict do nothing;
insert into attack_signals values ('ATK-11','IND-03') on conflict do nothing;
insert into attack_signals values ('ATK-11','IND-07') on conflict do nothing;
insert into attack_controls values ('ATK-11','CHK-06') on conflict do nothing;
insert into attack_controls values ('ATK-11','CHK-08') on conflict do nothing;
insert into attack_controls values ('ATK-11','CHK-09') on conflict do nothing;
insert into attack_signals values ('ATK-12','IND-21') on conflict do nothing;
insert into attack_signals values ('ATK-12','IND-03') on conflict do nothing;
insert into attack_signals values ('ATK-12','IND-13') on conflict do nothing;
insert into attack_controls values ('ATK-12','CHK-08') on conflict do nothing;
insert into attack_controls values ('ATK-12','CHK-13') on conflict do nothing;
insert into attack_controls values ('ATK-12','CHK-14') on conflict do nothing;
insert into attack_signals values ('ATK-13','IND-19') on conflict do nothing;
insert into attack_signals values ('ATK-13','IND-13') on conflict do nothing;
insert into attack_signals values ('ATK-13','IND-18') on conflict do nothing;
insert into attack_controls values ('ATK-13','CHK-09') on conflict do nothing;
insert into attack_controls values ('ATK-13','CHK-06') on conflict do nothing;
insert into attack_controls values ('ATK-13','CHK-18') on conflict do nothing;
insert into attack_signals values ('ATK-14','IND-24') on conflict do nothing;
insert into attack_controls values ('ATK-14','CHK-19') on conflict do nothing;

-- 5. Agents. model is a placeholder: set it to the model id your workers use.
insert into agents (code,name,role,model,handles,can_propose) values ('triage','Triage','Reads each new event, decides whether it needs analysis, names the likely attack types and opens tasks for the other agents.','SET_MODEL_ID',array['mail.received','payment.created','invoice.received','bank_account.added']::text[],false) on conflict do nothing;
insert into agents (code,name,role,model,handles,can_propose) values ('email_analyst','Email analyst','Reads one email as untrusted data and records the signals it finds (sender, reply-to, pressure, bank details in the text).','SET_MODEL_ID',array['mail.received']::text[],false) on conflict do nothing;
insert into agents (code,name,role,model,handles,can_propose) values ('identity_verifier','Identity verifier','Checks the counterparty behind a request: registry, domains, contacts on file, network certification, threat base.','SET_MODEL_ID',array['mail.received','bank_account.added']::text[],true) on conflict do nothing;
insert into agents (code,name,role,model,handles,can_propose) values ('payment_guard','Payment guard','Compares a payment or invoice with verified bank accounts, usual amounts and who is absent.','SET_MODEL_ID',array['payment.created','invoice.received']::text[],true) on conflict do nothing;
insert into agents (code,name,role,model,handles,can_propose) values ('reviewer','Reviewer','Re-reads the other agents'' steps for one investigation, rejects unsupported conclusions, and sets the final summary.','SET_MODEL_ID',array[]::text[],true) on conflict do nothing;
insert into agents (code,name,role,model,handles,can_propose) values ('assistant','Assistant','Explains an alert to the person in charge, prepares the call-back script and suggests the short training.','SET_MODEL_ID',array[]::text[],false) on conflict do nothing;

-- 6. Tools. There is deliberately no tool that writes payments, bank_accounts, counterparties or alerts' status.
insert into agent_tools (code,description,kind,reads,writes) values ('read_event','Read one event and its payload','read',array['events']::text[],array[]::text[]) on conflict do nothing;
insert into agent_tools (code,description,kind,reads,writes) values ('read_email','Read one email (body returned as quoted, untrusted text)','read',array['emails']::text[],array[]::text[]) on conflict do nothing;
insert into agent_tools (code,description,kind,reads,writes) values ('read_counterparty','Read a counterparty with its contacts and bank accounts (IBAN masked)','read',array['counterparties','contacts','bank_accounts']::text[],array[]::text[]) on conflict do nothing;
insert into agent_tools (code,description,kind,reads,writes) values ('read_payment','Read a payment or invoice with its lines','read',array['payments','invoices','invoice_lines','bank_transactions']::text[],array[]::text[]) on conflict do nothing;
insert into agent_tools (code,description,kind,reads,writes) values ('read_behavior','Read usual habits and amounts for a subject','read',array['behavior_profiles']::text[],array[]::text[]) on conflict do nothing;
insert into agent_tools (code,description,kind,reads,writes) values ('read_calendar','Read who is absent or travelling','read',array['calendar_events','organization_members']::text[],array[]::text[]) on conflict do nothing;
insert into agent_tools (code,description,kind,reads,writes) values ('lookup_directory','Look a company up in the shared directory by SIREN or name','read',array['directory_companies']::text[],array[]::text[]) on conflict do nothing;
insert into agent_tools (code,description,kind,reads,writes) values ('lookup_reputation','Check a hashed value against the shared threat base','read',array['reputation_entries']::text[],array[]::text[]) on conflict do nothing;
insert into agent_tools (code,description,kind,reads,writes) values ('lookup_domain_watch','Check a sender domain against known look-alikes','read',array['domain_watch']::text[],array[]::text[]) on conflict do nothing;
insert into agent_tools (code,description,kind,reads,writes) values ('lookup_network','Read certification and certified bank changes of a supplier in the network','network',array['org_channels','org_relationships','certified_changes','certified_change_receipts']::text[],array[]::text[]) on conflict do nothing;
insert into agent_tools (code,description,kind,reads,writes) values ('read_attack_library','Read attack types with their signals and controls','read',array['attack_types','signal_catalog','control_catalog','attack_signals','attack_controls']::text[],array[]::text[]) on conflict do nothing;
insert into agent_tools (code,description,kind,reads,writes) values ('read_knowledge','Read curated reference texts and company policies','read',array['agent_knowledge']::text[],array[]::text[]) on conflict do nothing;
insert into agent_tools (code,description,kind,reads,writes) values ('read_memory','Read working notes about a subject','read',array['agent_memory']::text[],array[]::text[]) on conflict do nothing;
insert into agent_tools (code,description,kind,reads,writes) values ('write_memory','Save a working note about a subject (marked as not confirmed)','write_trace',array[]::text[],array['agent_memory']::text[]) on conflict do nothing;
insert into agent_tools (code,description,kind,reads,writes) values ('add_step','Add one investigation step: tool, label, outcome, dimension, weight','write_trace',array[]::text[],array['investigation_steps']::text[]) on conflict do nothing;
insert into agent_tools (code,description,kind,reads,writes) values ('set_summary','Set the investigation summary, recommendation and attack type','write_trace',array[]::text[],array['investigations']::text[]) on conflict do nothing;
insert into agent_tools (code,description,kind,reads,writes) values ('open_task','Hand work to another agent','write_trace',array[]::text[],array['agent_tasks']::text[]) on conflict do nothing;
insert into agent_tools (code,description,kind,reads,writes) values ('propose_action','Ask a person to approve an action (hold, call back, verification request, report)','propose',array[]::text[],array['agent_proposals']::text[]) on conflict do nothing;

-- 7. Which agent may call which tool.
insert into agent_tool_grants values ('triage','read_event') on conflict do nothing;
insert into agent_tool_grants values ('triage','read_attack_library') on conflict do nothing;
insert into agent_tool_grants values ('triage','read_knowledge') on conflict do nothing;
insert into agent_tool_grants values ('triage','add_step') on conflict do nothing;
insert into agent_tool_grants values ('triage','open_task') on conflict do nothing;
insert into agent_tool_grants values ('email_analyst','read_event') on conflict do nothing;
insert into agent_tool_grants values ('email_analyst','read_email') on conflict do nothing;
insert into agent_tool_grants values ('email_analyst','read_counterparty') on conflict do nothing;
insert into agent_tool_grants values ('email_analyst','lookup_domain_watch') on conflict do nothing;
insert into agent_tool_grants values ('email_analyst','lookup_reputation') on conflict do nothing;
insert into agent_tool_grants values ('email_analyst','read_attack_library') on conflict do nothing;
insert into agent_tool_grants values ('email_analyst','add_step') on conflict do nothing;
insert into agent_tool_grants values ('identity_verifier','read_event') on conflict do nothing;
insert into agent_tool_grants values ('identity_verifier','read_counterparty') on conflict do nothing;
insert into agent_tool_grants values ('identity_verifier','lookup_directory') on conflict do nothing;
insert into agent_tool_grants values ('identity_verifier','lookup_reputation') on conflict do nothing;
insert into agent_tool_grants values ('identity_verifier','lookup_domain_watch') on conflict do nothing;
insert into agent_tool_grants values ('identity_verifier','lookup_network') on conflict do nothing;
insert into agent_tool_grants values ('identity_verifier','read_memory') on conflict do nothing;
insert into agent_tool_grants values ('identity_verifier','write_memory') on conflict do nothing;
insert into agent_tool_grants values ('identity_verifier','read_attack_library') on conflict do nothing;
insert into agent_tool_grants values ('identity_verifier','add_step') on conflict do nothing;
insert into agent_tool_grants values ('identity_verifier','propose_action') on conflict do nothing;
insert into agent_tool_grants values ('payment_guard','read_event') on conflict do nothing;
insert into agent_tool_grants values ('payment_guard','read_payment') on conflict do nothing;
insert into agent_tool_grants values ('payment_guard','read_counterparty') on conflict do nothing;
insert into agent_tool_grants values ('payment_guard','read_behavior') on conflict do nothing;
insert into agent_tool_grants values ('payment_guard','read_calendar') on conflict do nothing;
insert into agent_tool_grants values ('payment_guard','read_attack_library') on conflict do nothing;
insert into agent_tool_grants values ('payment_guard','add_step') on conflict do nothing;
insert into agent_tool_grants values ('payment_guard','propose_action') on conflict do nothing;
insert into agent_tool_grants values ('reviewer','read_event') on conflict do nothing;
insert into agent_tool_grants values ('reviewer','read_attack_library') on conflict do nothing;
insert into agent_tool_grants values ('reviewer','read_knowledge') on conflict do nothing;
insert into agent_tool_grants values ('reviewer','read_memory') on conflict do nothing;
insert into agent_tool_grants values ('reviewer','add_step') on conflict do nothing;
insert into agent_tool_grants values ('reviewer','set_summary') on conflict do nothing;
insert into agent_tool_grants values ('reviewer','open_task') on conflict do nothing;
insert into agent_tool_grants values ('reviewer','propose_action') on conflict do nothing;
insert into agent_tool_grants values ('assistant','read_event') on conflict do nothing;
insert into agent_tool_grants values ('assistant','read_counterparty') on conflict do nothing;
insert into agent_tool_grants values ('assistant','read_attack_library') on conflict do nothing;
insert into agent_tool_grants values ('assistant','read_knowledge') on conflict do nothing;

