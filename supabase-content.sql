-- ============================================================
-- MARCUS VANCE — Contenu (exécuter après supabase-setup.sql)
-- ============================================================

-- Vider le contenu existant pour repartir propre
DELETE FROM lessons;
DELETE FROM course_sections;
DELETE FROM download_events;
DELETE FROM content_views;
DELETE FROM favorites WHERE item_type IN ('course', 'podcast');
DELETE FROM podcasts;
DELETE FROM courses;

-- ─── COURS ───────────────────────────────────────────────────

INSERT INTO courses (slug, title, excerpt, category, min_contribution) VALUES
  ('marketing-digital-fondamentaux', 'Marketing Digital — Les Fondamentaux', 'Maîtrisez les bases du marketing digital pour développer votre audience et acquérir vos premiers clients en ligne.', 'Marketing', 0),
  ('funnels-conversion', 'Funnels de Conversion — De 0 à 100K', 'Construisez des tunnels de vente automatisés qui convertissent des visiteurs en clients et génèrent des revenus prévisibles.', 'Funnels', 0),
  ('business-en-ligne', 'Lancer son Business en Ligne', 'Du concept à la première vente : le guide complet pour l''entrepreneur qui part de zéro et veut aller vite.', 'Business', 0),
  ('content-marketing-avance', 'Content Marketing Avancé', 'Créez du contenu qui attire, engage et convertit votre audience cible sans dépenser en publicité.', 'Content', 25),
  ('mindset-entrepreneur', 'Mindset de l''Entrepreneur Performant', 'Développez la psychologie des grands entrepreneurs pour dépasser vos limites et maintenir un haut niveau de performance.', 'Mindset', 25),
  ('email-marketing-automation', 'Email Marketing & Automation', 'Construisez des séquences email automatisées qui vendent pendant que vous dormez — de 0 à 50K abonnés.', 'Marketing', 50),
  ('reseaux-sociaux-croissance', 'Réseaux Sociaux — Croissance Organique', 'Passez de 0 à 10 000 abonnés engagés avec des stratégies organique éprouvées sur Instagram, TikTok et LinkedIn.', 'Content', 50);

-- Sections pour "Marketing Digital — Les Fondamentaux"
INSERT INTO course_sections (course_id, title, sort_order)
SELECT c.id, v.title, v.ord
FROM courses c,
(VALUES
  ('Introduction au Marketing Digital', 1),
  ('Les Piliers du Marketing Online', 2),
  ('Stratégie et Mise en Oeuvre', 3),
  ('Analytics et Optimisation', 4)
) AS v(title, ord)
WHERE c.slug = 'marketing-digital-fondamentaux';

-- Leçons pour la section 1
INSERT INTO lessons (section_id, title, content, duration_min, sort_order)
SELECT cs.id, v.title, v.content, v.dur, v.ord
FROM course_sections cs
JOIN courses c ON c.id = cs.course_id
  AND c.slug = 'marketing-digital-fondamentaux'
  AND cs.title = 'Introduction au Marketing Digital',
(VALUES
  ('Qu''est-ce que le Marketing Digital ?',
   E'# Qu''est-ce que le Marketing Digital ?\n\nLe marketing digital englobe toutes les actions marketing réalisées sur des supports numériques.\n\n## Les canaux principaux\n\n- **SEO** — Référencement naturel sur les moteurs de recherche\n- **SEA** — Publicité payante (Google Ads, Meta Ads)\n- **Social Media** — Présence sur les réseaux sociaux\n- **Email Marketing** — Communication directe avec vos prospects\n- **Content Marketing** — Création de contenu à valeur ajoutée\n\n## Pourquoi le marketing digital ?\n\nL''avantage principal : **la mesurabilité**. Contrairement au marketing traditionnel, chaque action est trackable et optimisable en temps réel.\n\n> *"Le marketing digital n''est pas une option, c''est une nécessité."* — Marcus Vance',
   8, 1),
  ('L''Écosystème Digital en 2024',
   E'# L''Écosystème Digital en 2024\n\n## Les chiffres clés\n\n- 5,4 milliards d''utilisateurs internet dans le monde\n- 4,9 milliards d''utilisateurs des réseaux sociaux\n- 65% des achats commencent par une recherche en ligne\n\n## Les plateformes qui dominent\n\n**Pour le B2C :**\n- Instagram, TikTok, YouTube\n- Google (SEO + Ads)\n- Facebook\n\n**Pour le B2B :**\n- LinkedIn\n- Google Search\n- Email\n\n## Votre priorité\n\nChoisissez **2 canaux maximum** au départ. La dispersion est l''ennemi de la croissance.',
   12, 2),
  ('Définir Votre Audience Cible',
   E'# Définir Votre Audience Cible\n\n## Le Buyer Persona\n\nUn buyer persona est une représentation semi-fictive de votre client idéal.\n\n### Questions essentielles :\n1. Qui est-il ? (âge, profession, revenus)\n2. Quels sont ses problèmes ?\n3. Quels sont ses objectifs ?\n4. Où consomme-t-il son information ?\n5. Qu''est-ce qui le motive à acheter ?\n\n## L''erreur classique\n\nTrop d''entrepreneurs veulent cibler "tout le monde". Résultat : ils ne touchent personne.\n\n**Plus votre niche est précise, plus votre message est fort.**',
   15, 3),
  ('Construire Votre Présence en Ligne',
   E'# Construire Votre Présence en Ligne\n\n## Les 4 piliers d''une présence digitale solide\n\n### 1. Site web / Landing page\nVotre base. Tout votre marketing doit pointer vers un endroit que vous contrôlez.\n\n### 2. Réseaux sociaux\nChoisissez 1-2 plateformes et soyez excellent plutôt que présent partout.\n\n### 3. Email list\nVotre actif le plus précieux. Aucun algorithme ne peut vous le retirer.\n\n### 4. Contenu\nPubliez régulièrement. La consistance bat le talent.',
   10, 4)
) AS v(title, content, dur, ord);

-- ─── PODCASTS ────────────────────────────────────────────────

INSERT INTO podcasts (series_title, episode_title, episode_number, audio_url, duration_sec, description, category, min_contribution) VALUES
  ('Marcus Intelligence', 'Comment j''ai généré 100K€ en 90 jours', 1, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', 2700, 'Dans cet épisode, Marcus décrypte les stratégies exactes qui lui ont permis d''atteindre 100 000€ de revenus en seulement 3 mois. Méthodes, outils, mindset — tout est révélé.', 'Business', 0),
  ('Marcus Intelligence', 'Le Secret des Entrepreneurs qui Réussissent', 2, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3', 2100, 'Après avoir interviewé 50 entrepreneurs à 7 chiffres, Marcus partage le dénominateur commun de leur succès. Ce n''est pas ce que vous pensez.', 'Mindset', 0),
  ('Marcus Intelligence', 'Funnels qui Convertissent à 30%', 3, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3', 3300, 'Analyse détaillée d''un funnel qui convertit 3 visiteurs sur 10 en clients payants. Marcus décompose chaque étape et explique le pourquoi de chaque élément.', 'Funnels', 0),
  ('Business Hacks', 'Automatiser son Business en 7 Étapes', 1, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3', 1800, 'Comment construire un système qui tourne sans vous 80% du temps. Les 7 automatisations indispensables pour tout entrepreneur sérieux.', 'Business', 0),
  ('Business Hacks', 'Email Marketing : de 0 à 50K Abonnés', 2, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3', 2400, 'La stratégie complète pour construire une liste email qualifiée et monétisable. Marcus partage ses templates et séquences.', 'Marketing', 0),
  ('Marketing Mastery', 'Instagram : Algorithme Décrypté 2024', 1, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3', 2900, 'Comment l''algorithme Instagram fonctionne vraiment et comment en tirer profit. Les tactiques que les créateurs à 100K+ abonnés utilisent.', 'Marketing', 25),
  ('Marketing Mastery', 'Content Strategy pour Entrepreneurs', 2, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3', 3100, 'Créer du contenu qui convertit sans passer 8h par jour sur les réseaux. Le système de Marcus pour produire en masse.', 'Content', 25),
  ('Mindset Premium', 'Vaincre le Syndrome de l''Imposteur', 1, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3', 2200, 'Episode exclusif sur la psychologie du succès. Comment les meilleurs entrepreneurs surmontent la peur du jugement et agissent malgré tout.', 'Mindset', 50);

-- Vérification
SELECT 'Cours:' as type, count(*) as nb FROM courses
UNION ALL SELECT 'Podcasts:', count(*) FROM podcasts
UNION ALL SELECT 'Sections:', count(*) FROM course_sections
UNION ALL SELECT 'Lecons:', count(*) FROM lessons;
