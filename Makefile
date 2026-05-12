.PHONY: help up down restart logs clean db-generate db-push db-studio seed build dev

help:
	@echo "╔════════════════════════════════════════════════════════════╗"
	@echo "║         SUSTPA API - Commandes Disponibles                ║"
	@echo "╠════════════════════════════════════════════════════════════╣"
	@echo "║ make up          - Démarre Docker (DB + API)               ║"
	@echo "║ make down        - Arrête tous les conteneurs              ║"
	@echo "║ make restart     - Redémarre les services                  ║"
	@echo "║ make logs        - Affiche les logs en temps réel          ║"
	@echo "║ make clean       - Supprime volumes et conteneurs          ║"
	@echo "║ make db-generate - Génère les migrations Drizzle           ║"
	@echo "║ make db-push     - Pousse le schéma vers Postgres          ║"
	@echo "║ make db-studio   - Lance Drizzle Studio (GUI)              ║"
	@echo "║ make seed        - Remplit la DB avec données de test      ║"
	@echo "║ make build       - Build l'image Docker de production      ║"
	@echo "║ make dev         - Lance le serveur en mode développement  ║"
	@echo "╚════════════════════════════════════════════════════════════╝"

up:
	docker compose up -d
	@echo "✅ Services démarrés : PostgreSQL + API"

down:
	docker compose down
	@echo "🛑 Services arrêtés"

restart:
	docker compose restart
	@echo "🔄 Services redémarrés"

logs:
	docker compose logs -f

clean:
	docker compose down -v --remove-orphans
	@echo "🧹 Nettoyage complet effectué"

db-generate:
	npx drizzle-kit generate
	@echo "📝 Migrations générées dans ./drizzle"

db-push:
	npx drizzle-kit push
	@echo "🚀 Schéma poussé vers PostgreSQL"

db-studio:
	npx drizzle-kit studio
	@echo "🎨 Drizzle Studio lancé sur https://local.drizzle.studio"

seed:
	npx tsx src/database/seeds/seed.ts
	@echo "🌱 Base de données remplie avec les données de test"
	
build:
	docker compose build --no-cache
	@echo "🏗️  Image Docker construite"

dev:
	npm run start:dev
	@echo "💻 Serveur NestJS en mode développement"