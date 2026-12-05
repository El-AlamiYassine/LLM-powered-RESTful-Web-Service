# Darija Translator – LLM-Powered Moroccan Darija Translator

## 1. Présentation du projet

Darija Translator est un projet universitaire qui consiste à développer une application intelligente capable de traduire du texte vers la darija marocaine en utilisant les grands modèles de langage (LLM).

L'objectif est de faciliter la compréhension et la communication en darija grâce à l'intelligence artificielle.

## 2. Architecture technique

Le projet repose sur une architecture client-serveur.

Le backend est développé en Java avec Spring Boot. Il expose un service REST qui reçoit les demandes de traduction, communique avec un modèle de langage et retourne le résultat au client.

L'endpoint principal est :

`POST /api/translate`

Le service utilise une authentification HTTP Basic pour protéger l'accès à l'API.

## 3. Fonctionnement

Le fonctionnement général est le suivant :

1. L'utilisateur saisit un texte.
2. Le client envoie une requête HTTP au backend.
3. Le backend vérifie l'authentification.
4. Le service de traduction transmet le texte au modèle LLM.
5. Le modèle génère une traduction en darija marocaine.
6. Le backend retourne le résultat au client sous format JSON.

## 4. Technologies

- Java : développement backend.
- Spring Boot : création de l'API REST.
- Maven : gestion des dépendances.
- Groq : modèle LLM initialement utilisé.
- Chrome Extension Manifest V3 : intégration dans le navigateur.
- PHP et Python : clients de communication avec l'API.
- React Native : développement du client mobile.

## 5. Extension Chrome

L'extension Chrome permet à l'utilisateur de sélectionner du texte sur une page web et de demander sa traduction vers la darija marocaine.

Elle utilise le menu contextuel et le panneau latéral de Chrome pour présenter le résultat.

## 6. Sécurité

L'API utilise l'authentification HTTP Basic. Les requêtes doivent être authentifiées avant d'accéder au service de traduction.

## 7. Objectifs pédagogiques

Ce projet permet de mettre en pratique :
- Le développement de services REST avec Spring Boot.
- L'intégration d'un grand modèle de langage.
- La communication entre plusieurs clients et un backend.
- L'authentification d'une API.
- Le développement d'une extension Chrome.
- L'intégration de technologies modernes dans une architecture distribuée.

## 8. Conclusion

Darija Translator illustre l'utilisation de l'intelligence artificielle pour valoriser la langue marocaine et rendre la traduction vers la darija plus accessible à travers différentes plateformes.
