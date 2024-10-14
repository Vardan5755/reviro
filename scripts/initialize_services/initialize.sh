if [[ -f "./pnpm-lock.yaml" ]];then
    (pnpm i && pnpm build && echo "================================================") || :
elif [[ -f "./package.json" ]];then
    (npm install && npm run build && echo "================================================") || :
fi

echo "Running migrations..."
npx sequelize-cli db:migrate --to 20241010105722-create-customers.js
npx sequelize-cli db:migrate --to 20241010105738-create-companies.js
npx sequelize-cli db:migrate --to 20241010105738-create-locations.js
npx sequelize-cli db:migrate --to 20241011101304-create-billing-info.js
npx sequelize-cli db:migrate --to 20241012181625-create-subscription.js
npx sequelize-cli db:migrate --to 20241014124103-create-user.js

echo "Running seeders..."
npx sequelize-cli db:seed --seed 20241010110228-seed-customers.js
npx sequelize-cli db:seed --seed 20241010110228-seed-companies.js
npx sequelize-cli db:seed --seed 20241010110229-seed-locations.js
npx sequelize-cli db:seed --seed 20241011101338-seed-billing-info.js
npx sequelize-cli db:seed --seed 20241012213556-seed-subscriptions.js
npx sequelize-cli db:seed --seed 20241014124140-seed-users.js
