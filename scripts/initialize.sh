if [[ -f "./pnpm-lock.yaml" ]];then
    (pnpm i && pnpm build && echo "================================================") || :
elif [[ -f "./package.json" ]];then
    (npm install && npm run build && echo "================================================") || :
fi

# TODO: revisit later
echo "Running migrations..."
#npx sequelize-cli db:migrate

echo "Running seeders..."
#npx sequelize-cli db:seed:all
