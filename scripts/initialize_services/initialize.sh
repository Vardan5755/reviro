if [[ -f "./pnpm-lock.yaml" ]];then
    (pnpm i && pnpm build && echo "================================================") || :
elif [[ -f "./package.json" ]];then
    (npm install && npm run build && echo "================================================") || :
fi

# TODO: revisit later
echo "Running migrations..."
npx sequelize-cli db:migrate

echo "Running seeders..."
npx sequelize-cli db:seed --seed sequelize/seeders/20241010110228-seed-customers.js
npx sequelize-cli db:seed --seed sequelize/seeders/20241010110228-seed-companies.js
npx sequelize-cli db:seed --seed sequelize/seeders/20241010110229-seed-locations.js
npx sequelize-cli db:seed --seed sequelize/seeders/20241011101338-seed-billing-info.js
