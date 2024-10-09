DB_COMPOSE_FILE = db-compose.yml
MAIN_COMPOSE_FILE = docker-compose.yml

.PHONY: start down restart logs run-migrations run-seeders undo-migrations undo-seeders

start:
	echo "Building services..."
	docker compose build --no-cache

	echo "Starting databases..."
	docker compose -f $(DB_COMPOSE_FILE) up -d

	chmod +x ./scripts

	sh	./scripts/wait-for-db.sh

	echo "Installing dependencies..."
	sh ./scripts/initialize.sh

	echo "Starting main services..."
	docker compose -f $(MAIN_COMPOSE_FILE) up -d

down:
	docker compose -f $(MAIN_COMPOSE_FILE) down
	docker compose -f $(DB_COMPOSE_FILE) down
