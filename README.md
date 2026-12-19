# Sonia Créa — Atelier de couture

Site en français avec React, TypeScript et Vite : présentation de Sonia et de ses 14 ans de passion, prestations, galerie filtrable, CV et formulaire de contact. `/admin` permet de suivre les demandes, répondre par e-mail, supprimer une demande, publier des créations, modifier leurs titres et catégories, les réorganiser et remplacer le portrait.

## Démarrer

Node.js 24 LTS recommandé (également utilisé par les Cloud Functions).

```sh
npm install
npm --prefix functions ci
cp .env.example .env
npm run dev
```

Sans configuration Firebase, la vitrine et les images initiales fonctionnent. Le formulaire et la connexion sont désactivés avec un message explicite : aucun envoi ni connexion ne sont simulés.

## Architecture

```text
src/
  pages/          Vitrine et espace administrateur
  components/     Formulaires, galerie et boîte de réception
  hooks/          Abonnement au contenu du site
  data/           Galerie initiale et validation du contenu
  lib/            Connexion Firebase et opérations de gestion
public/
  images/creations/  Photos initiales renommées
  documents/        CV téléchargeable
assets/archive/     Originaux non publiés
functions/src/      Formulaire serveur et validation partagée
tests/              Tests métier, règles et parcours navigateur
```

La galerie et le portrait sont conservés dans `site/content` (Firestore). Les nouvelles images sont dans `site/` (Storage). Les demandes sont dans `contacts`. Le document de contenu est créé automatiquement lors de la première modification administrateur ; avant cela, la galerie initiale est utilisée. Les modifications utilisent des transactions pour conserver les mises à jour concurrentes. La galerie est limitée à 100 photos. Dans `/admin`, le sélecteur « Position dans la galerie » place directement une photo à la position choisie et décale les autres sans changer leur ordre relatif ; les boutons Monter / Descendre restent disponibles. L’ordre est enregistré automatiquement et fonctionne aussi sur mobile et au clavier. La position 1 est affichée en premier dans la galerie publique et sert de couverture ; les filtres conservent cet ordre.

Les photos représentant des personnes, notamment des enfants, sont conservées dans `assets/archive` plutôt que publiées automatiquement. Elles pourront être ajoutées depuis `/admin` après vérification du droit à l’image. Les autres photos sont déjà présentées. `backup-fr-translations.jpeg` est également archivé. Retirer une photo initiale de la galerie ne supprime pas son fichier public : pour la dépublier complètement, retirez aussi le fichier de `public/images/creations` et redéployez. Les nouvelles images retirées sont supprimées de Storage.

Le portrait `public/images/moi.jpeg` apparaît dans « Mon histoire », avec un cadrage sur le haut du corps et un fondu en bas. Il est aussi affiché dans `/admin`. Un portrait téléversé depuis `/admin` le remplace ; si aucun portrait n’est configuré dans Firestore, la photo locale reste affichée. Le CV fourni est public et accessible depuis la présentation : vérifiez que ses informations peuvent être publiées.

## Configurer Firebase avant la mise en ligne

1. Créez ou sélectionnez un projet Firebase et enregistrez une application Web. Recopiez les valeurs de sa configuration dans `.env` (`VITE_FIREBASE_*`). Les valeurs Web Firebase ne sont pas des secrets administrateur ; ne placez jamais de clé de compte de service dans une variable `VITE_*`.
2. Activez Firestore et Cloud Storage. Choisissez leur localisation avec soin avant création. La fonction de contact utilise `europe-west1`. Le forfait Blaze est nécessaire au déploiement des fonctions et à l’utilisation de Storage selon les conditions Firebase.
3. Activez **Authentication → E-mail/Mot de passe** uniquement. Créez les comptes autorisés dans **Authentication → Utilisateurs → Ajouter un utilisateur**. Aucun formulaire ni appel d’inscription n’existe dans le site. Tous les comptes e-mail/mot de passe du projet ont les mêmes droits sur les demandes et les images : utilisez un projet dédié à l’atelier.
4. **Fermez impérativement la création publique de comptes au niveau du service**, pas seulement dans l’interface. Firebase Auth autorise autrement une inscription directe par API, même sans bouton sur le site. Avec Identity Platform, désactivez les inscriptions utilisateur (`client.permissions.disabledUserSignup: true` dans la configuration du projet Identity Toolkit). Les comptes restent créables avec la console ou l’Admin SDK. Si cette option n’est pas disponible, activez Identity Platform avant publication. Désactivez les autres fournisseurs de connexion. Activez aussi la protection contre l’énumération des e-mails.
5. Ajoutez les domaines du site dans les domaines autorisés d’Authentication. Dans Google Cloud **Fraud Defense**, sélectionnez le même projet, activez l’API reCAPTCHA Enterprise si nécessaire et créez une clé **Web basée sur un score**, sans challenge par case à cocher. Autorisez les domaines de production, notamment `sonia-crea-atelier-couture.web.app` (sans protocole ni chemin), mais pas `localhost`. Enregistrez cette clé dans Firebase **App Check → application Web → Fraud Defense (reCAPTCHA Enterprise)** et renseignez la même clé de site publique dans `VITE_RECAPTCHA_SITE_KEY`. Le site utilise `ReCaptchaEnterpriseProvider` : une ancienne clé reCAPTCHA classique v3 ne convient pas. Aucune clé secrète n’est nécessaire dans le code du site. La fonction publique exige toujours un jeton App Check en production ; sans clé de site, le formulaire est désactivé. Recompilez et redéployez Hosting après tout changement de clé.
6. Configurez une politique **TTL Firestore** sur `contactLimits.expiresAt` pour supprimer les compteurs anti-spam expirés. La fonction limite les demandes à cinq par heure et par empreinte de connexion ; elle ne stocke pas l’adresse IP brute. Un identifiant unique empêche les doublons lors d’une nouvelle tentative du même envoi.
7. Définissez les règles de conservation des demandes de votre atelier et supprimez les données devenues inutiles dans `/admin`. Avant publication, complétez les mentions légales et la politique de confidentialité selon votre activité (identité de l’éditeur, coordonnées professionnelles, hébergeur, durée de conservation, exercice des droits). Aucune adresse ou information professionnelle manquante n’a été inventée.

Les règles Firestore refusent tout accès public aux demandes et toute création directe : le formulaire passe par une Cloud Function qui valide la prestation, le budget, les coordonnées, la description et le consentement. Les administrateurs peuvent seulement changer le statut d’une demande ou la supprimer, pas réécrire les données du client. Storage accepte uniquement les comptes connectés par mot de passe pour les écritures, et les images JPEG/PNG/WebP de 8 Mio maximum. Le contenu public est lisible sans connexion.

La réponse par e-mail ouvre votre logiciel de messagerie. Il n’y a pas d’envoi automatique d’e-mails ni de notifications : les demandes sont enregistrées et consultables dans l’espace atelier.

## Déployer

```sh
npx firebase login
npx firebase use --add
npm run deploy
```

Cette commande compile la vitrine et déploie Hosting, les règles Firestore/Storage et la fonction de contact. Hosting sert `dist` et redirige `/admin` vers l’application React. Toute modification de `.env` nécessite une nouvelle compilation.

## Vérifier

```sh
npm run build
npm --prefix functions run build
npm test
npm run test:rules
npm run test:browser
npm run test:integration
```

Les tests navigateur utilisent Chromium et le port `4178`, sans réutiliser un serveur existant. Si Chromium manque : `npx playwright install chromium`. Les tests de règles et d’intégration nécessitent Java 21 minimum et utilisent exclusivement le projet fictif `demo-sonia`. Le test d’intégration vérifie un envoi réel dans l’émulateur, les erreurs de connexion, le suivi des demandes, le téléversement, la réorganisation, le portrait, la persistance après rechargement, la suppression et la déconnexion.

Pour travailler manuellement avec les émulateurs, renseignez dans `.env` des valeurs de test non vides, `VITE_FIREBASE_PROJECT_ID=demo-sonia`, `VITE_FIREBASE_STORAGE_BUCKET=demo-sonia.firebasestorage.app` et `VITE_USE_EMULATORS=true`, puis lancez `npm run emulators` et `npm run dev` dans deux terminaux. Créez le compte de test depuis l’interface d’émulation (`http://127.0.0.1:4000`). App Check n’est désactivé que dans la fonction exécutée par les émulateurs. La compilation de production ignore `VITE_USE_EMULATORS=true` pour ne jamais diriger le site publié vers localhost.
